"use client";

// farnoudhosseini */ The bell of the CRM: this person's notices, newest first. Opening a notice marks it read and
// goes to its lead; a notice never belongs to someone else, and the server checks that again.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatJalaliDateTime } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import { markAllNotificationsReadAction, markNotificationReadAction } from "@/lib/crm/notifications-actions";
import type { NotificationItem } from "@/lib/crm/types";

export function NotificationsMenu({ items, unread }: { items: NotificationItem[]; unread: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const openItem = async (item: NotificationItem) => {
    if (!item.read) {
      setBusy(true);
      await markNotificationReadAction(item.id);
      setBusy(false);
    }

    setOpen(false);
    // farnoudhosseini */ A message notice opens the panel messenger, which sits outside the CRM.
    if (item.entityId && item.kind === "message") router.push("/panel/messages");
    else if (item.entityId) router.push(`/panel/crm/leads/${item.entityId}`);
    else router.refresh();
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="relative inline-flex h-9 items-center gap-1.5 rounded-xl border border-neutral-10 bg-white px-3 text-[11px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
      >
        <Bell className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
        اعلان‌ها
        {unread > 0 ? (
          <span className="rounded-full bg-error px-1.5 text-[9px] font-semibold text-white">{toPersianDigits(String(unread))}</span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute end-0 z-40 mt-1 w-80 rounded-xl border border-neutral-10 bg-white p-2 shadow-lg">
          <div className="flex items-center justify-between px-1 pb-2">
            <span className="text-[11px] font-semibold text-neutral-90">اعلان‌های من</span>
            <button
              type="button"
              disabled={busy || unread === 0}
              onClick={async () => {
                setBusy(true);
                await markAllNotificationsReadAction();
                setBusy(false);
                router.refresh();
              }}
              className="inline-flex items-center gap-1 text-[10px] text-primary-50 disabled:opacity-40"
            >
              {busy ? <Loader2 className="size-3 animate-spin" strokeWidth={2} aria-hidden="true" /> : <CheckCheck className="size-3" strokeWidth={2} aria-hidden="true" />}
              خواندن همه
            </button>
          </div>

          {items.length === 0 ? <p className="px-1 py-3 text-[10px] text-neutral-40">اعلانی نیست.</p> : null}

          <div className="flex max-h-72 flex-col gap-1 overflow-y-auto">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => void openItem(item)}
                className={cn(
                  "rounded-lg px-2 py-1.5 text-right transition hover:bg-neutral-4",
                  item.read ? "opacity-60" : "bg-primary-5",
                )}
              >
                <span className="block text-[11px] font-medium text-neutral-90">{item.title}</span>
                <span className="block text-[10px] text-neutral-60">{item.body}</span>
                <span className="block text-[9px] text-neutral-40">{formatJalaliDateTime(item.at)}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
