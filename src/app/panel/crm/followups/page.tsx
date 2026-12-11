import type { Metadata } from "next";
import Link from "next/link";
import { Clock, FileSpreadsheet } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { Card } from "@/components/ui/card";
import { NoAccess } from "@/components/crm/no-access";
import { cn } from "@/lib/cn";
import { formatJalaliDateTime } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import { can } from "@/lib/crm/permissions";
import { priorityLabels, priorityTones } from "@/lib/crm/sales-labels";
import { listFollowups } from "@/lib/crm/sales-ops";
import { getCurrentUser } from "@/lib/crm/session";

export const metadata: Metadata = {
  title: "سیاره — پیگیری‌ها",
};

// farnoudhosseini */ Open follow-ups of this person: own ones for an agent, the branch for a manager, all for an
// admin. The list is cut by the same service that writes them.
export default async function CrmFollowupsPage() {
  const user = await getCurrentUser();
  const allowed = can(user.role, "followup.view.all") || can(user.role, "followup.view.own");

  if (!allowed) return <NoAccess what="پیگیری‌ها" />;

  const rows = listFollowups(user, { onlyOpen: true });

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="پیگیری‌ها" subtitle="پیگیری‌های باز، با اولویت و زمان اختیاری" icon={Clock} />

      <Card className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
        <p className="text-[11px] text-neutral-50">فایل اکسل پیگیری‌ها شامل پیگیری‌های باز و بستهٔ محدودهٔ شماست.</p>
        <a
          href="/api/crm/reports/export?kind=followups"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
        >
          <FileSpreadsheet className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
          خروجی اکسل پیگیری‌ها
        </a>
      </Card>

      <Card className="p-0">
        {rows.length === 0 ? (
          <p className="p-6 text-center text-xs text-neutral-50">پیگیری بازی نیست.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-right text-[11px]">
              <thead className="bg-neutral-4 text-neutral-60">
                <tr>
                  <th className="px-3 py-2 font-medium">اولویت</th>
                  <th className="px-3 py-2 font-medium">سرنخ</th>
                  <th className="px-3 py-2 font-medium">موضوع</th>
                  <th className="px-3 py-2 font-medium">کارشناس</th>
                  <th className="px-3 py-2 font-medium">زمان</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((followup) => (
                  <tr key={followup.id} className="border-t border-neutral-10">
                    <td className="px-3 py-2">
                      <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", priorityTones[followup.priority])}>
                        {priorityLabels[followup.priority]}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <Link href={`/panel/crm/leads/${followup.leadId}`} className="font-medium text-neutral-90 transition hover:text-primary-50">
                        {followup.leadName}
                      </Link>
                      <span className="ms-2 text-[10px] text-neutral-40" dir="ltr">
                        {followup.leadCode}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-neutral-60">{followup.note || "—"}</td>
                    <td className="px-3 py-2 text-neutral-60">{followup.ownerName || "بدون کارشناس"}</td>
                    <td className="px-3 py-2 text-neutral-50">
                      {followup.dueAt ? formatJalaliDateTime(followup.dueAt) : `بدون زمان — ${formatJalaliDateTime(followup.createdAt)}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="border-t border-neutral-10 px-3 py-2 text-[10px] text-neutral-40">{toPersianDigits(String(rows.length))} پیگیری باز</p>
          </div>
        )}
      </Card>
    </div>
  );
}
