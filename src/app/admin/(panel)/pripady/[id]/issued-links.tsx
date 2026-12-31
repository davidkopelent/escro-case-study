"use client";

import { createContext, useContext, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { PartySide } from "@/db/schema";
import { issueMissingLinks, type IssuedLink } from "../actions";

type IssuedLinks = Partial<Record<PartySide, IssuedLink>>;

const IssuedLinksContext = createContext<{
  links: IssuedLinks;
  add: (links: IssuedLink[]) => void;
  remove: (side: PartySide) => void;
} | null>(null);

/**
 * Links generated on this page, kept in memory only: the database stores just a hash, so a link can be shown
 * (and copied) only until the page is left. Shared by the action bar and the party cards.
 */
export function IssuedLinksProvider({ children }: { children: React.ReactNode }) {
  const [links, setLinks] = useState<IssuedLinks>({});
  const add = (issued: IssuedLink[]) =>
    setLinks((current) => ({ ...current, ...Object.fromEntries(issued.map((l) => [l.side, l])) }));
  const remove = (side: PartySide) =>
    setLinks((current) => {
      const next = { ...current };
      delete next[side];
      return next;
    });
  return <IssuedLinksContext value={{ links, add, remove }}>{children}</IssuedLinksContext>;
}

export function useIssuedLinks() {
  const context = useContext(IssuedLinksContext);
  if (!context) throw new Error("useIssuedLinks must be used inside IssuedLinksProvider");
  return context;
}

/** Primary action of the action bar: links for all parties that have none, in one click. */
export function GenerateLinksButton({ caseId, label }: { caseId: string; label: string }) {
  const { add } = useIssuedLinks();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function generate() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await issueMissingLinks(caseId);
        if (result.status === "issued") add(result.links);
        else if (result.status === "error") setError(result.message);
      } catch {
        setError("Odkazy se nepodařilo vygenerovat. Zkontrolujte připojení a zkuste to znovu.");
      }
    });
  }

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <Button type="button" onClick={generate} disabled={pending}>
        {pending ? "Generuji…" : label}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** Shown in the action bar while freshly generated links are waiting to be copied. */
export function IssuedLinksHint() {
  const { links } = useIssuedLinks();
  if (Object.keys(links).length === 0) return null;
  return (
    <p role="status" className="text-sm text-muted-foreground">
      Odkazy jsou připravené v kartách stran níže. Zkopírujte je a pošlete stranám — po opuštění stránky je už znovu
      nezobrazíme.
    </p>
  );
}
