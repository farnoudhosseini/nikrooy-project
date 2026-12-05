import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { Card } from "@/components/ui/card";
import { IconTile } from "@/components/ui/icon-tile";
import { formatPersianShortDate } from "@/lib/persian-date";
import { ScheduleTabs } from "./schedule-tabs";

// farnoudhosseini */ "My schedule" card: day tabs plus a link to the full calendar.
export function ScheduleCard() {
  return (
    <Card data-tour="schedule" className="p-4 md:p-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <IconTile tone="primary">
            <CalendarDays strokeWidth={1.7} aria-hidden="true" />
          </IconTile>
          <div>
            <h2 className="text-sm font-bold text-neutral-90">برنامه من</h2>
            <p className="mt-1 text-[11px] text-neutral-50">امروز، {formatPersianShortDate()}</p>
          </div>
        </div>

        <Link
          href="/panel/calendar"
          className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-primary-50 px-3 text-xs font-medium text-primary-50 transition hover:bg-primary-2"
        >
          <CalendarDays className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
          <span>مشاهده تقویم</span>
        </Link>
      </header>

      <div className="mt-4">
        <ScheduleTabs />
      </div>
    </Card>
  );
}
