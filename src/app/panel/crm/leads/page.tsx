import type { Metadata } from "next";
import { ContactRound } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { LeadsBoard } from "@/components/crm/leads-board";
import { NoAccess } from "@/components/crm/no-access";
import { canSeeLeads, leadOwners, listLeads } from "@/lib/crm/leads";
import { leadColumnsFor } from "@/lib/crm/lead-columns";
import { listBranches } from "@/lib/crm/directory";
import { isLeadStage, type LeadStage } from "@/lib/crm/lead-stages";
import { can } from "@/lib/crm/permissions";
import { getCurrentUser } from "@/lib/crm/session";

export const metadata: Metadata = {
  title: "سیاره — سرنخ‌ها",
};

type LeadsSearchParams = Promise<{ q?: string; stage?: string; owner?: string; archived?: string }>;

// farnoudhosseini */ Lead list. The server reads the filter from the address, then cuts the rows by the role of
// the person: everything, his branch, or only his own leads.
export default async function CrmLeadsPage({ searchParams }: { searchParams: LeadsSearchParams }) {
  const user = await getCurrentUser();
  if (!canSeeLeads(user)) return <NoAccess what="سرنخ‌ها" />;

  const params = await searchParams;
  const stage: LeadStage | "all" = params.stage && isLeadStage(params.stage) ? params.stage : "all";
  const archived = params.archived === "1";

  const rows = listLeads(user, { search: params.q ?? "", stage, ownerId: params.owner ?? "", archived });
  const owners = leadOwners(user).map((owner) => ({ id: owner.id, name: owner.name }));
  const branches = listBranches(user).filter((branch) => branch.active).map((branch) => ({ id: branch.id, name: branch.name }));

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={archived ? "سرنخ‌های آرشیوشده" : "سرنخ‌ها"}
        subtitle="پروندهٔ هر متقاضی با کد یکتا، وضعیت، کارشناس و یادداشت"
        icon={ContactRound}
      />

      <LeadsBoard
        rows={rows}
        owners={owners}
        branches={branches}
        filters={{ search: params.q ?? "", stage, ownerId: params.owner ?? "", archived }}
        columns={leadColumnsFor(user.id)}
        canCreate={can(user.role, "lead.create")}
        canEditBase={can(user.role, "lead.edit.base")}
        canAssign={can(user.role, "lead.assign")}
        canTransfer={can(user.role, "lead.transfer_branch")}
      />
    </div>
  );
}
