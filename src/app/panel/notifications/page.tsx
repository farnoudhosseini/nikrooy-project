import type { Metadata } from "next";
import Link from "next/link";
import { Bell, MessageSquare } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/cn";
import { notificationsFor, unreadNotifications } from "@/lib/crm/notifications";
import { getCurrentUser } from "@/lib/crm/session";
import { formatJalaliDateTime } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";

export const metadata: Metadata = {
  title: "اعلان‌ها",
};

export const dynamic = "force-dynamic";

// farnoudhosseini */ The notices of the active account in one page. A message notice opens the messenger, so the
// unread messages of the hero, the day plan and this list all lead to the same inbox.
export default async function PanelNotificationsPage() {
  const user = await getCurrentUser();
  const items = notificationsFor(user, 50);
  const unread = unreadNotifications(user);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="اعلان‌ها"
        subtitle={`${toPersianDigits(String(unread))} اعلان خوانده‌نشده برای ${user.name}`}
        icon={Bell}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/panel/messages"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
        >
          <MessageSquare className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
          پیام‌ها
        </Link>
        <Link
          href="/panel/plan?day=today"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
        >
          برنامهٔ امروز
        </Link>
        <Link
          href="/panel/plan?day=tomorrow"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
        >
          برنامهٔ فردا
        </Link>
      </div>

      {items.length === 0 ? (
        <Card className="flex min-h-40 items-center justify-center p-6">
          <EmptyState icon={Bell} title="اعلانی ندارید" description="هر پیام و هر تغییر سرنخ، اعلان خودش را اینجا می‌آورد." />
        </Card>
      ) : (
        <Card className="p-0">
          <ul className="flex flex-col divide-y divide-neutral-10">
            {items.map((item) => {
              const href = item.kind === "message" ? "/panel/messages" : item.entityId ? `/panel/crm/leads/${item.entityId}` : "";

              const body = (
                <>
                  <span className="flex flex-wrap items-center gap-2">
                    {!item.read ? <span className="size-1.5 shrink-0 rounded-full bg-error" aria-label="خوانده نشده" /> : null}
                    <span className="text-[11px] font-medium text-neutral-90">{item.title}</span>
                    <span className="ms-auto text-[9px] text-neutral-40">{formatJalaliDateTime(item.at)}</span>
                  </span>
                  <span className="line-clamp-2 text-[11px] text-neutral-60">{item.body}</span>
                </>
              );

              return (
                <li key={item.id}>
                  {href ? (
                    <Link
                      href={href}
                      className={cn(
                        "flex flex-col gap-1 px-3 py-2 text-right transition hover:bg-neutral-4",
                        !item.read && "bg-primary-5",
                      )}
                    >
                      {body}
                    </Link>
                  ) : (
                    <div className="flex flex-col gap-1 px-3 py-2 text-right opacity-70">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
