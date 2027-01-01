"use client";

import { CircleCheck, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { AddressAutocomplete, type AddressInputValue } from "@/components/address-autocomplete";
import { AmountInput } from "@/components/amount-input";
import { CopyLink } from "@/components/copy-link";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Currency, PropertyType } from "@/db/schema";
import {
  currencySymbols,
  formatDateTime,
  formatIsoDate,
  formatMoney,
  ownershipLabels,
  partySideGenitive,
  propertyTypeLabels,
} from "@/lib/labels";
import { cn } from "@/lib/utils";
import {
  caseFormSchema,
  formDataToObject,
  todayInPrague,
  toFieldErrors,
  type CaseFormData,
  type FieldErrors,
} from "@/lib/validation/case";
import { createCase, type CreateCaseState, type IssuedLink } from "../actions";

type Lawyer = { id: string; name: string; email: string };

const STEPS = [
  { title: "Typ nemovitosti", description: "Typ určuje, jaké údaje o nemovitosti budete zadávat.", fields: ["propertyType"] },
  {
    title: "Nemovitost",
    description: "Údaje opište z listu vlastnictví; strany je ve formuláři jen potvrdí.",
    fields: [
      "address",
      "parcelNumber",
      "ownershipSheetNumber",
      "cadastralArea",
      "municipality",
      "ownership",
      "unitNumber",
      "commonPartsShare",
      "houseNumber",
      "relatedParcels",
    ],
  },
  { title: "Podmínky", description: "Dohodnuté podmínky převodu.", fields: ["priceAmount", "currency", "depositAmount", "paymentDeadline", "paymentMethod", "escrowType"] },
  { title: "Strany", description: "Na tyto e-maily pak pošlete odkazy k vyplnění údajů.", fields: ["sellerEmail", "buyerEmail", "lawyerId"] },
  { title: "Souhrn", description: "Zkontrolujte údaje. Po založení se vygenerují odkazy pro obě strany.", fields: [] },
] as const;
const LAST = STEPS.length - 1;

const stepOf = (field: string) => Math.max(0, STEPS.findIndex((s) => (s.fields as readonly string[]).includes(field)));

const selectClass =
  "h-11 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive";

type WizardState = CreateCaseState | { status: "failed" };

