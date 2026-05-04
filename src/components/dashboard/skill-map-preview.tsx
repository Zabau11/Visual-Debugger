import { CompassTool } from "@phosphor-icons/react/dist/ssr";
import { Panel } from "@/components/ui/panel";
import { StatusPill } from "@/components/ui/status-pill";
import { skillMapEdges, skillMapNodes } from "@/lib/mock-data";

const nodeClassMap = {
  locked: "node-locked",
  unlocked: "node-unlocked",
  "in-progress": "node-in-progress",
  mastered: "node-mastered",
} as const;

export function SkillMapPreview() {
  const getNodeById = (id: string) => skillMapNodes.find((node) => node.id === id);
  const unlockedCount = skillMapNodes.filter((node) => node.state === "unlocked").length;
  const inProgressCount = skillMapNodes.filter((node) => node.state === "in-progress").length;
  const masteredCount = skillMapNodes.filter((node) => node.state === "mastered").length;

  return (
    <Panel
      eyebrow="Learning map"
      title="Harta cunoasterii"
      description="Traseu vizual intre fundamente si nivelele avansate, cu nodurile active in prim-plan."
    >
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_260px]">
        <div className="relative min-h-[340px] overflow-hidden rounded-[20px] border border-[var(--ui-line)] bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.2),transparent_35%),rgba(255,255,255,0.92)] p-3">
          <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
            {skillMapEdges.map(([fromId, toId]) => {
              const from = getNodeById(fromId);
              const to = getNodeById(toId);

              if (!from || !to) {
                return null;
              }

              return <line key={`${fromId}-${toId}`} stroke="rgba(100, 116, 139, 0.3)" strokeWidth="1.4" x1={`${from.x}%`} x2={`${to.x}%`} y1={`${from.y}%`} y2={`${to.y}%`} />;
            })}
          </svg>

          {skillMapNodes.map((node) => (
            <div key={node.id} className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-[14px] border px-3 py-2 ${nodeClassMap[node.state]}`} style={{ left: `${node.x}%`, top: `${node.y}%` }}>
              <p className="text-[0.52rem] font-semibold uppercase tracking-[0.14em] text-[var(--ui-ink-muted)]">{node.cluster}</p>
              <p className="mt-1 text-xs font-semibold text-[var(--ui-ink)]">{node.label}</p>
            </div>
          ))}
        </div>

        <div className="space-y-3">
          <article className="rounded-[16px] border border-[rgba(30,64,175,0.3)] bg-[rgba(30,64,175,0.1)] p-4">
            <StatusPill tone="cyan">Nod de frontiera</StatusPill>
            <h3 className="font-heading mt-3 text-lg font-semibold text-[var(--ui-ink)]">Fereastra glisanta</h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ui-ink-soft)]">Optimizare secventiala recomandata pentru lotul urmator.</p>
          </article>

          <article className="rounded-[16px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] p-4 text-xs text-[var(--ui-ink-soft)]">
            <p className="flex items-center gap-2 text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-[var(--ui-ink-muted)]"><CompassTool size={12} className="text-[var(--ui-accent)]" /> rezumat progres</p>
            <div className="mt-3 space-y-2">
              <p className="flex items-center justify-between"><span>Stapanit</span><span className="font-semibold text-[var(--ui-success)]">{masteredCount}</span></p>
              <p className="flex items-center justify-between"><span>In progres</span><span className="font-semibold text-[var(--ui-accent)]">{inProgressCount}</span></p>
              <p className="flex items-center justify-between"><span>Deblocat</span><span className="font-semibold text-[var(--ui-ink)]">{unlockedCount}</span></p>
            </div>
          </article>
        </div>
      </div>
    </Panel>
  );
}
