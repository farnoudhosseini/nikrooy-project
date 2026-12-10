import type { Metadata } from "next";
import { Settings2 } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { SettingsForm } from "@/components/crm/settings-form";
import { NoAccess } from "@/components/crm/no-access";
import { can } from "@/lib/crm/permissions";
import { getCurrentUser } from "@/lib/crm/session";
import { getCrmSettings, listSettingsHistory } from "@/lib/crm/settings";

export const metadata: Metadata = {
  title: "سیاره — تنظیمات",
};

// farnoudhosseini */ Base settings: assignment window and the commission rules the admin decides.
export default async function CrmSettingsPage() {
  const user = await getCurrentUser();
  if (!can(user.role, "settings.manage")) return <NoAccess what="تنظیمات" />;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="تنظیمات سیاره" subtitle="بازهٔ انتساب ثبت‌نام و قواعد پورسانت" icon={Settings2} />
      <SettingsForm initial={getCrmSettings()} history={listSettingsHistory()} />
    </div>
  );
}
