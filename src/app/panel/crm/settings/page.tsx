import type { Metadata } from "next";
import { DatabaseBackup, Settings2 } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { SettingsForm } from "@/components/crm/settings-form";
import { NoAccess } from "@/components/crm/no-access";
import { Card } from "@/components/ui/card";
import { can } from "@/lib/crm/permissions";
import { getCurrentUser } from "@/lib/crm/session";
import { getCrmSettings, listSettingsHistory } from "@/lib/crm/settings";
import { BACKUP_COPY_FOLDER, BACKUP_FOLDER, listBackups } from "@/lib/crm/backup";
import { formatJalaliDateTime } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";

export const metadata: Metadata = {
  title: "سیاره — تنظیمات",
};

// farnoudhosseini */ Base settings: assignment window and the commission rules the admin decides.
export default async function CrmSettingsPage() {
  const user = await getCurrentUser();
  if (!can(user.role, "settings.manage")) return <NoAccess what="تنظیمات" />;

  // farnoudhosseini */ The backup card only reads the folder; the daily job and the outer copy are set in the
  // environment, so a file on a missing drive cannot break this page.
  const backups = listBackups();
  const latest = backups[0] ?? null;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="تنظیمات سیاره" subtitle="بازهٔ انتساب ثبت‌نام و قواعد پورسانت" icon={Settings2} />
      <SettingsForm initial={getCrmSettings()} history={listSettingsHistory()} />

      <Card className="p-4">
        <p className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-90">
          <DatabaseBackup className="size-4 text-primary-50" strokeWidth={1.9} aria-hidden="true" />
          پشتیبان خودکار
        </p>
        <div className="grid gap-2 text-[11px] text-neutral-60 sm:grid-cols-2">
          <p>
            آخرین فایل: {latest ? `${latest.name} — ${formatJalaliDateTime(latest.at)}` : "هنوز ساخته نشده"}
          </p>
          <p>{toPersianDigits(String(backups.length))} فایل در پوشه نگه داشته شده است.</p>
          <p className="break-all text-neutral-50">پوشه: {BACKUP_FOLDER}</p>
          <p className="break-all text-neutral-50">
            کپی بیرونی: {BACKUP_COPY_FOLDER || "تنظیم نشده — متغیر CRM_BACKUP_COPY_DIR را بگذارید."}
          </p>
        </div>
      </Card>
    </div>
  );
}
