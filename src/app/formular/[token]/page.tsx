import type { Metadata } from "next";
import { findPartyByToken } from "@/lib/cases";
import { partySideGenitive } from "@/lib/labels";

export const metadata: Metadata = {
  title: "Formulář smluvní strany — Escro",
  robots: { index: false, follow: false },
};

// Spec 02 only verifies the token; the party form itself comes with docs/specs/04-party-form.md.
export default async function PartyFormPage({ params }: PageProps<"/formular/[token]">) {
  const { token } = await params;
  const party = await findPartyByToken(token);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-4 px-4 py-16">
      <p className="text-lg font-semibold tracking-tight text-primary">Escro</p>
      {party ? (
        <>
          <h1 className="text-2xl font-semibold tracking-tight">Odkaz je platný</h1>
          <p className="text-muted-foreground">
            Formulář pro {partySideGenitive[party.side]} zde brzy bude k dispozici.
          </p>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-semibold tracking-tight">Odkaz není platný</h1>
          <p className="text-muted-foreground">
            Odkaz je neplatný, vypršel, nebo byl zrušen. Požádejte advokáta, který vám ho poslal, o nový odkaz.
          </p>
        </>
      )}
    </main>
  );
}
