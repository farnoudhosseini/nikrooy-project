"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { formatCount } from "@/lib/persian-date";

/* farnoudhosseini */ /* Product tour: a dimmed page with a springy cut-out around the current target and
a card that follows it. Targets are CSS selectors or getters; omit one for a centred step. */

export type TourPlacement = "auto" | "top" | "bottom" | "left" | "right";
export type TourTarget = string | (() => HTMLElement | null);

export type TourStep = {
  target?: TourTarget;
  title: string;
  body: ReactNode;
  placement?: TourPlacement;
  // farnoudhosseini */ Space between the element and the cut-out edge (default 8).
  padding?: number;
  // farnoudhosseini */ Cut-out radius; defaults to the element's own radius plus the padding.
  radius?: number;
  // farnoudhosseini */ false keeps this step from auto-scrolling to its target.
  scroll?: boolean;
};

export type TourCloseReason = "done" | "skip" | "dismiss";

export interface ProductTourProps {
  steps: TourStep[];
  open: boolean;
  onClose: (reason: TourCloseReason) => void;
  onStepChange?: (index: number) => void;
  startAt?: number;
  closeOnOverlayClick?: boolean;
  dontShowAgain?: boolean;
  onDontShowAgainChange?: (checked: boolean) => void;
}

type Rect = { x: number; y: number; w: number; h: number; r: number };

const CARD_W = 348;
const SHEET_W = 460;
const SMALL = 640;
const cardWidth = (vw: number) => (vw < SMALL ? Math.min(SHEET_W, vw - 24) : CARD_W);
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const SPOT = { type: "spring", stiffness: 380, damping: 38, mass: 0.9 } as const;
const CARD = { type: "spring", stiffness: 320, damping: 34, mass: 0.9 } as const;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/* --------------------------------- DOM helpers --------------------------------- */

function resolve(target?: TourTarget): HTMLElement | null {
  if (!target) return null;
  return typeof target === "string"
    ? document.querySelector<HTMLElement>(target)
    : target();
}

function rectOf(element: HTMLElement, step: TourStep): Rect {
  const box = element.getBoundingClientRect();
  const pad = step.padding ?? 8;
  const w = box.width + pad * 2;
  const h = box.height + pad * 2;
  const radiusCss = getComputedStyle(element).borderTopLeftRadius;
  let baseRadius = parseFloat(radiusCss) || 0;
  if (radiusCss.includes("%")) baseRadius = (baseRadius / 100) * Math.min(box.width, box.height);
  const r = step.radius ?? Math.min(Math.max(baseRadius + pad, 8), Math.min(w, h) / 2);

  return { x: box.left - pad, y: box.top - pad, w, h, r };
}

// farnoudhosseini */ A target may mount late; this waits for it, scrolls it into view, then waits for the
// scroll to settle so the cut-out is measured at its final position.
async function prepare(step: TourStep, instant: boolean, bottomInset = 0) {
  if (!step.target) return null;

  let element = resolve(step.target);
  for (let attempt = 0; !element && attempt < 36; attempt += 1) {
    await frame();
    element = resolve(step.target);
  }
  if (!element) return null;

  const box = element.getBoundingClientRect();
  const margin = 24;
  const visible =
    box.top >= margin &&
    box.bottom <= window.innerHeight - margin - bottomInset &&
    box.left >= 0 &&
    box.right <= window.innerWidth;

  if (step.scroll !== false && !visible) {
    // farnoudhosseini */ scroll-margin lands the target in the area left free by the docked card.
    const previousMargin = element.style.scrollMarginBottom;
    if (bottomInset) element.style.scrollMarginBottom = `${bottomInset}px`;
    element.scrollIntoView({
      block: "center",
      inline: "nearest",
      behavior: instant ? "auto" : "smooth",
    });

    let last = element.getBoundingClientRect().top;
    let still = 0;
    const startedAt = performance.now();
    while (still < 6 && performance.now() - startedAt < 1000) {
      await frame();
      const top = element.getBoundingClientRect().top;
      still = Math.abs(top - last) < 0.5 ? still + 1 : 0;
      last = top;
    }
    element.style.scrollMarginBottom = previousMargin;
  }

  return element;
}