export function CaseForm({ lawyers }: { lawyers: Lawyer[] | null }) {
  const requireLawyer = lawyers !== null;
  const schema = caseFormSchema({ requireLawyer });
  // A double click must not create two cases: the ref blocks a second submit before the button re-renders disabled.
  const submitting = useRef(false);
  const [state, formAction, pending] = useActionState<WizardState, FormData>(async (_prev, formData) => {
    try {
      return await createCase({ status: "idle" }, formData);
    } catch {
      // Network or server failure: stay on the summary with everything filled in.
      return { status: "failed" };
    } finally {
      submitting.current = false;
    }
  }, { status: "idle" });
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [summary, setSummary] = useState<CaseFormData | null>(null);
  const [propertyType, setPropertyType] = useState<PropertyType>("flat");
  const [currency, setCurrency] = useState<Currency>("CZK");
  const [emails, setEmails] = useState({ seller: "", buyer: "" });
  const [address, setAddress] = useState<AddressInputValue>({ text: "", code: null, verifiedAt: null });
  // Something was filled in: leaving the wizard then asks first, so typed data is not lost by accident.
  const [dirty, setDirty] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const router = useRouter();
  const unsaved = dirty && state.status !== "created";

  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  // Server-side validation errors (should be rare, the client validates the same schema): jump to the first one.
  const [handledState, setHandledState] = useState(state);
  if (state !== handledState) {
    setHandledState(state);
    if (state.status === "error") {
      setErrors(state.errors);
      setStep(Math.min(...Object.keys(state.errors).map(stepOf)));
    }
  }

  // Move focus to the step heading so keyboard and screen reader users know where they are.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  if (state.status === "created" && summary) {
    const lawyerName = lawyers?.find((l) => l.id === summary.lawyerId)?.name;
    return <CreatedCase caseId={state.caseId} links={state.links} data={summary} lawyerName={lawyerName} />;
  }

  function parse() {
    return schema.safeParse(formDataToObject(new FormData(formRef.current!)));
  }

  function goNext() {
    const result = parse();
    const fields = STEPS[step].fields as readonly string[];
    const allErrors = result.success ? {} : toFieldErrors(result.error);
    const stepErrors = Object.fromEntries(Object.entries(allErrors).filter(([key]) => fields.includes(key)));
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length > 0) {
      formRef.current?.querySelector<HTMLElement>(`[name="${Object.keys(stepErrors)[0]}"]`)?.focus();
      return;
    }
    if (step === LAST - 1) {
      if (!result.success) {
        // An earlier step became invalid (e.g. deposit vs. price); show it there.
        setErrors(allErrors);
        setStep(Math.min(...Object.keys(allErrors).map(stepOf)));
        return;
      }
      setSummary(result.data);
    }
    setStep(step + 1);
  }

  /**
   * After any change, re-checks the fields that currently show an error, so a message disappears as soon as
   * the field is fixed (also for selects and for pairs like deposit vs. price). Fields without an error are
   * left alone until the next step, so nothing is flagged halfway through typing.
   */
  function recheckErrors() {
    const shown = Object.keys(errors);
    if (shown.length === 0) return;
    const result = parse();
    const current = result.success ? {} : toFieldErrors(result.error);
    setErrors(Object.fromEntries(shown.filter((name) => current[name]).map((name) => [name, current[name]])));
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < LAST) return goNext();
    if (submitting.current) return;
    submitting.current = true;
    // Called manually instead of via the form action prop, so React does not reset the inputs.
    startTransition(() => formAction(new FormData(event.currentTarget)));
  }

  const field = (name: string) => ({
    id: name,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });

  const sameEmails = emails.seller.trim() !== "" && emails.seller.trim().toLowerCase() === emails.buyer.trim().toLowerCase();

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      onChange={() => {
        setDirty(true);
        recheckErrors();
      }}
      noValidate
      className="flex flex-col gap-6 rounded-lg border bg-card p-6">
      <Progress step={step} />

      <div className="flex flex-col gap-1">
        <h2 ref={headingRef} tabIndex={-1} className="text-lg font-semibold outline-none">
          {STEPS[step].title}
        </h2>
        <p className="text-sm text-muted-foreground">
          {STEPS[step].description}
          {step > 0 && step < LAST && " Pole označená * jsou povinná."}
        </p>
      </div>

      {/* All steps stay mounted (only hidden), so going back never loses typed data. */}
      <div hidden={step !== 0}>
        <fieldset>
          <legend className="sr-only">Typ nemovitosti</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {(["flat", "house"] as const).map((type) => (
              <label
                key={type}
                className="flex cursor-pointer flex-col gap-1 rounded-lg border bg-card p-6 transition-colors hover:bg-secondary/60 has-checked:border-primary has-checked:bg-secondary has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
              >
                <input
                  type="radio"
                  name="propertyType"
                  value={type}
                  checked={propertyType === type}
                  onChange={() => setPropertyType(type)}
                  className="sr-only"
                />
                <span className="text-base font-medium">{type === "flat" ? "Byt" : "Rodinný dům"}</span>
                <span className="text-sm text-muted-foreground">
                  {type === "flat"
                    ? "Bytová jednotka v domě, s podílem na společných částech."
                    : "Dům s číslem popisným a pozemky, na kterých stojí."}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div hidden={step !== 1} className="flex flex-col gap-4">
        <Field
          label="Adresa nemovitosti"
          name="address"
          required
          error={errors.address}
          hint="Začněte psát a vyberte adresu z RÚIAN. Pokud ji nenajdete, napište ji celou ručně."
        >
          <AddressAutocomplete
            id="address"
            name="address"
            value={address}
            onChange={setAddress}
            invalid={!!errors.address}
            describedBy={errors.address ? "address-error" : undefined}
            placeholder="např. Vinohradská 1234/56, 120 00 Praha 2"
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          {propertyType === "flat" ? (
            <>
              <Field label="Číslo jednotky" name="unitNumber" required error={errors.unitNumber}>
                <Input {...field("unitNumber")} placeholder="např. 1234/12" />
              </Field>
              <Field label="Podíl na společných částech" name="commonPartsShare" required error={errors.commonPartsShare}>
                <Input {...field("commonPartsShare")} placeholder="např. 6420/125430" />
              </Field>
            </>
          ) : (
            <>
              <Field label="Číslo popisné" name="houseNumber" required error={errors.houseNumber}>
                <Input {...field("houseNumber")} inputMode="numeric" placeholder="např. 321" />
              </Field>
              <Field label="Související pozemky" name="relatedParcels" error={errors.relatedParcels} hint="Parcelní čísla oddělte čárkou, např. 2346, 2347/1.">
                <Input {...field("relatedParcels")} />
              </Field>
            </>
          )}
          <Field label="Parcelní číslo" name="parcelNumber" required error={errors.parcelNumber}>
            <Input {...field("parcelNumber")} placeholder="např. 2345" />
          </Field>
          <Field label="Číslo listu vlastnictví" name="ownershipSheetNumber" required error={errors.ownershipSheetNumber}>
            <Input {...field("ownershipSheetNumber")} inputMode="numeric" placeholder="např. 5678" />
          </Field>
          <Field label="Katastrální území" name="cadastralArea" required error={errors.cadastralArea}>
            <Input {...field("cadastralArea")} placeholder="např. Vinohrady" />
          </Field>
          <Field label="Obec" name="municipality" required error={errors.municipality}>
            <Input {...field("municipality")} placeholder="např. Praha" />
          </Field>
        </div>
        <Field
          label="Vlastnictví"
          name="ownership"
          required
          error={errors.ownership}
          hint="Podle listu vlastnictví. U SJM musí nemovitost prodat oba manželé společně."
        >
          <select {...field("ownership")} defaultValue="" className={selectClass}>
            <option value="" disabled>
              Vyberte typ vlastnictví
            </option>
            {Object.entries(ownershipLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div hidden={step !== 2} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
          <Field label="Kupní cena" name="priceAmount" required error={errors.priceAmount}>
            <AmountInput {...field("priceAmount")} suffix={currencySymbols[currency]} placeholder="např. 8 250 000" />
          </Field>
          <Field label="Měna" name="currency" required error={errors.currency}>
            <select {...field("currency")} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)} className={selectClass}>
              <option value="CZK">CZK (Kč)</option>
              <option value="EUR">EUR (€)</option>
            </select>
          </Field>
        </div>
        <Field
          label="Záloha / rezervační poplatek"
          name="depositAmount"
          error={errors.depositAmount}
          hint={`Nepovinné. Ve stejné měně jako kupní cena (${currency}).`}
        >
          <AmountInput {...field("depositAmount")} suffix={currencySymbols[currency]} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Lhůta pro úhradu" name="paymentDeadline" required error={errors.paymentDeadline} hint="Do kdy má kupující složit kupní cenu do úschovy.">
            <Input {...field("paymentDeadline")} type="date" min={todayInPrague()} />
          </Field>
          <Field label="Způsob úhrady" name="paymentMethod" required error={errors.paymentMethod}>
            <Input {...field("paymentMethod")} defaultValue="Bankovním převodem do advokátní úschovy" />
          </Field>
        </div>
        <Field label="Typ úschovy" name="escrowType" required error={errors.escrowType}>
          <Input {...field("escrowType")} defaultValue="Advokátní úschova" />
        </Field>
      </div>

      <div hidden={step !== 3} className="flex flex-col gap-4">
        {requireLawyer && (
          <Field label="Advokát, kterému případ patří" name="lawyerId" required error={errors.lawyerId}>
            <select {...field("lawyerId")} defaultValue="" className={selectClass}>
              <option value="" disabled>
                Vyberte advokáta
              </option>
              {lawyers.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.email})
                </option>
              ))}
            </select>
          </Field>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="E-mail prodávajícího" name="sellerEmail" required error={errors.sellerEmail}>
            <Input
              {...field("sellerEmail")}
              type="email"
              autoComplete="off"
              value={emails.seller}
              onChange={(e) => setEmails({ ...emails, seller: e.target.value })}
            />
          </Field>
          <Field label="E-mail kupujícího" name="buyerEmail" required error={errors.buyerEmail}>
            <Input
              {...field("buyerEmail")}
              type="email"
              autoComplete="off"
              value={emails.buyer}
              onChange={(e) => setEmails({ ...emails, buyer: e.target.value })}
            />
          </Field>
        </div>
        {sameEmails && <SameEmailWarning />}
      </div>

      {step === LAST && summary && (
        <Summary data={summary} lawyerName={lawyers?.find((l) => l.id === summary.lawyerId)?.name} onEdit={setStep} sameEmails={sameEmails} />
      )}

      {state.status === "failed" && step === LAST && (
        <p role="alert" className="rounded-md bg-card p-3 text-sm text-destructive ring-1 ring-destructive/30">
          Případ se nepodařilo založit. Zkontrolujte připojení k internetu a zkuste to znovu — vyplněné údaje zůstávají.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t pt-6">
        {step > 0 && (
          <Button type="button" variant="outline" onClick={() => setStep(step - 1)} disabled={pending}>
            Zpět
          </Button>
        )}
        <Button type="submit" disabled={pending}>
          {step < LAST ? "Pokračovat" : pending ? "Zakládám…" : "Založit případ a vygenerovat odkazy"}
        </Button>
        <Link
          href="/admin/pripady"
          className={cn(buttonVariants({ variant: "ghost" }), "ml-auto")}
          onClick={(event) => {
            if (!unsaved) return;
            event.preventDefault();
            setConfirmLeave(true);
          }}
        >
          Zrušit
        </Link>
      </div>

      <AlertDialog open={confirmLeave} onOpenChange={setConfirmLeave}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Zahodit rozpracovaný případ?</AlertDialogTitle>
            <AlertDialogDescription>
              Vyplněné údaje se neuloží a případ se nezaloží. Pokud chcete pokračovat později, budete je muset zadat
              znovu.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Pokračovat ve vyplňování</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                setDirty(false);
                router.push("/admin/pripady");
              }}
            >
              Zahodit a odejít
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}

