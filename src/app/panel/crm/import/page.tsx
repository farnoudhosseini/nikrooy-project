import type { Metadata } from "next";
import { FileUp } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { LeadImportBoard } from "@/components/crm/lead-import-board";
import { NoAccess } from "@/components/crm/no-access";
import { importBatches } from "@/lib/crm/lead-import";
import { can } from "@/lib/crm/permissions";
import { getCurrentUser } from "@/lib/crm/session";

export const metadata: Metadata = {
  title: "سیاره — ورود سرنخ از اکسل",
};

// farnoudhosseini */ Spreadsheet import: preview first, write after a click. Only the roles that may create leads
// see this page, and the server checks the same permission on the upload route.
export default async function CrmImportPage() {
  const user = await getCurrentUser();

  if (!can(user.role, "lead.import")) return <NoAccess what="ورود سرنخ از اکسل" />;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="ورود سرنخ از اکسل" subtitle="پیش‌نمایش همهٔ سطرها پیش از ثبت، و جلوگیری از وارد کردن دوبارهٔ یک فایل" icon={FileUp} />
      <LeadImportBoard history={importBatches(user)} />
    </div>
  );
}
