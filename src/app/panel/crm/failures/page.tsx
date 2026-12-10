import type { Metadata } from "next";
import { AlertTriangle } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { Card } from "@/components/ui/card";
import { NoAccess } from "@/components/crm/no-access";
import { formatJalaliDateTime } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import { listImportFailures } from "@/lib/crm/lead-import";
import { can } from "@/lib/crm/permissions";
import { getCurrentUser } from "@/lib/crm/session";

export const metadata: Metadata = {
  title: "سیاره — موارد ناموفق",
};

// farnoudhosseini */ Failure center: every imported row that was not saved, with the file and the reason. Nothing
// disappears, so a wrong file can be fixed and imported again.
export default async function CrmFailuresPage() {
  const user = await getCurrentUser();

  if (!can(user.role, "failure.view")) return <NoAccess what="موارد ناموفق" />;

  const rows = listImportFailures(user);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="مرکز موارد ناموفق" subtitle="سطرهایی از فایل ورودی که ثبت نشدند، با دلیل هر سطر" icon={AlertTriangle} />

      <Card className="p-0">
        {rows.length === 0 ? (
          <p className="p-6 text-center text-xs text-neutral-50">مورد ناموفقی ثبت نشده است.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-right text-[11px]">
              <thead className="bg-neutral-4 text-neutral-60">
                <tr>
                  <th className="px-3 py-2 font-medium">تاریخ</th>
                  <th className="px-3 py-2 font-medium">فایل</th>
                  <th className="px-3 py-2 font-medium">سطر</th>
                  <th className="px-3 py-2 font-medium">مقدار سطر</th>
                  <th className="px-3 py-2 font-medium">دلیل</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-t border-neutral-10">
                    <td className="px-3 py-2 text-neutral-50">{formatJalaliDateTime(row.at)}</td>
                    <td className="px-3 py-2 text-neutral-70">{row.fileName}</td>
                    <td className="px-3 py-2 text-neutral-50">{toPersianDigits(String(row.line))}</td>
                    <td className="px-3 py-2 text-neutral-90">{row.raw || "—"}</td>
                    <td className="px-3 py-2 text-error">{row.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
