// Party form validation, shared by the client form and the server actions (the server always validates again).
// The form works on flat string fields; which fields are required depends on the person type, the SJM
// answer and the party side, so the form is validated field by field against the active field list.
import { z } from "zod";
import type { Address, PartySide } from "@/db/schema";
import { todayInPrague } from "./case";

export type FormValues = Partial<Record<string, string>>;
export type FieldErrors = Partial<Record<string, string>>;

// ---------------------------------------------------------------------------------------------------------
// Checksums

/** IČO: 8 digits, the last one is a mod 11 check digit over weights 8..2. */
export function isValidIco(ico: string): boolean {
  if (!/^\d{8}$/.test(ico)) return false;
  const digits = ico.split("").map(Number);
  const sum = digits.slice(0, 7).reduce((acc, d, i) => acc + d * (8 - i), 0);
  const check = (11 - (sum % 11)) % 10;
  return check === digits[7];
}

/** Czech account number part (prefix or number) passes mod 11 with the weights used by Czech banks. */
function mod11(part: string): boolean {
  const weights = [6, 3, 7, 9, 10, 5, 8, 4, 2, 1];
  const padded = part.padStart(10, "0");
  const sum = padded.split("").reduce((acc, d, i) => acc + Number(d) * weights[i], 0);
  return sum % 11 === 0;
}

// The standard allows a 2-digit base number, but such short numbers are practically never real accounts and
// short typos often pass mod 11 (e.g. 123/0800); the form requires at least 6 digits. See docs/04-decisions.md.
const czechAccountPattern = /^(?:(\d{1,6})-)?(\d{6,10})\/(\d{4})$/;

export function isValidCzechAccount(value: string): boolean {
  const match = czechAccountPattern.exec(value);
  if (!match) return false;
  const [, prefix, number] = match;
  if (prefix && !mod11(prefix)) return false;
  // The base number must contain at least two non-zero digits (ČNB vyhláška č. 169/2011 Sb.).
  return (number.match(/[1-9]/g) ?? []).length >= 2 && mod11(number);
}

export function isValidIban(value: string): boolean {
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(value)) return false;
  const rearranged = value.slice(4) + value.slice(0, 4);
  const numeric = rearranged.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  // Piecewise mod 97, the number is too long for a float.
  let remainder = 0;
  for (const digit of numeric) remainder = (remainder * 10 + Number(digit)) % 97;
  if (remainder !== 1) return false;
  // Czech and Slovak IBANs carry a domestic account (bank code, prefix, number): check its mod 11 too.
  if (value.startsWith("CZ") || value.startsWith("SK")) {
    if (value.length !== 24) return false;
    const [bank, prefix, number] = [value.slice(4, 8), value.slice(8, 14), value.slice(14)];
    return isValidCzechAccount(`${prefix}-${number}/${bank}`);
  }
  return true;
}

// ---------------------------------------------------------------------------------------------------------
// Field schemas (string in, normalized value out)

const required = (message: string) =>
  z.string({ error: message }).trim().min(1, message).max(200, "Text je příliš dlouhý.");

const longText = (message: string) =>
  z
    .string({ error: message })
    .trim()
    .min(1, message)
    .max(2000, "Text je příliš dlouhý, zkraťte ho prosím na 2000 znaků.");

const email = required("Vyplňte e-mail.").toLowerCase().pipe(z.email("Zadejte e-mail ve tvaru jmeno@domena.cz."));

const phone = required("Vyplňte telefon.")
  .transform((value) => value.replace(/[\s\-()]/g, ""))
  .pipe(
    z
      .string()
      .regex(/^(\+\d{9,15}|\d{9})$/, "Zadejte telefon s 9 číslicemi, případně s předvolbou, např. +420 777 123 456."),
  );

const isoDate = (message: string) =>
  required(message)
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Zadejte datum, např. 31. 12. 1980.")
    .refine((value) => {
      const [y, m, d] = value.split("-").map(Number);
      const date = new Date(Date.UTC(y, m - 1, d));
      return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
    }, "Zadejte platné datum.");

/** The date 18 years before today in Prague, as YYYY-MM-DD. */
function adultCutoff(): string {
  const [y, m, d] = todayInPrague().split("-");
  return `${Number(y) - 18}-${m}-${d}`;
}

