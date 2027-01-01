"use client";

import { useState, useTransition } from "react";
import { CopyLink } from "@/components/copy-link";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { PartySide } from "@/db/schema";
import type { LinkState } from "@/lib/cases";
import { partySideGenitive } from "@/lib/labels";
import { regenerateLink, revokeLink } from "../actions";
import { useIssuedLinks } from "./issued-links";

type Confirm = "reopen" | "revoke" | null;

/**
 * The one link action a party card offers, by state: generate a link (none or expired), copy it (generated on this
 * page), revoke it (valid, but no longer shown) or reopen a submitted form for corrections.
 */
export function PartyLinkAction({
  caseId,
  side,
  link,
  disabled,
}: {
  caseId: string;
  side: PartySide;
  link: LinkState;
  disabled: boolean;
}) {
  const { links, add, remove } = useIssuedLinks();
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [revoked, setRevoked] = useState(false);
  const [pending, startTransition] = useTransition();
  const who = partySideGenitive[side];
  const issued = links[side];

  function run(action: "issue" | "revoke") {
    setConfirm(null);
    setError(null);
    setRevoked(false);
    startTransition(async () => {
      try {
        const result = action === "revoke" ? await revokeLink(caseId, side) : await regenerateLink(caseId, side);
        if (result.status === "issued") add([result.link]);
        else if (result.status === "revoked") {
          remove(side);
          setRevoked(true);
        } else if (result.status === "error") setError(result.message);
      } catch {
        setError("Akce se nepovedla. Zkontrolujte připojení a zkuste to znovu.");
      }
    });
  }

  if (disabled) return null;

  return (
    <div className="flex flex-col gap-2">
      {issued && link === "active" ? (
        // The expiry is already in the card header.
        <CopyLink id={`link-${side}`} path={issued.path} label={`Odkaz pro ${who}`} />
      ) : (
        <div>
          {link === "active" ? (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              disabled={pending}
              onClick={() => setConfirm("revoke")}
            >
              {pending ? "Pracuji…" : "Zrušit odkaz"}
            </Button>
          ) : link === "submitted" ? (
            <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => setConfirm("reopen")}>
              {pending ? "Pracuji…" : "Otevřít formulář k opravě"}
            </Button>
          ) : (
            <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => run("issue")}>
              {pending ? "Generuji…" : "Vygenerovat odkaz"}
            </Button>
          )}
        </div>
      )}

      {/* Links are stored only as a hash, so every state says the link is shown once and what a new one does. */}
      <p className="text-sm text-muted-foreground">
        {issued && link === "active"
          ? "Odkaz se zobrazuje jen jednou — zkopírujte ho teď a pošlete straně. Po opuštění stránky ho už znovu nezobrazíme."
          : link === "active"
            ? "Odkaz se zobrazuje jen jednou a znovu ho zobrazit nelze. Pokud ho strana nemá, zrušte ho a vygenerujte nový — starý tím přestane platit."
            : link === "submitted"
              ? "Nový odkaz otevře straně formulář k opravě. Zobrazí se jen jednou a dosavadní odkaz přestane platit."
              : "Odkaz se po vygenerování zobrazí jen jednou — hned ho zkopírujte a pošlete straně."}
      </p>
      {revoked && link !== "active" && (
        <p role="status" className="text-sm text-muted-foreground">
          Odkaz pro {who} byl zrušen. Strana se přes něj už nedostane k formuláři.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm === "revoke" ? `Zrušit odkaz pro ${who}?` : `Otevřít formulář ${who} k opravě?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm === "revoke"
                ? "Strana se přes tento odkaz už nedostane k formuláři. Rozpracované údaje zůstanou uložené a nový odkaz můžete kdykoli vygenerovat."
                : "Vygeneruje se nový odkaz, přes který strana uvidí odeslané údaje, může je opravit a znovu odeslat. Do té doby se údaje strany v detailu nezobrazí a případ bude ve stavu Čeká na strany."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{confirm === "revoke" ? "Ponechat odkaz" : "Ponechat odeslané"}</AlertDialogCancel>
            <AlertDialogAction
              variant={confirm === "revoke" ? "destructive" : "default"}
              onClick={() => run(confirm === "revoke" ? "revoke" : "issue")}
            >
              {confirm === "revoke" ? "Zrušit odkaz" : "Otevřít k opravě"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
