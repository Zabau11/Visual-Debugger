"use client";

import { ActivityIcon, ClockCountdown, CodeBlock, Lightning, Sparkle, TerminalWindow } from "@phosphor-icons/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { studentProfileProgress } from "@/lib/mock-data";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
});

const starterCode = `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int a, b;
    if (!(cin >> a >> b)) return 0;

    cout << (a + b) << "\\n";
    return 0;
}
`;

type CompileResponse = {
  ok: boolean;
  stage: "compile" | "run";
  stdout: string;
  stderr: string;
  exitCode: number;
  timedOut?: boolean;
  message?: string;
};

const executionSignals = [
  "Queue monitor: healthy",
  "Compiler pool: 5 runners",
  "Sandbox policy: strict",
  "Latency budget: 2s",
];

export function DashboardPage() {
  const [code, setCode] = useState(starterCode);
  const [input, setInput] = useState("2 7");
  const [output, setOutput] = useState("Ready. Click Run C++ to compile and execute.");
  const [isRunning, setIsRunning] = useState(false);

  const profileInitials = studentProfileProgress.studentName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const runCpp = async () => {
    setIsRunning(true);
    setOutput("Compiling...");

    try {
      const response = await fetch("/api/compile-cpp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ code, input }),
      });

      const data = (await response.json()) as CompileResponse;
      if (!response.ok || !data.ok) {
        const message = data.message ?? `Failed at ${data.stage} stage.`;
        const details = [data.stderr, data.stdout].filter(Boolean).join("\n");
        setOutput(`${message}${details ? `\n\n${details}` : ""}`);
        return;
      }

      const stdoutBlock = data.stdout.trim().length > 0 ? data.stdout : "(empty)";
      const stderrBlock = data.stderr.trim().length > 0 ? data.stderr : "(empty)";
      setOutput([
        `Stage: ${data.stage}`,
        `Exit code: ${data.exitCode}`,
        "",
        `stdout:\n${stdoutBlock}`,
        "",
        `stderr:\n${stderrBlock}`,
      ].join("\n"));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected error";
      setOutput(`Request failed: ${message}`);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="space-y-4">
      <section className="ui-card ui-panel-frame overflow-hidden p-5 sm:p-6 lg:p-7">
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,0.75fr)]">
          <div>
            <p className="role-pill role-pill-info inline-flex items-center gap-2">
              <Sparkle size={12} weight="fill" /> runtime orchestration
            </p>
            <h1 className="font-heading mt-4 max-w-[18ch] text-4xl leading-[1.02] tracking-tight text-[var(--ui-ink)] sm:text-5xl">
              C++ workspace cu telemetry live, nu doar un editor static.
            </h1>
            <p className="mt-4 max-w-[64ch] text-sm leading-relaxed text-[var(--ui-ink-soft)] sm:text-base">
              Fluxul de lucru separa clar compilarea, rularea si analiza output-ului. In paralel, echipa vede starea runner-elor si
              calitatea sesiunii active.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-[1.05fr_0.95fr]">
              <div className="rounded-[16px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] p-4">
                <p className="ui-meta-label">Build node</p>
                <p className="font-heading mt-1 text-2xl font-semibold tracking-tight text-[var(--ui-ink)]">EU-2 Operational</p>
                <p className="mt-1 text-xs text-[var(--ui-ink-muted)]">Rulare securizata pentru compilare C++ si validare output.</p>
              </div>
              <div className="rounded-[16px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] p-4">
                <p className="ui-meta-label">Sesiuni azi</p>
                <p className="ui-kpi-value mt-1 text-2xl">37</p>
                <p className="mt-1 text-xs text-[var(--ui-ink-muted)]">Median latency 147ms · timeout policy 2s</p>
              </div>
            </div>
          </div>

          <aside className="ui-glass rounded-[20px] border border-white/20 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="ui-meta-label">Command stream</p>
              <span className="ui-breathe inline-flex h-2.5 w-2.5 rounded-full bg-[var(--ui-success)]" />
            </div>

            <div className="mt-3 rounded-[14px] border border-[var(--ui-line)] bg-white/90 p-3 text-sm text-[var(--ui-ink)]">
              <p className="text-[0.56rem] font-semibold uppercase tracking-[0.14em] text-[var(--ui-ink-muted)]">Active command</p>
              <p className="mt-1 font-mono text-xs text-[var(--ui-ink-soft)]">
                run cpp --stdin &quot;session-a&quot;<span className="ui-caret">|</span>
              </p>
            </div>

            <div className="mt-3 space-y-2">
              {executionSignals.map((signal) => (
                <p key={signal} className="flex items-center gap-2 rounded-[12px] border border-[var(--ui-line)] bg-white/86 px-3 py-2 text-xs text-[var(--ui-ink-soft)]">
                  <ActivityIcon size={13} className="text-[var(--ui-accent)]" /> {signal}
                </p>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/settings" className="ui-button-secondary inline-flex h-10 items-center gap-2 px-3 text-[0.62rem] font-semibold uppercase tracking-[0.12em]">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--ui-accent-soft)] text-[0.58rem] font-black text-[var(--ui-accent)]">
                  {profileInitials}
                </span>
                profil
              </Link>
              <button type="button" className="ui-button-primary inline-flex h-10 items-center gap-2 px-3 text-[0.62rem] font-semibold uppercase tracking-[0.12em]">
                <Lightning size={13} weight="fill" /> optimize queue
              </button>
            </div>
          </aside>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.28fr)_minmax(320px,0.72fr)]">
        <article className="ui-card ui-panel-frame p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="ui-meta-label">Code surface</p>
              <h2 className="font-heading mt-1 text-xl font-semibold tracking-tight text-[var(--ui-ink)] sm:text-2xl">Active source</h2>
            </div>

            <button
              type="button"
              className="ui-button-primary tactile inline-flex h-11 items-center justify-center gap-2 px-5 text-xs font-semibold uppercase tracking-[0.08em] disabled:cursor-not-allowed disabled:opacity-70"
              onClick={runCpp}
              disabled={isRunning}
            >
              <CodeBlock size={15} weight="fill" />
              {isRunning ? "Running..." : "Run C++"}
            </button>
          </div>

          <div className="overflow-hidden rounded-[16px] border border-[rgba(148,163,184,0.4)] bg-[#0b1220] shadow-[inset_0_0_0_1px_rgba(148,163,184,0.18)]">
            <MonacoEditor
              height="min(62dvh, 680px)"
              defaultLanguage="cpp"
              language="cpp"
              value={code}
              loading={<div className="p-4 font-mono text-sm text-[#e2e8f0]">Loading editor...</div>}
              onChange={(value) => setCode(value ?? "")}
              options={{
                fontFamily: "var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                fontSize: 14,
                minimap: { enabled: false },
                smoothScrolling: true,
                cursorBlinking: "smooth",
                scrollBeyondLastLine: false,
                wordWrap: "off",
                tabSize: 2,
                insertSpaces: true,
                automaticLayout: true,
                lineNumbersMinChars: 3,
                padding: { top: 12, bottom: 12 },
                renderLineHighlight: "all",
              }}
              theme="vs-dark"
            />
          </div>
        </article>

        <aside className="grid gap-4">
          <article className="ui-card ui-panel-frame p-4 sm:p-5">
            <label htmlFor="compiler-input" className="ui-meta-label">
              Program input
            </label>
            <p className="mt-1 text-xs text-[var(--ui-ink-muted)]">Valorile din stdin pentru sesiunea curenta</p>
            <textarea
              id="compiler-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              spellCheck={false}
              className="ui-input mt-3 h-28 w-full resize-y px-3 py-2 font-mono text-sm"
              aria-label="stdin input"
            />
          </article>

          <article className="ui-card ui-panel-frame p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="ui-meta-label">Compiler output</p>
              <p className="inline-flex items-center gap-1.5 text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">
                <ClockCountdown size={12} /> live
              </p>
            </div>

            {isRunning ? (
              <div className="space-y-2">
                <div className="ui-shimmer h-4 rounded" />
                <div className="ui-shimmer h-4 w-[86%] rounded" />
                <div className="ui-shimmer h-4 w-[72%] rounded" />
              </div>
            ) : (
              <pre className="max-h-[330px] min-h-[180px] overflow-auto rounded-[14px] border border-[rgba(148,163,184,0.4)] bg-[#0b1220] p-4 font-mono text-xs leading-6 text-[#e2e8f0]">
                {output}
              </pre>
            )}

            {!isRunning && output.includes("failed") ? (
              <p className="mt-3 rounded-[12px] border border-[rgba(159,18,57,0.32)] bg-[rgba(159,18,57,0.08)] px-3 py-2 text-xs text-[var(--ui-danger)]">
                Rularea a raportat erori. Verifica mesajele din stderr.
              </p>
            ) : null}
          </article>

          <article className="ui-card ui-panel-frame p-4 sm:p-5">
            <p className="ui-meta-label">Execution timeline</p>
            <div className="mt-3 space-y-2">
              <p className="rounded-[12px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] px-3 py-2 text-xs text-[var(--ui-ink-soft)]">
                Stage 1: Parse input and validate constraints.
              </p>
              <p className="rounded-[12px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] px-3 py-2 text-xs text-[var(--ui-ink-soft)]">
                Stage 2: Compile with optimized flags.
              </p>
              <p className="rounded-[12px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] px-3 py-2 text-xs text-[var(--ui-ink-soft)]">
                Stage 3: Run sandbox and produce stdout/stderr traces.
              </p>
            </div>
          </article>
        </aside>
      </section>

      <section className="ui-card ui-panel-frame p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-[var(--ui-ink-muted)]">Signal tape</p>
          <TerminalWindow size={15} className="text-[var(--ui-accent)]" />
        </div>

        <div className="mt-3 overflow-hidden rounded-[14px] border border-[var(--ui-line)] bg-white/86 p-2">
          <div className="ui-marquee-track flex w-[200%] gap-2">
            {[...executionSignals, ...executionSignals].map((item, index) => (
              <span key={`${item}-${index}`} className="inline-flex h-9 items-center rounded-full border border-[var(--ui-line)] bg-white px-3 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-[var(--ui-ink-muted)]">
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
