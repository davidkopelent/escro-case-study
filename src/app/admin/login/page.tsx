import type { Metadata } from "next";
import { Brand } from "@/components/brand";
import { Card } from "@/components/ui/card";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Přihlášení — Escro" };

export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  if (await getCurrentUser()) redirect("/admin/pripady");
  const params = await searchParams;
  const loggedOut = params.odhlaseno === "1";
  const expired = params.vyprselo === "1";

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-16">
      <div className="flex flex-col gap-2">
        <Brand />
        <h1 className="text-2xl font-semibold tracking-tight">Přihlášení do administrace</h1>
        <p className="text-sm text-muted-foreground">
          Pro advokáty a tým Escro. Kupující a prodávající se nepřihlašují — údaje vyplní přes odkaz od advokáta.
        </p>
      </div>
      {loggedOut && (
        <p role="status" className="rounded-md bg-secondary p-3 text-sm">
          Byli jste odhlášeni.
        </p>
      )}
      {expired && (
        <p role="status" className="rounded-md bg-warning p-3 text-sm text-warning-foreground">
          Vaše přihlášení vypršelo. Přihlaste se prosím znovu.
        </p>
      )}
      <Card className="p-6">
        <LoginForm />
      </Card>
    </main>
  );
}
