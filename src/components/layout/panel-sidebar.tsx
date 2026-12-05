"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { toPersianDigits } from "@/lib/persian-date";
import { SidebarNav } from "./sidebar-nav";

const RAIL_WIDTH = 56;
const MIN_WIDTH = 240;
const MAX_WIDTH = 420;
const DEFAULT_WIDTH = 278;
const KEYBOARD_STEP = 16;

const clampWidth = (value: number) =>
  Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(value)));

// farnoudhosseini */ Desktop sidebar shell: width lives here so the drag handle, the footer control and
// the keyboard shortcut all move one value. Collapsed is a separate flag, not a width of zero.
export function PanelSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const [resizing, setResizing] = useState(false);
  const dragRef = useRef<{ x: number; startWidth: number; dir: 1 | -1 } | null>(null);

  const effectiveWidth = collapsed ? RAIL_WIDTH : width;

  // farnoudhosseini */ Chrome reserves Ctrl/⌘+K for the address bar; Ctrl+B is free there (the bookmark
  // bar is Ctrl+Shift+B), so the panel keeps that one.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "b") return;
      if (event.shiftKey || window.matchMedia("(min-width: 1280px)").matches === false) return;

      event.preventDefault();
      setCollapsed((value) => !value);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const beginResize = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    event.preventDefault();
    dragRef.current = {
      x: event.clientX,
      startWidth: width,
      // farnoudhosseini */ In RTL the panel grows as the pointer moves toward the content, so the sign flips.
      dir: document.documentElement.dir === "rtl" ? 1 : -1,
    };

    // farnoudhosseini */ Capture can be refused for an already-cancelled pointer; the drag still works
    // without it, so it must never break the interaction.
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // farnoudhosseini */ Capture is an optimisation, never a requirement for the drag.
    }

    setResizing(true);
  };

  const moveResize = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;

    setWidth(clampWidth(drag.startWidth - (event.clientX - drag.x) * drag.dir));
  };

  const endResize = () => {
    if (!dragRef.current && !resizing) return;

    dragRef.current = null;
    setResizing(false);
  };

  const nudge = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const dir = document.documentElement.dir === "rtl" ? 1 : -1;
    // farnoudhosseini */ The handle is the sidebar's content-side edge, so ArrowLeft widens it in RTL.
    const grow = event.key === "ArrowLeft" ? dir : event.key === "ArrowRight" ? -dir : 0;
    if (!grow) return;

    event.preventDefault();
    setWidth((value) => clampWidth(value + grow * KEYBOARD_STEP));
  };

  return (
    <aside
      style={{ width: effectiveWidth }}
      className={cn(
        "sticky top-[104px] z-30 hidden max-h-[calc(100dvh-120px)] shrink-0 self-start xl:block",
        resizing ? "select-none" : "transition-[width] duration-300 ease-out",
      )}
    >
      <SidebarNav
        className="max-h-[calc(100dvh-120px)]"
        collapsed={collapsed}
        onToggle={() => setCollapsed((value) => !value)}
      />

      {!collapsed ? (
        <>
          {/* farnoudhosseini */} {/* A hairline grip on the content-side edge: quiet at rest, it grows and
              takes the brand colour under the pointer or focus, and turns into a full glow while dragging. */}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="تغییر عرض سایدبار"
            aria-valuemin={MIN_WIDTH}
            aria-valuemax={MAX_WIDTH}
            aria-valuenow={width}
            tabIndex={0}
            onPointerDown={beginResize}
            onPointerMove={moveResize}
            onPointerUp={endResize}
            onPointerCancel={endResize}
            onKeyDown={nudge}
            className="group/handle absolute inset-y-2 end-0 z-20 flex w-3 cursor-col-resize touch-none items-center justify-center rounded-full outline-none"
          >
            <span
              className={cn(
                "w-[3px] rounded-full bg-neutral-20 transition-all duration-200 group-hover/handle:h-24 group-hover/handle:bg-primary-40 group-focus-visible/handle:h-24 group-focus-visible/handle:bg-primary-50",
                resizing
                  ? "h-full bg-primary-50 shadow-[0_0_14px_rgb(5_90_255/0.45)]"
                  : "h-12",
              )}
            />
          </div>

          {resizing ? (
            <span className="pointer-events-none absolute end-4 top-2 z-30 rounded-full bg-neutral-90 px-2 py-1 text-[10px] font-medium tabular-nums text-white shadow-lg">
              {toPersianDigits(String(width))}
            </span>
          ) : null}
        </>
      ) : null}
    </aside>
  );
}
