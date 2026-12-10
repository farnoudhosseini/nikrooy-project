import type { ReactNode } from "react";
import { CrmShell } from "@/components/crm/crm-shell";
import { ChangePasswordForm } from "@/components/crm/change-password-form";
import { startAutoBackup } from "@/lib/crm/backup";
import { notificationsFor, unreadNotifications } from "@/lib/crm/notifications";
import { unreadMessages } from "@/lib/crm/messages";
import { getCurrentUser } from "@/lib/crm/session";

export const dynamic = "force-dynamic";

// farnoudhosseini */ Shell of the Sayareh CRM. A page needs a real session; an account that still has its starting
// password sees only the form that replaces it, so a shared password cannot stay in use.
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
      {user.mustChangePassword ? (
        <div className="flex justify-center">
          <ChangePasswordForm forced />
        </div>
      ) : (
        children
      )}
    </div>
  );
}
