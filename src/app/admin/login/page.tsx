import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Přihlášení — Escro" };

export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  if (await getCurrentUser()) redirect("/admin/pripady");
  const loggedOut = (await searchParams).odhlaseno === "1";

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-16">
      <div className="flex flex-col gap-1">
        <p className="text-lg font-semibold tracking-tight text-primary">Escro</p>
        <h1 className="text-2xl font-semibold tracking-tight">Přihlášení do administrace</h1>
        <p className="text-sm text-muted-foreground">
          Pro advokáty a tým Escro. Kupující a prodávající se nepřihlašují — údaje vyplní přes odkaz od advokáta.
        </p>
      </div>
      {loggedOut && (
        <p role="status" className="rounded-lg border bg-muted p-3 text-sm">
          Byli jste odhlášeni.
        </p>
      )}
      <LoginForm />
    </main>
  );
}
