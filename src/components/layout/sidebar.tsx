import { ArrowUpRight, ChartLineUp, ClockCounterClockwise, Lightning, Sparkle, Timer } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { dailyFocus, duelInvites, nextStep } from "@/lib/mock-data";

export function Sidebar() {
  return (
    <aside className="ui-surface ui-shell-frame sticky top-3 h-[calc(100dvh-10.8rem)] p-4">
      <div className="flex h-full flex-col gap-4 overflow-hidden">
        <section className="ui-card ui-card-frame p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="ui-meta-label">Live operations</p>
            <span className="ui-breathe inline-flex h-2.5 w-2.5 rounded-full bg-[var(--ui-success)]" />
          </div>
          <p className="mt-2 text-sm text-[var(--ui-ink-soft)]">Node EU-2 ruleaza stabil pentru compilari, dueluri si sesiuni sincronizate.</p>

          <div className="ui-stagger mt-4 grid gap-2">
            <div className="rounded-[14px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] px-3 py-2">
              <p className="ui-meta-label">Latency</p>
              <p className="ui-kpi-value mt-1 text-base">147ms</p>
            </div>
            <div className="rounded-[14px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] px-3 py-2">
              <p className="ui-meta-label">Compiler queue</p>
              <p className="ui-kpi-value mt-1 text-base">5 jobs</p>
            </div>
          </div>
        </section>

        <section className="ui-card ui-card-frame min-h-0 flex-1 p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="ui-meta-label">Priority stream</p>
            <Sparkle size={16} className="text-[var(--ui-accent)]" />
          </div>

          <div className="mt-3 space-y-2 overflow-auto pr-1">
            {dailyFocus.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="group block rounded-[14px] border border-[var(--ui-line)] bg-white/94 px-3 py-3 transition hover:-translate-y-[1px] hover:border-[var(--ui-line-strong)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-[var(--ui-ink)]">{item.title}</p>
                  <ArrowUpRight size={14} className="text-[var(--ui-ink-muted)] transition group-hover:text-[var(--ui-accent)]" />
                </div>
                <p className="mt-1 text-xs text-[var(--ui-ink-muted)]">{item.subtitle}</p>
                <p className="mt-2 text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-[var(--ui-accent)]">{item.meta}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="ui-card ui-card-frame p-4">
          <div className="flex items-center gap-2">
            <Lightning size={16} className="text-[var(--ui-accent)]" />
            <p className="ui-meta-label">Next AI handoff</p>
          </div>
          <p className="mt-2 text-sm font-semibold text-[var(--ui-ink)]">{nextStep.title}</p>
          <p className="mt-1 text-xs text-[var(--ui-ink-muted)]">{nextStep.summary}</p>

          <div className="mt-3 flex flex-wrap gap-2 text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-[var(--ui-ink-muted)]">
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--ui-line)] px-2.5 py-1"><Timer size={12} /> {nextStep.eta}</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--ui-line)] px-2.5 py-1"><ChartLineUp size={12} /> {nextStep.reward}</span>
          </div>

          <div className="mt-3 border-t border-[var(--ui-line)] pt-3">
            <p className="text-[0.58rem] uppercase tracking-[0.14em] text-[var(--ui-ink-muted)]">Duel invite</p>
            <p className="mt-1 text-xs font-semibold text-[var(--ui-ink)]">{duelInvites[0].opponent} · {duelInvites[0].mode}</p>
            <p className="mt-1 inline-flex items-center gap-1 text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-[var(--ui-accent)]"><ClockCounterClockwise size={11} /> {duelInvites[0].startsIn}</p>
          </div>
        </section>
      </div>
    </aside>
  );
}
