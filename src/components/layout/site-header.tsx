import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { BrandLogo } from "./brand-logo";
import { HeaderNav } from "./header-nav";
import { MobileNav } from "./mobile-nav";
import { NotificationMenu } from "./notification-menu";
import { SidebarNav } from "./sidebar-nav";
import { UserMenu } from "./user-menu";

// farnoudhosseini */ Sticky header: brand (start), primary nav (center, >=1400px), account cluster (end).
export function SiteHeader() {
  return (
    <header className="glass-bar sticky top-0 z-40 border-b border-neutral-8/70">
      <div className="mx-auto flex h-18 w-full max-w-panel items-center gap-2 px-4 md:h-20 md:gap-3 md:px-6 lg:h-24 lg:px-8">
        <MobileNav>
          <SidebarNav variant="drawer" />
        </MobileNav>

        <div className="flex flex-1 justify-center nav:flex-none">
          <Link href="/panel" aria-label="نیک‌روی — صفحه شخصی" className="shrink-0">
            <BrandLogo />
          </Link>
        </div>

        <HeaderNav />

        <div className="ms-auto flex shrink-0 items-center gap-2 nav:ms-0">
          <Link
            href="/panel/cart"
            aria-label="سبد خرید"
            className="glass-pill grid size-10 place-items-center rounded-full text-neutral-60 hover:text-neutral-90"
          >
            <ShoppingCart className="size-4.5" strokeWidth={1.7} aria-hidden="true" />
          </Link>

          <NotificationMenu />

          <UserMenu />
        </div>
      </div>
    </header>
  );
}
