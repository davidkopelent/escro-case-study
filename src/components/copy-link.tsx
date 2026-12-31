"use client";

import { Check, Copy } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const subscribe = () => () => {};

/** Shows an absolute party link with a copy button. `path` is e.g. /formular/<token>. */
export function CopyLink({ path, label, id }: { path: string; label: string; id?: string }) {
  const origin = useSyncExternalStore(subscribe, () => window.location.origin, () => "");
  const url = `${origin}${path}`;
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setFailed(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // The browser can block clipboard access; the text field stays selectable as a fallback.
      setFailed(true);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex gap-2">
        <Input
          id={id}
          readOnly
          value={url}
          aria-label={label}
          onFocus={(e) => e.currentTarget.select()}
          className="font-mono text-xs"
        />
        <Button type="button" variant="outline" onClick={copy}>
          {copied ? <Check aria-hidden data-icon="inline-start" /> : <Copy aria-hidden data-icon="inline-start" />}
          {copied ? "Zkopírováno" : "Kopírovat"}
        </Button>
      </div>
      {failed && (
        <p role="alert" className="text-xs text-destructive">
          Kopírování se nepovedlo. Označte odkaz v poli a zkopírujte ho ručně (Ctrl+C / ⌘C).
        </p>
      )}
    </div>
  );
}
