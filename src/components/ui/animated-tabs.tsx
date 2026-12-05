"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type TabItem = {
  id: string;
  label: string;
  icon?: ReactNode;
  content?: ReactNode;
  badge?: string | number;
};

export type AnimatedTabsProps = {
  tabs: TabItem[];
  defaultTab?: string;
  activeTab?: string;
  onChange?: (tabId: string) => void;
  className?: string;
  tabsContainerClassName?: string;
  renderContent?: boolean;
  ariaLabel?: string;
  variant?: "default" | "glass" | "pill";
};

// farnoudhosseini */ Segmented tabs with one sliding chip. framer-motion is not part of this stack, so the
// chip is measured from the active button and moved with a CSS transform instead of layout animation.
export function AnimatedTabs({
  tabs,
  defaultTab,
  activeTab: controlledTab,
  onChange,
  className,
  tabsContainerClassName,
  renderContent = true,
  ariaLabel,
  variant = "default",
}: AnimatedTabsProps) {
  const [internalTab, setInternalTab] = useState(defaultTab ?? tabs[0]?.id ?? "");
  const activeId = controlledTab ?? internalTab;
  const listId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const [chip, setChip] = useState<{ x: number; width: number } | null>(null);

  const isPill = variant !== "default";
  const containerRadius = isPill ? "rounded-full" : "rounded-xl";
  const chipRadius = isPill ? "rounded-full" : "rounded-lg";

  // farnoudhosseini */ Measurement runs before paint and again on resize, so the chip never trails the
  // active label after a font swap, a language change or a viewport resize.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const measure = () => {
      const active = list.querySelector<HTMLElement>('[data-state="active"]');
      if (!active) return;

      const listBox = list.getBoundingClientRect();
      const activeBox = active.getBoundingClientRect();
      // farnoudhosseini */ Absolute offsets start inside the border, so the measurement does too.
      const next = {
        x: activeBox.left - listBox.left - list.clientLeft,
        width: activeBox.width,
      };

      setChip((current) =>
        current && current.x === next.x && current.width === next.width ? current : next,
      );
    };

    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [activeId, tabs.length]);

  const select = (tabId: string) => {
    if (controlledTab === undefined) setInternalTab(tabId);
    onChange?.(tabId);
  };

  const currentTab = tabs.find((tab) => tab.id === activeId);

  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)}>
      <div
        ref={listRef}
        role="tablist"
        aria-label={ariaLabel}
        className={cn(
          "glass-well relative flex w-full items-center gap-1 p-1",
          containerRadius,
          tabsContainerClassName,
        )}
      >
        {/* farnoudhosseini */} {/* One chip for the whole list: it glides between the buttons and keeps
            the same size as the active one, so the labels never move. */}
        {chip ? (
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute bottom-1 left-0 top-1 z-0 border border-neutral-8/70 bg-white shadow-[0_1px_2px_rgb(16_24_40/0.06)] transition-[transform,width] duration-300 ease-out motion-reduce:transition-none",
              chipRadius,
            )}
            style={{ transform: `translate3d(${chip.x}px, 0, 0)`, width: chip.width }}
          />
        ) : null}

        {tabs.map((tab) => {
          const isActive = tab.id === activeId;

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-state={isActive ? "active" : "inactive"}
              onClick={() => select(tab.id)}
              className={cn(
                "relative z-10 flex h-8 min-w-0 flex-1 items-center justify-center gap-1.5 px-3 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary-30/40 sm:text-sm",
                chipRadius,
                isActive ? "text-primary-60" : "text-neutral-50 hover:text-neutral-80",
              )}
            >
              {tab.icon ? <span className="shrink-0">{tab.icon}</span> : null}
              <span className="truncate">{tab.label}</span>
              {tab.badge !== undefined ? (
                <span className="shrink-0 rounded border border-neutral-8 bg-neutral-4 px-1.5 py-0.5 text-[10px] font-medium text-neutral-60">
                  {tab.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {renderContent ? (
        <div className="min-h-15">
          {currentTab?.content ? (
            // farnoudhosseini */ A new key replays the short entrance on every switch, which gives the panel
            // the fade-and-lift feel without an animation library.
            <div
              key={activeId}
              id={`${listId}-panel`}
              role="tabpanel"
              className="rise-in text-sm text-neutral-60"
            >
              {currentTab.content}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
