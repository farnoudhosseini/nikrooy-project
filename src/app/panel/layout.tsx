import { AppShell } from "@/components/layout/app-shell";
import { NotificationProvider } from "@/lib/notifications/notification-provider";

// farnoudhosseini */ All panel routes share the same chrome and one notification store, so the
// header badge and any future notification surface read identical state.
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <NotificationProvider>
      <AppShell>{children}</AppShell>
    </NotificationProvider>
  );
}
