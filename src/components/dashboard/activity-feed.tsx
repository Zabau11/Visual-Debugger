import { BellRinging } from "@phosphor-icons/react/dist/ssr";
import { Panel } from "@/components/ui/panel";
import { activityFeed } from "@/lib/mock-data";

const signalStyles = [
  "border-[rgba(30,64,175,0.3)] bg-[rgba(30,64,175,0.12)] text-[var(--ui-accent)]",
  "border-[rgba(22,101,52,0.3)] bg-[rgba(22,101,52,0.1)] text-[var(--ui-success)]",
  "border-[rgba(146,64,14,0.34)] bg-[rgba(146,64,14,0.12)] text-[var(--ui-warning)]",
  "border-[var(--ui-line)] bg-[var(--ui-surface-muted)] text-[var(--ui-ink-muted)]",
];

export function ActivityFeed() {
  return (
    <Panel
      eyebrow="Activity"
      title="Flux contextual"
      description="Semnale esentiale ordonate pentru decizii rapide pe parcursul zilei."
      className="h-full"
    >
      <div className="space-y-2.5">
        {activityFeed.map((item, index) => (
          <article key={`${item.title}-${item.time}`} className="rounded-[14px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] p-3">
            <div className="flex items-start gap-3">
              <div className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[0.58rem] font-black uppercase tracking-[0.12em] ${signalStyles[index % signalStyles.length]}`}>
                S
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-heading text-sm font-semibold text-[var(--ui-ink)]">{item.title}</p>
                  <span className="text-[0.56rem] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">{item.time}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ui-ink-soft)]">{item.detail}</p>
              </div>
            </div>
          </article>
        ))}
      </div>

      <p className="mt-4 inline-flex items-center gap-2 text-[0.56rem] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">
        <BellRinging size={12} className="text-[var(--ui-accent)]" /> feed refresh la 20s
      </p>
    </Panel>
  );
}
