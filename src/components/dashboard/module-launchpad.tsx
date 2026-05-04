import { ArrowUpRight, Stack, Waveform } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { Panel } from "@/components/ui/panel";
import { StatusPill } from "@/components/ui/status-pill";
import { launchpadCards } from "@/lib/mock-data";

export function ModuleLaunchpad() {
  return (
    <Panel
      eyebrow="Module orchestration"
      title="Rampa de module"
      description="Suprafata centrala pentru lansarea traseelor, laboratorului si zonelor competitive."
    >
      <div className="grid gap-3 md:grid-cols-2">
        {launchpadCards.map((card, index) => (
          <Link
            key={card.title}
            href={card.href}
            className={`group rounded-[18px] border p-5 transition hover:-translate-y-[1px] hover:border-[var(--ui-line-strong)] ${
              index === 0 ? "md:col-span-2 border-[var(--ui-line-strong)] bg-[var(--ui-accent-soft)]" : "border-[var(--ui-line)] bg-[var(--ui-surface-muted)]"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <StatusPill tone={index === 0 ? "cyan" : "neutral"}>{card.status}</StatusPill>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--ui-line)] bg-white text-[var(--ui-ink-muted)]">
                {index === 1 ? <Waveform size={14} /> : <Stack size={14} />}
              </span>
            </div>

            <h3 className="font-heading mt-4 text-2xl font-semibold tracking-tight text-[var(--ui-ink)]">{card.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ui-ink-soft)]">{card.description}</p>

            <p className="mt-5 inline-flex items-center gap-1 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-[var(--ui-accent)]">
              Deschide modul <ArrowUpRight size={13} />
            </p>
          </Link>
        ))}
      </div>
    </Panel>
  );
}
