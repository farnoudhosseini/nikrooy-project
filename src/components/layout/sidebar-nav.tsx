"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { sidebarNav } from "./nav-config";

type SidebarNavProps = {
  className?: string;
  variant?: "panel" | "drawer";
};

// farnoudhosseini */ Sidebar list with RTL-aware active state driven by the current route.
export function SidebarNav({ className, variant = "panel" }: SidebarNavProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="ناوبری پنل"
      className={cn(
        variant === "panel" ? "glass-surface rounded-xl p-2" : "rounded-xl bg-white/40 p-2",
        className,
      )}
    >
      <ul className="flex flex-col gap-0.5">
        {sidebarNav.map((item) => {
          const isActive =
            item.href === "/panel"
              ? pathname === "/panel" || pathname === "/panel/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex h-11 items-center gap-2.5 rounded-xl px-2 text-sm transition-colors",
                  isActive
                    ? "bg-primary-6 font-semibold text-primary-60"
                    : "text-neutral-70 hover:bg-neutral-4 hover:text-neutral-90",
                )}
              >
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-2 start-0 w-[3px] rounded-full bg-primary-50"
                  />
                ) : null}
                <span
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-full transition-colors",
                    isActive
                      ? "bg-white text-primary-50"
                      : "bg-white/55 text-neutral-60",
                  )}
                >
                  <Icon className="size-4" strokeWidth={1.7} aria-hidden="true" />
                </span>
                <span className="flex-1 text-right">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
