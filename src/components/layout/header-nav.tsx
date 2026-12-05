"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { headerNav, serviceNav, type NavItem } from "./nav-config";

// farnoudhosseini */ Longest matching route wins, so a parent shortcut is not marked on a child section.
function findActiveHref(pathname: string) {
  return [...headerNav]
    .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

// farnoudhosseini */ Header shortcuts in a quiet pill capsule; the selected segment is a solid blue chip.
export function HeaderNav() {
  const pathname = usePathname();
  const activeHref = findActiveHref(pathname);
  // farnoudhosseini */ The products shortcut also opens its own item list on hover, focus or tap.
  const [productsOpen, setProductsOpen] = useState(false);

  // farnoudhosseini */ Navigating away closes the list so it never hangs open on the next page.
  useEffect(() => {
    setProductsOpen(false);
  }, [pathname]);

  return (
    <nav
      aria-label="ناوبری اصلی"
      className="glass-pill flex items-center gap-1 rounded-full p-1"
    >
      {headerNav.map((item) => {
        const Icon = item.icon;
        const isActive = item.href === activeHref;
        const hasItems = item.href === "/panel/products";

        return (
          <div
            key={item.href}
            className="relative"
            onMouseEnter={hasItems ? () => setProductsOpen(true) : undefined}
            onMouseLeave={hasItems ? () => setProductsOpen(false) : undefined}
            onFocusCapture={hasItems ? () => setProductsOpen(true) : undefined}
            onBlurCapture={
              hasItems
                ? (event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                      setProductsOpen(false);
                    }
                  }
                : undefined
            }
          >
            <Link
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              aria-haspopup={hasItems ? "true" : undefined}
              aria-expanded={hasItems ? productsOpen : undefined}
              aria-controls={hasItems ? "header-products-items" : undefined}
              className={cn(
                "flex h-8 items-center gap-1.5 rounded-full px-3.5 text-sm transition-colors duration-200",
                isActive
                  ? "accent-fill font-semibold text-white"
                  : "text-neutral-70 hover:bg-white/60 hover:text-neutral-90",
              )}
            >
              <Icon
                className={cn("size-4 shrink-0", isActive ? "text-white" : "text-neutral-50")}
                strokeWidth={isActive ? 2 : 1.7}
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">{item.label}</span>
              {hasItems ? (
                <ChevronDown
                  aria-hidden="true"
                  strokeWidth={2}
                  className={cn(
                    "size-3 shrink-0 transition-transform duration-200",
                    isActive ? "text-white" : "text-neutral-50",
                    productsOpen && "rotate-180",
                  )}
                />
              ) : null}
            </Link>

            {hasItems ? (
              // farnoudhosseini */ The pad keeps the pointer inside while it travels down to the list.
              <div
                id="header-products-items"
                className={cn(
                  "absolute start-0 top-full z-50 w-60 pt-2 transition-opacity duration-150",
                  productsOpen ? "opacity-100" : "pointer-events-none invisible opacity-0",
                )}
              >
                <ul className="glass-float rounded-2xl p-2">
                  {serviceNav.map((child) => (
                    <HeaderChild key={child.href} item={child} pathname={pathname} />
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        );
      })}
    </nav>
  );
}

// farnoudhosseini */ One row of the products list, matching the sidebar's nested rows.
function HeaderChild({ item, pathname }: { item: NavItem; pathname: string }) {
  const Icon = item.icon;
  const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <li>
      <Link
        href={item.href}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "flex h-9 items-center gap-2 rounded-xl px-2 text-[13px] transition-colors",
          isActive
            ? "bg-primary-6 font-semibold text-primary-60"
            : "text-neutral-70 hover:bg-neutral-4 hover:text-neutral-90",
        )}
      >
        <Icon
          className={cn("size-4 shrink-0", isActive ? "text-primary-50" : "text-neutral-50")}
          strokeWidth={1.7}
          aria-hidden="true"
        />
        <span className="flex-1 whitespace-nowrap text-right">{item.label}</span>
      </Link>
    </li>
  );
}