function Progress({ step }: { step: number }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium" aria-live="polite">
        Krok {step + 1} z {STEPS.length} — {STEPS[step].title}
      </p>
      <ol className="grid grid-cols-5 gap-1" aria-hidden>
        {STEPS.map((s, i) => (
          <li key={s.title} className={cn("h-1 rounded-full", i <= step ? "bg-primary" : "bg-muted")} />
        ))}
      </ol>
    </div>
  );
}

function SameEmailWarning() {
  return (
    <p role="status" className="flex items-start gap-2 rounded-md bg-warning p-3 text-sm text-warning-foreground">
      <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      Prodávající i kupující mají stejný e-mail. Pokud je to záměr, můžete pokračovat; jinak e-mail opravte.
    </p>
  );
}

function Summary({
  data,
  lawyerName,
  onEdit,
  sameEmails,
}: {
  data: CaseFormData;
  lawyerName?: string;
  onEdit: (step: number) => void;
  sameEmails: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      <SummarySection title="Nemovitost" onEdit={() => onEdit(1)}>
        <PropertyItems data={data} />
      </SummarySection>
      <SummarySection title="Podmínky" onEdit={() => onEdit(2)}>
        <TermsItems data={data} />
      </SummarySection>
      <SummarySection title="Strany" onEdit={() => onEdit(3)}>
        {lawyerName && <Item label="Advokát">{lawyerName}</Item>}
        <Item label="Prodávající">{data.sellerEmail}</Item>
        <Item label="Kupující">{data.buyerEmail}</Item>
      </SummarySection>
      {sameEmails && <SameEmailWarning />}
    </div>
  );
}

