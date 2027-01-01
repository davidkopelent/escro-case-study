/** Wraps a skeleton so screen readers hear "Načítám…" instead of empty boxes. */
export function LoadingRegion({ label = "Načítám…", children }: { label?: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-live="polite" className="contents">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
