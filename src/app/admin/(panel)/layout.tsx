import Link from "next/link";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { roleLabels } from "@/lib/labels";
import { logout } from "../login/actions";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireUser();
  const role = roleLabels[user.role];

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-b">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <nav className="flex items-center gap-6">
            <Link href="/admin/pripady" className="flex items-baseline gap-2">
              <span className="text-lg font-semibold tracking-tight text-primary">Escro</span>
              <span className="text-sm text-muted-foreground">Administrace</span>
            </Link>
            <Link href="/admin/pripady" className="text-sm text-muted-foreground hover:text-foreground">
              Případy
            </Link>
          </nav>
          <div className="flex items-center gap-3 text-sm">
            {/* Name · role; when the name is just the role (e.g. "Escro admin"), show it once. */}
            <span>
              {user.name === role ? role : user.name}
              {user.name !== role && <span className="text-muted-foreground"> · {role}</span>}
            </span>
            <form action={logout}>
              <Button type="submit" variant="outline" size="sm">
                Odhlásit se
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8">{children}</main>
    </div>
  );
}
