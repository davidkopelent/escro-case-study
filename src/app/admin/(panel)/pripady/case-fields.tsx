// Property and terms fields shared by the new-case wizard and the case edit form, so both enter the same data
// with the same hints. Validation is the shared schema in lib/validation/case.ts.
import { AddressAutocomplete, type AddressInputValue } from "@/components/address-autocomplete";
import { AmountInput } from "@/components/amount-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Currency, Property, PropertyType, Terms } from "@/db/schema";
import { currencySymbols, ownershipLabels } from "@/lib/labels";
import { todayInPrague, type FieldErrors } from "@/lib/validation/case";

export const selectClass =
  "h-11 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive";

export function fieldProps(name: string, errors: FieldErrors) {
  return {
    id: name,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  };
}

export function PropertyFields({
  propertyType,
  address,
  onAddressChange,
  errors,
  initial,
}: {
  propertyType: PropertyType;
  address: AddressInputValue;
  onAddressChange: (value: AddressInputValue) => void;
  errors: FieldErrors;
  /** Saved values when editing a case; empty in the wizard. */
  initial?: Property;
}) {
  const field = (name: string) => fieldProps(name, errors);
  return (
    <>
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
          onChange={onAddressChange}
          invalid={!!errors.address}
          describedBy={errors.address ? "address-error" : undefined}
          placeholder="např. Vinohradská 1234/56, 120 00 Praha 2"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        {propertyType === "flat" ? (
          <>
            <Field label="Číslo jednotky" name="unitNumber" required error={errors.unitNumber}>
              <Input {...field("unitNumber")} defaultValue={initial?.unitNumber} placeholder="např. 1234/12" />
            </Field>
            <Field label="Podíl na společných částech" name="commonPartsShare" required error={errors.commonPartsShare}>
              <Input
                {...field("commonPartsShare")}
                defaultValue={initial?.commonPartsShare}
                placeholder="např. 6420/125430"
              />
            </Field>
          </>
        ) : (
          <>
            <Field label="Číslo popisné" name="houseNumber" required error={errors.houseNumber}>
              <Input
                {...field("houseNumber")}
                defaultValue={initial?.houseNumber}
                inputMode="numeric"
                placeholder="např. 321"
              />
            </Field>
            <Field
              label="Související pozemky"
              name="relatedParcels"
              error={errors.relatedParcels}
              hint="Parcelní čísla oddělte čárkou, např. 2346, 2347/1."
            >
              <Input {...field("relatedParcels")} defaultValue={initial?.relatedParcels?.join(", ")} />
            </Field>
          </>
        )}
        <Field label="Parcelní číslo" name="parcelNumber" required error={errors.parcelNumber}>
          <Input {...field("parcelNumber")} defaultValue={initial?.parcelNumber} placeholder="např. 2345" />
        </Field>
        <Field label="Číslo listu vlastnictví" name="ownershipSheetNumber" required error={errors.ownershipSheetNumber}>
          <Input
            {...field("ownershipSheetNumber")}
            defaultValue={initial?.ownershipSheetNumber}
            inputMode="numeric"
            placeholder="např. 5678"
          />
        </Field>
        <Field label="Katastrální území" name="cadastralArea" required error={errors.cadastralArea}>
          <Input {...field("cadastralArea")} defaultValue={initial?.cadastralArea} placeholder="např. Vinohrady" />
        </Field>
        <Field label="Obec" name="municipality" required error={errors.municipality}>
          <Input {...field("municipality")} defaultValue={initial?.municipality} placeholder="např. Praha" />
        </Field>
      </div>
      <Field
        label="Vlastnictví"
        name="ownership"
        required
        error={errors.ownership}
        hint="Podle listu vlastnictví. U SJM musí nemovitost prodat oba manželé společně."
      >
        <select {...field("ownership")} defaultValue={initial?.ownership ?? ""} className={selectClass}>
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
    </>
  );
}

export function TermsFields({
  currency,
  onCurrencyChange,
  errors,
  initial,
}: {
  currency: Currency;
  onCurrencyChange: (currency: Currency) => void;
  errors: FieldErrors;
  /** Saved values when editing a case; the wizard starts with the usual payment method and escrow type. */
  initial?: Terms;
}) {
  const field = (name: string) => fieldProps(name, errors);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <Field label="Kupní cena" name="priceAmount" required error={errors.priceAmount}>
          <AmountInput
            {...field("priceAmount")}
            defaultAmount={initial?.price.amount}
            suffix={currencySymbols[currency]}
            placeholder="např. 8 250 000"
          />
        </Field>
        <Field label="Měna" name="currency" required error={errors.currency}>
          <select
            {...field("currency")}
            value={currency}
            onChange={(e) => onCurrencyChange(e.target.value as Currency)}
            className={selectClass}
          >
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
        <AmountInput
          {...field("depositAmount")}
          defaultAmount={initial?.deposit?.amount}
          suffix={currencySymbols[currency]}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Lhůta pro úhradu"
          name="paymentDeadline"
          required
          error={errors.paymentDeadline}
          hint="Do kdy má kupující složit kupní cenu do úschovy."
        >
          <Input
            {...field("paymentDeadline")}
            type="date"
            min={todayInPrague()}
            defaultValue={initial?.paymentDeadline}
          />
        </Field>
        <Field label="Způsob úhrady" name="paymentMethod" required error={errors.paymentMethod}>
          <Input
            {...field("paymentMethod")}
            defaultValue={initial?.paymentMethod ?? "Bankovním převodem do advokátní úschovy"}
          />
        </Field>
      </div>
      <Field label="Typ úschovy" name="escrowType" required error={errors.escrowType}>
        <Input {...field("escrowType")} defaultValue={initial?.escrowType ?? "Advokátní úschova"} />
      </Field>
    </>
  );
}

export function Field({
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
