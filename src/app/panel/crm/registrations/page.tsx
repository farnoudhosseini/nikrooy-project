import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { NoAccess } from "@/components/crm/no-access";
import { RegistrationsBoard } from "@/components/crm/registrations-board";
import { can } from "@/lib/crm/permissions";
import { listRegistrations } from "@/lib/crm/registrations";
import { getCurrentUser } from "@/lib/crm/session";

export const metadata: Metadata = {
  title: "سیاره — ثبت‌نام‌ها",
};

// farnoudhosseini */ Registrations of the student section, matched to the leads. The stage «ثبت‌نام کرده» is set
// here only, from a real registration file.
export default async function CrmRegistrationsPage() {
  const user = await getCurrentUser();

  if (!can(user.role, "registration.view")) return <NoAccess what="ثبت‌نام‌ها" />;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="ثبت‌نام‌ها"
        subtitle="همگام‌سازی یک‌طرفه از بخش ثبت‌نام دانش‌آموزان و تطبیق با سرنخ‌ها"
        icon={ShieldCheck}
      />
      <RegistrationsBoard rows={listRegistrations(user)} canMatch={can(user.role, "registration.match")} />
    </div>
  );
}
