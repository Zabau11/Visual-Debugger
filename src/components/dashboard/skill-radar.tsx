import { ChartBar } from "@phosphor-icons/react/dist/ssr";
import { Panel } from "@/components/ui/panel";
import { skillRadar } from "@/lib/mock-data";

const center = 160;
const radius = 110;

function polarToCartesian(angle: number, value: number) {
  const scaledRadius = (radius * value) / 100;
  const x = center + scaledRadius * Math.cos(angle);
  const y = center + scaledRadius * Math.sin(angle);

  return `${x},${y}`;
}

export function SkillRadar() {
  const angles = skillRadar.map((_, index) => -Math.PI / 2 + (index * Math.PI * 2) / skillRadar.length);
  const polygonPoints = skillRadar.map((item, index) => polarToCartesian(angles[index], item.value)).join(" ");
  const averageScore = Math.round(skillRadar.reduce((total, item) => total + item.value, 0) / skillRadar.length);

  return (
    <Panel
      eyebrow="Analysis"
      title="Radar de competente"
      description="Scan tehnic pe axe stabile pentru performanta, acuratete si viteza de executie."
    >
      <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="flex items-center justify-center rounded-[18px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] p-3">
          <svg className="h-[280px] w-[280px]" viewBox="0 0 320 320" aria-label="Grafic radar al competentelor">
            {[30, 55, 80, 100].map((ring) => {
              const ringPoints = angles.map((angle) => polarToCartesian(angle, ring)).join(" ");
              return <polygon key={ring} fill="none" points={ringPoints} stroke="rgba(100, 116, 139, 0.24)" strokeWidth="1" />;
            })}

            {angles.map((angle, index) => {
              const axisPoint = polarToCartesian(angle, 100).split(",");
              return <line key={skillRadar[index].label} stroke="rgba(100, 116, 139, 0.2)" strokeWidth="1" x1={center} x2={axisPoint[0]} y1={center} y2={axisPoint[1]} />;
            })}

            <polygon fill="rgba(59, 130, 246, 0.2)" points={polygonPoints} stroke="rgba(30, 64, 175, 0.82)" strokeWidth="2.4" />

            {skillRadar.map((item, index) => {
              const point = polarToCartesian(angles[index], item.value).split(",");
              const labelPoint = polarToCartesian(angles[index], 118).split(",");

              return (
                <g key={item.label}>
                  <circle cx={point[0]} cy={point[1]} fill="#1E40AF" r="4.2" />
                  <text fill="#64748B" fontFamily="var(--font-body)" fontSize="11" fontWeight="700" textAnchor="middle" x={labelPoint[0]} y={labelPoint[1]}>
                    {item.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="space-y-2.5">
          <article className="rounded-[16px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] p-4">
            <p className="inline-flex items-center gap-2 text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-[var(--ui-ink-muted)]"><ChartBar size={12} className="text-[var(--ui-accent)]" /> indice general</p>
            <p className="font-heading mt-1 text-3xl font-semibold text-[var(--ui-ink)]">{averageScore}%</p>
            <p className="text-xs text-[var(--ui-ink-muted)]">Media curenta pe competentele monitorizate</p>
          </article>

          {skillRadar.map((item) => (
            <article key={item.label} className="rounded-[14px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] p-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-[var(--ui-ink)]">{item.label}</p>
                <p className="text-sm font-semibold text-[var(--ui-accent)]">{item.value}%</p>
              </div>
              <div className="mt-2 h-2 rounded-full bg-[rgba(15,23,42,0.12)]">
                <div className="h-2 rounded-full bg-[linear-gradient(90deg,#3b82f6,#1e40af)]" style={{ width: `${item.value}%` }} />
              </div>
            </article>
          ))}
        </div>
      </div>
    </Panel>
  );
}