const birthDate = isoDate("Vyplňte datum narození.")
  .refine((value) => value >= "1900-01-01", "Zkontrolujte rok narození.")
  .refine((value) => value <= todayInPrague(), "Datum narození nemůže být v budoucnosti.")
  .refine((value) => value <= adultCutoff(), "Údaje může vyplnit jen plnoletá osoba (18 let a více).");

// The spouse is checked only for a real date in the past: marriage gives full legal capacity even under 18.
const spouseBirthDate = isoDate("Vyplňte datum narození manžela nebo manželky.")
  .refine((value) => value >= "1900-01-01", "Zkontrolujte rok narození.")
  .refine((value) => value <= todayInPrague(), "Datum narození nemůže být v budoucnosti.");

const futureDate = (message: string) =>
  isoDate(message).refine((value) => value >= todayInPrague(), "Datum nemůže být v minulosti.");

const ico = required("Vyplňte IČO.")
  .transform((value) => value.replace(/\s/g, ""))
  .pipe(
    z
      .string()
      .regex(/^\d{8}$/, "IČO musí mít 8 číslic.")
      .refine(isValidIco, "IČO není platné. Zkontrolujte, prosím, zda je opsané správně."),
  );

const ACCOUNT_ERROR =
  "Číslo účtu není platné. Zadejte ho ve tvaru 2000145399/0800 (případně s předčíslím 19-2000145399/0800) nebo jako IBAN a zkontrolujte, zda je opsané správně.";

/** Czech account or IBAN; any invalid value (format or checksum) gets the same message. */
const bankAccount = required("Vyplňte číslo účtu.")
  .transform((value) => value.replace(/\s/g, "").toUpperCase())
  .pipe(
    z
      .string()
      .refine((value) => (/^[A-Z]{2}/.test(value) ? isValidIban(value) : isValidCzechAccount(value)), ACCOUNT_ERROR),
  );

const address = (message: string) => required(message).min(5, "Zadejte celou adresu včetně PSČ a obce.");

const choice = <T extends readonly [string, ...string[]]>(values: T, message: string) =>
  z.enum(values, { error: message });

const yesNo = (message: string) => choice(["yes", "no"], message);

/** An optional field: empty is fine, a filled value must pass the schema. */
const optional = (schema: z.ZodType<string>) =>
  z.string().transform((value, ctx) => {
    if (value.trim() === "") return "";
    const result = schema.safeParse(value);
    if (result.success) return result.data;
    ctx.addIssue({ code: "custom", message: result.error.issues[0]?.message ?? "Zkontrolujte zadanou hodnotu." });
    return z.NEVER;
  });

// Literal list here instead of importing from the database schema, so the client bundle stays small.
export const financingValues = ["own", "mortgage", "combination"] as const;
export type Financing = (typeof financingValues)[number];

