import type { Metadata } from "next";
import { BadgePercent } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { NoAccess } from "@/components/crm/no-access";
import { CommissionBoard } from "@/components/crm/commission-board";
import { can } from "@/lib/crm/permissions";
import { agentRateRows, canSeeCommission, listCommissionRules } from "@/lib/crm/commission";
import { financeReport } from "@/lib/crm/finance";
import { getCurrentUser } from "@/lib/crm/session";

export const metadata: Metadata = {
  title: "سیاره — پورسانت",
};

// farnoudhosseini */ Commission: the versions of the rule and the share of each person. The admin writes a new
// version; the numbers come from the same report the finance screen uses.
export default async function CrmCommissionPage() {
  const user = await getCurrentUser();
  if (!canSeeCommission(user)) return <NoAccess what="پورسانت" />;

  const report = financeReport(user);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="پورسانت" subtitle="قواعد نسخه‌دار و سهم هر کارشناس و مدیر فروش" icon={BadgePercent} />
      <CommissionBoard
        rules={listCommissionRules(user)}
        rates={agentRateRows(user)}
        agents={report?.agents ?? []}
        managers={report?.managers ?? []}
        canManage={can(user.role, "commission.manage")}
      />
    </div>
  );
}
