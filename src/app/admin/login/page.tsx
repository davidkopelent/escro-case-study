import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Přihlášení — Escro" };

export default async function AdminLoginPage() {
  if (await getCurrentUser()) redirect("/admin/pripady");

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-16">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-muted-foreground">Escro</p>
        <h1 className="text-2xl font-semibold tracking-tight">Přihlášení do administrace</h1>
      </div>
      <LoginForm />
    </main>
  );
}
