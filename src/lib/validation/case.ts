// Shared by the new-case form (client) and the createCase Server Action (server).
// The schema works on flat form fields; toCaseRecord() maps them to the database shape.
import { z } from "zod";
import type { Ownership, Property, Terms } from "@/db/schema";

const text = (message: string) => z.string({ error: message }).trim().min(1, message);

const email = (message: string) =>
  z
    .string({ error: message })
    .trim()
    .toLowerCase()
    .min(1, message)
    .pipe(z.email("Zadejte e-mail ve tvaru jmeno@domena.cz."));

/** Accepts "7 500 000" or "7500000,50". Empty input becomes NaN and fails the number check. */
const toNumber = (value: string) => Number(value.replace(/\s/g, "").replace(",", "."));

const priceAmount = z
  .string({ error: "Zadejte kupní cenu." })
  .trim()
  .min(1, "Zadejte kupní cenu.")
  .transform(toNumber)
  .pipe(
    z
      .number({ error: "Kupní cena musí být číslo, např. 7 500 000." })
      .positive("Kupní cena musí být kladné číslo."),
  );

const depositAmount = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? toNumber(value) : undefined))
  .pipe(
    z
      .number({ error: "Záloha musí být číslo, např. 200 000." })
      .positive("Záloha musí být kladné číslo, nebo pole nechte prázdné.")
      .optional(),
  );

/** Today's date in Prague as YYYY-MM-DD, the same on client and server. */
export function todayInPrague(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Prague" }).format(new Date());
}

const paymentDeadline = z
  .string({ error: "Zadejte lhůtu pro úhradu." })
  .trim()
  .min(1, "Zadejte lhůtu pro úhradu.")
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Zadejte lhůtu jako datum, např. 31. 1. 2027.")
  .refine((value) => !Number.isNaN(Date.parse(value)), "Zadejte platné datum.")
  .refine((value) => value >= todayInPrague(), "Lhůta pro úhradu nemůže být v minulosti.");

// Literal list here instead of importing from the database schema, so the client bundle stays small.
const ownershipValues = ["sole", "community_property", "co_ownership"] as const satisfies readonly Ownership[];

const common = {
  address: text("Zadejte adresu nemovitosti."),
  // RÚIAN selection (empty when typed manually); re-checked on the server before saving.
  addressCode: z.string().trim().optional(),
  addressVerifiedAt: z.string().trim().optional(),
  parcelNumber: text("Zadejte parcelní číslo.").regex(
    /^\d+(\/\d+)?$/,
    "Parcelní číslo zadejte jako číslo, případně s lomítkem, např. 2345 nebo 2345/12.",
  ),
  cadastralArea: text("Zadejte katastrální území."),
  municipality: text("Zadejte obec."),
  ownershipSheetNumber: text("Zadejte číslo listu vlastnictví.").regex(
    /^\d+$/,
    "Číslo listu vlastnictví obsahuje jen číslice.",
  ),
  ownership: z.enum(ownershipValues, { error: "Vyberte typ vlastnictví podle listu vlastnictví." }),
  priceAmount,
  currency: z.enum(["CZK", "EUR"], { error: "Vyberte měnu CZK nebo EUR." }),
  depositAmount,
  paymentMethod: text("Zadejte způsob úhrady."),
  paymentDeadline,
  escrowType: text("Zadejte typ úschovy."),
  sellerEmail: email("Zadejte e-mail prodávajícího."),
  buyerEmail: email("Zadejte e-mail kupujícího."),
};

const flatFields = {
  propertyType: z.literal("flat"),
  ...common,
  unitNumber: text("Zadejte číslo jednotky.").regex(
    /^\d+\/\d+$/,
    "Číslo jednotky zadejte ve tvaru číslo popisné/číslo jednotky, např. 1234/12.",
  ),
  commonPartsShare: text("Zadejte spoluvlastnický podíl na společných částech.").regex(
    /^\d+\/\d+$/,
    "Podíl zadejte jako zlomek, např. 6420/125430.",
  ),
};

const houseFields = {
  propertyType: z.literal("house"),
  ...common,
  houseNumber: text("Zadejte číslo popisné.").regex(/^\d+$/, "Číslo popisné obsahuje jen číslice."),
  relatedParcels: z.string().trim().optional(),
};

/**
 * @param requireLawyer true for Escro admin, who must assign the case to a lawyer.
 */
export function caseFormSchema({ requireLawyer }: { requireLawyer: boolean }) {
  const lawyerId = requireLawyer
    ? text("Vyberte advokáta, kterému případ patří.")
    : z.string().optional();

  return z
    .discriminatedUnion(
      "propertyType",
      [z.object({ ...flatFields, lawyerId }), z.object({ ...houseFields, lawyerId })],
      { error: "Vyberte typ nemovitosti." },
    )
    .refine((data) => data.depositAmount === undefined || data.depositAmount < data.priceAmount, {
      path: ["depositAmount"],
      message: "Záloha musí být nižší než kupní cena.",
      // Run as soon as both amounts are valid, even while other wizard steps still have errors.
      when: (payload) =>
        payload.issues.every((issue) => !["priceAmount", "depositAmount"].includes(String(issue.path?.[0]))),
    });
}

export type CaseFormData = z.infer<ReturnType<typeof caseFormSchema>>;
export type FieldErrors = Partial<Record<string, string>>;

export function formDataToObject(formData: FormData): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") result[key] = value;
  }
  return result;
}

/** First error message per field, keyed by form field name. */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    errors[key] ??= issue.message;
  }
  return errors;
}

export function toCaseRecord(data: CaseFormData): { property: Property; terms: Terms } {
  const base = {
    // A RÚIAN code is only a claim from the browser; createCase re-checks it (verifyAddress) before saving.
    address: {
      text: data.address,
      ruianCode: data.addressCode && /^\d+$/.test(data.addressCode) ? data.addressCode : null,
      verified: false,
      verifiedAt: data.addressVerifiedAt || null,
    },
    parcelNumber: data.parcelNumber,
    cadastralArea: data.cadastralArea,
    municipality: data.municipality,
    ownershipSheetNumber: data.ownershipSheetNumber,
    ownership: data.ownership,
  };
  const property: Property =
    data.propertyType === "flat"
      ? { ...base, unitNumber: data.unitNumber, commonPartsShare: data.commonPartsShare }
      : {
          ...base,
          houseNumber: data.houseNumber,
          relatedParcels: data.relatedParcels
            ? data.relatedParcels.split(",").map((p) => p.trim()).filter(Boolean)
            : [],
        };

  return {
    property,
    terms: {
      price: { amount: data.priceAmount, currency: data.currency },
      deposit: data.depositAmount !== undefined ? { amount: data.depositAmount } : null,
      paymentMethod: data.paymentMethod,
      paymentDeadline: data.paymentDeadline,
      escrowType: data.escrowType,
    },
  };
}
