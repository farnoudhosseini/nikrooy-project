import type { Metadata } from "next";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { UsersBoard } from "@/components/crm/users-board";
import { NoAccess } from "@/components/crm/no-access";
import { listBranches, listUsers } from "@/lib/crm/directory";
import { can } from "@/lib/crm/permissions";
import { getCurrentUser } from "@/lib/crm/session";

export const metadata: Metadata = {
  title: "سیاره — کاربران",
};

// farnoudhosseini */ Users page. Accounts will come from the user management system; for now the admin builds
// them here with a role and a branch.
export default async function CrmUsersPage() {
  const user = await getCurrentUser();
  if (!can(user.role, "user.view")) return <NoAccess what="کاربران" />;

  const users = listUsers(user);
  const branches = can(user.role, "branch.view")
    ? listBranches(user).map((branch) => ({ id: branch.id, name: branch.name, active: branch.active }))
    : [];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="کاربران و نقش‌ها" subtitle="نقش، شعبه و وضعیت فعالیت هر حساب" icon={Users} />
      <UsersBoard initial={users} branches={branches} canManage={can(user.role, "user.manage")} currentUserId={user.id} />
    </div>
  );
}
