import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { PublicFrame, StatusScreen } from "@/components/status-screen";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Stránka nenalezena — Escro" };

export default function NotFound() {
  return (
    <PublicFrame>
      <Brand />
      <StatusScreen
        title="Stránka nenalezena"
        actions={
          <Link href="/" className={buttonVariants()}>
            Přejít na úvodní stránku
          </Link>
        }
      >
        <p>Tato adresa neexistuje. Zkontrolujte, že jste ji zadali nebo zkopírovali celou.</p>
        <p className="text-muted-foreground">
          Máte vyplnit údaje do kupní smlouvy? Otevřete přímo odkaz, který vám poslal advokát, případně se na něj
          obraťte.
        </p>
      </StatusScreen>
    </PublicFrame>
  );
}
