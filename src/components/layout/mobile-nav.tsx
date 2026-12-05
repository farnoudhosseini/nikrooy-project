"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/cn";

type MobileNavProps = {
  children: React.ReactNode;
  className?: string;
};

const dismissOffset = 80;

// farnoudhosseini */ Off-canvas navigation for viewports below the desktop sidebar breakpoint.
export function MobileNav({ children, className }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{
    id: number;
    x: number;
    y: number;
    dir: 1 | -1;
    offset: number;
    axis: "x" | "y" | null;
  } | null>(null);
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

  // farnoudhosseini */ A fresh drawer always starts flush; a cancelled swipe must not leave an offset.
  useEffect(() => {
    if (!open) return;
    setDragX(0);
  }, [open]);

  // farnoudhosseini */ Swipe-to-dismiss claims horizontal gestures only, so vertical scrolling,
  // links and form controls inside the drawer keep behaving normally.
  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") return;

    dragRef.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      dir: document.documentElement.dir === "rtl" ? 1 : -1,
      offset: 0,
      axis: null,
    };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;

    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;

    if (!drag.axis) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;

      drag.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";

      if (drag.axis === "x") {
        setDragging(true);
        event.currentTarget.setPointerCapture(event.pointerId);
      }
    }

    if (drag.axis !== "x") return;

    // farnoudhosseini */ Only the closing direction follows the finger; the drawer never drags inward.
    drag.offset = Math.max(0, dx * drag.dir);
    setDragX(drag.offset);
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;

    dragRef.current = null;
    if (drag.axis !== "x") return;

    setDragging(false);
    setDragX(0);
    if (drag.offset > dismissOffset) setOpen(false);
  };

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
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{
          transform: dragX ? `translate3d(${dragX}px, 0, 0)` : undefined,
          touchAction: "pan-y",
          transition: dragging ? "none" : "transform 200ms cubic-bezier(0.32, 0.72, 0, 1)",
        }}
        className="drawer-in glass-float absolute inset-y-0 start-0 flex w-80 max-w-[85vw] flex-col gap-3 rounded-e-2xl p-3"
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
