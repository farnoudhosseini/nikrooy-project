"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { serviceNav, servicesItem, sidebarNav, type NavItem } from "./nav-config";

type SidebarNavProps = {
  className?: string;
  variant?: "panel" | "drawer";
};

// farnoudhosseini */ Longest-match-free active state: the personal page matches exactly, children by prefix.
function isItemActive(item: NavItem, pathname: string) {
  return item.href === "/panel"
    ? pathname === "/panel" || pathname === "/panel/"
    : pathname.startsWith(item.href);
}

// farnoudhosseini */ Shared row markup so the main list and the services group stay identical.
function NavList({
  items,
  pathname,
  nested = false,
}: {
  items: NavItem[];
  pathname: string;
  nested?: boolean;
}) {
  return (
    <ul className={cn("flex flex-col gap-0.5", nested && "border-s border-white/70 ps-2")}>
      {items.map((item) => {
        const isActive = isItemActive(item, pathname);
        const Icon = item.icon;

        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex h-11 items-center gap-2.5 rounded-xl px-2 text-sm transition-colors",
                nested && "h-10 text-[13px]",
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
                  nested && "size-7",
                  isActive ? "bg-white text-primary-50" : "bg-white/55 text-neutral-60",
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
  );
}

// farnoudhosseini */ Sidebar list with RTL-aware active state and a nested services panel.
export function SidebarNav({ className, variant = "panel" }: SidebarNavProps) {
  const pathname = usePathname();
  const servicesActive = serviceNav.some((item) => isItemActive(item, pathname));
  // farnoudhosseini */ null means "follow the route"; a click pins the panel open or closed.
  const [manualOpen, setManualOpen] = useState<boolean | null>(null);
  const servicesOpen = manualOpen ?? servicesActive;
  const ServicesIcon = servicesItem.icon;

  return (
    <nav
      aria-label="ناوبری پنل"
      className={cn(
        variant === "panel" ? "glass-surface rounded-xl p-2" : "rounded-xl bg-white/40 p-2",
        className,
      )}
    >
      <NavList items={sidebarNav} pathname={pathname} />

      <button
        type="button"
        onClick={() => setManualOpen(!servicesOpen)}
        aria-expanded={servicesOpen}
        aria-controls="sidebar-services"
        className={cn(
          "mt-1 flex h-11 w-full items-center gap-2.5 rounded-xl px-2 text-sm transition-colors",
          servicesOpen || servicesActive
            ? "font-semibold text-primary-60"
            : "text-neutral-70 hover:bg-neutral-4 hover:text-neutral-90",
        )}
      >
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-full transition-colors",
            servicesOpen || servicesActive
              ? "bg-primary-6 text-primary-50"
              : "bg-white/55 text-neutral-60",
          )}
        >
          <ServicesIcon className="size-4" strokeWidth={1.7} aria-hidden="true" />
        </span>
        <span className="flex-1 text-right">{servicesItem.label}</span>
        <ChevronDown
          aria-hidden="true"
          strokeWidth={1.8}
          className={cn(
            "size-4 shrink-0 transition-transform duration-200",
            servicesOpen && "rotate-180",
          )}
        />
      </button>

      {servicesOpen ? (
        <div id="sidebar-services" className="mt-0.5">
          <NavList items={serviceNav} pathname={pathname} nested />
        </div>
      ) : null}
    </nav>
  );
}
