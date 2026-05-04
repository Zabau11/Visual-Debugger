type StatusTone = "neutral" | "cyan" | "mint" | "amber";

const toneClasses: Record<StatusTone, string> = {
  neutral: "border-[var(--ui-line)] bg-[var(--ui-surface-muted)] text-[var(--ui-ink-muted)]",
  cyan: "role-pill-info",
  mint: "role-pill-success",
  amber: "role-pill-warning",
};

type StatusPillProps = {
  children: React.ReactNode;
  tone?: StatusTone;
};

export function StatusPill({ children, tone = "neutral" }: StatusPillProps) {
  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1.5 text-[0.58rem] font-semibold uppercase tracking-[0.18em] ${toneClasses[tone]}`}>
      {children}
    </span>
  );
}