function PropertyItems({ data }: { data: CaseFormData }) {
  return (
    <>
      <Item label="Typ">{propertyTypeLabels[data.propertyType]}</Item>
      <Item label="Adresa">
        {data.address}
        {data.addressCode ? " (ověřeno v RÚIAN)" : " (zadáno ručně, neověřeno)"}
      </Item>
      {data.propertyType === "flat" ? (
        <>
          <Item label="Číslo jednotky">{data.unitNumber}</Item>
          <Item label="Podíl na spol. částech">{data.commonPartsShare}</Item>
        </>
      ) : (
        <>
          <Item label="Číslo popisné">{data.houseNumber}</Item>
          {data.relatedParcels && <Item label="Související pozemky">{data.relatedParcels}</Item>}
        </>
      )}
      <Item label="Parcelní číslo">{data.parcelNumber}</Item>
      <Item label="List vlastnictví">{data.ownershipSheetNumber}</Item>
      <Item label="Katastrální území">{data.cadastralArea}</Item>
      <Item label="Obec">{data.municipality}</Item>
      <Item label="Vlastnictví">{ownershipLabels[data.ownership]}</Item>
    </>
  );
}

function TermsItems({ data }: { data: CaseFormData }) {
  return (
    <>
      <Item label="Kupní cena">{formatMoney(data.priceAmount, data.currency)}</Item>
      <Item label="Záloha">{data.depositAmount !== undefined ? formatMoney(data.depositAmount, data.currency) : "—"}</Item>
      <Item label="Lhůta pro úhradu">{formatIsoDate(data.paymentDeadline)}</Item>
      <Item label="Způsob úhrady">{data.paymentMethod}</Item>
      <Item label="Typ úschovy">{data.escrowType}</Item>
    </>
  );
}

