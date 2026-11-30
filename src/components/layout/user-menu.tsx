"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ChevronDown, Coins, LifeBuoy, LogOut, Moon, User } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

type AccountItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

// farnoudhosseini */ Account menu entries in the reference order; destinations resolve once each section ships.
const accountItems: AccountItem[] = [
  { href: "/panel/profile", label: "پروفایل", icon: User },
  { href: "/panel/notifications", label: "اعلان‌ها", icon: Bell },
  { href: "/panel/credits", label: "اعتبار", icon: Coins },
  { href: "/panel/support", label: "پشتیبانی", icon: LifeBuoy },
  { href: "/panel/theme", label: "پوسته", icon: Moon },
];

// farnoudhosseini */ Account dropdown for the header cluster: opens on click, closes on outside press, Escape or navigation.
export function UserMenu() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // farnoudhosseini */ Navigating always dismisses the menu.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // farnoudhosseini */ Outside press and Escape close the menu while it is open.
  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          "flex h-10 items-center gap-2 rounded-full px-1.5 pe-3 transition",
          open
            ? "border border-primary-20 bg-primary-2 text-primary-60"
            : "glass-pill text-neutral-80",
        )}
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-50 text-white">
          <User className="size-4" strokeWidth={1.9} aria-hidden="true" />
        </span>
        <span className="hidden text-sm sm:inline">سلام، کاربر</span>
        <ChevronDown
          className={cn("size-4 shrink-0 text-neutral-40 transition-transform", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="منوی حساب کاربری"
          className="glass-float absolute end-0 top-[calc(100%+8px)] z-50 w-64 overflow-hidden rounded-2xl p-2"
        >
          <div className="flex items-center gap-2.5 rounded-xl bg-primary-4/60 px-2 py-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-50 text-white">
              <User className="size-4.5" strokeWidth={1.9} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-col">
              <span className="block text-sm font-semibold text-neutral-90">سلام، کاربر</span>
              <span className="mt-0.5 block text-[11px] text-neutral-50">کاربر پنل</span>
            </span>
          </div>

          <ul className="mt-2 flex flex-col gap-0.5">
            {accountItems.map((item) => {
              const Icon = item.icon;

              return (
                <li key={item.href}>
                  <Link
                    role="menuitem"
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="flex h-10 items-center gap-2.5 rounded-lg px-2 text-sm text-neutral-70 transition-colors hover:bg-white/70 hover:text-neutral-90"
                  >
                    <Icon className="size-4 shrink-0 text-neutral-50" strokeWidth={1.7} aria-hidden="true" />
                    <span className="flex-1 text-right">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-2 border-t border-white/70 pt-2">
            <Link
              role="menuitem"
              href="/panel/logout"
              onClick={() => setOpen(false)}
              className="flex h-10 items-center gap-2.5 rounded-lg px-2 text-sm text-error transition-colors hover:bg-error/10"
            >
              <LogOut className="size-4 shrink-0" strokeWidth={1.7} aria-hidden="true" />
              <span className="flex-1 text-right">خروج از حساب</span>
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
