"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, destroySession } from "@/lib/auth";

export type LoginState = { error?: string; email?: string };

const INVALID_CREDENTIALS = "Nesprávný e-mail nebo heslo.";
// Compared against when the e-mail does not exist, so the response time does not reveal it.
const DUMMY_HASH = "$2b$10$EE16qq/Q6Tck1cKJSh8eBOIIECdjyFN8EUyKUv4pxHz9lf2nD90wa";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1),
  password: z.string().min(1),
});

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  const email = typeof formData.get("email") === "string" ? String(formData.get("email")) : "";
  if (!parsed.success) {
    return { error: "Vyplňte e-mail i heslo.", email };
  }

  try {
    const [user] = await db.select().from(users).where(eq(users.email, parsed.data.email)).limit(1);
    const passwordOk = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !passwordOk) {
      return { error: INVALID_CREDENTIALS, email };
    }
    await createSession(user.id);
  } catch {
    // Database unreachable: keep the form with a message instead of replacing it with the error page.
    return { error: "Přihlášení se teď nepovedlo kvůli chybě na naší straně. Zkuste to prosím za chvíli.", email };
  }
  // Outside the try: redirect() works by throwing.
  redirect("/admin/pripady");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login?odhlaseno=1");
}