// farnoudhosseini */ Pick the side with room (preferred first), then keep the card inside the viewport.
function place(
  rect: Rect | null,
  cardW: number,
  cardH: number,
  vw: number,
  vh: number,
  preferred: TourPlacement = "auto",
  dock?: number,
) {
  const margin = 16;
  const gap = 14;
  if (!rect) return { x: (vw - cardW) / 2, y: (vh - cardH) / 2 };
  // farnoudhosseini */ Small screens dock the card to the bottom, like a sheet.
  if (dock !== undefined) return { x: (vw - cardW) / 2, y: Math.max(12, vh - cardH - dock) };

  const room = {
    bottom: vh - (rect.y + rect.h) - margin - cardH - gap,
    top: rect.y - margin - cardH - gap,
    right: vw - (rect.x + rect.w) - margin - cardW - gap,
    left: rect.x - margin - cardW - gap,
  };
  const sides = ["bottom", "top", "right", "left"] as const;
  const order = preferred === "auto" ? sides : [preferred, ...sides.filter((side) => side !== preferred)];
  const side = order.find((candidate) => room[candidate] >= 0) ?? sides.reduce((a, b) => (room[a] > room[b] ? a : b));

  let x = rect.x + rect.w / 2 - cardW / 2;
  let y = rect.y + rect.h / 2 - cardH / 2;
  if (side === "bottom") y = rect.y + rect.h + gap;
  if (side === "top") y = rect.y - gap - cardH;
  if (side === "right") x = rect.x + rect.w + gap;
  if (side === "left") x = rect.x - gap - cardW;

  return {
    x: clamp(x, margin, Math.max(margin, vw - cardW - margin)),
    y: clamp(y, margin, Math.max(margin, vh - cardH - margin)),
  };
}

/* ---------------------------------- Component ---------------------------------- */

const slide = {
  enter: () => ({ opacity: 0, y: 6 }),
  center: { opacity: 1, y: 0 },
  exit: () => ({ opacity: 0, y: -6 }),
};

