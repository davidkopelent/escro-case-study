"use client";

import { useState, useTransition } from "react";
import { CopyLink } from "@/components/copy-link";
import { Button } from "@/components/ui/button";
import type { PartySide } from "@/db/schema";
import { formatDateTime } from "@/lib/labels";
import { regenerateLink, revokeLink, type LinkActionState } from "../actions";

export function PartyLinkControls({
  caseId,
  side,
  hasLink,
  disabled,
}: {
  caseId: string;
  side: PartySide;
  hasLink: boolean;
  disabled: boolean;
}) {
  const [state, setState] = useState<LinkActionState>({ status: "idle" });
  const [pending, startTransition] = useTransition();

  function run(action: typeof regenerateLink) {
    startTransition(async () => setState(await action(caseId, side)));
  }

  function onRevoke() {
    if (confirm("Zrušit odkaz? Strana ho už nebude moct otevřít.")) run(revokeLink);
  }

  return (
    <div className="flex flex-col gap-3">
      {state.status === "issued" && (
        <div className="flex flex-col gap-1.5">
          <CopyLink path={state.link.path} label="Nový odkaz" />
          <p className="text-xs text-muted-foreground">
            Nový odkaz platí do {formatDateTime(state.link.expiresAt)}. Zobrazuje se jen teď, předchozí odkaz
            přestal platit.
          </p>
        </div>
      )}
      {state.status === "revoked" && <p className="text-sm text-muted-foreground">Odkaz byl zrušen.</p>}
      {state.status === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" disabled={disabled || pending} onClick={() => run(regenerateLink)}>
          {hasLink ? "Vygenerovat nový odkaz" : "Vygenerovat odkaz"}
        </Button>
        {hasLink && (
          <Button type="button" variant="destructive" size="sm" disabled={disabled || pending} onClick={onRevoke}>
            Zrušit odkaz
          </Button>
        )}
      </div>
    </div>
  );
}
