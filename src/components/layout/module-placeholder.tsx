import { ArrowUpRight, Blueprint, ClockCounterClockwise, GearSix, Lightning } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { Panel } from "@/components/ui/panel";
import { StatusPill } from "@/components/ui/status-pill";
import type { ModuleOutline } from "@/lib/mock-data";

type ModulePlaceholderProps = {
  module: ModuleOutline;
  route: string;
};

export function ModulePlaceholder({ module, route }: ModulePlaceholderProps) {
  return (
    <div className="space-y-4">
      <section className="ui-card ui-panel-frame relative overflow-hidden p-5 sm:p-7">
        <div className="ui-drift absolute -right-12 -top-10 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.24),rgba(37,99,235,0.02)_72%)] blur-3xl" />

        <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)] lg:items-end">
          <div>
            <StatusPill tone="cyan">Module blueprint</StatusPill>
            <p className="ui-meta-label mt-4">{route}</p>
            <h2 className="font-heading mt-2 max-w-[16ch] text-[clamp(2rem,5vw,3.5rem)] font-semibold leading-[1.02] tracking-tight text-[var(--ui-ink)]">
              {module.title}
            </h2>
            <p className="font-heading mt-3 text-[clamp(1.02rem,2vw,1.35rem)] font-semibold text-[var(--ui-ink-soft)]">{module.tagline}</p>
            <p className="mt-3 max-w-[68ch] text-sm leading-relaxed text-[var(--ui-ink-soft)] sm:text-base">{module.description}</p>

            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/dashboard" className="ui-button-primary inline-flex h-11 items-center gap-2 px-5 text-xs font-semibold uppercase tracking-[0.08em]">
                Inapoi la panou <ArrowUpRight size={14} weight="bold" />
              </Link>
              <button type="button" className="ui-button-secondary inline-flex h-11 items-center gap-2 px-5 text-xs font-semibold uppercase tracking-[0.08em]" aria-disabled="true">
                Configurare flux <GearSix size={14} />
              </button>
            </div>
          </div>

          <div className="ui-glass ui-card-frame rounded-[18px] border border-white/20 p-4">
            <p className="ui-meta-label">Execution intent</p>
            <p className="mt-2 text-sm font-semibold text-[var(--ui-ink)]">{module.milestone}</p>
            <p className="mt-3 inline-flex items-center gap-2 text-[0.56rem] font-semibold uppercase tracking-[0.14em] text-[var(--ui-accent)]">
              <ClockCounterClockwise size={12} /> iterative delivery mode
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.26fr)_minmax(320px,0.74fr)]">
        <Panel eyebrow="Scope" title="Ce acopera modulul" description="Am pastrat aceasta pagina ca blueprint operational, nu doar text de completare.">
          <div className="ui-stagger grid gap-3">
            {module.bullets.map((bullet) => (
              <article key={bullet} className="rounded-[14px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] px-4 py-3 text-sm leading-relaxed text-[var(--ui-ink-soft)]">
                {bullet}
              </article>
            ))}
          </div>
        </Panel>

        <Panel eyebrow="Architecture" title="Note tehnice" description="Deciziile raman aliniate cu planul de produs si implementare.">
          <div className="space-y-2.5">
            {module.techNotes.map((note) => (
              <article key={note} className="rounded-[14px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] p-3 text-sm leading-relaxed text-[var(--ui-ink-soft)]">
                <p className="flex items-start gap-2"><Blueprint size={14} className="mt-0.5 shrink-0 text-[var(--ui-accent)]" /> {note}</p>
              </article>
            ))}
          </div>
        </Panel>
      </div>

      <section className="ui-card ui-panel-frame p-4 sm:p-5">
        <div className="flex items-center gap-2 ui-meta-label">
          <Lightning size={13} className="text-[var(--ui-accent)]" /> Source map
        </div>
        <p className="mt-2 text-sm text-[var(--ui-ink-soft)]">
          Continutul este generat din <span className="font-mono text-[var(--ui-ink)]">docs/codex-platform-blueprint.md</span> si sincronizat cu directia de livrare.
        </p>
      </section>
    </div>
  );
}
