"use client";

import {
  BracketsCurly,
  CrosshairSimple,
  Flask,
  GearSix,
  HouseLine,
  Path,
  SignOut,
  Trophy,
  UsersThree,
  Waves,
  MagnifyingGlass,
} from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navigationItems } from "@/lib/navigation";
import { studentProfileProgress } from "@/lib/mock-data";

const iconMap = {
  "/dashboard": HouseLine,
  "/paths": Path,
  "/problems": BracketsCurly,
  "/playground": Flask,
  "/contests": Trophy,
  "/arena": CrosshairSimple,
  "/community": UsersThree,
  "/settings": GearSix,
} as const;

export function Topbar() {
  const pathname = usePathname();

  const current = navigationItems.find((item) =>
    item.href === "/dashboard" ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`),
  );

  const profileInitials = studentProfileProgress.studentName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="ui-surface ui-shell-frame sticky top-3 z-20 px-4 py-4 sm:px-6 sm:py-5">
      <div className="grid gap-4 xl:grid-cols-[auto_minmax(0,1fr)_auto] xl:items-center">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="ui-button-primary inline-flex h-9 w-9 items-center justify-center rounded-xl text-[0.62rem] font-black tracking-[0.14em]">CX</span>
            <div>
              <p className="font-heading text-lg font-semibold tracking-tight text-[var(--ui-ink)]">Codex Control</p>
              <p className="ui-meta-label">Enterprise workspace</p>
            </div>
          </div>
        </div>

        <nav className="flex gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {navigationItems.map((item) => {
            const Icon = iconMap[item.href as keyof typeof iconMap] ?? Waves;
            const isActive =
              item.href === "/dashboard" ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`ui-nav-pill inline-flex h-11 shrink-0 items-center gap-2.5 px-3 text-xs font-semibold uppercase tracking-[0.08em] ${
                  isActive ? "ui-nav-pill-active" : ""
                }`}
              >
                <Icon size={16} weight={isActive ? "fill" : "regular"} />
                <span className="hidden md:inline">{item.label}</span>
                <span className="md:hidden">{item.shortLabel}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <label className="ui-glass hidden h-11 w-[260px] items-center gap-2 rounded-xl px-3 lg:flex">
            <MagnifyingGlass size={16} className="text-[var(--ui-ink-muted)]" />
            <input
              className="w-full border-none bg-transparent text-sm text-[var(--ui-ink)] placeholder:text-[var(--ui-ink-muted)] focus:outline-none"
              placeholder="Search route or command"
              aria-label="Search route or command"
            />
          </label>

          <Link href="/settings" className="ui-button-secondary inline-flex h-11 items-center gap-2.5 px-3.5 text-xs font-semibold uppercase tracking-[0.08em]">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--ui-accent-soft)] text-[0.62rem] font-black tracking-[0.1em] text-[var(--ui-accent)]">
              {profileInitials}
            </span>
            <span className="hidden sm:inline">Profil</span>
          </Link>

          <Link href="/auth/sign-out" className="ui-button-secondary inline-flex h-11 items-center gap-2 px-3 text-xs font-semibold uppercase tracking-[0.08em]">
            <SignOut size={14} />
            <span className="hidden sm:inline">Iesire</span>
          </Link>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3 border-t border-[var(--ui-line)] pt-3 text-xs sm:text-sm">
        <span className="ui-breathe inline-flex h-2.5 w-2.5 rounded-full bg-[var(--ui-success)]" />
        <p className="text-[var(--ui-ink-soft)]">
          <span className="font-semibold text-[var(--ui-ink)]">{current?.label ?? "Panou"}</span> · {current?.description ?? "Suprafata principala"}
        </p>
      </div>
    </header>
  );
}
