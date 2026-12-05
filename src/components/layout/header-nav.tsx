"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { useDismiss } from "@/lib/hooks/use-dismiss";
import { featuredServiceNav, findActiveNavItem, headerNav, serviceNav } from "./nav-config";

type Chip = { x: number; width: number };

// farnoudhosseini */ framer-motion is not part of this stack, so the sliding chip is measured from the
// active row and moved with a CSS transform; it re-measures on resize and on every active change.
function useActiveChip(ref: React.RefObject<HTMLElement | null>, activeKey: string | undefined) {
  const [chip, setChip] = useState<Chip | null>(null);

  useLayoutEffect(() => {
    const container = ref.current;
    if (!container) return;

    const measure = () => {
      const target = container.querySelector<HTMLElement>('[data-active="true"]');
      if (!target) {
        setChip(null);
        return;
      }

      const box = container.getBoundingClientRect();
      const rect = target.getBoundingClientRect();
      const next = { x: rect.left - box.left - container.clientLeft, width: rect.width };

      setChip((current) =>
        current && current.x === next.x && current.width === next.width ? current : next,
      );
    };

    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [ref, activeKey]);

  return chip;
}

// farnoudhosseini */ Header navigation: one glass pill for the shortcuts, with the featured products in a
// second pill row that opens under the shortcut instead of a vertical dropdown.
export function HeaderNav() {
  const pathname = usePathname();
  const activeHref = findActiveNavItem(headerNav, pathname)?.href;
  const [productsOpen, setProductsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const subRef = useRef<HTMLDivElement>(null);

  const productsHref = "/panel/products";
  const activeProductHref = serviceNav.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  )?.href;

  const mainChip = useActiveChip(mainRef, activeHref);
  const subChip = useActiveChip(subRef, productsOpen ? activeProductHref : undefined);

  // farnoudhosseini */ Outside press, Escape and navigation close the row through the shared hook.
  useDismiss(productsOpen, containerRef, () => setProductsOpen(false));

  return (
    <div ref={containerRef} className="relative">
      <nav
        aria-label="ناوبری اصلی"
        className="glass-pill relative flex items-center rounded-full p-1"
      >
        <div ref={mainRef} className="relative flex items-center gap-1">
          {/* farnoudhosseini */} {/* One chip carries the selection across the shortcuts, matching the
              brand accent instead of a static background per link. */}
          {mainChip ? (
            <span
              aria-hidden="true"
              className="accent-fill absolute bottom-0 left-0 top-0 z-0 rounded-full transition-[transform,width] duration-300 ease-out motion-reduce:transition-none"
              style={{ transform: `translate3d(${mainChip.x}px, 0, 0)`, width: mainChip.width }}
            />
          ) : null}

          {headerNav.map((item) => {
            const Icon = item.icon;
            const isRoute = item.href === activeHref;
            const hasItems = item.href === productsHref;
            // farnoudhosseini */ Browsing a module keeps its parent shortcut selected, exactly like the
            // sidebar group it mirrors; only the real route earns aria-current.
            const isActive = isRoute || (hasItems && Boolean(activeProductHref));

            return (
              <div
                key={item.href}
                data-tour={hasItems ? "header-products" : undefined}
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
                  data-active={isActive}
                  aria-current={isRoute ? "page" : undefined}
                  aria-haspopup={hasItems ? "true" : undefined}
                  aria-expanded={hasItems ? productsOpen : undefined}
                  aria-controls={hasItems ? "header-products-items" : undefined}
                  className={cn(
                    "relative z-10 flex h-8 items-center gap-1.5 rounded-full px-3.5 text-sm transition-colors duration-200",
                    isActive
                      ? "font-semibold text-white"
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

                {productsOpen && hasItems ? (
                  // farnoudhosseini */ The wrapper owns the 8px gap as padding, so the pointer never crosses a
                  // dead strip between the shortcut and the row; that strip used to close the menu mid-travel.
                  <div className="absolute left-1/2 top-full z-50 -translate-x-1/2 pt-2">
                    <div
                      id="header-products-items"
                      className="menu-in rounded-full border border-neutral-8/70 bg-white p-1 shadow-[0_18px_40px_-28px_rgb(16_24_40/0.35)]"
                    >
                      <div
                        ref={subRef}
                        className="relative flex max-w-[calc(100vw-2rem)] items-center gap-0.5 overflow-x-auto rounded-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                      >
                        {subChip ? (
                          <span
                            aria-hidden="true"
                            className="absolute bottom-0 left-0 top-0 z-0 rounded-full bg-primary-6 transition-[transform,width] duration-300 ease-out motion-reduce:transition-none"
                            style={{
                              transform: `translate3d(${subChip.x}px, 0, 0)`,
                              width: subChip.width,
                            }}
                          />
                        ) : null}

                        {featuredServiceNav.map((child) => {
                          const isChildActive = child.href === activeProductHref;
                          const ChildIcon = child.icon;

                          return (
                            <Link
                              key={child.href}
                              href={child.href}
                              data-active={isChildActive}
                              aria-current={isChildActive ? "page" : undefined}
                              className={cn(
                                "relative z-10 flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs transition-colors",
                                isChildActive
                                  ? "font-semibold text-primary-60"
                                  : "text-neutral-70 hover:bg-neutral-4 hover:text-neutral-90",
                              )}
                            >
                              <ChildIcon
                                className={cn(
                                  "size-3.5 shrink-0",
                                  isChildActive ? "text-primary-50" : "text-neutral-50",
                                )}
                                strokeWidth={1.8}
                                aria-hidden="true"
                              />
                              <span className="whitespace-nowrap">{child.label}</span>
                            </Link>
                          );
                        })}

                        <span aria-hidden="true" className="mx-1 h-4 w-px shrink-0 bg-neutral-8" />

                        {/* farnoudhosseini */} {/* The full catalogue, including the modules this row leaves out. */}
                        <Link
                          href={productsHref}
                          className="relative z-10 flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-primary-50 transition-colors hover:bg-primary-2"
                        >
                          <span className="whitespace-nowrap">مشاهده همه</span>
                          <ArrowLeft className="size-3.5 shrink-0" strokeWidth={1.9} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
