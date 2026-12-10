import type { Metadata } from "next";
import { Wallet } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { NoAccess } from "@/components/crm/no-access";
import { FinanceBoard } from "@/components/crm/finance-board";
import { can } from "@/lib/crm/permissions";
import { canSeeFinance, financeReport, listSales, saleCandidates } from "@/lib/crm/finance";
import { getCurrentUser } from "@/lib/crm/session";

export const metadata: Metadata = {
  title: "سیاره — مالی",
};

// farnoudhosseini */ Money screen: sales, receipts, debt and commission. The rows are cut by the role in the
// service, so an agent sees only his own sales and a manager only his branch.
export default async function CrmFinancePage() {
  const user = await getCurrentUser();
  if (!canSeeFinance(user)) return <NoAccess what="مالی" />;

  const canRecord = can(user.role, "sale.record");

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="مالی" subtitle="فروش، پرداخت مرحله‌ای، بدهی و پورسانت" icon={Wallet} />
      <FinanceBoard
        sales={listSales(user)}
        report={financeReport(user)}
        candidates={canRecord ? saleCandidates(user) : []}
        canRecord={canRecord}
      />
    </div>
  );
}
