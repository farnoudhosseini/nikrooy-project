"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { headerNav } from "./nav-config";

// farnoudhosseini */ Header shortcuts in a quiet pill capsule; the selected segment is a solid blue chip.
export function HeaderNav() {
  const pathname = usePathname();
  // farnoudhosseini */ Longest matching route wins, so a parent shortcut is not marked on a child section.
  const activeHref = [...headerNav]
    .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav
      aria-label="ناوبری اصلی"
      className="glass-pill mx-auto hidden items-center gap-1 rounded-full p-1 nav:flex"
    >
      {headerNav.map((item) => {
        const Icon = item.icon;
        const isActive = item.href === activeHref;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex h-8 items-center gap-1.5 rounded-full px-3.5 text-sm transition-colors duration-200",
              isActive
                ? "accent-fill font-semibold text-white"
                : "text-neutral-70 hover:bg-white/60 hover:text-neutral-90",
            )}
          >
            <Icon
              className={cn("size-4 shrink-0", isActive ? "text-white" : "text-neutral-50")}
              strokeWidth={isActive ? 2 : 1.7}
              aria-hidden="true"
            />
            <span className="whitespace-nowrap">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
