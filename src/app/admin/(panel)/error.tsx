"use client";

import Link from "next/link";
import { StatusScreen } from "@/components/status-screen";
import { Button, buttonVariants } from "@/components/ui/button";

// Keeps the admin header; technical details stay in the server logs.
export default function AdminError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="mx-auto w-full max-w-xl py-8">
      <title>Něco se pokazilo — Escro</title>
      <StatusScreen
        title="Stránku se nepodařilo načíst"
        actions={
          <>
            <Button type="button" onClick={() => retry()}>
              Zkusit znovu
            </Button>
            <Link href="/admin/pripady" className={buttonVariants({ variant: "outline" })}>
              Zpět na seznam případů
            </Link>
          </>
        }
      >
        <p>Chyba je na naší straně, ne u vás.</p>
        <p className="text-muted-foreground">Zkuste to prosím znovu za chvíli.</p>
      </StatusScreen>
    </div>
  );
}