const fieldSchemas = {
  // Step 1: confirmation of the prefilled case
  confirmation: choice(["ok", "discrepancy"], "Potvrďte, že údaje souhlasí, nebo vyberte „Něco nesouhlasí“."),
  discrepancyNote: longText("Popište, co nesouhlasí, ať to advokát může opravit."),
  // Step 2: who you are
  personType: choice(["natural", "legal"], "Vyberte, zda jste fyzická, nebo právnická osoba."),
  firstName: required("Vyplňte jméno."),
  lastName: required("Vyplňte příjmení."),
  birthDate,
  address: address("Vyplňte adresu trvalého bydliště."),
  companyName: required("Vyplňte název společnosti."),
  ico,
  registeredOffice: address("Vyplňte adresu sídla."),
  representativeName: required("Vyplňte jméno a příjmení osoby, která za společnost jedná."),
  representativeRole: required("Vyplňte funkci, např. jednatel."),
  email,
  phone,
  // Step 3: spouse (natural persons only)
  sjm: yesNo("Odpovězte prosím ano, nebo ne."),
  spouseFirstName: required("Vyplňte jméno manžela nebo manželky."),
  spouseLastName: required("Vyplňte příjmení manžela nebo manželky."),
  spouseBirthDate,
  spouseAddress: address("Vyplňte adresu trvalého bydliště manžela nebo manželky."),
  spouseSameAddress: z.string(),
  // RÚIAN selection for each address field: kód adresního místa and time of selection; empty when typed manually.
  // Not validated here; the server re-checks every code against RÚIAN before saving (src/lib/ruian.ts).
  addressCode: z.string(),
  addressVerifiedAt: z.string(),
  registeredOfficeCode: z.string(),
  registeredOfficeVerifiedAt: z.string(),
  spouseAddressCode: z.string(),
  spouseAddressVerifiedAt: z.string(),
  spouseEmail: optional(email),
  spousePhone: optional(phone),
  // Step 4: role-specific
  bankAccount,
  defectMortgage: yesNo("Odpovězte prosím ano, nebo ne."),
  defectEasement: yesNo("Odpovězte prosím ano, nebo ne."),
  defectExecution: yesNo("Odpovězte prosím ano, nebo ne."),
  defectLease: yesNo("Odpovězte prosím ano, nebo ne."),
  defectsNote: z.string().trim().max(2000, "Text je příliš dlouhý, zkraťte ho prosím na 2000 znaků."),
  penb: yesNo("Odpovězte prosím ano, nebo ne."),
  handoverDate: futureDate("Vyplňte navrhované datum předání."),
  financing: choice(financingValues, "Vyberte způsob financování."),
  depositDate: futureDate("Vyplňte datum složení peněz do úschovy."),
  // Step 5: summary
  consent: z.literal("on", {
    error: "Pro odeslání potvrďte souhlas se zpracováním údajů.",
  }),
} satisfies Record<string, z.ZodType>;

export type FieldName = keyof typeof fieldSchemas;
export const fieldNames = Object.keys(fieldSchemas) as FieldName[];

// ---------------------------------------------------------------------------------------------------------
// Steps

export type StepId = "intro" | "person" | "spouse" | "role" | "summary";

/** Steps the party goes through; legal persons skip the SJM step. */
export function visibleSteps(values: FormValues): StepId[] {
  return values.personType === "legal"
    ? ["intro", "person", "role", "summary"]
    : ["intro", "person", "spouse", "role", "summary"];
}

/** Fields that are shown (and therefore validated) in a step for the current answers. */
export function stepFields(step: StepId, side: PartySide, values: FormValues): FieldName[] {
  switch (step) {
    case "intro":
      return values.confirmation === "discrepancy" ? ["confirmation", "discrepancyNote"] : ["confirmation"];
    case "person":
      if (values.personType === "legal") {
        return [
          "personType",
          "companyName",
          "ico",
          "registeredOffice",
          "representativeName",
          "representativeRole",
          "email",
          "phone",
        ];
      }
      if (values.personType === "natural") {
        return ["personType", "firstName", "lastName", "birthDate", "address", "email", "phone"];
      }
      return ["personType"];
    case "spouse":
      if (values.personType === "legal") return [];
      if (values.sjm !== "yes") return ["sjm"];
      return [
        "sjm",
        "spouseFirstName",
        "spouseLastName",
        "spouseBirthDate",
        ...(values.spouseSameAddress === "on" ? [] : (["spouseAddress"] as const)),
        "spouseEmail",
        "spousePhone",
      ];
    case "role":
      return side === "seller"
        ? [
            "bankAccount",
            "defectMortgage",
            "defectEasement",
            "defectExecution",
            "defectLease",
            "defectsNote",
            "penb",
            "handoverDate",
          ]
        : ["financing", "bankAccount", "depositDate"];
    case "summary":
      return ["consent"];
  }
}

export function validateField(name: FieldName, value: string | undefined): string | undefined {
  const result = fieldSchemas[name].safeParse(value ?? "");
  return result.success ? undefined : result.error.issues[0]?.message;
}

export function validateStep(step: StepId, side: PartySide, values: FormValues): FieldErrors {
  const errors: FieldErrors = {};
  for (const name of stepFields(step, side, values)) {
    const message = validateField(name, values[name]);
    if (message) errors[name] = message;
  }
  return errors;
}

/** First step with a missing or invalid answer: where a returning party continues. */
export function resumeStep(side: PartySide, values: FormValues): StepId {
  const steps = visibleSteps(values);
  // The summary's consent is given at the very end, so a complete draft resumes on the summary.
  return (
    steps.find((step) => step !== "summary" && Object.keys(validateStep(step, side, values)).length > 0) ?? "summary"
  );
}

