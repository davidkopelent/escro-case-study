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
import { formatDateTime, partySideGenitive } from "@/lib/labels";
import { regenerateLink, revokeLink, type LinkActionState } from "../actions";

type Confirm = "regenerate" | "revoke" | null;

export function PartyLinkControls({
  caseId,
  side,
  hasActiveLink,
  submitted,
  disabled,
}: {
  caseId: string;
  side: PartySide;
  /** A valid, unexpired link exists (it cannot be shown again, only replaced). */
  hasActiveLink: boolean;
  /** The party already submitted: a new link reopens its form for corrections. */
  submitted: boolean;
  disabled: boolean;
}) {
  const [state, setState] = useState<LinkActionState>({ status: "idle" });
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [pending, startTransition] = useTransition();
  const who = partySideGenitive[side];

  function run(action: typeof regenerateLink) {
    setConfirm(null);
    startTransition(async () => {
      try {
        setState(await action(caseId, side));
      } catch {
        setState({ status: "error", message: "Akce se nepovedla. Zkontrolujte připojení a zkuste to znovu." });
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {state.status === "issued" ? (
        <div className="flex flex-col gap-1.5">
          <CopyLink id={`link-${side}`} path={state.link.path} label={`Odkaz pro ${who}`} />
          <p role="status" className="text-xs text-muted-foreground">
            Nový odkaz pro {who} platí do {formatDateTime(state.link.expiresAt)}. Zkopírujte ho a pošlete straně — po
            opuštění stránky už ho znovu nezobrazíme. Případný předchozí odkaz přestal platit.
          </p>
        </div>
      ) : hasActiveLink ? (
        <p className="text-sm text-muted-foreground">
          Platný odkaz z bezpečnostních důvodů nelze znovu zobrazit — ukládáme jen jeho otisk. Pokud ho potřebujete
          poslat znovu, vygenerujte nový; dosavadní tím přestane platit.
        </p>
      ) : null}

      {state.status === "revoked" && (
        <p role="status" className="rounded-md bg-secondary p-3 text-sm">
          Odkaz pro {who} byl zrušen. Strana se přes něj už nedostane k formuláři.
        </p>
      )}
      {state.status === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          disabled={disabled || pending}
          variant={submitted ? "outline" : "default"}
          onClick={() => (hasActiveLink || submitted ? setConfirm("regenerate") : run(regenerateLink))}
        >
          {pending
            ? "Pracuji…"
            : submitted
              ? "Otevřít formulář k opravě"
              : hasActiveLink
                ? "Vygenerovat nový odkaz"
                : "Vygenerovat odkaz"}
        </Button>
        {hasActiveLink && (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={disabled || pending}
            onClick={() => setConfirm("revoke")}
          >
            Zrušit odkaz
          </Button>
        )}
      </div>

      <AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm === "revoke"
                ? `Zrušit odkaz pro ${who}?`
                : submitted
                  ? `Otevřít formulář ${who} k opravě?`
                  : `Vygenerovat nový odkaz pro ${who}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm === "revoke"
                ? "Strana se přes tento odkaz už nedostane k formuláři. Nový odkaz můžete kdykoli vygenerovat."
                : submitted
                  ? "Vygeneruje se nový odkaz, přes který strana uvidí odeslané údaje, může je opravit a znovu odeslat. Do té doby se údaje strany v detailu nezobrazí a případ bude ve stavu Čeká na strany."
                  : "Dosavadní odkaz přestane platit. Pokud ho strana už má, pošlete jí nový."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{submitted ? "Ponechat odeslané" : "Ponechat odkaz"}</AlertDialogCancel>
            <AlertDialogAction
              variant={confirm === "revoke" ? "destructive" : "default"}
              onClick={() => run(confirm === "revoke" ? revokeLink : regenerateLink)}
            >
              {confirm === "revoke" ? "Zrušit odkaz" : submitted ? "Otevřít k opravě" : "Vygenerovat nový odkaz"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
