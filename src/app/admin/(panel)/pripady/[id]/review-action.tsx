"use client";

import { CircleCheck } from "lucide-react";
import { useState, useTransition } from "react";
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
import { markReviewed } from "../actions";

export function ReviewAction({ caseId, warningCount }: { caseId: string; warningCount: number }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function confirm() {
    setOpen(false);
    setError(null);
    startTransition(async () => {
      try {
        const result = await markReviewed(caseId);
        if (result.status === "error") setError(result.message);
      } catch {
        setError("Akce se nepovedla. Zkontrolujte připojení a zkuste to znovu.");
      }
    });
  }

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <Button type="button" onClick={() => setOpen(true)} disabled={pending}>
        <CircleCheck aria-hidden data-icon="inline-start" />
        {pending ? "Ukládám…" : "Označit jako zkontrolováno"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Označit případ jako zkontrolovaný?</AlertDialogTitle>
            <AlertDialogDescription>
              {warningCount > 0
                ? `Případ má ${warningCount} upozornění ke kontrole. Označením potvrzujete, že jste je posoudili a údaje obou stran zkontrolovali.`
                : "Označením potvrzujete, že jste údaje obou stran zkontrolovali."}{" "}
              Záznam se uloží do historie změn.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Zpět ke kontrole</AlertDialogCancel>
            <AlertDialogAction onClick={confirm}>Označit jako zkontrolováno</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
