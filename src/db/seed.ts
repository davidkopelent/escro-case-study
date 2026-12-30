// Demo data: two admin users and one demo case. Safe to run repeatedly:
// users are upserted by e-mail, the demo case has a fixed id and is recreated.
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { loadEnv } from "./load-env";
import * as schema from "./schema";

loadEnv();

// Demo credentials are intentionally public (listed in README).
const DEMO_PASSWORD = "escro-demo";
const DEMO_CASE_ID = "00000000-0000-4000-8000-000000000001";

const demoUsers = [
  { email: "advokat@example.com", name: "Mgr. Jana Nováková", role: "lawyer" },
  { email: "admin@example.com", name: "Escro admin", role: "escro_admin" },
] as const;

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
    const lawyer = users.find((u) => u.role === "lawyer")!;

    await db.transaction(async (tx) => {
      // Cascade removes the demo case's parties and audit log.
      await tx.delete(schema.cases).where(eq(schema.cases.id, DEMO_CASE_ID));

      await tx.insert(schema.cases).values({
        id: DEMO_CASE_ID,
        lawyerId: lawyer.id,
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
          unitNumber: "1234/12",
          commonPartsShare: "6420/125430",
        },
        terms: {
          price: { amount: 7_500_000, currency: "CZK" },
          deposit: { amount: 200_000 },
          paymentMethod: "Bankovním převodem do advokátní úschovy",
          paymentDeadline: "Do 10 dnů od podpisu kupní smlouvy",
          escrowType: "advokátní úschova",
        },
      });

      await tx.insert(schema.parties).values([
        { caseId: DEMO_CASE_ID, side: "seller", email: "prodavajici@example.com" },
        { caseId: DEMO_CASE_ID, side: "buyer", email: "kupujici@example.com" },
      ]);

      await tx.insert(schema.auditLog).values({
        caseId: DEMO_CASE_ID,
        userId: lawyer.id,
        action: "case.created",
        detail: { source: "seed" },
      });
    });

    console.log(`Seeded ${users.length} users and demo case ${DEMO_CASE_ID}.`);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
