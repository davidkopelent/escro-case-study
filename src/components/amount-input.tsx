"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";

/** Groups thousands with spaces while typing: "8250000" → "8 250 000". Keeps one decimal comma. */
export function formatAmountInput(raw: string): string {
  const cleaned = raw.replace(/[^\d,]/g, "");
  const [integer, ...rest] = cleaned.split(",");
  const grouped = integer.replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return rest.length > 0 ? `${grouped},${rest.join("").slice(0, 2)}` : grouped;
}

const countDigits = (value: string) => value.replace(/[^\d,]/g, "").length;

type Props = Omit<React.ComponentProps<typeof Input>, "value" | "defaultValue" | "onChange" | "type"> & {
  /** Currency shown inside the field, e.g. "Kč". */
  suffix: string;
  /** Initial amount when editing, e.g. 7500000 → "7 500 000". */
  defaultAmount?: number;
};

export function AmountInput({ suffix, defaultAmount, ...props }: Props) {
  const [value, setValue] = useState(() =>
    defaultAmount === undefined ? "" : formatAmountInput(String(defaultAmount).replace(".", ",")),
  );
  const ref = useRef<HTMLInputElement>(null);
  // Digits left of the caret, so the caret stays put when spaces are inserted.
  const caretDigits = useRef<number | null>(null);

  useLayoutEffect(() => {
    const input = ref.current;
    if (!input || caretDigits.current === null) return;
    let position = 0;
    let seen = 0;
    while (position < value.length && seen < caretDigits.current) {
      if (/[\d,]/.test(value[position])) seen++;
      position++;
    }
    input.setSelectionRange(position, position);
    caretDigits.current = null;
  }, [value]);

  return (
    <div className="relative">
      <Input
        {...props}
        ref={ref}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={value}
        className="pr-10 tabular-nums"
        onChange={(event) => {
          const input = event.currentTarget;
          caretDigits.current = countDigits(input.value.slice(0, input.selectionStart ?? input.value.length));
          setValue(formatAmountInput(input.value));
        }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground"
      >
        {suffix}
      </span>
    </div>
  );
}
