// Demo data: Escro admin, two lawyers and one demo case per lawyer. Safe to run repeatedly:
// users are upserted by e-mail, demo cases have fixed ids and are recreated. Other cases stay.
import bcrypt from "bcryptjs";
import { inArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { loadEnv } from "./load-env";
import * as schema from "./schema";

loadEnv();

// Demo credentials are intentionally public (listed in README).
const DEMO_PASSWORD = "escro-demo";

const demoUsers = [
  { email: "advokat@example.com", name: "Mgr. Jana Nováková", role: "lawyer" },
  // Second lawyer exists so that "a lawyer does not see other lawyers' cases" can be demonstrated.
  { email: "advokat2@example.com", name: "Mgr. Petr Svoboda", role: "lawyer" },
  { email: "admin@example.com", name: "Escro admin", role: "escro_admin" },
] as const;

type DemoCase = Omit<typeof schema.cases.$inferInsert, "lawyerId"> & {
  id: string;
  lawyerEmail: string;
  sellerEmail: string;
  buyerEmail: string;
};

const demoCases: DemoCase[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    lawyerEmail: "advokat@example.com",
    status: "created",
    propertyType: "flat",
    property: {
      // Entered manually, so it shows as unverified until checked against RÚIAN.
      address: {
        text: "Vinohradská 1234/56, Vinohrady, 120 00 Praha 2",
        ruianCode: null,
        verified: false,
        verifiedAt: null,
      },
      parcelNumber: "2345",
      cadastralArea: "Vinohrady",
      municipality: "Praha",
      ownershipSheetNumber: "5678",
      ownership: "community_property",
      unitNumber: "1234/12",
      commonPartsShare: "6420/125430",
    },
    terms: {
      price: { amount: 7_500_000, currency: "CZK" },
      deposit: { amount: 200_000 },
      paymentMethod: "Bankovním převodem do advokátní úschovy",
      paymentDeadline: "2027-02-15",
      escrowType: "Advokátní úschova",
    },
    sellerEmail: "prodavajici@example.com",
    buyerEmail: "kupujici@example.com",
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    lawyerEmail: "advokat2@example.com",
    status: "created",
    propertyType: "house",
    property: {
      address: { text: "Lipová 321, 252 41 Dolní Břežany", ruianCode: null, verified: false, verifiedAt: null },
      parcelNumber: "512/3",
      cadastralArea: "Dolní Břežany",
      municipality: "Dolní Břežany",
      ownershipSheetNumber: "1024",
      ownership: "sole",
      houseNumber: "321",
      relatedParcels: ["512/4"],
    },
    terms: {
      price: { amount: 520_000, currency: "EUR" },
      deposit: null,
      paymentMethod: "Bankovním převodem do advokátní úschovy",
      paymentDeadline: "2027-03-31",
      escrowType: "Advokátní úschova",
    },
    sellerEmail: "prodavajici2@example.com",
    buyerEmail: "kupujici2@example.com",
  },
];

async function main() {
  const client = postgres(process.env.DATABASE_URL!, { prepare: false, max: 1 });
  const db = drizzle(client, { schema });

  try {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

    const users = await db
      .insert(schema.users)
      .values(demoUsers.map((u) => ({ ...u, passwordHash })))
      .onConflictDoUpdate({
        target: schema.users.email,
        set: { passwordHash, name: sql`excluded.name`, role: sql`excluded.role` },
      })
      .returning();
    const userId = (email: string) => users.find((u) => u.email === email)!.id;

    await db.transaction(async (tx) => {
      // Cascade removes the demo cases' parties and audit log.
      await tx.delete(schema.cases).where(
        inArray(
          schema.cases.id,
          demoCases.map((c) => c.id),
        ),
      );

      for (const { lawyerEmail, sellerEmail, buyerEmail, ...demoCase } of demoCases) {
        const lawyerId = userId(lawyerEmail);
        await tx.insert(schema.cases).values({ ...demoCase, lawyerId });
        await tx.insert(schema.parties).values([
          { caseId: demoCase.id, side: "seller", email: sellerEmail },
          { caseId: demoCase.id, side: "buyer", email: buyerEmail },
        ]);
        await tx.insert(schema.auditLog).values({
          caseId: demoCase.id,
          userId: lawyerId,
          action: "case.created",
          detail: { source: "seed" },
        });
      }
    });

    console.log(`Seeded ${users.length} users and ${demoCases.length} demo cases.`);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
