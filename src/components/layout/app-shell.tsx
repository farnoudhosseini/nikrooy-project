import { AnnouncementBar } from "./announcement-bar";
import { PanelSidebar } from "./panel-sidebar";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

// farnoudhosseini */ Shared panel chrome: announcement, sticky header, 280px sidebar, content, footer.
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <AnnouncementBar />
      <SiteHeader />

      <div className="mx-auto flex w-full max-w-panel flex-1 items-start gap-4 px-4 py-4 md:gap-6 md:px-6 md:py-8 lg:px-8">
        {/* farnoudhosseini */} {/* overscroll-contain: reaching the sidebar's scroll end must not
            chain the scroll into the page itself. */}
        <PanelSidebar />
        <main className="min-w-0 flex-1">{children}</main>
      </div>

      <SiteFooter />
    </div>
  );
}
