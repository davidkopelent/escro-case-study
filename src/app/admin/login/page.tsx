import Link from "next/link";

// Placeholder until admin login is implemented (spec 02).
export default function AdminLoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 px-4 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">Přihlášení do administrace</h1>
      <p className="text-muted-foreground">Přihlášení zatím není k dispozici.</p>
      <Link href="/" className="text-sm underline underline-offset-4">
        Zpět na úvod
      </Link>
    </main>
  );
}