export function ProductTour({
  steps,
  open,
  onClose,
  onStepChange,
  startAt = 0,
  closeOnOverlayClick = false,
  dontShowAgain,
  onDontShowAgainChange,
}: ProductTourProps) {
  const uid = useId().replace(/:/g, "");
  const reduce = useReducedMotion();

  const [mounted, setMounted] = useState(false);
  const [index, setIndex] = useState(startAt);
  const [ready, setReady] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setIndex(clamp(startAt, 0, steps.length - 1));
    else setReady(false);
  }

  // farnoudhosseini */ The cut-out and the card are driven imperatively through motion values, so scrolling
  // and resizing never re-render the tour.
  const sx = useMotionValue(0);
  const sy = useMotionValue(0);
  const sw = useMotionValue(0);
  const sh = useMotionValue(0);
  const sr = useMotionValue(0);
  const cx = useMotionValue(0);
  const cy = useMotionValue(0);
  const regionH = useMotionValue(0);

  // farnoudhosseini */ SVG geometry forbids negative values.
  const safeW = useTransform(sw, (value) => Math.max(0, value));
  const safeH = useTransform(sh, (value) => Math.max(0, value));
  const safeR = useTransform(sr, (value) => Math.max(0, value));

  const rectRef = useRef<Rect | null>(null);
  const elementRef = useRef<HTMLElement | null>(null);
  const cardHRef = useRef(0);
  const firstRef = useRef(true);
  const preparingRef = useRef(false);
  const movingRef = useRef(false);
  const moveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const observerRef = useRef<ResizeObserver | null>(null);
  const prevFocus = useRef<Element | null>(null);

  const cardRef = useRef<HTMLDivElement>(null);
  const regionRef = useRef<HTMLDivElement>(null);
  const contentEl = useRef<HTMLDivElement | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const safeRef = useRef<HTMLDivElement>(null);

  const step = steps[index];
  const stepRef = useRef(step);
  stepRef.current = step;

  const move = (
    value: MotionValue<number>,
    to: number,
    mode: "spring" | "instant",
    spring: typeof SPOT | typeof CARD = SPOT,
  ) => {
    if (mode === "instant" || reduce) {
      value.stop();
      value.set(to);
    } else {
      animate(value, to, spring);
    }
  };

  const layoutCut = (mode: "spring" | "instant", intro = false) => {
    const rect = rectRef.current;
    const center = rect ?? {
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
      w: 0,
      h: 0,
      r: 0,
    };

    if (intro && !reduce && rect) {
      // farnoudhosseini */ The hole starts wide and closes in on the target.
      sx.set(center.x - 48);
      sy.set(center.y - 48);
      sw.set(Math.max(0, center.w + 96));
      sh.set(Math.max(0, center.h + 96));
      sr.set(Math.max(0, center.r + 16));
    }

    move(sx, center.x, mode);
    move(sy, center.y, mode);
    move(sw, Math.max(0, center.w), mode);
    move(sh, Math.max(0, center.h), mode);
    move(sr, Math.max(0, center.r), mode);
  };

  const layoutCard = (mode: "spring" | "instant") => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = cardWidth(vw);
    const safe = parseFloat(getComputedStyle(safeRef.current ?? document.body).paddingBottom) || 0;
    const dock = vw < SMALL ? 12 + safe : undefined;
    const next = place(rectRef.current, width, cardHRef.current, vw, vh, stepRef.current?.placement, dock);
    move(cx, next.x, mode, CARD);
    move(cy, next.y, mode, CARD);
  };

  const go = (next: number) => {
    if (next < 0) return;
    if (next >= steps.length) {
      onClose("done");
      return;
    }
    setIndex(next);
    onStepChange?.(next);
  };

  useEffect(() => setMounted(true), []);

  // 1) Step change: find the target, scroll, measure, then spring the cut-out over.
  useEffect(() => {
    if (!open || !mounted) return;

    let cancelled = false;
    preparingRef.current = true;

    (async () => {
      const current = steps[index];
      if (!current) return;

      const compact = window.innerWidth < SMALL;
      if (compact) await frame();

      if (cancelled) return;
      const safe = parseFloat(getComputedStyle(safeRef.current ?? document.body).paddingBottom) || 0;
      const inset = compact ? Math.max(cardHRef.current, 200) + 12 + safe + 12 : 0;
      const element = await prepare(current, !!reduce, inset);
      if (cancelled) return;

      elementRef.current = element;
      rectRef.current = element ? rectOf(element, current) : null;

      observerRef.current?.disconnect();
      if (element) observerRef.current?.observe(element);
      preparingRef.current = false;

      movingRef.current = true;
      clearTimeout(moveTimer.current);
      moveTimer.current = setTimeout(() => {
        movingRef.current = false;
      }, 700);

      const intro = firstRef.current;
      firstRef.current = false;
      layoutCut("spring", intro);
      layoutCard(intro ? "instant" : "spring");
    })();

    return () => {
      cancelled = true;
    };
  }, [open, index, mounted]);

  // 2) Measure the card content so its height animates and the placement is exact.
  useEffect(() => {
    if (!open || !mounted) return;

    const element = contentEl.current;
    if (!element) return;

    const report = () => {
      const card = cardRef.current;
      const region = regionRef.current;
      if (!card || !region) return;

      const vh = window.innerHeight;
      // farnoudhosseini */ Long copy scrolls inside the card instead of growing without a limit.
      const cap = window.innerWidth < SMALL ? vh * 0.4 : vh - 160;
      const contentH = Math.min(element.offsetHeight, Math.max(96, cap));
      const chrome = card.offsetHeight - region.offsetHeight;
      const first = cardHRef.current === 0;

      cardHRef.current = contentH + chrome;
      move(regionH, contentH, first ? "instant" : "spring", CARD);
      if (!preparingRef.current) layoutCard(first ? "instant" : "spring");
      setReady(true);
    };

    const observer = new ResizeObserver(report);
    observer.observe(element);
    report();
    return () => observer.disconnect();
  }, [open, index, mounted]);

  // 3) Keep the cut-out glued to its target while the page scrolls or resizes.
  useEffect(() => {
    if (!open || !mounted) return;

    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (preparingRef.current) return;

        const current = stepRef.current;
        if (!current) return;

        const element = elementRef.current?.isConnected ? elementRef.current : resolve(current.target);
        if (element) {
          elementRef.current = element;
          rectRef.current = rectOf(element, current);
        }

        const mode = movingRef.current ? "spring" : "instant";
        layoutCut(mode);
        layoutCard(mode);
      });
    };

    observerRef.current = new ResizeObserver(update);
    if (elementRef.current) observerRef.current.observe(elementRef.current);
    window.addEventListener("scroll", update, { capture: true, passive: true });
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);

    return () => {
      cancelAnimationFrame(raf);
      window.visualViewport?.removeEventListener("resize", update);
      observerRef.current?.disconnect();
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [open, mounted]);

  // farnoudhosseini */ Page scrolling is locked while the tour is open; programmatic scrolling still works.
  useEffect(() => {
    if (!open) {
      firstRef.current = true;
      cardHRef.current = 0;
      rectRef.current = null;
      elementRef.current = null;
      return;
    }

    const stop = (event: Event) => {
      if (cardRef.current?.contains(event.target as Node)) return;
      event.preventDefault();
    };

    window.addEventListener("wheel", stop, { passive: false });
    window.addEventListener("touchmove", stop, { passive: false });

    return () => {
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
    };
  }, [open]);

  // farnoudhosseini */ RTL reading order: the left arrow goes forward.
  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose("dismiss");
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        go(index + 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        go(index - 1);
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, index]);

  // farnoudhosseini */ Focus moves into the card and returns to where it was on close.
  useEffect(() => {
    if (!open) return;
    prevFocus.current = document.activeElement;
    return () => (prevFocus.current as HTMLElement | null)?.focus?.({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (open && ready) nextRef.current?.focus({ preventScroll: true });
  }, [open, ready]);

  const trapTab = (event: React.KeyboardEvent) => {
    if (event.key !== "Tab") return;

    const focusable = cardRef.current?.querySelectorAll<HTMLElement>("button, input, a");
    if (!focusable?.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  if (!mounted || !step) return null;

  const isLast = index === steps.length - 1;
  const button =
    "rounded-lg px-3 py-1.5 text-[13px] font-medium outline-none transition-transform duration-150 ease-out active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-primary-30/50 max-sm:px-4 max-sm:py-2.5 max-sm:text-sm [-webkit-tap-highlight-color:transparent]";

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          key="tour"
          className="fixed inset-0 z-[9999]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
        >
          {/* farnoudhosseini */} {/* Dim layer with a springy cut-out; the whole page stays blocked while
              the tour is open. */}
          <svg
            className="absolute inset-0 h-full w-full"
            aria-hidden="true"
            onClick={closeOnOverlayClick ? () => onClose("dismiss") : undefined}
          >
            <defs>
              <mask id={`${uid}-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
                <rect width="100%" height="100%" fill="white" />
                <motion.rect x={sx} y={sy} width={safeW} height={safeH} rx={safeR} fill="black" />
              </mask>
            </defs>
            <rect
              width="100%"
              height="100%"
              fill="rgb(7 18 41)"
              fillOpacity={0.66}
              mask={`url(#${uid}-mask)`}
            />
            <motion.rect
              x={sx}
              y={sy}
              width={safeW}
              height={safeH}
              rx={safeR}
              fill="none"
              stroke="white"
              strokeOpacity={0.4}
              strokeWidth={1.5}
            />
          </svg>

          {/* farnoudhosseini */} {/* Reads env(safe-area-inset-bottom) so the docked card clears the home
              indicator on phones. */}
          <div
            ref={safeRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0"
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
          />

          <motion.div
            ref={cardRef}
            role="dialog"
            aria-modal="true"
            aria-label="تور آشنایی"
            onKeyDown={trapTab}
            className="glass-float absolute left-0 top-0 w-[calc(100vw-24px)] max-w-[460px] overflow-hidden rounded-2xl sm:w-[348px] sm:max-w-none"
            style={{ x: cx, y: cy }}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: ready ? 1 : 0, scale: ready ? 1 : 0.96 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
          >
            <div className="flex items-center justify-between px-4 pt-3 text-[11px] tabular-nums text-neutral-50">
              <span>
                {formatCount(index + 1)} از {formatCount(steps.length)}
              </span>
              <button
                type="button"
                onClick={() => onClose("skip")}
                className="-my-1.5 -me-2 rounded px-2 py-1.5 outline-none transition-colors duration-150 hover:text-neutral-90 focus-visible:ring-2 focus-visible:ring-primary-30/50 [-webkit-tap-highlight-color:transparent]"
              >
                بستن
              </button>
            </div>

            <motion.div
              ref={regionRef}
              className="relative overflow-y-auto overflow-x-hidden overscroll-contain"
              style={{ height: regionH }}
              aria-live="polite"
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={index}
                  ref={(element) => {
                    if (element) contentEl.current = element;
                  }}
                  variants={slide}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className="px-4 pb-1 pt-2"
                >
                  <h2 className="text-[15px] font-bold tracking-tight text-neutral-90">{step.title}</h2>
                  <div className="mt-1 text-[13px] leading-6 text-neutral-60">{step.body}</div>
                </motion.div>
              </AnimatePresence>
            </motion.div>

            {onDontShowAgainChange ? (
              <label className="flex cursor-pointer items-center gap-1.5 border-t border-neutral-8/70 px-4 py-2 text-[11px] text-neutral-50">
                <input
                  type="checkbox"
                  checked={Boolean(dontShowAgain)}
                  onChange={(event) => onDontShowAgainChange(event.target.checked)}
                  className="size-3.5 accent-primary-50"
                />
                دیگر نمایش نده
              </label>
            ) : null}

            <div className="flex items-center justify-between gap-2 px-4 pb-3 pt-2">
              <div className="flex items-center">
                {steps.map((_, dotIndex) => (
                  <button
                    key={dotIndex}
                    type="button"
                    aria-label={`رفتن به مرحلهٔ ${formatCount(dotIndex + 1)}`}
                    aria-current={dotIndex === index}
                    onClick={() => go(dotIndex)}
                    className="group px-[3px] py-2 outline-none [-webkit-tap-highlight-color:transparent] max-sm:px-1 max-sm:py-3"
                  >
                    <span
                      className={`block h-1.5 rounded-full transition-[width,background-color] duration-200 ease-out group-focus-visible:ring-2 group-focus-visible:ring-primary-30/50 ${
                        dotIndex === index ? "w-4 bg-primary-50" : "w-1.5 bg-neutral-20"
                      }`}
                    />
                  </button>
                ))}
              </div>

              <div className="flex gap-1.5">
                {index > 0 ? (
                  <button
                    type="button"
                    onClick={() => go(index - 1)}
                    className={`${button} text-neutral-60 hover:bg-neutral-4`}
                  >
                    قبلی
                  </button>
                ) : null}
                <button
                  ref={nextRef}
                  type="button"
                  onClick={() => go(index + 1)}
                  className={`${button} accent-fill text-white`}
                >
                  {isLast ? "پایان" : "بعدی"}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
