"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { CalendarDays, Clock, MapPin, Plus } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/cn";
import { toPersianDigits } from "@/lib/persian-date";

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

// farnoudhosseini */ Local entries live in memory only until the schedule backend lands.
type Plan = {
  id: string;
  day: DayKey;
  title: string;
  start: string;
  end: string;
  place: string;
  details: string;
};

const emptyDraft = { title: "", start: "", end: "", place: "", details: "" };

const labelClass = "mb-1.5 block text-[11px] font-medium text-neutral-60";
const fieldClass =
  "h-10 w-full rounded-lg border border-neutral-8 bg-white/80 px-3 text-sm text-neutral-90 outline-none transition placeholder:text-neutral-40 focus:border-primary-50 focus:bg-white";

// farnoudhosseini */ Day switch plus an inline "add plan" form that captures the full detail set.
export function ScheduleTabs() {
  const [active, setActive] = useState<DayKey>("today");
  const [plans, setPlans] = useState<Plan[]>([]);
  const [draft, setDraft] = useState(emptyDraft);
  const [isAdding, setIsAdding] = useState(false);

  const dayLabel = active === "today" ? "امروز" : "فردا";
  const dayPlans = plans.filter((plan) => plan.day === active);

  const openForm = () => {
    setDraft(emptyDraft);
    setIsAdding(true);
  };

  const switchDay = (day: DayKey) => {
    setActive(day);
    setIsAdding(false);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = draft.title.trim();
    if (!title) return;

    setPlans((current) => [
      ...current,
      {
        // farnoudhosseini */ UUID ids: rapid consecutive adds can never collide on a React key.
        id: crypto.randomUUID(),
        day: active,
        title,
        start: draft.start,
        end: draft.end,
        place: draft.place.trim(),
        details: draft.details.trim(),
      },
    ]);
    setDraft(emptyDraft);
    setIsAdding(false);
  };

  return (
    <div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div
          role="tablist"
          aria-label="برنامه روزانه"
          className="glass-well flex flex-1 gap-1 rounded-xl p-1"
        >
          {tabs.map((tab) => {
            const isActive = tab.key === active;

            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => switchDay(tab.key)}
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

        <button
          type="button"
          onClick={openForm}
          aria-expanded={isAdding}
          className="flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-primary-50 px-3 text-xs font-medium text-primary-50 transition hover:bg-primary-2"
        >
          <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
          افزودن برنامه برای {dayLabel}
        </button>
      </div>

      {isAdding ? (
        <form
          onSubmit={submit}
          className="mt-3 rounded-xl border border-primary-20 bg-primary-2/25 p-3"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-neutral-80">
              برنامه جدید برای {dayLabel}
            </p>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="rounded-lg px-1.5 py-1 text-[11px] text-neutral-50 transition hover:bg-white/70 hover:text-neutral-80"
            >
              بستن
            </button>
          </div>

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className={labelClass}>عنوان برنامه *</span>
              <input
                required
                value={draft.title}
                onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                placeholder="مثلاً جلسه بررسی گزارش فروش"
                className={fieldClass}
              />
            </label>

            <label>
              <span className={labelClass}>ساعت شروع</span>
              <input
                type="time"
                value={draft.start}
                onChange={(event) => setDraft({ ...draft, start: event.target.value })}
                className={fieldClass}
              />
            </label>

            <label>
              <span className={labelClass}>ساعت پایان</span>
              <input
                type="time"
                value={draft.end}
                onChange={(event) => setDraft({ ...draft, end: event.target.value })}
                className={fieldClass}
              />
            </label>

            <label className="sm:col-span-2">
              <span className={labelClass}>محل برگزاری</span>
              <input
                value={draft.place}
                onChange={(event) => setDraft({ ...draft, place: event.target.value })}
                placeholder="دفتر مرکزی / آنلاین"
                className={fieldClass}
              />
            </label>

            <label className="sm:col-span-2">
              <span className={labelClass}>توضیحات</span>
              <textarea
                rows={3}
                value={draft.details}
                onChange={(event) => setDraft({ ...draft, details: event.target.value })}
                placeholder="جزئیات برنامه، افراد مرتبط و هر نکته‌ای که لازم است"
                className="w-full resize-y rounded-lg border border-neutral-8 bg-white/80 px-3 py-2 text-sm leading-6 text-neutral-90 outline-none transition placeholder:text-neutral-40 focus:border-primary-50 focus:bg-white"
              />
            </label>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="submit"
              className="accent-fill h-9 rounded-lg px-4 text-xs font-semibold text-white transition hover:opacity-95"
            >
              ذخیره برنامه
            </button>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="h-9 rounded-lg px-3 text-xs text-neutral-60 transition hover:bg-white/70 hover:text-neutral-90"
            >
              انصراف
            </button>
          </div>
        </form>
      ) : null}

      <div role="tabpanel" className="pt-3">
        {dayPlans.length === 0 ? (
          <EmptyState icon={CalendarDays} title={emptyTitles[active]} className="py-10 md:py-12" />
        ) : (
          <ul className="flex flex-col gap-2">
            {dayPlans.map((plan) => (
              <li
                key={plan.id}
                className="rounded-xl border border-neutral-8 bg-white/70 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-neutral-90">{plan.title}</p>
                  {plan.start ? (
                    <span className="flex items-center gap-1 rounded-full bg-primary-4 px-2.5 py-1 text-[11px] font-medium text-primary-60">
                      <Clock className="size-3" strokeWidth={1.9} aria-hidden="true" />
                      {toPersianDigits(plan.start)}
                      {plan.end ? ` تا ${toPersianDigits(plan.end)}` : ""}
                    </span>
                  ) : null}
                </div>

                {plan.place ? (
                  <p className="mt-1.5 flex items-center gap-1 text-[11px] text-neutral-50">
                    <MapPin className="size-3" strokeWidth={1.9} aria-hidden="true" />
                    {plan.place}
                  </p>
                ) : null}

                {plan.details ? (
                  <p className="mt-1.5 text-xs leading-5 text-neutral-60">{plan.details}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
