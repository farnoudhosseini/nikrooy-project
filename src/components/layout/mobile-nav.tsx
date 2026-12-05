"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/cn";

type MobileNavProps = {
  children: React.ReactNode;
  className?: string;
};

// farnoudhosseini */ Off-canvas navigation for viewports below the desktop sidebar breakpoint.
export function MobileNav({ children, className }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();

  // farnoudhosseini */ The overlay is portalled once the document exists, so the glass header's
  // backdrop-filter cannot capture its fixed positioning.
  useEffect(() => {
    setMounted(true);
  }, []);

  // farnoudhosseini */ Navigating always dismisses the drawer.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // farnoudhosseini */ Lock page scroll and support Escape while open.
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const drawer = (
    <div className="fixed inset-0 z-50 xl:hidden">
      <button
        type="button"
        aria-label="بستن منو"
        onClick={() => setOpen(false)}
        className="absolute inset-0 bg-neutral-100/40 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="منوی اصلی"
        className="glass-float absolute inset-y-0 start-0 flex w-80 max-w-[85vw] flex-col gap-3 rounded-e-2xl p-3"
      >
        <div className="flex items-center justify-between px-1 py-1">
          <span className="text-sm font-semibold text-neutral-80">منوی اصلی</span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="بستن منو"
            className="grid size-9 place-items-center rounded-full bg-white/60 text-neutral-60 transition hover:bg-white/80 hover:text-neutral-90"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        {/* farnoudhosseini */} {/* overscroll-contain keeps the drawer scroll from chaining into the page. */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="باز کردن منو"
        aria-expanded={open}
        className={cn(
          "glass-pill grid size-10 place-items-center rounded-full text-neutral-70 hover:text-neutral-90 xl:hidden",
          className,
        )}
      >
        <Menu className="size-5" aria-hidden="true" />
      </button>

      {mounted && open ? createPortal(drawer, document.body) : null}
    </>
  );
}
