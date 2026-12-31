"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { CopyLink } from "@/components/copy-link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PropertyType } from "@/db/schema";
import { formatDateTime, partySideLabels } from "@/lib/labels";
import { caseFormSchema, formDataToObject, toFieldErrors, type FieldErrors } from "@/lib/validation/case";
import { createCase, type CreateCaseState } from "../actions";

type Lawyer = { id: string; name: string; email: string };

const selectClass =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive";

export function CaseForm({ lawyers }: { lawyers: Lawyer[] | null }) {
  const requireLawyer = lawyers !== null;
  const [state, formAction, pending] = useActionState<CreateCaseState, FormData>(createCase, { status: "idle" });
  const [propertyType, setPropertyType] = useState<PropertyType>("flat");
  const [clientErrors, setClientErrors] = useState<FieldErrors | null>(null);

  if (state.status === "created") {
    return <CreatedCase caseId={state.caseId} links={state.links} />;
  }

  const errors = clientErrors ?? (state.status === "error" ? state.errors : {});

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const result = caseFormSchema({ requireLawyer }).safeParse(formDataToObject(formData));
    if (!result.success) {
      setClientErrors(toFieldErrors(result.error));
      return;
    }
    setClientErrors(null);
    // Called manually instead of via the form action prop, so React does not reset the inputs.
    startTransition(() => formAction(formData));
  }

  const field = (name: string) => ({
    id: name,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-8">
      {Object.keys(errors).length > 0 && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          Formulář obsahuje chyby. Opravte prosím zvýrazněná pole.
        </p>
      )}

      {requireLawyer && (
        <Section title="Advokát">
          <Field label="Advokát, kterému případ patří" error={errors.lawyerId} name="lawyerId">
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
        </Section>
      )}

      <Section title="Nemovitost" description="Údaje opište z listu vlastnictví, strany je ve formuláři jen potvrdí.">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">Typ nemovitosti</legend>
          <div className="flex gap-6">
            {(["flat", "house"] as const).map((type) => (
              <label key={type} className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="propertyType"
                  value={type}
                  checked={propertyType === type}
                  onChange={() => setPropertyType(type)}
                />
                {type === "flat" ? "Byt (jednotka)" : "Rodinný dům"}
              </label>
            ))}
          </div>
        </fieldset>

        <Field
          label="Adresa nemovitosti"
          name="address"
          error={errors.address}
          hint="Zatím se zadává ručně, ověření přes RÚIAN přibude později."
        >
          <Input {...field("address")} placeholder="Vinohradská 1234/56, 120 00 Praha 2" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Parcelní číslo" name="parcelNumber" error={errors.parcelNumber}>
            <Input {...field("parcelNumber")} placeholder="2345" />
          </Field>
          <Field label="Číslo listu vlastnictví" name="ownershipSheetNumber" error={errors.ownershipSheetNumber}>
            <Input {...field("ownershipSheetNumber")} inputMode="numeric" placeholder="5678" />
          </Field>
          <Field label="Katastrální území" name="cadastralArea" error={errors.cadastralArea}>
            <Input {...field("cadastralArea")} placeholder="Vinohrady" />
          </Field>
          <Field label="Obec" name="municipality" error={errors.municipality}>
            <Input {...field("municipality")} placeholder="Praha" />
          </Field>
          {propertyType === "flat" ? (
            <>
              <Field label="Číslo jednotky" name="unitNumber" error={errors.unitNumber}>
                <Input {...field("unitNumber")} placeholder="1234/12" />
              </Field>
              <Field
                label="Podíl na společných částech"
                name="commonPartsShare"
                error={errors.commonPartsShare}
              >
                <Input {...field("commonPartsShare")} placeholder="6420/125430" />
              </Field>
            </>
          ) : (
            <>
              <Field label="Číslo popisné" name="houseNumber" error={errors.houseNumber}>
                <Input {...field("houseNumber")} inputMode="numeric" placeholder="123" />
              </Field>
              <Field
                label="Související pozemky (nepovinné)"
                name="relatedParcels"
                error={errors.relatedParcels}
                hint="Parcelní čísla oddělte čárkou, např. 2346, 2347/1."
              >
                <Input {...field("relatedParcels")} />
              </Field>
            </>
          )}
        </div>
      </Section>

      <Section title="Dohodnuté podmínky">
        <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
          <Field label="Kupní cena" name="priceAmount" error={errors.priceAmount}>
            <Input {...field("priceAmount")} inputMode="decimal" placeholder="7 500 000" />
          </Field>
          <Field label="Měna" name="currency" error={errors.currency}>
            <select {...field("currency")} defaultValue="CZK" className={selectClass}>
              <option value="CZK">CZK</option>
              <option value="EUR">EUR</option>
            </select>
          </Field>
        </div>
        <Field
          label="Záloha / rezervační poplatek (nepovinné)"
          name="depositAmount"
          error={errors.depositAmount}
          hint="Ve stejné měně jako kupní cena."
        >
          <Input {...field("depositAmount")} inputMode="decimal" placeholder="200 000" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Způsob úhrady" name="paymentMethod" error={errors.paymentMethod}>
            <Input {...field("paymentMethod")} defaultValue="Bankovním převodem do advokátní úschovy" />
          </Field>
          <Field label="Lhůta úhrady" name="paymentDeadline" error={errors.paymentDeadline}>
            <Input {...field("paymentDeadline")} placeholder="Do 10 dnů od podpisu kupní smlouvy" />
          </Field>
        </div>
        <Field label="Typ úschovy" name="escrowType" error={errors.escrowType}>
          <Input {...field("escrowType")} defaultValue="Advokátní úschova" />
        </Field>
      </Section>

      <Section title="Smluvní strany" description="Na tyto e-maily pošlete odkazy k vyplnění údajů.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="E-mail prodávajícího" name="sellerEmail" error={errors.sellerEmail}>
            <Input {...field("sellerEmail")} type="email" autoComplete="off" />
          </Field>
          <Field label="E-mail kupujícího" name="buyerEmail" error={errors.buyerEmail}>
            <Input {...field("buyerEmail")} type="email" autoComplete="off" />
          </Field>
        </div>
      </Section>

      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Zakládám…" : "Založit případ a vygenerovat odkazy"}
        </Button>
        <Link href="/admin/pripady" className={buttonVariants({ variant: "ghost" })}>
          Zrušit
        </Link>
      </div>
    </form>
  );
}

function CreatedCase({ caseId, links }: { caseId: string; links: { side: "seller" | "buyer"; path: string; expiresAt: Date }[] }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-lg border bg-muted/40 p-4">
        <p className="font-medium">Případ je založený.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Odkazy zkopírujte a pošlete stranám. Zobrazují se jen teď; když se ztratí, vygenerujte v detailu
          případu nový.
        </p>
      </div>
      {links.map((link) => (
        <div key={link.side} className="flex flex-col gap-2">
          <Label>Odkaz pro: {partySideLabels[link.side].toLowerCase()}</Label>
          <CopyLink path={link.path} label={`Odkaz pro ${partySideLabels[link.side].toLowerCase()}`} />
          <p className="text-xs text-muted-foreground">Platí do {formatDateTime(link.expiresAt)}.</p>
        </div>
      ))}
      <div>
        <Link href={`/admin/pripady/${caseId}`} className={buttonVariants()}>
          Přejít na případ
        </Link>
      </div>
    </div>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  name,
  error,
  hint,
  children,
}: {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name}>{label}</Label>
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
