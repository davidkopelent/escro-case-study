"use client";

import Link from "next/link";
import { Brand } from "@/components/brand";
import { PublicFrame, StatusScreen } from "@/components/status-screen";
import { Button, buttonVariants } from "@/components/ui/button";

// Server errors never show technical details here; they stay in the server logs.
export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <PublicFrame>
      <title>Něco se pokazilo — Escro</title>
      <Brand />
      <StatusScreen
        title="Něco se pokazilo"
        actions={
          <>
            <Button type="button" onClick={() => retry()}>
              Zkusit znovu
            </Button>
            <Link href="/" className={buttonVariants({ variant: "outline" })}>
              Přejít na úvodní stránku
            </Link>
          </>
        }
      >
        <p>Stránku se teď nepodařilo načíst. Chyba je na naší straně, ne u vás.</p>
        <p className="text-muted-foreground">
          Zkuste to prosím znovu za chvíli. Údaje, které jste už uložili, se neztratily.
        </p>
      </StatusScreen>
    </PublicFrame>
  );
}
