"use client";

import {
  BracketsCurly,
  CrosshairSimple,
  Flask,
  GearSix,
  HouseLine,
  Path,
  Trophy,
  UsersThree,
} from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navigationItems } from "@/lib/navigation";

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

export function MobileDock() {
  const pathname = usePathname();

  return (
    <nav className="ui-glass ui-shell-frame fixed inset-x-3 bottom-3 z-30 p-2 xl:hidden">
      <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {navigationItems.map((item) => {
          const Icon = iconMap[item.href as keyof typeof iconMap] ?? HouseLine;
          const isActive = item.href === "/dashboard" ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`clay-dock-item inline-flex min-h-[56px] min-w-[72px] shrink-0 flex-col items-center justify-center gap-1 rounded-[14px] border px-2 ${
                isActive
                  ? "border-[var(--ui-line-strong)] bg-[var(--ui-accent-soft)] text-[var(--ui-accent)]"
                  : "border-[var(--ui-line)] bg-white/84 text-[var(--ui-ink-muted)]"
              }`}
            >
              <Icon size={16} weight={isActive ? "fill" : "regular"} />
              <span className="text-[0.52rem] font-semibold uppercase tracking-[0.12em]">{item.shortLabel}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
