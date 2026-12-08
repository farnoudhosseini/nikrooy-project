"use client";

import { CalendarDays, RotateCcw, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { todayJalali } from "@/lib/jalali";
import { presetRange } from "@/lib/students/filter";
import type {
  CollectionFilter,
  DatePreset,
  PaymentFilter,
  RegistrationFilter,
  SearchMode,
  StatusFilter,
} from "@/lib/students/filter";
import type { RegistrationSettings } from "@/lib/students/types";
import { JalaliDateField } from "./fields";

// farnoudhosseini */ Search has two different jobs in this module: finding a student, and finding the
// financial document behind a cheque or a receipt. Both live here so every screen filters the same way.
const searchModes: { id: SearchMode; label: string; placeholder: string }[] = [
  {
    id: "info",
    label: "اطلاعات دانش‌آموز",
    placeholder: "نام، کد ملی، کد دانش‌آموزی یا کد پیگیری…",
  },
  {
    id: "financial",
    label: "اسناد مالی",
    placeholder: "شماره چک، شماره پیگیری، بانک، مبلغ یا نام رسید…",
  },
];

const statuses: { id: StatusFilter; label: string }[] = [
  { id: "all", label: "همه" },
  { id: "complete", label: "ثبت‌نام کامل" },
  { id: "incomplete", label: "ناقص" },
];

const payments: { id: PaymentFilter; label: string }[] = [
  { id: "all", label: "همهٔ پرداخت‌ها" },
  { id: "paid", label: "تسویه‌شده" },
  { id: "outstanding", label: "مانده‌دار" },
];

// farnoudhosseini */ The collection mark answers "has this document been confirmed?", independently from
// whether the file is settled.
const collections: { id: CollectionFilter; label: string }[] = [
  { id: "all", label: "همهٔ اسناد" },
  { id: "collected", label: "وصول‌شده" },
  { id: "open", label: "وصول‌نشده" },
];

const presets: { id: DatePreset; label: string }[] = [
  { id: "all", label: "همه" },
  { id: "today", label: "امروز" },
  { id: "week", label: "۷ روز" },
  { id: "month", label: "۳۰ روز" },
  { id: "quarter", label: "۳ ماه" },
  { id: "custom", label: "بازهٔ دلخواه" },
];

const smallSelect =
  "h-8 rounded-lg border border-neutral-10 bg-white px-2 text-[10px] text-neutral-70 outline-none transition focus:border-primary-30 focus:ring-2 focus:ring-primary-10";

type Props = {
  filter: RegistrationFilter;
  onChange: (next: RegistrationFilter) => void;
  settings: RegistrationSettings | null;
  showStatus?: boolean;
  // farnoudhosseini */ The names actually present in the files, so the filter never lists an empty option.
  registrars?: string[];
  referrers?: string[];
};

export function RegistrationFilters({
  filter,
  onChange,
  settings,
  showStatus = true,
  registrars = [],
  referrers = [],
}: Props) {
  const update = (patch: Partial<RegistrationFilter>) => onChange({ ...filter, ...patch });
  const year = todayJalali().year;

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-neutral-10 bg-neutral-2/40 p-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-lg bg-white p-0.5 shadow-sm">
          {searchModes.map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => update({ searchMode: mode.id })}
              aria-pressed={filter.searchMode === mode.id}
              className={cn(
                "h-7 rounded-md px-2.5 text-[10px] font-medium transition",
                filter.searchMode === mode.id
                  ? "bg-primary-50 text-white"
                  : "text-neutral-50 hover:text-neutral-80",
              )}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <label className="relative min-w-44 flex-1">
          <Search
            className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-neutral-30"
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <input
            value={filter.query}
            onChange={(event) => update({ query: event.target.value })}
            placeholder={searchModes.find((mode) => mode.id === filter.searchMode)?.placeholder}
            aria-label="جست‌وجو"
            className="h-9 w-full rounded-lg border border-neutral-10 bg-white pe-9 ps-3 text-xs text-neutral-90 outline-none transition placeholder:text-neutral-30 focus:border-primary-30 focus:ring-2 focus:ring-primary-10"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {showStatus ? (
          <div className="flex items-center gap-1 rounded-lg bg-white p-0.5 shadow-sm">
            {statuses.map((status) => (
              <button
                key={status.id}
                type="button"
                onClick={() => update({ status: status.id })}
                aria-pressed={filter.status === status.id}
                className={cn(
                  "h-7 rounded-md px-2.5 text-[10px] font-medium transition",
                  filter.status === status.id
                    ? "bg-neutral-90 text-white"
                    : "text-neutral-50 hover:text-neutral-80",
                )}
              >
                {status.label}
              </button>
            ))}
          </div>
        ) : null}

        <select
          value={filter.productId}
          onChange={(event) => update({ productId: event.target.value })}
          aria-label="فیلتر محصول"
          className={smallSelect}
        >
          <option value="">همهٔ محصولات</option>
          {settings?.products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.title}
            </option>
          ))}
        </select>

        <select
          value={filter.payment}
          onChange={(event) => update({ payment: event.target.value as PaymentFilter })}
          aria-label="فیلتر پرداخت"
          className={smallSelect}
        >
          {payments.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>

        {registrars.length > 0 ? (
          <select
            value={filter.registrar}
            onChange={(event) => update({ registrar: event.target.value })}
            aria-label="فیلتر مسئول ثبت‌نام"
            className={smallSelect}
          >
            <option value="">همهٔ مسئولان</option>
            {registrars.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        ) : null}

        {referrers.length > 0 ? (
          <select
            value={filter.referrer}
            onChange={(event) => update({ referrer: event.target.value })}
            aria-label="فیلتر معرف"
            className={smallSelect}
          >
            <option value="">همهٔ معرف‌ها</option>
            {referrers.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        ) : null}

        <div className="flex items-center gap-1 rounded-lg bg-white p-0.5 shadow-sm">
          {collections.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => update({ collection: item.id })}
              aria-pressed={filter.collection === item.id}
              className={cn(
                "h-7 rounded-md px-2 text-[10px] font-medium transition",
                filter.collection === item.id
                  ? "bg-success/12 text-success-ink"
                  : "text-neutral-50 hover:text-neutral-80",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-white p-0.5 shadow-sm">
          <CalendarDays className="ms-1 size-3.5 text-neutral-30" strokeWidth={1.8} aria-hidden="true" />
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => update({ datePreset: preset.id, ...presetRange(preset.id, filter) })}
              aria-pressed={filter.datePreset === preset.id}
              className={cn(
                "h-7 rounded-md px-2 text-[10px] font-medium transition",
                filter.datePreset === preset.id
                  ? "bg-accent-violet/12 text-accent-violet"
                  : "text-neutral-50 hover:text-neutral-80",
              )}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() =>
            onChange({
              ...filter,
              query: "",
              productId: "",
              payment: "all",
              collection: "all",
              registrar: "",
              referrer: "",
              datePreset: "all",
              from: "",
              to: "",
            })
          }
          className="ms-auto flex h-8 items-center gap-1 rounded-lg px-2 text-[10px] font-medium text-neutral-50 transition hover:bg-white hover:text-error"
        >
          <RotateCcw className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
          پاک کردن فیلترها
        </button>
      </div>

      {filter.datePreset === "custom" ? (
        <div className="grid gap-2 border-t border-neutral-8/70 pt-2.5 sm:grid-cols-2">
          <JalaliDateField
            label="ثبت از تاریخ"
            value={filter.from}
            onChange={(value) => update({ from: value })}
            fromYear={year - 5}
            toYear={year}
          />
          <JalaliDateField
            label="ثبت تا تاریخ"
            value={filter.to}
            onChange={(value) => update({ to: value })}
            fromYear={year - 5}
            toYear={year}
          />
        </div>
      ) : null}
    </div>
  );
}
