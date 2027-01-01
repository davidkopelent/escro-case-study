import Link from "next/link";
import { StatusScreen } from "@/components/status-screen";
import { buttonVariants } from "@/components/ui/button";

// Same page for a case that does not exist and for another lawyer's case, so nothing leaks about foreign cases.
export default function AdminNotFound() {
  return (
    <div className="mx-auto w-full max-w-xl py-8">
      <title>Nenalezeno — Escro</title>
      <StatusScreen
        title="Případ nebo stránka nenalezena"
        actions={
          <Link href="/admin/pripady" className={buttonVariants()}>
            Zpět na seznam případů
          </Link>
        }
      >
        <p>Případ neexistuje, nebo k němu nemáte přístup.</p>
        <p className="text-muted-foreground">Vyberte případ ze seznamu. Nový případ založíte tlačítkem v seznamu.</p>
      </StatusScreen>
    </div>
  );
}