function SummarySection({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border p-4">
      <div className="mb-2 flex items-center justify-between gap-4">
        <h3 className="font-medium">{title}</h3>
        <Button type="button" variant="ghost" size="sm" onClick={onEdit}>
          Upravit
        </Button>
      </div>
      <dl className="grid grid-cols-1 gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[12rem_1fr]">{children}</dl>
    </section>
  );
}

function CreatedCase({
  caseId,
  links,
  data,
  lawyerName,
}: {
  caseId: string;
  links: IssuedLink[];
  data: CaseFormData;
  lawyerName?: string;
}) {
  return (
    <div className="flex flex-col gap-6 rounded-lg border bg-card p-6">
      <div role="status" className="flex items-center gap-2 rounded-lg bg-success p-4 text-success-foreground">
        <CircleCheck aria-hidden className="size-5 shrink-0" />
        <p className="font-medium">Případ je založený a odkazy pro strany jsou připravené.</p>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Odkazy pro strany</h2>
        <p className="text-sm text-muted-foreground">
          Odkazy pošlete stranám sami, například e-mailem — aplikace pozvánky zatím neposílá. Každý odkaz platí 14 dní
          (do {formatDateTime(links[0].expiresAt)}). Z bezpečnostních důvodů se zobrazují jen teď; když se ztratí,
          vygenerujete v detailu případu nový.
        </p>
        {links.map((link) => (
          <div key={link.side} className="flex flex-col gap-2">
            <Label htmlFor={`link-${link.side}`}>Odkaz pro {partySideGenitive[link.side]}</Label>
            <CopyLink id={`link-${link.side}`} path={link.path} label={`Odkaz pro ${partySideGenitive[link.side]}`} />
            <p className="text-xs text-muted-foreground">
              Pošlete na {link.side === "seller" ? data.sellerEmail : data.buyerEmail}.
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-lg border p-4">
        <h2 className="mb-3 font-medium">Rekapitulace případu</h2>
        <dl className="grid grid-cols-1 gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[12rem_1fr]">
          {lawyerName && <Item label="Advokát">{lawyerName}</Item>}
          <PropertyItems data={data} />
          <TermsItems data={data} />
        </dl>
      </section>

      <div>
        <Link href={`/admin/pripady/${caseId}`} className={buttonVariants({ variant: "outline" })}>
          Přejít na detail případu
        </Link>
      </div>
    </div>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="mb-2 sm:mb-0">{children}</dd>
    </>
  );
}

function Field({
  label,
  name,
  required,
  error,
  hint,
  children,
}: {
  label: string;
  name: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name}>
        {label}
        {required && (
          <>
            <span aria-hidden className="text-destructive">
              *
            </span>
            <span className="sr-only">(povinné)</span>
          </>
        )}
      </Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && (
        <p id={`${name}-error`} className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
