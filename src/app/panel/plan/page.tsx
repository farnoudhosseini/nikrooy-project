import type { Metadata } from "next";
import Link from "next/link";
import { Bell, CalendarClock, CalendarDays, ChevronRight, ListTodo, MessageSquare, UserRound } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/cn";
import { getUser } from "@/lib/crm/directory";
import { unreadNotifications } from "@/lib/crm/notifications";
import { isPlanDay, personPlan, planGroups, type PlanDay } from "@/lib/crm/plan";
import { roleLabels } from "@/lib/crm/permissions";
import { getCurrentUser } from "@/lib/crm/session";
import { unreadMessages } from "@/lib/messages";
import type { FollowupPriority } from "@/lib/crm/types";
import { formatJalaliDate, formatJalaliDateTime } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";

export const metadata: Metadata = {
  title: "سیاره — برنامهٔ روز",
};

export const dynamic = "force-dynamic";

const dayLabels: Record<PlanDay, string> = { today: "برنامهٔ امروز", tomorrow: "برنامهٔ فردا" };

const priorityLabels: Record<FollowupPriority, string> = { high: "فوری", normal: "معمولی", low: "کم" };

const priorityTones: Record<FollowupPriority, string> = {
  high: "bg-error/10 text-error",
  normal: "bg-primary-10 text-primary-70",
  low: "bg-neutral-10 text-neutral-50",
};

// farnoudhosseini */ The tasks of one day, grouped by the person who owns them. A person opens his own plan, so a
// manager can see what one agent has to do today and what waits for him tomorrow.
export default async function PlanPage({ searchParams }: { searchParams: Promise<{ day?: string; user?: string }> }) {
  const params = await searchParams;
  const day: PlanDay = isPlanDay(params.day) ? params.day : "today";
  const actor = await getCurrentUser();
  const personId = params.user ?? "";
  const person = personId ? getUser(personId) : null;

  // farnoudhosseini */ The person view uses the same service, so it can never show a task the role may not see.
  const groups = personId ? [] : planGroups(actor, day);
  const personRow = personId ? personPlan(actor, personId, day) : null;
  const tasks = personRow?.group?.tasks ?? [];
  const total = personId ? tasks.length : groups.reduce((sum, group) => sum + group.tasks.length, 0);
  // farnoudhosseini */ The same numbers as the hero, read for the same account, so the two screens never disagree.
  const messageCount = unreadMessages(actor);
  const noticeCount = unreadNotifications(actor);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={person ? `${dayLabels[day]} — ${person.name}` : dayLabels[day]}
        subtitle={person ? roleLabels[person.role] + (person.branchName ? ` — ${person.branchName}` : "") : "کارهای باز هر نفر در این روز"}
        icon={CalendarDays}
      />

      <div className="flex flex-wrap items-center gap-2">
        {personId ? (
          <Link
            href={`/panel/plan?day=${day}`}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
          >
            <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
            همهٔ افراد
          </Link>
        ) : null}

        {(["today", "tomorrow"] as PlanDay[]).map((item) => (
          <Link
            key={item}
            href={`/panel/plan?day=${item}${personId ? `&user=${personId}` : ""}`}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[11px] transition",
              item === day
                ? "border-primary-50 bg-primary-50 text-white"
                : "border-neutral-10 text-neutral-60 hover:border-primary-30 hover:text-primary-50",
            )}
          >
            <CalendarClock className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
            {item === "today" ? "امروز" : "فردا"}
          </Link>
        ))}

        {/* farnoudhosseini */} {/* Messages and notices sit in the same row as the two days: one account, one list of what waits. */}
        <Link
          href="/panel/messages"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
        >
          <MessageSquare className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
          پیام خوانده‌نشده
          <span
            className={cn(
              "rounded-full px-1.5 text-[9px] font-semibold",
              messageCount > 0 ? "bg-error text-white" : "bg-neutral-4 text-neutral-50",
            )}
          >
            {toPersianDigits(String(messageCount))}
          </span>
        </Link>

        <Link
          href="/panel/notifications"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
        >
          <Bell className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
          اعلان
          <span
            className={cn(
              "rounded-full px-1.5 text-[9px] font-semibold",
              noticeCount > 0 ? "bg-error text-white" : "bg-neutral-4 text-neutral-50",
            )}
          >
            {toPersianDigits(String(noticeCount))}
          </span>
        </Link>

        <p className="ms-auto text-[11px] text-neutral-50">
          {toPersianDigits(String(total))} کار — {formatJalaliDate(new Date().toISOString())}
        </p>
      </div>

      {total === 0 ? (
        <Card className="flex min-h-40 items-center justify-center p-6">
          <EmptyState
            icon={ListTodo}
            title={day === "today" ? "کاری برای امروز نیست" : "کاری برای فردا نیست"}
            description="پیگیری‌های باز با این تاریخ در اینجا می‌آیند."
          />
        </Card>
      ) : personId ? (
        <Card className="p-0">
          <ul className="flex flex-col divide-y divide-neutral-10">
            {tasks.map((task) => (
              <li key={task.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                <span className="w-12 shrink-0 text-[10px] text-neutral-40">
                  {toPersianDigits(formatJalaliDateTime(task.dueAt).split(" — ")[1] ?? "")}
                </span>
                <Link href={`/panel/crm/leads/${task.leadId}`} className="text-[11px] font-medium text-neutral-90 hover:text-primary-50">
                  {task.leadName}
                </Link>
                <span className="text-[10px] text-neutral-40">{task.leadCode}</span>
                <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", priorityTones[task.priority])}>
                  {priorityLabels[task.priority]}
                </span>
                {task.note ? <span className="w-full text-[11px] text-neutral-60">{task.note}</span> : null}
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {groups.map((group) => (
            <Card key={group.userId || group.name} className="p-0">
              <div className="flex flex-wrap items-center gap-2 border-b border-neutral-10 px-3 py-2">
                <span className="grid size-7 place-items-center rounded-full bg-primary-2 text-primary-60">
                  <UserRound className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
                </span>
                {group.userId ? (
                  <Link
                    href={`/panel/plan?day=${day}&user=${group.userId}`}
                    className="text-[11px] font-semibold text-neutral-90 hover:text-primary-50"
                  >
                    {group.name}
                  </Link>
                ) : (
                  <span className="text-[11px] font-semibold text-neutral-90">{group.name}</span>
                )}
                <span className="text-[10px] text-neutral-40">
                  {group.role ? roleLabels[group.role] : "بدون نقش"}
                  {group.branchName ? ` — ${group.branchName}` : ""}
                </span>
                <span className="ms-auto rounded-full bg-neutral-4 px-2 py-0.5 text-[10px] text-neutral-60">
                  {toPersianDigits(String(group.tasks.length))} کار
                </span>
              </div>

              <ul className="flex flex-col divide-y divide-neutral-10">
                {group.tasks.map((task) => (
                  <li key={task.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                    <span className="w-12 shrink-0 text-[10px] text-neutral-40">
                      {toPersianDigits(formatJalaliDateTime(task.dueAt).split(" — ")[1] ?? "")}
                    </span>
                    <Link href={`/panel/crm/leads/${task.leadId}`} className="text-[11px] font-medium text-neutral-90 hover:text-primary-50">
                      {task.leadName}
                    </Link>
                    <span className="text-[10px] text-neutral-40">{task.leadCode}</span>
                    <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", priorityTones[task.priority])}>
                      {priorityLabels[task.priority]}
                    </span>
                    {task.note ? <span className="w-full text-[11px] text-neutral-60">{task.note}</span> : null}
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
