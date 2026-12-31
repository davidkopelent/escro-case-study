import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-4 py-16">
      <p className="text-lg font-semibold tracking-tight text-primary">Escro</p>
      <h1 className="text-3xl font-semibold tracking-tight">Údaje do kupní smlouvy</h1>
      <p className="text-muted-foreground">
        Kupující a prodávající vyplní své údaje přes odkaz od advokáta. Advokát je v administraci
        zkontroluje a připraví z nich kupní smlouvu s advokátní úschovou.
      </p>
      <p className="text-sm text-muted-foreground">
        Máte odkaz od advokáta? Otevřete ho přímo, formulář se zobrazí bez přihlášení.
      </p>
      <div>
        <Link href="/admin/login" className={buttonVariants()}>
          Přihlášení do administrace
        </Link>
      </div>
    </main>
  );
}
