"use client";

import { useId, useRef, useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, PanelRightClose, PanelRightOpen, Search, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { GradientText } from "@/components/ui/gradient-text";
import { serviceNav, servicesItem, sidebarNav, type NavItem } from "./nav-config";

type SidebarNavProps = {
  className?: string;
  variant?: "panel" | "drawer";
  collapsed?: boolean;
  onToggle?: () => void;
  onNavigate?: () => void;
};

type RowState = {
  collapsed: boolean;
  nested?: boolean;
  active: boolean;
};

// farnoudhosseini */ The personal page matches exactly; every other entry matches by prefix.
function isItemActive(item: NavItem, pathname: string) {
  return item.href === "/panel"
    ? pathname === "/panel" || pathname === "/panel/"
    : pathname.startsWith(item.href);
}

// farnoudhosseini */ Persian keyboards differ only in a few letters, and labels join words with a
// zero-width non-joiner, so both sides are flattened before comparing.
function fold(value: string) {
  return value
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\u200c/g, " ")
    .toLowerCase();
}

// farnoudhosseini */ One row shell for links, the group toggle and the collapse control: the rail
// centres a square target, open states share label metrics, so nothing shifts between them.
function rowClass({ collapsed, nested, active }: RowState) {
  return cn(
    "group/row relative flex items-center rounded-xl outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary-30/40",
    collapsed ? "mx-auto size-10 justify-center" : nested ? "h-10 gap-2.5 px-2 text-[13px]" : "h-11 gap-2.5 px-2 text-sm",
    active
      ? "bg-primary-6 font-semibold text-primary-60"
      : "text-neutral-70 hover:bg-neutral-4 hover:text-neutral-90",
  );
}

function iconTileClass({ nested, active }: { nested?: boolean; active: boolean }) {
  return cn(
    "grid shrink-0 place-items-center rounded-full transition-colors",
    nested ? "size-7" : "size-8",
    active ? "bg-white text-primary-50" : "bg-white/55 text-neutral-60",
  );
}

// farnoudhosseini */ The rail has no room for labels, so each icon carries its own tooltip; it rides
// outside the rail on the content side and only appears for the hovered or focused row.
// farnoudhosseini */ The assistant entry paints just the words "هوش مصنوعی" with the flowing brand gradient;
// every other label stays plain text.
function NavLabel({ label, accent }: { label: string; accent?: string }) {
  if (!accent) return label;

  const at = label.indexOf(accent);
  if (at < 0) return label;

  return (
    <>
      {label.slice(0, at)}
      <GradientText colors={["#5227FF", "#FF9FFC", "#B497CF"]} speed={8} glow={0.4} followPointer>
        {accent}
      </GradientText>
      {label.slice(at + accent.length)}
    </>
  );
}

function RailTip({ label }: { label: string }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute start-full top-1/2 z-30 ms-3 -translate-y-1/2 whitespace-nowrap rounded-lg bg-neutral-90 px-2.5 py-1.5 text-[11px] font-medium text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover/row:opacity-100 group-focus-visible/row:opacity-100"
    >
      {label}
    </span>
  );
}

function SidebarLink({
  item,
  pathname,
  collapsed,
  nested = false,
  onNavigate,
}: {
  item: NavItem;
  pathname: string;
  collapsed: boolean;
  nested?: boolean;
  onNavigate?: () => void;
}) {
  const active = isItemActive(item, pathname);
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
      className={rowClass({ collapsed, nested, active })}
    >
      {active && !collapsed ? (
        <span
          aria-hidden="true"
          className="absolute inset-y-2 start-0 w-[3px] rounded-full bg-primary-50"
        />
      ) : null}
      <span className={iconTileClass({ nested, active })}>
        <Icon className="size-4" strokeWidth={1.7} aria-hidden="true" />
      </span>
      {collapsed ? (
        <RailTip label={item.label} />
      ) : (
        <span className="min-w-0 flex-1 truncate text-right">
          <NavLabel label={item.label} accent={item.accent} />
        </span>
      )}
    </Link>
  );
}

