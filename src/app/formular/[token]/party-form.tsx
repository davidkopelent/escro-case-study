"use client";

import { CircleAlert, LoaderCircle, MessageCircleQuestion, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AddressAutocomplete } from "@/components/address-autocomplete";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PartySide, Property, PropertyType, Terms } from "@/db/schema";
import {
  formatAccount,
  formatIsoDate,
  formatMoney,
  ownershipLabels,
  partySideGenitive,
  propertyTypeLabels,
} from "@/lib/labels";
import { cn } from "@/lib/utils";
import {
  resumeStep,
  validateField,
  validateStep,
  visibleSteps,
  type FieldErrors,
  type FieldName,
  type FormValues,
  type StepId,
} from "@/lib/validation/party";
import { saveDraft, submitForm } from "./actions";
import { ExpiredScreen, InvalidScreen, RevokedScreen, SubmittedScreen } from "./screens";

type Props = {
  token: string;
  side: PartySide;
  lawyerName: string;
  lawyerEmail: string;
  propertyType: PropertyType;
  property: Property;
  terms: Terms;
  initialValues: Record<string, string>;
  /** Whether the server already holds a draft (the e-mail prefill alone is not one). */
  hasDraft: boolean;
};

type SaveState = "idle" | "pending" | "saving" | "saved" | "error";
type Outcome = "submitted" | "expired" | "invalid" | "revoked";

const stepTitles: Record<StepId, string> = {
  intro: "Nemovitost a podmínky",
  person: "Osobní údaje",
  spouse: "Vlastnictví",
  role: "Platba a další údaje",
  summary: "Souhrn a odeslání",
};

const textareaClass =
  "min-h-24 w-full rounded-md border border-input bg-card px-3 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm";

const AUTOSAVE_DELAY_MS = 800;
// A failed save is retried on its own: after 3 s, then twice as long each time, at most every 30 s.
const RETRY_FIRST_MS = 3000;
const RETRY_MAX_MS = 30000;