// ---------------------------------------------------------------------------------------------------------
// Draft and submitted data

/** Keeps only known fields with string values; used for drafts saved from the browser. */
export function sanitizeDraft(input: unknown): Record<string, string> {
  const draft: Record<string, string> = {};
  if (!input || typeof input !== "object") return draft;
  for (const name of fieldNames) {
    const value = (input as Record<string, unknown>)[name];
    if (typeof value === "string") draft[name] = value.slice(0, 2000);
  }
  return draft;
}

type Person = {
  firstName: string;
  lastName: string;
  birthDate: string;
  address: Address;
  email: string;
  phone: string;
};

/** Shape of `parties.data` after submission. Addresses are entered manually until RÚIAN autocomplete exists. */
export type PartyData = {
  confirmation: { status: "ok" } | { status: "discrepancy"; note: string };
  person:
    | ({ type: "natural" } & Person)
    | {
        type: "legal";
        companyName: string;
        ico: string;
        registeredOffice: Address;
        representative: { name: string; role: string };
        email: string;
        phone: string;
      };
  /** SJM answer; null for legal persons. */
  communityProperty: boolean | null;
  spouse?: Omit<Person, "email" | "phone"> & {
    /** The party chose "same address as me"; `address` then holds a copy of the party's address. */
    sameAddressAsParty: boolean;
    email: string | null;
    phone: string | null;
  };
  bankAccount: string;
  seller?: {
    defects: {
      mortgage: boolean;
      easement: boolean;
      execution: boolean;
      lease: boolean;
      note: string | null;
    };
    penb: boolean;
    handoverDate: string;
  };
  buyer?: { financing: Financing; depositDate: string };
  consentAt: string;
};

export const manualAddress = (text: string): Address => ({
  text,
  ruianCode: null,
  verified: false,
  verifiedAt: null,
});

type AddressField = "address" | "registeredOffice" | "spouseAddress";

/**
 * Address from the form fields. A RÚIAN code marks it as picked from suggestions; it is only a claim until
 * the server re-checks it (verifyAddress), so `verified` stays false here.
 */
function addressFrom(values: FormValues, field: AddressField, text: string): Address {
  const code = values[`${field}Code`]?.trim();
  if (!code || !/^\d+$/.test(code)) return manualAddress(text);
  return { text, ruianCode: code, verified: false, verifiedAt: values[`${field}VerifiedAt`] || null };
}

export type ValidationResult = { ok: true; data: PartyData } | { ok: false; errors: FieldErrors; step: StepId };

/** Validates every visible step and maps the flat fields to the stored shape. */
export function validatePartyForm(side: PartySide, values: FormValues): ValidationResult {
  for (const step of visibleSteps(values)) {
    const errors = validateStep(step, side, values);
    if (Object.keys(errors).length > 0) return { ok: false, errors, step };
  }

  // All visible fields are valid here, so parsing cannot fail.
  const v = (name: FieldName) => fieldSchemas[name].parse(values[name] ?? "") as string;
  const yes = (name: FieldName) => v(name) === "yes";

  const natural = values.personType === "natural";
  const data: PartyData = {
    confirmation:
      v("confirmation") === "discrepancy" ? { status: "discrepancy", note: v("discrepancyNote") } : { status: "ok" },
    person: natural
      ? {
          type: "natural",
          firstName: v("firstName"),
          lastName: v("lastName"),
          birthDate: v("birthDate"),
          address: addressFrom(values, "address", v("address")),
          email: v("email"),
          phone: v("phone"),
        }
      : {
          type: "legal",
          companyName: v("companyName"),
          ico: v("ico"),
          registeredOffice: addressFrom(values, "registeredOffice", v("registeredOffice")),
          representative: {
            name: v("representativeName"),
            role: v("representativeRole"),
          },
          email: v("email"),
          phone: v("phone"),
        },
    communityProperty: natural ? yes("sjm") : null,
    bankAccount: v("bankAccount"),
    consentAt: new Date().toISOString(),
  };

  if (natural && yes("sjm")) {
    const sameAddress = values.spouseSameAddress === "on";
    data.spouse = {
      firstName: v("spouseFirstName"),
      lastName: v("spouseLastName"),
      birthDate: v("spouseBirthDate"),
      address: sameAddress
        ? addressFrom(values, "address", v("address"))
        : addressFrom(values, "spouseAddress", v("spouseAddress")),
      sameAddressAsParty: sameAddress,
      email: v("spouseEmail") || null,
      phone: v("spousePhone") || null,
    };
  }

  if (side === "seller") {
    data.seller = {
      defects: {
        mortgage: yes("defectMortgage"),
        easement: yes("defectEasement"),
        execution: yes("defectExecution"),
        lease: yes("defectLease"),
        note: v("defectsNote") || null,
      },
      penb: yes("penb"),
      handoverDate: v("handoverDate"),
    };
  } else {
    data.buyer = {
      financing: v("financing") as Financing,
      depositDate: v("depositDate"),
    };
  }

  return { ok: true, data };
}

