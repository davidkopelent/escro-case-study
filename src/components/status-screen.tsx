import { Card } from "@/components/ui/card";

/** Calm full-page message (404, server error) in the app's style: short title, what happened, what to do next. */
export function StatusScreen({
  title,
  children,
  actions,
}: {
  title: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <Card className="gap-3 p-6">
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      <div className="flex flex-col gap-2 text-sm">{children}</div>
      {actions && <div className="flex flex-wrap gap-3 pt-2">{actions}</div>}
    </Card>
  );
}

/** Page frame for screens outside the admin layout (public 404 and error pages). */
export function PublicFrame({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-4 py-16">{children}</main>
  );
}
