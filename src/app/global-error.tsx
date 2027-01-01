"use client";

import "./globals.css";
import { Button } from "@/components/ui/button";
import { PublicFrame, StatusScreen } from "@/components/status-screen";

// Replaces the root layout when it fails, so it brings its own document and styles.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="cs" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <title>Něco se pokazilo — Escro</title>
        <PublicFrame>
          <p className="text-base font-semibold tracking-tight">Escro</p>
          <StatusScreen
            title="Něco se pokazilo"
            actions={
              <Button type="button" onClick={() => retry()}>
                Zkusit znovu
              </Button>
            }
          >
            <p>Aplikaci se teď nepodařilo načíst. Chyba je na naší straně, ne u vás.</p>
            <p className="text-muted-foreground">Zkuste to prosím znovu za chvíli.</p>
          </StatusScreen>
        </PublicFrame>
      </body>
    </html>
  );
}
