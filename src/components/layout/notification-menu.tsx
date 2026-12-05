"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Bell, CheckCheck, CheckCircle2, Info, Plus, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useNotifications } from "@/lib/notifications/notification-provider";
import { formatNotificationTime } from "@/lib/notifications/format";
import type { NotificationItem, NotificationKind } from "@/lib/notifications/types";
import { useDismiss } from "@/lib/hooks/use-dismiss";
import { cn } from "@/lib/cn";

const kindStyles: Record<NotificationKind, { chip: string; Icon: LucideIcon }> = {
  success: { chip: "bg-success/15 text-success-ink", Icon: CheckCircle2 },
  info: { chip: "bg-info/12 text-info", Icon: Info },
  warning: { chip: "bg-warning/20 text-gold-ink", Icon: AlertCircle },
  error: { chip: "bg-error/12 text-error", Icon: AlertCircle },
};

const maxVisible = 3;
const stackOffset = 12;
const dismissThreshold = 64;

const faNumber = (value: number) => value.toLocaleString("fa-IR");

type NotificationMenuProps = {
  className?: string;
};

// farnoudhosseini */ Notification bell with a stacked card deck: collapsed deck, expandable list,
// swipe or X to dismiss. State comes from the notification store, never from local sample data.
export function NotificationMenu({ className }: NotificationMenuProps) {
  const { items, unreadCount, markRead, markAllRead, dismiss, simulateIncoming } = useNotifications();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [dragX, setDragX] = useState<Record<string, number>>({});
  const containerRef = useRef<HTMLDivElement>(null);
  // farnoudhosseini */ Drag origin and latest delta live in a ref so async state updates never read a cleared origin.
  const dragStart = useRef<{ id: string; x: number; delta: number } | null>(null);
  const dragEnd = useRef<(() => void) | null>(null);
  // farnoudhosseini */ A swipe ends with a click; the tap that follows must not also mark the item read.
  const dragged = useRef(false);

  // farnoudhosseini */ Outside press, Escape and navigation close the panel and collapse the deck.
  useDismiss(open, containerRef, () => {
    setOpen(false);
    setExpanded(false);
  });

  const removeItem = (id: string) => {
    dismiss(id);
    setDragX(({ [id]: _removed, ...rest }) => rest);
  };

  // farnoudhosseini */ Any point of a card is a grip except the dismiss control; the move is tracked on the
  // window so a fast swipe keeps following the pointer after it leaves the card.
  const startDrag = (id: string) => (event: React.PointerEvent<HTMLLIElement>) => {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement).closest("[data-no-drag]")) return;

    dragStart.current = { id, x: event.clientX, delta: 0 };
    dragged.current = false;

    const onMove = (moveEvent: PointerEvent) => {
      const start = dragStart.current;
      if (!start) return;

      start.delta = moveEvent.clientX - start.x;
      if (Math.abs(start.delta) > 8) dragged.current = true;

      const { delta } = start;
      setDragX((previous) => (previous[id] === delta ? previous : { ...previous, [id]: delta }));
    };

    const onUp = () => {
      dragEnd.current?.();
      dragEnd.current = null;

      const swiped = dragged.current;
      endDrag();
      if (swiped) window.setTimeout(() => (dragged.current = false), 0);
    };

    dragEnd.current?.();
    dragEnd.current = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const endDrag = () => {
    const start = dragStart.current;
    if (!start) return;

    dragStart.current = null;
    const { id, delta } = start;

    if (Math.abs(delta) > dismissThreshold) {
      removeItem(id);
      return;
    }

    setDragX((previous) => ({ ...previous, [id]: 0 }));
  };

  const selectItem = (id: string) => {
    if (dragged.current) return;
    markRead(id);
  };

  useEffect(() => () => dragEnd.current?.(), []);

  const visibleItems = expanded ? items : items.slice(0, maxVisible);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => {
          setOpen((value) => !value);
          setExpanded(false);
        }}
        aria-label={unreadCount > 0 ? `اعلان‌ها، ${faNumber(unreadCount)} خوانده‌نشده` : "اعلان‌ها"}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          "glass-pill relative grid size-10 place-items-center rounded-full text-neutral-60",
          open ? "text-primary-60" : "hover:text-neutral-90",
        )}
      >
        <Bell className="size-4.5" strokeWidth={1.7} aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="absolute -top-0.5 end-0 grid min-w-4 place-items-center rounded-full bg-error px-1 text-[10px] font-bold text-white ring-2 ring-white/80">
            {faNumber(unreadCount)}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="اعلان‌ها"
          className="glass-float absolute end-0 top-[calc(100%+8px)] z-50 w-[21rem] max-w-[calc(100vw-2rem)] rounded-2xl p-3 max-md:max-w-[calc(100vw-7rem)]"
        >
          <header className="flex items-center justify-between gap-2 px-1 pb-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-neutral-50">
              <Bell className="size-3.5 text-neutral-40" strokeWidth={1.8} aria-hidden="true" />
              اعلان‌ها ({faNumber(unreadCount)})
            </span>
            <span className="flex items-center gap-1">
              <button
                type="button"
                onClick={markAllRead}
                disabled={unreadCount === 0}
                aria-label="خواندن همه اعلان‌ها"
                title="خواندن همه"
                className="grid size-6 place-items-center rounded-md text-neutral-50 transition hover:bg-white/60 hover:text-neutral-80 disabled:pointer-events-none disabled:opacity-40"
              >
                <CheckCheck className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={simulateIncoming}
                aria-label="افزودن اعلان آزمایشی"
                title="اعلان جدید"
                className="grid size-6 place-items-center rounded-md text-primary-60 transition hover:bg-primary-2"
              >
                <Plus className="size-3.5" strokeWidth={2} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setExpanded((value) => !value)}
                className="rounded-md px-1.5 py-0.5 text-[11px] text-neutral-50 transition hover:bg-white/60 hover:text-neutral-70"
              >
                {expanded ? "جمع کردن" : "باز کردن"}
              </button>
            </span>
          </header>

          {visibleItems.length === 0 ? (
            <p className="rounded-xl border border-white/70 bg-white/60 p-5 text-center text-xs text-neutral-50">
              اعلان جدیدی ندارید
            </p>
          ) : expanded ? (
            <ul className="flex max-h-[60vh] flex-col gap-2 overflow-y-auto overscroll-contain">
              {visibleItems.map((item) => (
                <NotificationCard
                  key={item.id}
                  item={item}
                  offset={0}
                  stacked={false}
                  dragOffset={dragX[item.id] ?? 0}
                  onSelect={() => selectItem(item.id)}
                  onDismiss={() => removeItem(item.id)}
                  onPointerDown={startDrag(item.id)}
                />
              ))}
            </ul>
          ) : (
            <ul className="relative h-[112px]">
              {visibleItems.map((item, index) => (
                <NotificationCard
                  key={item.id}
                  item={item}
                  offset={index * stackOffset}
                  stacked
                  depth={index}
                  dragOffset={dragX[item.id] ?? 0}
                  onSelect={() => selectItem(item.id)}
                  onDismiss={() => removeItem(item.id)}
                  onPointerDown={startDrag(item.id)}
                />
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}

type NotificationCardProps = {
  item: NotificationItem;
  offset: number;
  stacked: boolean;
  depth?: number;
  dragOffset: number;
  onSelect: () => void;
  onDismiss: () => void;
  onPointerDown: (event: React.PointerEvent<HTMLLIElement>) => void;
};

// farnoudhosseini */ One notification surface: glass card, kind chip, unread dot, dismiss, and
// horizontal swipe to clear. Pressing the body marks the entry as read.
function NotificationCard({
  item,
  offset,
  stacked,
  depth = 0,
  dragOffset,
  onSelect,
  onDismiss,
  onPointerDown,
}: NotificationCardProps) {
  const { chip, Icon } = kindStyles[item.kind];
  const unread = !item.readAt;

  return (
    <li
      onPointerDown={onPointerDown}
      style={{
        transform: stacked
          ? `translate3d(${dragOffset}px, ${offset}px, 0) scale(${1 - depth * 0.04})`
          : `translate3d(${dragOffset}px, 0, 0)`,
        zIndex: stacked ? 30 - depth : undefined,
        opacity: 1 - dragOffset / 260,
      }}
      className={cn(
        "rounded-xl border border-neutral-8 bg-white p-3 shadow-[0_1px_2px_rgb(16_24_40/0.06)]",
        "touch-pan-y transition-[transform,opacity,background-color] duration-300 ease-out",
        stacked ? "absolute inset-x-0 top-0" : "",
        "cursor-grab select-none active:cursor-grabbing",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={onSelect}
          aria-label={item.title}
          className="flex min-w-0 flex-1 cursor-grab items-start gap-2.5 text-start active:cursor-grabbing"
        >
          <span className={cn("relative mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg", chip)}>
            <Icon className="size-4" strokeWidth={1.9} aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="flex items-baseline gap-1.5">
              <span
                className={cn(
                  "truncate text-xs text-neutral-90",
                  unread ? "font-semibold" : "font-medium text-neutral-70",
                )}
              >
                {item.title}
              </span>
              <span className="shrink-0 text-[10px] text-neutral-40">
                {formatNotificationTime(item.createdAt)}
              </span>
            </span>
            <span className="mt-1 line-clamp-2 block text-[11px] leading-4 text-neutral-50">
              {item.description}
            </span>
          </span>
        </button>

        <span className="flex shrink-0 items-center gap-0.5">
          {/* farnoudhosseini */} {/* Decorative unread dot; the state itself is conveyed by the title weight. */}
          {unread ? (
            <span aria-hidden="true" className="me-0.5 size-1.5 rounded-full bg-primary-60" />
          ) : null}
          <button
            type="button"
            data-no-drag=""
            onClick={onDismiss}
            aria-label="حذف اعلان"
            className="rounded-md p-1 text-neutral-30 transition hover:bg-neutral-4 hover:text-neutral-70"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </span>
      </div>
    </li>
  );
}
