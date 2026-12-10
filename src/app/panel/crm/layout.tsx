import type { ReactNode } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
import { activeUsers } from "@/lib/crm/directory";
import { notificationsFor, unreadNotifications } from "@/lib/crm/notifications";
import { getCurrentUser } from "@/lib/crm/session";

export const dynamic = "force-dynamic";

// farnoudhosseini */ Shell of the Sayareh CRM: the account card and the section tabs wrap every CRM page.
export default async function CrmLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  const users = activeUsers();

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <CrmShell user={user} users={users} notifications={notificationsFor(user)} unread={unreadNotifications(user)} />
      {children}
    </div>
  );
}
