"use client";

import { LockKey, SignIn, UserPlus } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type AuthFormProps = {
  nextPath?: string;
  message?: string;
  mode?: AuthMode;
};

type AuthMode = "sign-in" | "sign-up";

function normalizeNextPath(nextPath?: string) {
  if (!nextPath) {
    return "/";
  }

  return nextPath.startsWith("/") ? nextPath : "/";
}

export function AuthForm({ nextPath, message, mode = "sign-in" }: AuthFormProps) {
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<string | null>(message ?? null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const safeNextPath = normalizeNextPath(nextPath);

  function buildModeHref(nextMode: AuthMode) {
    const params = new URLSearchParams();
    params.set("mode", nextMode);

    if (safeNextPath !== "/") {
      params.set("next", safeNextPath);
    }

    return `/auth?${params.toString()}`;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setIsSubmitting(true);
    setStatus(null);

    try {
      if (mode === "sign-in") {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          setStatus(error.message);
          return;
        }

        router.replace(safeNextPath);
        router.refresh();
        return;
      }

      const callbackUrl = `${window.location.origin}/auth/callback`;
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: callbackUrl,
        },
      });

      if (error) {
        setStatus(error.message);
        return;
      }

      if (data.session) {
        router.replace(safeNextPath);
        router.refresh();
        return;
      }

      setStatus("Cont creat. Verifica email-ul pentru confirmare, apoi conecteaza-te.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "A aparut o eroare de retea. Incearca din nou.";
      setStatus(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="ui-card ui-panel-frame mx-auto w-full max-w-[520px] p-5 sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <p className="role-pill role-pill-info inline-flex items-center gap-2">
          <LockKey size={12} weight="fill" /> authentication
        </p>

        <div className="inline-flex rounded-full border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] p-1">
          <Link
            href={buildModeHref("sign-in")}
            className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em] ${
              mode === "sign-in" ? "bg-[var(--ui-accent-soft)] text-[var(--ui-accent)]" : "text-[var(--ui-ink-muted)]"
            }`}
          >
            Sign in
          </Link>
          <Link
            href={buildModeHref("sign-up")}
            className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em] ${
              mode === "sign-up" ? "bg-[var(--ui-accent-soft)] text-[var(--ui-accent)]" : "text-[var(--ui-ink-muted)]"
            }`}
          >
            Sign up
          </Link>
        </div>
      </div>

      <h1 className="font-heading mt-4 text-3xl font-semibold tracking-tight text-[var(--ui-ink)]">
        {mode === "sign-in" ? "Welcome back" : "Create your account"}
      </h1>
      <p className="mt-2 text-sm text-[var(--ui-ink-soft)]">
        {mode === "sign-in"
          ? "Autentifica-te pentru a continua progresul din platforma."
          : "Creeaza un cont nou pentru a salva rezolvari, streak si XP."}
      </p>

      <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="auth-email" className="ui-meta-label">
            Email
          </label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="ui-input mt-2 h-11 w-full px-3 text-sm"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label htmlFor="auth-password" className="ui-meta-label">
            Password
          </label>
          <input
            id="auth-password"
            type="password"
            autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
            minLength={6}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="ui-input mt-2 h-11 w-full px-3 text-sm"
            placeholder="Minimum 6 characters"
          />
        </div>

        <button type="submit" disabled={isSubmitting} className="ui-button-primary inline-flex h-11 w-full items-center justify-center gap-2 px-4 text-xs font-semibold uppercase tracking-[0.08em] disabled:cursor-not-allowed disabled:opacity-70">
          {mode === "sign-in" ? <SignIn size={14} weight="bold" /> : <UserPlus size={14} weight="bold" />}
          {isSubmitting ? "Please wait..." : mode === "sign-in" ? "Sign in" : "Create account"}
        </button>
      </form>

      {status ? (
        <p className="mt-4 rounded-[12px] border border-[var(--ui-line)] bg-[var(--ui-surface-muted)] px-3 py-2 text-xs text-[var(--ui-ink-soft)]">
          {status}
        </p>
      ) : null}
    </section>
  );
}
