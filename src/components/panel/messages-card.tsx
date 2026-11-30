import Link from "next/link";
import { ChevronLeft, MessageSquare } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { IconTile } from "@/components/ui/icon-tile";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/persian-date";

type MessagesCardProps = {
  className?: string;
  unreadCount?: number;
};

// farnoudhosseini */ Recent messages surface; empty until messaging exists.
export function MessagesCard({ className, unreadCount = 0 }: MessagesCardProps) {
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
              <span className="size-1.5 rounded-full bg-neutral-30" aria-hidden="true" />
              {formatCount(unreadCount)} پیام خوانده‌نشده
            </p>
          </div>
        </div>

        <Link
          href="/panel/notifications"
          className="flex shrink-0 items-center gap-0.5 rounded-lg px-1 py-1 text-xs font-medium text-primary-50 transition hover:bg-primary-2"
        >
          <span>مشاهده همه</span>
          <ChevronLeft className="size-4" strokeWidth={1.9} aria-hidden="true" />
        </Link>
      </header>

      <div className="flex flex-1 items-center justify-center py-12 md:py-16">
        <EmptyState icon={MessageSquare} title="پیام جدیدی ندارید" />
      </div>
    </Card>
  );
}
