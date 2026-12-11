import type { ReactNode } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
import { startAutoBackup } from "@/lib/crm/backup";
import { notificationsFor, unreadNotifications } from "@/lib/crm/notifications";
import { unreadMessages } from "@/lib/crm/messages";
import { getCurrentUser } from "@/lib/crm/session";

export const dynamic = "force-dynamic";

// farnoudhosseini */ Shell of the Sayareh CRM. The panel has no login, so every page opens with the head account of
// the CRM.
export default async function CrmLayout({ children }: { children: ReactNode }) {
  // farnoudhosseini */ The first CRM request starts the daily backup timer; the service starts it only once.
  startAutoBackup();

  const user = await getCurrentUser();

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <CrmShell
        user={user}
        notifications={notificationsFor(user)}
        unread={unreadNotifications(user)}
        unreadMessages={unreadMessages(user)}
      />
      {children}
    </div>
  );
}
