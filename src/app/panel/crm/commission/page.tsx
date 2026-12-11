import type { Metadata } from "next";
import { BadgePercent } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { NoAccess } from "@/components/crm/no-access";
import { CommissionBoard } from "@/components/crm/commission-board";
import { PeriodBoard } from "@/components/crm/period-board";
import { PeriodTrend } from "@/components/crm/period-trend";
import { can } from "@/lib/crm/permissions";
import { agentRateRows, canSeeCommission, listCommissionRules } from "@/lib/crm/commission";
import { financeReport } from "@/lib/crm/finance";
import { comparePeriods, periodMonths, periodSummary, periodTrend } from "@/lib/crm/periods";
import { getCurrentUser } from "@/lib/crm/session";
import type { CommissionPeriod } from "@/lib/crm/types";

export const metadata: Metadata = {
  title: "سیاره — پورسانت",
};

export const dynamic = "force-dynamic";

// farnoudhosseini */ Commission: the monthly periods, the per-person rates and the share of each person. The month
// comes from the address, so an old period keeps its own page.
export default async function CrmCommissionPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const user = await getCurrentUser();
  if (!canSeeCommission(user)) return <NoAccess what="پورسانت" />;

  const report = financeReport(user);
  const monthRows = periodMonths(user);
  const requested = (await searchParams).month ?? "";
  const selected = monthRows.some((row) => row.month === requested) ? requested : (monthRows[0]?.month ?? "");
  const summary = selected ? periodSummary(user, selected) : null;
  const trend = periodTrend(user);
  const comparison = selected ? comparePeriods(user, selected) : { current: null, previous: null };

  const months: CommissionPeriod[] = monthRows.map((row) => ({
    month: row.month,
    status: row.status,
    closedAt: row.closedAt,
    paid: 0,
    commission: 0,
  }));

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="پورسانت" subtitle="دوره‌های ماهانه، نرخ هر کارشناس و سهم هر شخص" icon={BadgePercent} />

      <PeriodBoard months={months} summary={summary} canClose={can(user.role, "commission.manage")} />

      <PeriodTrend points={trend} current={comparison.current} previous={comparison.previous} />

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
