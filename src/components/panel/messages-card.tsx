import Link from "next/link";
import { ChevronLeft, MessageSquare } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { IconTile } from "@/components/ui/icon-tile";
import { cn } from "@/lib/cn";
import { formatJalaliDateTime } from "@/lib/maz/format";
import { formatCount } from "@/lib/persian-date";
import type { PanelMessage } from "@/lib/message-types";

type MessagesCardProps = {
  className?: string;
  unreadCount?: number;
  // farnoudhosseini */ Newest first, already limited by the service.
  messages?: PanelMessage[];
};

// farnoudhosseini */ Recent messages of this account on the home page, so an unread message is visible without
// opening the messenger.
export function MessagesCard({ className, unreadCount = 0, messages = [] }: MessagesCardProps) {
  return (
    <Card className={cn("flex flex-col p-4 md:p-5", className)}>
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <IconTile tone="violet">
            <MessageSquare strokeWidth={1.7} aria-hidden="true" />
          </IconTile>
          <div>
            <h2 className="text-sm font-bold text-neutral-90">پیام‌های جدید</h2>
            <p className="mt-1 flex items-center gap-1.5 text-[11px] text-neutral-50">
              <span
                className={cn("size-1.5 rounded-full", unreadCount > 0 ? "bg-error" : "bg-neutral-30")}
                aria-hidden="true"
              />
              {formatCount(unreadCount)} پیام خوانده‌نشده
            </p>
          </div>
        </div>

        <Link
          href="/panel/messages"
          className="flex shrink-0 items-center gap-0.5 rounded-lg px-1 py-1 text-xs font-medium text-primary-50 transition hover:bg-primary-2"
        >
          <span>مشاهده همه</span>
          <ChevronLeft className="size-4" strokeWidth={1.9} aria-hidden="true" />
        </Link>
      </header>

      {messages.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-12 md:py-16">
          <EmptyState icon={MessageSquare} title="پیام جدیدی ندارید" />
        </div>
      ) : (
        <ul className="mt-3 flex flex-col divide-y divide-neutral-10">
          {messages.map((message) => (
            <li key={message.id}>
              <Link
                href="/panel/messages"
                className="flex flex-col gap-1 rounded-lg px-1 py-2 text-right transition hover:bg-neutral-4"
              >
                <span className="flex items-center gap-2">
                  {!message.read ? (
                    <span className="size-1.5 shrink-0 rounded-full bg-error" aria-label="خوانده نشده" />
                  ) : null}
                  <span className="text-[11px] font-medium text-neutral-90">{message.fromName || "حساب پنل"}</span>
                  <span className="ms-auto text-[9px] text-neutral-40">{formatJalaliDateTime(message.at)}</span>
                </span>
                <span className="line-clamp-2 text-[11px] text-neutral-60">
                  {message.body.length > 90 ? `${message.body.slice(0, 90)}…` : message.body}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
