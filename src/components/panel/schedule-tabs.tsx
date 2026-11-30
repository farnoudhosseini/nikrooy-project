"use client";

import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/cn";

type DayKey = "today" | "tomorrow";

const tabs: { key: DayKey; label: string }[] = [
  { key: "today", label: "امروز" },
  { key: "tomorrow", label: "فردا" },
];

// farnoudhosseini */ Empty copy per day until schedule data is wired.
const emptyTitles: Record<DayKey, string> = {
  today: "برای امروز برنامه‌ای ثبت نشده است",
  tomorrow: "برای فردا برنامه‌ای ثبت نشده است",
};

// farnoudhosseini */ Segmented day switch for the personal schedule card.
export function ScheduleTabs() {
  const [active, setActive] = useState<DayKey>("today");

  return (
    <div>
      <div role="tablist" aria-label="برنامه روزانه" className="glass-well flex gap-1 rounded-xl p-1">
        {tabs.map((tab) => {
          const isActive = tab.key === active;

          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActive(tab.key)}
              className={cn(
                "h-9 flex-1 rounded-lg text-sm transition-colors",
                isActive
                  ? "bg-white font-medium text-primary-60 shadow-[0_1px_2px_rgb(16_24_40/0.06)]"
                  : "text-neutral-50 hover:text-neutral-70",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" className="pt-2">
        <EmptyState icon={CalendarDays} title={emptyTitles[active]} className="py-12 md:py-14" />
      </div>
    </div>
  );
}
