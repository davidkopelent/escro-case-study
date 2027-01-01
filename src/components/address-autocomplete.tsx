"use client";

import { CircleCheck, LoaderCircle } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Address as edited in a form: text plus the RÚIAN code and time of selection when picked from suggestions. */
export type AddressInputValue = { text: string; code: string | null; verifiedAt: string | null };

type Suggestion = { label: string; code: string };
type Status = "idle" | "loading" | "results" | "empty" | "error";

const MIN_CHARS = 3;
const DEBOUNCE_MS = 300;
const CLIENT_TIMEOUT_MS = 5000;

/**
 * Address input with RÚIAN suggestions (ARIA combobox). Picking a suggestion stores its code; typing clears it,
 * so a manually entered or edited address is always saved as unverified. Never blocks the form: when the
 * service fails or finds nothing, the typed text is used as is.
 */
export function AddressAutocomplete({
  id,
  name,
  value,
  onChange,
  onBlur,
  invalid,
  describedBy,
  placeholder,
}: {
  id: string;
  /** When set, the text input and hidden `${name}Code` / `${name}VerifiedAt` inputs take part in a native form. */
  name?: string;
  value: AddressInputValue;
  onChange: (value: AddressInputValue) => void;
  onBlur?: () => void;
  invalid?: boolean;
  describedBy?: string;
  placeholder?: string;
}) {
  const listId = useId();
  const statusId = `${id}-ruian-status`;
  const [query, setQuery] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const requestRef = useRef<AbortController | null>(null);

  // Fetch suggestions for what the user typed, after a short pause. `query` is null after a selection.
  useEffect(() => {
    if (query === null) return;
    requestRef.current?.abort();
    const text = query.trim();
    if (text.length < MIN_CHARS) return;
    const controller = new AbortController();
    requestRef.current = controller;
    const timer = setTimeout(async () => {
      setStatus("loading");
      const timeout = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
      try {
        const response = await fetch(`/api/ruian/suggest?${new URLSearchParams({ text })}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(String(response.status));
        const body = (await response.json()) as { suggestions: Suggestion[] };
        setSuggestions(body.suggestions);
        setActive(-1);
        setStatus(body.suggestions.length > 0 ? "results" : "empty");
      } catch {
        // Superseded by a newer query: that request takes over the status.
        if (requestRef.current !== controller) return;
        setSuggestions([]);
        setStatus("error");
      } finally {
        clearTimeout(timeout);
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function type(text: string) {
    onChange({ text, code: null, verifiedAt: null });
    if (text.trim().length < MIN_CHARS) {
      requestRef.current?.abort();
      setStatus("idle");
      setSuggestions([]);
    }
    setQuery(text);
    setOpen(true);
  }

  function select(suggestion: Suggestion) {
    onChange({ text: suggestion.label, code: suggestion.code, verifiedAt: new Date().toISOString() });
    setQuery(null);
    setOpen(false);
    setSuggestions([]);
    setStatus("idle");
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    const hasOptions = status === "results" && suggestions.length > 0;
    if (event.key === "ArrowDown" && hasOptions) {
      event.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % suggestions.length);
    } else if (event.key === "ArrowUp" && hasOptions) {
      event.preventDefault();
      setOpen(true);
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (event.key === "Enter" && open && hasOptions && active >= 0) {
      // Pick the highlighted address instead of submitting the form.
      event.preventDefault();
      select(suggestions[active]);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      setActive(-1);
    }
  }

  const showPanel = open && status !== "idle";
  const verified = value.code !== null;
  const manual = !verified && value.text.trim().length > 0 && !showPanel;

  return (
    <div className="relative flex flex-col gap-1.5">
      <Input
        id={id}
        name={name}
        value={value.text}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showPanel && status === "results"}
        aria-controls={listId}
        aria-activedescendant={showPanel && active >= 0 ? `${listId}-${active}` : undefined}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={[describedBy, statusId].filter(Boolean).join(" ")}
        onChange={(event) => type(event.target.value)}
        onKeyDown={onKeyDown}
        onFocus={() => query !== null && setOpen(true)}
        onBlur={() => {
          setOpen(false);
          setActive(-1);
          onBlur?.();
        }}
      />
      {name && (
        <>
          <input type="hidden" name={`${name}Code`} value={value.code ?? ""} />
          <input type="hidden" name={`${name}VerifiedAt`} value={value.verifiedAt ?? ""} />
        </>
      )}

      {showPanel && (
        <div
          className="absolute top-12 right-0 left-0 z-20 overflow-hidden rounded-md border bg-card shadow-md"
          // Keep focus in the input for the whole panel (options and the list's scrollbar), so blur does not
          // close the list before a click lands or while the list is being scrolled.
          onMouseDown={(event) => event.preventDefault()}
        >
          {status === "loading" && (
            <p className="flex min-h-11 items-center gap-2 px-3 text-sm text-muted-foreground">
              <LoaderCircle aria-hidden className="size-4 animate-spin" />
              Hledám adresy…
            </p>
          )}
          {status === "empty" && <p className="px-3 py-3 text-sm">Adresu jsme nenašli — můžete ji zadat ručně.</p>}
          {status === "error" && (
            <p className="px-3 py-3 text-sm">Vyhledávání adres teď nefunguje — adresu můžete zadat ručně.</p>
          )}
          {status === "results" && (
            <ul
              id={listId}
              role="listbox"
              aria-label="Návrhy adres z RÚIAN"
              className="max-h-[min(18rem,45dvh)] overflow-y-auto overscroll-contain py-1"
            >
              {suggestions.map((suggestion, i) => (
                <li
                  key={suggestion.code}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onClick={() => select(suggestion)}
                  onMouseEnter={() => setActive(i)}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center px-3 text-sm",
                    i === active && "bg-secondary",
                  )}
                >
                  {suggestion.label}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <p id={statusId} aria-live="polite" className="text-xs">
        {verified && (
          <span className="flex items-center gap-1 text-success-foreground">
            <CircleCheck aria-hidden className="size-3.5" />
            Adresa ověřená v RÚIAN
          </span>
        )}
        {manual && (
          <span className="text-muted-foreground">
            Zadáno ručně — uloží se jako neověřená. Pro ověření vyberte adresu z nabídky.
          </span>
        )}
        {showPanel && status === "results" && (
          <span className="sr-only">
            {suggestions.length === 1 ? "Nalezena 1 adresa." : `Nalezeno adres: ${suggestions.length}.`} Vyberte šipkami
            a potvrďte klávesou Enter.
          </span>
        )}
      </p>
    </div>
  );
}