export function PartyForm({
  token,
  side,
  lawyerName,
  lawyerEmail,
  propertyType,
  property,
  terms,
  initialValues,
  hasDraft,
}: Props) {
  const [values, setValues] = useState<FormValues>(initialValues);
  const [step, setStep] = useState<StepId>(() => resumeStep(side, initialValues));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saveState, setSaveState] = useState<SaveState>(hasDraft ? "saved" : "idle");
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Autosave: the latest values are sent after a short pause, on blur and on step change. Saves run one at
  // a time, so an older request can never overwrite a newer one on the server.
  const latest = useRef(values);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const dirty = useRef(false);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const retryDelay = useRef(RETRY_FIRST_MS);
  const submittingRef = useRef(false);

  // Uses only refs and state setters, so one stable function serves timers and event listeners.
  const save = useCallback(
    function run() {
      clearTimeout(timer.current);
      clearTimeout(retryTimer.current);
      if (!dirty.current) return;
      dirty.current = false;
      queue.current = queue.current.then(async () => {
        setSaveState("saving");
        try {
          const { status } = await saveDraft(token, latest.current);
          retryDelay.current = RETRY_FIRST_MS;
          if (status === "saved") setSaveState(dirty.current ? "pending" : "saved");
          else setOutcome(status);
        } catch {
          // The values stay in the page; they are sent again automatically until a save succeeds.
          dirty.current = true;
          setSaveState("error");
          retryTimer.current = setTimeout(run, retryDelay.current);
          retryDelay.current = Math.min(retryDelay.current * 2, RETRY_MAX_MS);
        }
      });
    },
    [token],
  );

  // Back online: save right away instead of waiting for the next retry.
  useEffect(() => {
    window.addEventListener("online", save);
    return () => window.removeEventListener("online", save);
  }, [save]);

  // Warn before leaving while something is not saved yet.
  useEffect(() => {
    if (saveState === "saved" || saveState === "idle" || outcome) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saveState, outcome]);

  // Move focus to the step heading so keyboard and screen reader users know where they are.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearTimeout(retryTimer.current);
    },
    [],
  );

  if (outcome === "submitted")
    return (
      <Shell saveState="idle">
        <SubmittedScreen lawyerName={lawyerName} submittedAt={submittedAt ? new Date(submittedAt) : null} />
      </Shell>
    );
  if (outcome === "expired")
    return (
      <Shell saveState="idle">
        <ExpiredScreen lawyerName={lawyerName} lawyerEmail={lawyerEmail} />
      </Shell>
    );
  if (outcome === "revoked")
    return (
      <Shell saveState="idle">
        <RevokedScreen lawyerName={lawyerName} lawyerEmail={lawyerEmail} />
      </Shell>
    );
  if (outcome === "invalid")
    return (
      <Shell saveState="idle">
        <InvalidScreen />
      </Shell>
    );

  const steps = visibleSteps(values);
  const index = Math.max(0, steps.indexOf(step));
  // Steps up to the first incomplete one can be opened from the progress bar; once everything is filled in,
  // that is every step, so the party can jump around instead of clicking Zpět/Pokračovat.
  const reachable = steps.indexOf(resumeStep(side, values));

  function change(name: FieldName, value: string, { validateNow = false } = {}) {
    changeFields({ [name]: value });
    // Choices are validated right away; text fields on blur, or while typing once they already show an error.
    if (validateNow || errors[name]) setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  }

  /** Updates several fields at once (an address and its RÚIAN code) and schedules the autosave. */
  function changeFields(patch: Partial<Record<FieldName, string>>) {
    const next = { ...values, ...patch };
    setValues(next);
    latest.current = next;
    dirty.current = true;
    setSaveState("pending");
    clearTimeout(timer.current);
    timer.current = setTimeout(save, AUTOSAVE_DELAY_MS);
  }

  function blur(name: FieldName) {
    setErrors((prev) => ({
      ...prev,
      [name]: validateField(name, values[name]),
    }));
    save();
  }

  function focusFirstError(stepErrors: FieldErrors) {
    const first = Object.keys(stepErrors)[0];
    if (first) document.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  }

  function goTo(target: StepId) {
    setErrors({});
    save();
    setStep(target);
  }

  function next() {
    const stepErrors = validateStep(step, side, values);
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length > 0) return focusFirstError(stepErrors);
    goTo(steps[index + 1]);
  }

  async function submit() {
    const stepErrors = validateStep("summary", side, values);
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length > 0) return focusFirstError(stepErrors);
    // A double click must not send twice; the ref blocks it before React re-renders the disabled button.
    if (submittingRef.current) return;
    submittingRef.current = true;

    clearTimeout(timer.current);
    setSubmitting(true);
    setSubmitError(false);
    try {
      await queue.current;
      const result = await submitForm(token, values);
      if (result.status === "error") {
        // Should be rare: the server validates the same rules. Show the first invalid step.
        setStep(result.step);
        setErrors(result.errors);
      } else if (result.status === "submitted" || result.status === "duplicate") {
        // A duplicate (second tab, double click) shows the confirmation of the first submission.
        setSubmittedAt(result.submittedAt);
        setOutcome("submitted");
      } else {
        setOutcome(result.status);
      }
    } catch {
      setSubmitError(true);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step === "summary") void submit();
    else next();
  }

  function retrySave() {
    dirty.current = true;
    save();
  }

  const fieldProps = { values, errors, change, changeFields, blur };

  return (
    <Shell saveState={saveState} onRetry={retrySave}>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium" aria-live="polite">
          Krok {index + 1} {[2, 3, 4].includes(steps.length) ? "ze" : "z"} {steps.length}
          {/* On a phone the step names don't fit under the bar, so at least the next one is named. */}
          {index < steps.length - 1 && (
            <span className="font-normal text-muted-foreground sm:hidden">
              {" "}
              · další: {stepTitles[steps[index + 1]]}
            </span>
          )}
        </p>
        <ol
          className="grid gap-1"
          style={{
            gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`,
          }}
        >
          {steps.map((s, i) => {
            const bar = (
              <span
                aria-hidden
                className={cn("h-1 rounded-full", i <= index || i < reachable ? "bg-primary" : "bg-muted")}
              />
            );
            const label = (
              <span
                className={cn(
                  "hidden text-xs underline-offset-4 group-hover:text-foreground group-hover:underline sm:block",
                  i === index ? "font-medium text-foreground" : "text-muted-foreground",
                )}
              >
                {stepTitles[s]}
              </span>
            );
            return (
              <li key={s} className="flex flex-col" aria-current={i === index ? "step" : undefined}>
                {i !== index && i <= reachable ? (
                  // The ::after stretches the hit area to 44 px on a phone (where only the bar shows) without
                  // moving the layout.
                  <button
                    type="button"
                    onClick={() => goTo(s)}
                    disabled={submitting}
                    aria-label={`Přejít na krok ${i + 1}: ${stepTitles[s]}`}
                    className="group relative flex cursor-pointer flex-col gap-1.5 rounded-sm text-left outline-none after:absolute after:inset-x-0 after:-top-2 after:-bottom-8 focus-visible:ring-3 focus-visible:ring-ring/50 sm:after:-bottom-2"
                  >
                    {bar}
                    {label}
                  </button>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {bar}
                    {label}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      {/* Contact strip: visually apart from the progress bar and the step card, so it doesn't read as part of the form. */}
      <aside className="flex items-start gap-2 rounded-lg border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
        <MessageCircleQuestion aria-hidden className="mt-px size-4 shrink-0" />
        <p>
          Potřebujete poradit? Kontaktujte svého advokáta: <span className="text-foreground">{lawyerName}</span>,{" "}
          <a href={`mailto:${lawyerEmail}`} className="whitespace-nowrap text-accent underline underline-offset-4">
            {lawyerEmail}
          </a>
        </p>
      </aside>

      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
        {/* overflow-visible: the address suggestions may reach below the card and must not be cut off. */}
        <Card className="gap-6 overflow-visible p-4 sm:p-6">
          <div className="flex flex-col gap-1">
            <h1 ref={headingRef} tabIndex={-1} className="text-xl font-semibold tracking-tight outline-none">
              {stepTitles[step]}
            </h1>
            {/* Sits right under the heading (like the note on other steps), not a full section gap below it. */}
            {step === "summary" ? (
              <p className="text-sm text-muted-foreground">
                Zkontrolujte údaje. Po odeslání je už přes odkaz nebude možné upravit.
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">Všechna pole jsou povinná, pokud u nich není „nepovinné“.</p>
            )}
          </div>

          {step === "intro" && (
            <IntroStep
              {...fieldProps}
              side={side}
              lawyerName={lawyerName}
              propertyType={propertyType}
              property={property}
              terms={terms}
            />
          )}
          {step === "person" && <PersonStep {...fieldProps} />}
          {step === "spouse" && <SpouseStep {...fieldProps} side={side} property={property} />}
          {step === "role" && <RoleStep {...fieldProps} side={side} terms={terms} />}
          {step === "summary" && (
            <SummaryStep
              {...fieldProps}
              side={side}
              goTo={goTo}
              steps={steps}
              propertyType={propertyType}
              property={property}
              terms={terms}
            />
          )}
        </Card>

        {submitError && (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-md bg-card p-3 text-sm text-destructive ring-1 ring-destructive/30"
          >
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            Odeslání se nepovedlo. Zkontrolujte připojení k internetu a zkuste to znovu. Vyplněné údaje zůstávají
            uložené.
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          {index > 0 ? (
            <Button type="button" variant="outline" onClick={() => goTo(steps[index - 1])} disabled={submitting}>
              Zpět
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit" disabled={submitting}>
            {step === "summary" ? (
              submitting ? (
                <>
                  <LoaderCircle aria-hidden className="animate-spin" data-icon="inline-start" />
                  Odesílám…
                </>
              ) : (
                "Odeslat údaje advokátovi"
              )
            ) : (
              "Pokračovat"
            )}
          </Button>
        </div>
      </form>
    </Shell>
  );
}

// ---------------------------------------------------------------------------------------------------------
// Layout and save status

function Shell({
  saveState,
  onRetry,
  children,
}: {
  saveState: SaveState;
  onRetry?: () => void;
  children: React.ReactNode;
}) {
  return (
    <>
      <div className="flex min-h-11 items-center justify-between gap-4">
        <Brand />
        <SaveStatus state={saveState} onRetry={onRetry} />
      </div>
      {children}
    </>
  );
}

function SaveStatus({ state, onRetry }: { state: SaveState; onRetry?: () => void }) {
  return (
    <div aria-live="polite" className="text-right text-xs text-muted-foreground">
      {state === "pending" && "Neuložené změny"}
      {state === "saving" && "Ukládám…"}
      {state === "saved" && "Uloženo"}
      {state === "error" && (
        <span className="flex items-center gap-2 text-destructive">
          Uložení se nezdařilo — zkontrolujte připojení. Zkusíme to znovu.
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Zkusit znovu
          </Button>
        </span>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------
// Steps

type FieldProps = {
  values: FormValues;
  errors: FieldErrors;
  change: (name: FieldName, value: string, options?: { validateNow?: boolean }) => void;
  changeFields: (patch: Partial<Record<FieldName, string>>) => void;
  blur: (name: FieldName) => void;
};

function IntroStep({
  side,
  lawyerName,
  propertyType,
  property,
  terms,
  ...fields
}: FieldProps & {
  side: PartySide;
  lawyerName: string;
  propertyType: PropertyType;
  property: Property;
  terms: Terms;
}) {
  return (
    <>
      <div className="flex flex-col gap-2 text-sm">
        <p>
          {lawyerName} připravuje kupní smlouvu a potřebuje od vás jako od {partySideGenitive[side]} několik údajů.
          Vyplnění zabere přibližně 10 minut.
        </p>
        <p className="text-muted-foreground">
          Údaje se průběžně ukládají. Když formulář zavřete, můžete pokračovat přes stejný odkaz. Údaje uvidí jen
          advokát, druhá strana je neuvidí.
        </p>
      </div>

      <section aria-labelledby="case-heading" className="flex flex-col gap-3 rounded-md bg-secondary p-4">
        <h2 id="case-heading" className="text-sm font-semibold">
          Údaje zadané advokátem
        </h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <Item label="Nemovitost">
            {propertyTypeLabels[propertyType]}, {property.address.text}
          </Item>
          {property.unitNumber && <Item label="Číslo jednotky">{property.unitNumber}</Item>}
          {property.houseNumber && <Item label="Číslo popisné">{property.houseNumber}</Item>}
          <Item label="Katastrální území">
            {property.cadastralArea}, obec {property.municipality}
          </Item>
          <Item label="List vlastnictví">{property.ownershipSheetNumber}</Item>
          <Item label="Parcela">{property.parcelNumber}</Item>
          {property.ownership && <Item label="Vlastnictví">{ownershipLabels[property.ownership]}</Item>}
          <Item label="Kupní cena">{formatMoney(terms.price.amount, terms.price.currency)}</Item>
          {terms.deposit && <Item label="Záloha">{formatMoney(terms.deposit.amount, terms.price.currency)}</Item>}
          <Item label="Lhůta pro úhradu">{formatIsoDate(terms.paymentDeadline)}</Item>
          <Item label="Způsob úhrady">{terms.paymentMethod}</Item>
          <Item label="Úschova">{terms.escrowType}</Item>
        </dl>
      </section>

      <ChoiceField
        {...fields}
        name="confirmation"
        legend="Souhlasí tyto údaje s tím, na čem jste se dohodli?"
        options={[
          { value: "ok", label: "Ano, údaje souhlasí" },
          { value: "discrepancy", label: "Něco nesouhlasí" },
        ]}
      />
      {fields.values.confirmation === "discrepancy" && (
        <TextAreaField
          {...fields}
          name="discrepancyNote"
          label="Co nesouhlasí?"
          hint="Popis dostane advokát a údaje opraví. Formulář můžete vyplnit a odeslat i tak."
        />
      )}
    </>
  );
}

function PersonStep(fields: FieldProps) {
  const type = fields.values.personType;
  return (
    <>
      <ChoiceField
        {...fields}
        name="personType"
        legend="Za koho jednáte?"
        options={[
          { value: "natural", label: "Za sebe", description: "Fyzická osoba" },
          {
            value: "legal",
            label: "Za společnost",
            description: "Právnická osoba, např. s. r. o.",
          },
        ]}
      />
      {type === "natural" && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField {...fields} name="firstName" label="Jméno" autoComplete="given-name" />
            <TextField {...fields} name="lastName" label="Příjmení" autoComplete="family-name" />
          </div>
          <TextField
            {...fields}
            name="birthDate"
            label="Datum narození"
            type="date"
            autoComplete="bday"
            hint="Proč to potřebujeme: datum narození vás ve smlouvě jednoznačně identifikuje. Rodné číslo nesbíráme, doplní ho advokát z dokladu."
          />
          <AddressField
            {...fields}
            name="address"
            label="Adresa trvalého bydliště"
            hint="Začněte psát ulici a číslo domu a vyberte adresu z nabídky. Uvede se ve smlouvě a v návrhu na vklad do katastru."
          />
        </>
      )}
      {type === "legal" && (
        <>
          <TextField {...fields} name="companyName" label="Název společnosti" autoComplete="organization" />
          <TextField
            {...fields}
            name="ico"
            label="IČO"
            inputMode="numeric"
            hint="8 číslic, najdete je v obchodním rejstříku."
          />
          <AddressField
            {...fields}
            name="registeredOffice"
            label="Sídlo"
            hint="Začněte psát a vyberte adresu sídla podle obchodního rejstříku z nabídky."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              {...fields}
              name="representativeName"
              label="Kdo za společnost jedná"
              autoComplete="name"
              hint="Jméno a příjmení."
            />
            <TextField {...fields} name="representativeRole" label="Funkce" hint="Např. jednatel." />
          </div>
        </>
      )}
      {type && (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField {...fields} name="email" label="E-mail" type="email" autoComplete="email" inputMode="email" />
          <TextField
            {...fields}
            name="phone"
            label="Telefon"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            hint="Pro případ, že by advokát potřeboval něco upřesnit."
          />
        </div>
      )}
    </>
  );
}

function SpouseStep({ side, property, ...fields }: FieldProps & { side: PartySide; property: Property }) {
  const legend =
    side === "buyer" ? "Kupujete nemovitost do společného jmění manželů?" : "Je nemovitost ve společném jmění manželů?";
  const hint =
    side === "seller" && property.ownership === "community_property"
      ? "Podle listu vlastnictví je nemovitost ve společném jmění manželů. V tom případě ji prodávají oba manželé."
      : "Proč to potřebujeme: při společném jmění manželů je ve smlouvě uveden i manžel nebo manželka.";

  return (
    <>
      <ChoiceField
        {...fields}
        name="sjm"
        legend={legend}
        hint={hint}
        options={[
          { value: "yes", label: "Ano" },
          { value: "no", label: "Ne" },
        ]}
      />
      {fields.values.sjm === "yes" && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField {...fields} name="spouseFirstName" label="Jméno manžela nebo manželky" />
            <TextField {...fields} name="spouseLastName" label="Příjmení" />
          </div>
          <TextField {...fields} name="spouseBirthDate" label="Datum narození" type="date" />
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
            <input
              type="checkbox"
              name="spouseSameAddress"
              checked={fields.values.spouseSameAddress === "on"}
              onChange={(event) => fields.change("spouseSameAddress", event.target.checked ? "on" : "")}
              className="size-5 shrink-0 accent-primary"
            />
            Stejné trvalé bydliště jako já
          </label>
          {fields.values.spouseSameAddress !== "on" && (
            <AddressField
              {...fields}
              name="spouseAddress"
              label="Adresa trvalého bydliště"
              hint="Začněte psát a vyberte adresu z nabídky."
            />
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField {...fields} name="spouseEmail" label="E-mail" type="email" inputMode="email" optional />
            <TextField {...fields} name="spousePhone" label="Telefon" type="tel" inputMode="tel" optional />
          </div>
        </>
      )}
    </>
  );
}

const yesNoOptions = [
  { value: "yes", label: "Ano" },
  { value: "no", label: "Ne" },
];

function RoleStep({ side, terms, ...fields }: FieldProps & { side: PartySide; terms: Terms }) {
  if (side === "buyer") {
    return (
      <>
        <ChoiceField
          {...fields}
          name="financing"
          legend="Jak budete kupní cenu financovat?"
          options={[
            { value: "own", label: "Vlastní prostředky" },
            { value: "mortgage", label: "Hypotéka" },
            {
              value: "combination",
              label: "Kombinace vlastních prostředků a hypotéky",
            },
          ]}
        />
        <TextField
          {...fields}
          name="bankAccount"
          label="Číslo účtu pro případné vrácení peněz"
          inputMode="text"
          hint="Proč to potřebujeme: kdyby převod neproběhl, vrátí advokát peníze z úschovy na tento účet. Ve tvaru 19-2000145399/0800 (předčíslí je nepovinné) nebo IBAN."
        />
        <TextField
          {...fields}
          name="depositDate"
          label="Kdy složíte peníze do úschovy?"
          type="date"
          hint={`Dohodnutá lhůta pro úhradu je ${formatIsoDate(terms.paymentDeadline)}.`}
          warning={
            /^\d{4}-\d{2}-\d{2}$/.test(fields.values.depositDate ?? "") &&
            fields.values.depositDate! > terms.paymentDeadline
              ? `Datum je po dohodnuté lhůtě pro úhradu (${formatIsoDate(terms.paymentDeadline)}). Pokud to tak opravdu je, můžete pokračovat; advokát to s vámi probere.`
              : undefined
          }
        />
      </>
    );
  }

  return (
    <>
      <TextField
        {...fields}
        name="bankAccount"
        label="Číslo účtu pro výplatu kupní ceny"
        hint="Proč to potřebujeme: na tento účet advokát vyplatí kupní cenu z úschovy. Ve tvaru 19-2000145399/0800 (předčíslí je nepovinné) nebo IBAN."
      />
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 text-sm font-semibold">Právní vady nemovitosti</legend>
        <p className="-mt-2 text-xs text-muted-foreground">
          Proč to potřebujeme: kupující musí vědět, co na nemovitosti vázne. Odpovězte podle listu vlastnictví a toho,
          co víte.
        </p>
        <ChoiceField
          {...fields}
          name="defectMortgage"
          legend="Je na nemovitosti zástavní právo, např. hypotéka?"
          options={yesNoOptions}
          inline
        />
        <ChoiceField
          {...fields}
          name="defectEasement"
          legend="Vázne na nemovitosti věcné břemeno, např. právo cesty?"
          options={yesNoOptions}
          inline
        />
        <ChoiceField
          {...fields}
          name="defectExecution"
          legend="Vede se na nemovitost exekuce?"
          options={yesNoOptions}
          inline
        />
        <ChoiceField {...fields} name="defectLease" legend="Je nemovitost pronajatá?" options={yesNoOptions} inline />
        <TextAreaField
          {...fields}
          name="defectsNote"
          label="Poznámka k odpovědím"
          optional
          hint="Např. u které banky je hypotéka nebo do kdy trvá nájem."
        />
      </fieldset>
      <ChoiceField
        {...fields}
        name="penb"
        legend="Máte průkaz energetické náročnosti budovy (PENB)?"
        hint="PENB je při prodeji povinný. Pokud ho nemáte, advokát vám poradí, jak ho zajistit."
        options={yesNoOptions}
        inline
      />
      <TextField {...fields} name="handoverDate" label="Navrhované datum předání nemovitosti" type="date" />
    </>
  );
}

function SummaryStep({
  side,
  goTo,
  steps,
  propertyType,
  property,
  terms,
  ...fields
}: FieldProps & {
  side: PartySide;
  goTo: (step: StepId) => void;
  steps: StepId[];
  propertyType: PropertyType;
  property: Property;
  terms: Terms;
}) {
  const v = fields.values;
  const yesNo = (value: string | undefined) => (value === "yes" ? "Ano" : "Ne");
  const financing: Record<string, string> = {
    own: "Vlastní prostředky",
    mortgage: "Hypotéka",
    combination: "Kombinace vlastních prostředků a hypotéky",
  };

  return (
    <>
      <SummarySection title={stepTitles.intro} onEdit={() => goTo("intro")}>
        <Item label="Nemovitost">
          {propertyTypeLabels[propertyType]}, {property.address.text}
        </Item>
        <Item label="Kupní cena">{formatMoney(terms.price.amount, terms.price.currency)}</Item>
        {terms.deposit && <Item label="Záloha">{formatMoney(terms.deposit.amount, terms.price.currency)}</Item>}
        <Item label="Lhůta pro úhradu">{formatIsoDate(terms.paymentDeadline)}</Item>
        <Item label="Úschova">{terms.escrowType}</Item>
        <Item label="Vaše potvrzení">{v.confirmation === "ok" ? "Údaje souhlasí" : "Něco nesouhlasí"}</Item>
        {v.confirmation === "discrepancy" && <Item label="Co nesouhlasí">{v.discrepancyNote}</Item>}
      </SummarySection>

      <SummarySection title={stepTitles.person} onEdit={() => goTo("person")}>
        {v.personType === "legal" ? (
          <>
            <Item label="Společnost">{v.companyName}</Item>
            <Item label="IČO">{v.ico}</Item>
            <Item label="Sídlo">{v.registeredOffice}</Item>
            <Item label="Jedná">
              {v.representativeName}, {v.representativeRole}
            </Item>
          </>
        ) : (
          <>
            <Item label="Jméno">
              {v.firstName} {v.lastName}
            </Item>
            <Item label="Datum narození">{formatIsoDate(v.birthDate ?? "")}</Item>
            <Item label="Trvalé bydliště">{v.address}</Item>
          </>
        )}
        <Item label="E-mail">{v.email}</Item>
        <Item label="Telefon">{v.phone}</Item>
      </SummarySection>

      {steps.includes("spouse") && (
        <SummarySection title={stepTitles.spouse} onEdit={() => goTo("spouse")}>
          <Item label="Společné jmění manželů">{yesNo(v.sjm)}</Item>
          {v.sjm === "yes" && (
            <>
              <Item label="Jméno">
                {v.spouseFirstName} {v.spouseLastName}
              </Item>
              <Item label="Datum narození">{formatIsoDate(v.spouseBirthDate ?? "")}</Item>
              <Item label="Trvalé bydliště">{v.spouseSameAddress === "on" ? "Stejné jako moje" : v.spouseAddress}</Item>
              <Item label="E-mail">{v.spouseEmail?.trim() || "neuvedeno"}</Item>
              <Item label="Telefon">{v.spousePhone?.trim() || "neuvedeno"}</Item>
            </>
          )}
        </SummarySection>
      )}

      <SummarySection title={stepTitles.role} onEdit={() => goTo("role")}>
        {side === "seller" ? (
          <>
            <Item label="Účet pro výplatu">{formatAccount(v.bankAccount ?? "")}</Item>
            <Item label="Zástavní právo">{yesNo(v.defectMortgage)}</Item>
            <Item label="Věcné břemeno">{yesNo(v.defectEasement)}</Item>
            <Item label="Exekuce">{yesNo(v.defectExecution)}</Item>
            <Item label="Nájem">{yesNo(v.defectLease)}</Item>
            {v.defectsNote?.trim() && <Item label="Poznámka">{v.defectsNote}</Item>}
            <Item label="PENB">{yesNo(v.penb)}</Item>
            <Item label="Předání">{formatIsoDate(v.handoverDate ?? "")}</Item>
          </>
        ) : (
          <>
            <Item label="Financování">{financing[v.financing ?? ""]}</Item>
            <Item label="Účet pro vrácení">{formatAccount(v.bankAccount ?? "")}</Item>
            <Item label="Složení do úschovy">{formatIsoDate(v.depositDate ?? "")}</Item>
          </>
        )}
      </SummarySection>

      <div className="flex flex-col gap-1.5">
        <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
          <input
            type="checkbox"
            name="consent"
            checked={v.consent === "on"}
            onChange={(event) =>
              fields.change("consent", event.target.checked ? "on" : "", {
                validateNow: true,
              })
            }
            aria-invalid={fields.errors.consent ? true : undefined}
            aria-describedby={fields.errors.consent ? "consent-error" : undefined}
            className="mt-0.5 size-5 shrink-0 accent-primary"
          />
          <span>
            Souhlasím se zpracováním uvedených osobních údajů advokátem pro účely přípravy kupní smlouvy a advokátní
            úschovy.
          </span>
        </label>
        <FieldError name="consent" error={fields.errors.consent} />
      </div>
    </>
  );
}

function SummarySection({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2 border-t pt-4 first-of-type:border-t-0 first-of-type:pt-0">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-sm font-semibold">{title}</h2>
        <Button type="button" variant="ghost" size="sm" onClick={onEdit} aria-label={`Upravit: ${title}`}>
          Upravit
        </Button>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">{children}</dl>
    </section>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </>
  );
}

// ---------------------------------------------------------------------------------------------------------
// Fields

type BaseFieldProps = FieldProps & {
  name: FieldName;
  label: string;
  hint?: string;
  optional?: boolean;
};

function FieldLabel({ name, label, optional }: { name: string; label: string; optional?: boolean }) {
  return (
    <Label htmlFor={name}>
      {label}
      {optional && <span className="font-normal text-muted-foreground">(nepovinné)</span>}
    </Label>
  );
}

function FieldError({ name, error }: { name: string; error?: string }) {
  if (!error) return null;
  return (
    <p id={`${name}-error`} className="text-xs text-destructive">
      {error}
    </p>
  );
}

function describedBy(name: string, error?: string, hint?: string) {
  return [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(" ") || undefined;
}

function TextField({
  name,
  label,
  hint,
  optional,
  values,
  errors,
  change,
  blur,
  type = "text",
  autoComplete,
  inputMode,
  warning,
}: BaseFieldProps & {
  /** Non-blocking notice shown under the field (e.g. a date after the agreed deadline). */
  warning?: string;
  type?: "text" | "email" | "tel" | "date";
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
}) {
  const error = errors[name];
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel name={name} label={label} optional={optional} />
      <Input
        id={name}
        name={name}
        type={type}
        value={values[name] ?? ""}
        autoComplete={autoComplete}
        inputMode={inputMode}
        onChange={(event) => change(name, event.target.value)}
        onBlur={() => blur(name)}
        aria-invalid={error ? true : undefined}
        aria-describedby={
          [describedBy(name, error, hint), warning && !error && `${name}-warning`].filter(Boolean).join(" ") ||
          undefined
        }
      />
      {hint && (
        <p id={`${name}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {warning && !error && (
        <p
          id={`${name}-warning`}
          role="status"
          className="flex items-start gap-2 rounded-md bg-warning p-2 text-xs text-warning-foreground"
        >
          <TriangleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          {warning}
        </p>
      )}
      <FieldError name={name} error={error} />
    </div>
  );
}

/** Address with RÚIAN suggestions; the code and selection time live in `${name}Code` / `${name}VerifiedAt`. */
function AddressField({
  name,
  label,
  hint,
  values,
  errors,
  changeFields,
  blur,
}: BaseFieldProps & {
  name: "address" | "registeredOffice" | "spouseAddress";
}) {
  const error = errors[name];
  const code = values[`${name}Code`] || null;
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel name={name} label={label} />
      {hint && (
        <p id={`${name}-hint`} className="-mt-0.5 text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      <AddressAutocomplete
        id={name}
        value={{
          text: values[name] ?? "",
          code,
          verifiedAt: values[`${name}VerifiedAt`] || null,
        }}
        onChange={(address) =>
          changeFields({
            [name]: address.text,
            [`${name}Code`]: address.code ?? "",
            [`${name}VerifiedAt`]: address.verifiedAt ?? "",
          })
        }
        onBlur={() => blur(name)}
        invalid={!!error}
        describedBy={describedBy(name, error, hint)}
      />
      <FieldError name={name} error={error} />
    </div>
  );
}

function TextAreaField({ name, label, hint, optional, values, errors, change, blur }: BaseFieldProps) {
  const error = errors[name];
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel name={name} label={label} optional={optional} />
      <textarea
        id={name}
        name={name}
        value={values[name] ?? ""}
        onChange={(event) => change(name, event.target.value)}
        onBlur={() => blur(name)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(name, error, hint)}
        className={textareaClass}
      />
      {hint && (
        <p id={`${name}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      <FieldError name={name} error={error} />
    </div>
  );
}

function ChoiceField({
  name,
  legend,
  hint,
  options,
  inline,
  values,
  errors,
  change,
  blur,
}: Omit<BaseFieldProps, "label" | "optional"> & {
  legend: string;
  options: { value: string; label: string; description?: string }[];
  inline?: boolean;
}) {
  const error = errors[name];
  return (
    <fieldset
      className="flex flex-col gap-2"
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy(name, error, hint)}
    >
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      {hint && (
        <p id={`${name}-hint`} className="-mt-1 text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      <div className={cn("grid gap-2", inline ? "grid-cols-2" : "sm:grid-cols-2")}>
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-input bg-card px-3 py-2 text-sm transition-colors hover:bg-secondary/60 has-checked:border-primary has-checked:bg-secondary has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              error && "border-destructive",
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={values[name] === option.value}
              onChange={() => change(name, option.value, { validateNow: true })}
              onBlur={() => blur(name)}
              className="size-4 shrink-0 accent-primary"
            />
            <span className="flex flex-col">
              <span className="font-medium">{option.label}</span>
              {option.description && <span className="text-xs text-muted-foreground">{option.description}</span>}
            </span>
          </label>
        ))}
      </div>
      <FieldError name={name} error={error} />
    </fieldset>
  );
}
