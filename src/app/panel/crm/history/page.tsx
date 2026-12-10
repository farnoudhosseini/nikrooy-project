import type { Metadata } from "next";
import { History } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { Card } from "@/components/ui/card";
import { NoAccess } from "@/components/crm/no-access";
import { listAudit } from "@/lib/crm/audit";
import { actionLabels, entityLabels } from "@/lib/crm/audit-labels";
import { can } from "@/lib/crm/permissions";
import { getCurrentUser } from "@/lib/crm/session";
import { formatJalaliDateTime } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";

export const metadata: Metadata = {
  title: "سیاره — تاریخچهٔ عملیات",
};

// farnoudhosseini */ Operation history. Every important change lands here with the actor, the time and both
// values, so a past state can be rebuilt.
export default async function CrmHistoryPage() {
  const user = await getCurrentUser();
  if (!can(user.role, "audit.view")) return <NoAccess what="تاریخچهٔ عملیات" />;

  const entries = listAudit({ limit: 200 });

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="تاریخچهٔ عملیات" subtitle="چه کسی، چه وقت، کدام موجودیت و چه تغییری" icon={History} />

      <Card className="p-0">
        {entries.length === 0 ? (
          <div className="flex min-h-40 items-center justify-center p-6 text-xs text-neutral-50">هنوز عملیاتی ثبت نشده است.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-right text-[11px]">
              <thead className="bg-neutral-4 text-neutral-60">
                <tr>
                  <th className="px-3 py-2 font-medium">زمان</th>
                  <th className="px-3 py-2 font-medium">کاربر</th>
                  <th className="px-3 py-2 font-medium">موجودیت</th>
                  <th className="px-3 py-2 font-medium">عملیات</th>
                  <th className="px-3 py-2 font-medium">مقدار قبل</th>
                  <th className="px-3 py-2 font-medium">مقدار بعد</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id} className="border-t border-neutral-10 align-top">
                    <td className="px-3 py-2 text-neutral-60">{formatJalaliDateTime(entry.at)}</td>
                    <td className="px-3 py-2 text-neutral-90">{entry.actorName || "سیستم"}</td>
                    <td className="px-3 py-2">
                      {entityLabels[entry.entity] ?? entry.entity}
                      <span className="ms-1 text-[10px] text-neutral-40" dir="ltr">
                        {entry.entityId}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-neutral-70">{actionLabels[entry.action] ?? entry.action}</td>
                    <td className="max-w-52 px-3 py-2 text-[10px] text-neutral-50" dir="ltr">
                      {entry.before ? JSON.stringify(entry.before) : "—"}
                    </td>
                    <td className="max-w-52 px-3 py-2 text-[10px] text-neutral-50" dir="ltr">
                      {entry.after ? JSON.stringify(entry.after) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p className="text-[10px] text-neutral-40">{toPersianDigits(String(entries.length))} رکورد آخر نمایش داده می‌شود.</p>
    </div>
  );
}