// farnoudhosseini */ Sidebar: an expandable 248px panel that folds into a 56px icon rail, with the
// products group nested inside it. The same component fills the mobile drawer, always expanded.
export function SidebarNav({
  className,
  variant = "panel",
  collapsed = false,
  onToggle,
  onNavigate,
}: SidebarNavProps) {
  const pathname = usePathname();
  const servicesId = useId();
  const rootRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [focusAfterExpand, setFocusAfterExpand] = useState(false);
  const servicesActive = serviceNav.some((item) => isItemActive(item, pathname));
  // farnoudhosseini */ null follows the route; a click pins the group open or closed.
  const [manualOpen, setManualOpen] = useState<boolean | null>(null);
  const ServicesIcon = servicesItem.icon;

  const query = fold(search.trim());
  const mainItems = query ? sidebarNav.filter((item) => fold(item.label).includes(query)) : sidebarNav;
  const productItems = query
    ? serviceNav.filter((item) => fold(item.label).includes(query))
    : serviceNav;
  const servicesVisible = !query || productItems.length > 0;
  // farnoudhosseini */ A search opens the product group so its matches are never hidden behind it.
  const servicesOpen = !collapsed && (query ? servicesVisible : (manualOpen ?? servicesActive));
  const noResults = Boolean(query) && mainItems.length === 0 && productItems.length === 0;

  // farnoudhosseini */ Searching never survives a route change, so the next page starts with the whole list.
  useEffect(() => {
    setSearch("");
  }, [pathname]);

  // farnoudhosseini */ "/" focuses the field; from the rail it unfolds the panel first. Ctrl/⌘+K was
  // dropped because Chrome reserves it for the address bar.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      if (event.key !== "/" && event.code !== "Slash") return;
      // farnoudhosseini */ Typing a slash inside a field must stay ordinary text. The event can be
      // dispatched on the document itself, so the check only runs for real elements.
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest("input, textarea, select, [contenteditable='true']")
      ) {
        return;
      }
      // farnoudhosseini */ The hidden copy of this sidebar (mobile drawer or narrow viewport) stays inert.
      if (!rootRef.current?.offsetParent) return;

      event.preventDefault();

      if (collapsed) {
        onToggle?.();
        setFocusAfterExpand(true);
        return;
      }

      searchRef.current?.focus();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [collapsed, onToggle]);

  // farnoudhosseini */ The field only exists once the panel is open, so focus lands after that render.
  useEffect(() => {
    if (collapsed || !focusAfterExpand) return;

    searchRef.current?.focus();
    setFocusAfterExpand(false);
  }, [collapsed, focusAfterExpand]);

  const toggleGroup = () => {
    // farnoudhosseini */ A rail cannot show children, so opening the group also unfolds the panel.
    if (collapsed) {
      onToggle?.();
      setManualOpen(true);
      return;
    }

    setManualOpen(!servicesOpen);
  };

  const clearSearch = () => {
    setSearch("");
    searchRef.current?.focus();
  };

  return (
    <nav
      ref={rootRef}
      data-tour="sidebar-nav"
      aria-label="ناوبری پنل"
      className={cn(
        "flex min-h-0 flex-col",
        collapsed ? "p-1.5" : "p-2",
        variant === "panel" ? "glass-surface rounded-xl" : "rounded-xl bg-white/40",
        className,
      )}
    >
      {/* farnoudhosseini */} {/* Always open, never animated: the field keeps the panel's full width and
          only its focus ring changes. The rail is too narrow to host it. */}
      {!collapsed ? (
        <div data-tour="sidebar-search" className="mb-2 shrink-0 border-b border-neutral-8/70 pb-2">
          <div className="flex h-10 items-center gap-2 rounded-xl border border-neutral-8 bg-white/80 px-3 transition-colors hover:border-neutral-20 focus-within:border-primary-40 focus-within:ring-2 focus-within:ring-primary-30/25">
            <Search className="size-4 shrink-0 text-neutral-40" strokeWidth={1.8} aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setSearch("");
                  event.currentTarget.blur();
                } else if (event.key === "Enter") {
                  event.preventDefault();
                }
              }}
              placeholder="جست‌وجو در منو…"
              aria-label="جست‌وجو در منو"
              enterKeyHint="search"
              className="w-full min-w-0 bg-transparent text-sm text-neutral-90 outline-none placeholder:text-neutral-40 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:hidden"
            />
            {search ? (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="پاک کردن جست‌وجو"
                className="grid size-5 shrink-0 place-items-center rounded-full bg-neutral-6 text-neutral-50 transition-colors hover:bg-neutral-10 hover:text-neutral-80"
              >
                <X className="size-3" strokeWidth={2.2} aria-hidden="true" />
              </button>
            ) : (
              <kbd
                aria-hidden="true"
                className="hidden w-5 shrink-0 place-items-center rounded border border-neutral-10 bg-white/70 py-0.5 text-center font-sans text-[10px] font-medium text-neutral-50 sm:grid"
              >
                /
              </kbd>
            )}
          </div>
        </div>
      ) : null}

      {/* farnoudhosseini */} {/* The expanded panel scrolls its own list; the rail lets tooltips
          escape the card, so its overflow stays visible. */}
      <div
        className={cn(
          "min-h-0 flex-1",
          collapsed ? "overflow-visible" : "overflow-y-auto overscroll-contain",
        )}
      >
        {mainItems.length > 0 ? (
          <ul className="flex flex-col gap-0.5">
            {mainItems.map((item) => (
              <li key={item.href}>
                <SidebarLink item={item} pathname={pathname} collapsed={collapsed} onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
        ) : null}

        {servicesVisible ? (
          <button
            type="button"
            onClick={toggleGroup}
            aria-expanded={servicesOpen}
            aria-controls={servicesId}
            className={cn(
              rowClass({ collapsed, active: servicesActive }),
              "mt-1",
              !collapsed && "w-full",
              servicesOpen && !servicesActive && "font-semibold text-primary-60",
            )}
          >
            <span className={iconTileClass({ active: servicesActive })}>
              <ServicesIcon className="size-4" strokeWidth={1.7} aria-hidden="true" />
            </span>
            {collapsed ? (
              <RailTip label={servicesItem.label} />
            ) : (
              <>
                <span className="min-w-0 flex-1 truncate text-right">{servicesItem.label}</span>
                <ChevronDown
                  aria-hidden="true"
                  strokeWidth={1.8}
                  className={cn(
                    "size-4 shrink-0 transition-transform duration-200",
                    servicesOpen && "rotate-180",
                  )}
                />
              </>
            )}
          </button>
        ) : null}

        {/* farnoudhosseini */} {/* grid-rows 1fr/0fr animates the nested list without measuring it. */}
        <div
          id={servicesId}
          aria-hidden={!servicesOpen}
          inert={!servicesOpen}
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
            servicesOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
          )}
        >
          <div className="overflow-hidden">
            <ul className="ms-2 flex flex-col gap-0.5 border-s border-neutral-8/70 ps-2 pt-0.5">
              {productItems.map((item) => (
                <li key={item.href}>
                  <SidebarLink
                    item={item}
                    pathname={pathname}
                    collapsed={false}
                    nested
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </div>
        </div>

        {noResults ? (
          <p className="px-2 py-6 text-center text-xs text-neutral-50">نتیجه‌ای پیدا نشد</p>
        ) : null}
      </div>

      {onToggle ? (
        <div className="mt-2 shrink-0 border-t border-neutral-8/70 pt-2">
          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? "باز کردن سایدبار" : "جمع کردن سایدبار"}
            className={cn(rowClass({ collapsed, active: false }), !collapsed && "w-full")}
          >
            <span className={iconTileClass({ active: false })}>
              {collapsed ? (
                <PanelRightOpen className="size-4" strokeWidth={1.7} aria-hidden="true" />
              ) : (
                <PanelRightClose className="size-4" strokeWidth={1.7} aria-hidden="true" />
              )}
            </span>
            {collapsed ? (
              <RailTip label="باز کردن سایدبار" />
            ) : (
              <>
                <span className="min-w-0 flex-1 truncate text-right">جمع کردن</span>
                <kbd className="rounded border border-neutral-10 bg-white/70 px-1.5 py-0.5 font-sans text-[10px] font-medium text-neutral-50">
                  Ctrl B
                </kbd>
              </>
            )}
          </button>
        </div>
      ) : null}
    </nav>
  );
}
