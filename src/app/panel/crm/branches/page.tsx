import type { Metadata } from "next";
import { Building2 } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { BranchesBoard } from "@/components/crm/branches-board";
import { NoAccess } from "@/components/crm/no-access";
import { listBranches, listUsers } from "@/lib/crm/directory";
import { can } from "@/lib/crm/permissions";
import { getCurrentUser } from "@/lib/crm/session";

export const metadata: Metadata = {
  title: "سیاره — شعب",
};

// farnoudhosseini */ Branches page: creation and status are the admin's work; a manager only sees the list.
export default async function CrmBranchesPage() {
  const user = await getCurrentUser();
  if (!can(user.role, "branch.view")) return <NoAccess what="شعب" />;

  const branches = listBranches(user);
  const managers = listUsers(user)
    .filter((item) => item.role === "sales_manager" && item.active)
    .map((item) => ({ id: item.id, name: item.name }));

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="شعب" subtitle="ایجاد شعبه، تعیین مدیر فروش و فعال یا غیرفعال کردن شعبه" icon={Building2} />
      <BranchesBoard initial={branches} managers={managers} canManage={can(user.role, "branch.manage")} />
    </div>
  );
}
