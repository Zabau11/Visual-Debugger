import { ClockCounterClockwise, TrendUp } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { Panel } from "@/components/ui/panel";
import { StatusPill } from "@/components/ui/status-pill";
import { dailyFocus } from "@/lib/mock-data";

const progressByItem = [82, 66, 48];

export function PriorityQueue() {
  return (
    <Panel
      eyebrow="Daily execution"
      title="Coada de focus"
      description="Ordine clara de lucru pentru a minimiza context switching-ul in sesiunea curenta."
    >
      <div className="space-y-3">
        {dailyFocus.map((item, index) => (
          <Link key={item.title} href={item.href} className="group block rounded-[16px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] p-4 transition hover:-translate-y-[1px] hover:border-[var(--ui-line-strong)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[0.56rem] font-semibold uppercase tracking-[0.14em] text-[var(--ui-ink-muted)]">Task {index + 1}</p>
                <p className="mt-1 font-heading text-base font-semibold text-[var(--ui-ink)]">{item.title}</p>
                <p className="mt-1 text-sm text-[var(--ui-ink-soft)]">{item.subtitle}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusPill tone={index === 0 ? "cyan" : index === 1 ? "mint" : "amber"}>{item.status}</StatusPill>
                <p className="inline-flex items-center gap-1 text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">
                  <ClockCounterClockwise size={12} /> {item.meta}
                </p>
              </div>
            </div>

            <div className="mt-3 h-2 rounded-full bg-[rgba(15,23,42,0.12)]">
              <div className="h-2 rounded-full bg-[linear-gradient(90deg,#3b82f6,#1e40af)]" style={{ width: `${progressByItem[index]}%` }} />
            </div>

            <p className="mt-2 inline-flex items-center gap-1 text-[0.56rem] font-semibold uppercase tracking-[0.12em] text-[var(--ui-accent)]">
              <TrendUp size={12} /> progres live
            </p>
          </Link>
        ))}
      </div>
    </Panel>
  );
}
