import { LogOut } from "lucide-react";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { roleLabels } from "@/lib/labels";
import { logout } from "../login/actions";
import { NavLink } from "./nav-link";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireUser();
  const role = roleLabels[user.role];

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-b">
        {/* One row on a phone too: brand, sections, and logout as an icon; the user's name shows from sm up. */}
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-1 sm:py-3">
          <nav className="flex min-w-0 items-center gap-x-4 sm:gap-x-6">
            <Link href="/admin/pripady" className="rounded-md">
              <Brand subtitle="Administrace" subtitleClassName="hidden sm:inline" />
            </Link>
            <NavLink href="/admin/pripady">Případy</NavLink>
            <NavLink href="/admin/jak-to-funguje">Jak to funguje</NavLink>
          </nav>
          <div className="flex shrink-0 items-center gap-3 text-sm">
            {/* Name · role; when the name is just the role (e.g. "Escro admin"), show it once. */}
            <span className="hidden sm:inline">
              {user.name === role ? role : user.name}
              {user.name !== role && <span className="text-muted-foreground"> · {role}</span>}
            </span>
            <form action={logout}>
              <Button type="submit" variant="outline" size="sm" className="hidden sm:inline-flex">
                Odhlásit se
              </Button>
              <Button
                type="submit"
                variant="ghost"
                size="icon"
                className="sm:hidden"
                aria-label={`Odhlásit se (${user.name})`}
                title={`Odhlásit se (${user.name})`}
              >
                <LogOut aria-hidden />
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pt-6 pb-16 sm:pt-8 sm:pb-20">{children}</main>
    </div>
  );
}