/**
 * Maps submitted data back to flat form values, so a party whose form the lawyer reopened continues
 * with what it sent. Consent is left out on purpose: the party confirms it again before resubmitting.
 */
export function toFormValues(data: PartyData): Record<string, string> {
  const values: Record<string, string> = {
    confirmation: data.confirmation.status,
    personType: data.person.type,
    email: data.person.email,
    phone: data.person.phone,
    bankAccount: data.bankAccount,
  };
  const yesNo = (value: boolean) => (value ? "yes" : "no");
  if (data.confirmation.status === "discrepancy") values.discrepancyNote = data.confirmation.note;
  if (data.person.type === "natural") {
    Object.assign(values, {
      firstName: data.person.firstName,
      lastName: data.person.lastName,
      birthDate: data.person.birthDate,
      address: data.person.address.text,
      ...ruianValues("address", data.person.address),
      sjm: yesNo(Boolean(data.communityProperty)),
    });
  } else {
    Object.assign(values, {
      companyName: data.person.companyName,
      ico: data.person.ico,
      registeredOffice: data.person.registeredOffice.text,
      ...ruianValues("registeredOffice", data.person.registeredOffice),
      representativeName: data.person.representative.name,
      representativeRole: data.person.representative.role,
    });
  }
  if (data.spouse) {
    Object.assign(values, {
      spouseFirstName: data.spouse.firstName,
      spouseLastName: data.spouse.lastName,
      spouseBirthDate: data.spouse.birthDate,
      spouseEmail: data.spouse.email ?? "",
      spousePhone: data.spouse.phone ?? "",
    });
    if (data.spouse.sameAddressAsParty) values.spouseSameAddress = "on";
    else
      Object.assign(values, {
        spouseAddress: data.spouse.address.text,
        ...ruianValues("spouseAddress", data.spouse.address),
      });
  }
  if (data.seller) {
    Object.assign(values, {
      defectMortgage: yesNo(data.seller.defects.mortgage),
      defectEasement: yesNo(data.seller.defects.easement),
      defectExecution: yesNo(data.seller.defects.execution),
      defectLease: yesNo(data.seller.defects.lease),
      defectsNote: data.seller.defects.note ?? "",
      penb: yesNo(data.seller.penb),
      handoverDate: data.seller.handoverDate,
    });
  }
  if (data.buyer) Object.assign(values, { financing: data.buyer.financing, depositDate: data.buyer.depositDate });
  return values;
}

/** Form values for a verified address, so a reopened form keeps the RÚIAN selection. */
function ruianValues(field: AddressField, address: Address): Record<string, string> {
  if (!address.verified || !address.ruianCode) return {};
  return { [`${field}Code`]: address.ruianCode, [`${field}VerifiedAt`]: address.verifiedAt ?? "" };
}

/** Every address in submitted data, for server-side re-verification. */
export async function mapAddresses(data: PartyData, fn: (address: Address) => Promise<Address>): Promise<PartyData> {
  const next: PartyData = structuredClone(data);
  if (next.person.type === "natural") next.person.address = await fn(next.person.address);
  else next.person.registeredOffice = await fn(next.person.registeredOffice);
  if (next.spouse) next.spouse.address = await fn(next.spouse.address);
  return next;
}
