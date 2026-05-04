type PanelProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  className?: string;
  children: React.ReactNode;
};

export function Panel({ eyebrow, title, description, className = "", children }: PanelProps) {
  return (
    <section className={`ui-card ui-panel-frame relative overflow-hidden p-5 text-[var(--ui-ink)] sm:p-6 ${className}`}>
      {(eyebrow || title || description) && (
        <header className="relative z-10 mb-5 space-y-2.5 border-b border-[var(--ui-line)] pb-4">
          {eyebrow ? <p className="ui-meta-label text-[var(--ui-accent)]">{eyebrow}</p> : null}
          {title ? <h2 className="font-heading text-[1.5rem] font-semibold tracking-tight text-[var(--ui-ink)] sm:text-[1.8rem]">{title}</h2> : null}
          {description ? <p className="max-w-[70ch] text-sm leading-relaxed text-[var(--ui-ink-muted)] sm:text-base">{description}</p> : null}
        </header>
      )}
      <div className="relative z-10">{children}</div>
    </section>
  );
}
