import { MvpDebuggerWorkspace } from "@/components/debugger/mvp-debugger-workspace";

export default function HomePage() {
  return (
    <main className="min-h-[100dvh] bg-[var(--ui-bg)]">
      <MvpDebuggerWorkspace />
    </main>
  );
}
