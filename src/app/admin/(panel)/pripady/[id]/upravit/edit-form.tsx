"use client";

import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { AddressInputValue } from "@/components/address-autocomplete";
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
import type { Currency, PartySide, Property, PropertyType, Terms } from "@/db/schema";
import { partySideLabels, propertyTypeLabels } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { caseEditSchema, formDataToObject, toFieldErrors, type FieldErrors } from "@/lib/validation/case";
import { updateCase } from "../../actions";
import { PropertyFields, TermsFields } from "../../case-fields";

type Notice = { tone: "info" | "error"; text: string } | null;

/** "Prodávající už odeslal" / "Prodávající i kupující už odeslali" */
function submittedSentence(sides: PartySide[]) {
  if (sides.length > 1) return "Prodávající i kupující už odeslali údaje a potvrdili tím";
  return `${partySideLabels[sides[0]]} už odeslal údaje a potvrdil tím`;
}

export function EditCaseForm({
  caseId,
  propertyType,
  property,
  terms,
  emails,
  submitted: initialSubmitted,
  discrepancies,
}: {
  caseId: string;
  propertyType: PropertyType;
  property: Property;
  terms: Terms;
  emails: Partial<Record<PartySide, string>>;
  submitted: PartySide[];
  discrepancies: { side: PartySide; note: string }[];
}) {
  const schema = caseEditSchema();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [currency, setCurrency] = useState<Currency>(terms.price.currency);
  const [address, setAddress] = useState<AddressInputValue>({
    text: property.address.text,
    code: property.address.ruianCode,
    verifiedAt: property.address.verifiedAt,
  });
  // The server may report a party that submitted after this page was loaded.
  const [submitted, setSubmitted] = useState(initialSubmitted);
  const [confirmSave, setConfirmSave] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [pending, startTransition] = useTransition();
  const saving = useRef(false);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function validate() {
    const result = schema.safeParse(formDataToObject(new FormData(formRef.current!)));
    const found = result.success ? {} : toFieldErrors(result.error);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
    return result.success;
  }

  /** Same as in the wizard: a shown error disappears as soon as its field is fixed. */
  function recheckErrors() {
    const shown = Object.keys(errors);
    if (shown.length === 0) return;
    const result = schema.safeParse(formDataToObject(new FormData(formRef.current!)));
    const current = result.success ? {} : toFieldErrors(result.error);
    setErrors(Object.fromEntries(shown.filter((name) => current[name]).map((name) => [name, current[name]])));
  }

  function save(confirmed: boolean) {
    // A double click must not send twice; the ref blocks it before the button re-renders disabled.
    if (saving.current) return;
    saving.current = true;
    const formData = new FormData(formRef.current!);
    if (confirmed) formData.set("confirmed", "yes");
    setNotice(null);
    startTransition(async () => {
      try {
        const result = await updateCase(caseId, formData);
        switch (result.status) {
          case "saved":
            setDirty(false);
            router.push(`/admin/pripady/${caseId}?upraveno=1`);
            return;
          case "error":
            setErrors(result.errors);
            return;
          case "confirm":
            setSubmitted(result.submitted);
            setConfirmSave(true);
            return;
          case "unchanged":
            setNotice({ tone: "info", text: "Nic jste nezměnili, není co uložit." });
            return;
          case "failed":
            setNotice({ tone: "error", text: result.message });
            return;
        }
      } catch {
        setNotice({
          tone: "error",
          text: "Změny se nepodařilo uložit. Zkontrolujte připojení k internetu a zkuste to znovu — úpravy ve formuláři zůstávají.",
        });
      } finally {
        saving.current = false;
      }
    });
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validate()) return;
    if (submitted.length > 0) return setConfirmSave(true);
    save(false);
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      onChange={() => {
        setDirty(true);
        recheckErrors();
      }}
      noValidate
      className="flex flex-col gap-6 rounded-lg border bg-card p-6"
    >
      <input type="hidden" name="propertyType" value={propertyType} />

      {submitted.length > 0 && (
        <div role="note" className="flex items-start gap-2 rounded-md bg-warning p-3 text-sm text-warning-foreground">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          <div className="flex min-w-0 flex-col gap-1">
            <p className="font-medium">{submittedSentence(submitted)} původní údaje případu.</p>
            {discrepancies.map((d) => (
              <p key={d.side} className="break-words">
                {partySideLabels[d.side]} nahlásil nesrovnalost: „{d.note}“
              </p>
            ))}
            <p>
              Uložení budete muset potvrdit. Strana změnu sama neuvidí: informujte ji, a pokud má nové údaje potvrdit,
              vygenerujte jí v detailu případu nový odkaz.
            </p>
          </div>
        </div>
      )}

      <section aria-labelledby="edit-property" className="flex flex-col gap-4">
        <h2 id="edit-property" className="text-lg font-semibold">
          Nemovitost
        </h2>
        <PropertyFields
          propertyType={propertyType}
          address={address}
          onAddressChange={setAddress}
          errors={errors}
          initial={property}
        />
      </section>

      <section aria-labelledby="edit-terms" className="flex flex-col gap-4 border-t pt-6">
        <h2 id="edit-terms" className="text-lg font-semibold">
          Podmínky
        </h2>
        <TermsFields currency={currency} onCurrencyChange={setCurrency} errors={errors} initial={terms} />
      </section>

      <section aria-labelledby="edit-fixed" className="flex flex-col gap-2 border-t pt-6">
        <h2 id="edit-fixed" className="text-sm font-semibold">
          Beze změny
        </h2>
        <dl className="grid grid-cols-[7rem_1fr] gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[8rem_1fr]">
          <dt className="text-muted-foreground">Typ nemovitosti</dt>
          <dd>{propertyTypeLabels[propertyType]}</dd>
          {(["seller", "buyer"] as const).map((side) => (
            <div key={side} className="contents">
              <dt className="text-muted-foreground">{partySideLabels[side]}</dt>
              <dd className="min-w-0 break-words">{emails[side] ?? "—"}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-muted-foreground">Typ nemovitosti a e-maily stran se u založeného případu nemění.</p>
      </section>

      {notice && (
        <p
          role={notice.tone === "error" ? "alert" : "status"}
          className={cn(
            "rounded-md p-3 text-sm",
            notice.tone === "error" ? "bg-card text-destructive ring-1 ring-destructive/30" : "bg-secondary",
          )}
        >
          {notice.text}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t pt-6">
        <Button type="submit" disabled={pending}>
          {pending ? "Ukládám…" : "Uložit změny"}
        </Button>
        <Link
          href={`/admin/pripady/${caseId}`}
          className={cn(buttonVariants({ variant: "ghost" }), "ml-auto")}
          onClick={(event) => {
            if (!dirty) return;
            event.preventDefault();
            setConfirmLeave(true);
          }}
        >
          Zrušit
        </Link>
      </div>

      <AlertDialog open={confirmSave} onOpenChange={setConfirmSave}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Uložit změny po odeslání údajů?</AlertDialogTitle>
            <AlertDialogDescription>
              {submittedSentence(submitted)} původní údaje. Uložením je změníte; změna se zapíše do historie případu.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Zpět k úpravám</AlertDialogCancel>
            <AlertDialogAction onClick={() => save(true)}>Uložit změny</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmLeave} onOpenChange={setConfirmLeave}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Zahodit neuložené změny?</AlertDialogTitle>
            <AlertDialogDescription>Úpravy se neuloží a případ zůstane beze změny.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Pokračovat v úpravách</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                setDirty(false);
                router.push(`/admin/pripady/${caseId}`);
              }}
            >
              Zahodit změny
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}
