"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle,
  BadgeCheck,
  FileSpreadsheet,
  Loader2,
  Settings2,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/cn";
import { formatJalali, jalaliValue } from "@/lib/jalali";
import { toPersianDigits } from "@/lib/persian-date";
import { buildRows, emptyFilter, paidOf, priceOf } from "@/lib/students/filter";
import type { RegistrationFilter } from "@/lib/students/filter";
import { formatToman, fullName, paymentMethodLabels } from "@/lib/students/format";
import { getRegistrationSettings, listRegistrations } from "@/lib/students/store";
import type { RegistrationSettings, StudentRegistration } from "@/lib/students/types";
import { RegistrationFilters } from "./filters";

// farnoudhosseini */ The registration hub. The five entries the panel needs live on this page: a new
// registration, the customization screen, the report screen, complete files and incomplete files.
export function StudentsBoard() {
  const [registrations, setRegistrations] = useState<StudentRegistration[]>([]);
  const [settings, setSettings] = useState<RegistrationSettings | null>(null);
  const [filter, setFilter] = useState<RegistrationFilter>(emptyFilter);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    Promise.all([listRegistrations(), getRegistrationSettings()]).then(([loadedRegistrations, loadedSettings]) => {
      if (!active) return;

      setRegistrations(loadedRegistrations);
      setSettings(loadedSettings);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const complete = registrations.filter((registration) => registration.registered).length;
    const outstanding = registrations.reduce((total, registration) => {
      const price = priceOf(registration, settings);
      return total + Math.max(price - paidOf(registration), 0);
    }, 0);

    return {
      total: registrations.length,
      complete,
      incomplete: registrations.length - complete,
      outstanding,
    };
  }, [registrations, settings]);

  const rows = useMemo(() => buildRows(registrations, settings, filter), [registrations, settings, filter]);
  const title =
    filter.status === "complete"
      ? "دانش‌آموزان ثبت‌نام کامل"
      : filter.status === "incomplete"
        ? "دانش‌آموزان ثبت‌نام ناقص"
        : "همهٔ پرونده‌ها";

  return (
    <div className="flex flex-col gap-4">
      <nav className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5" aria-label="بخش‌های ثبت‌نام">
        <HubCard
          href="/panel/students/new"
          label="ثبت‌نام دانش‌آموز جدید"
          hint="فرم چهارگامی"
          icon={UserPlus}
          tone="primary"
        />
        <HubCard
          href="/panel/students/settings"
          label="شخصی‌سازی"
          hint="محصول، قوانین، ستون‌های اکسل"
          icon={Settings2}
          tone="neutral"
        />
        <HubCard
          href="/panel/students/reports"
          label="گزارش و خروجی اکسل"
          hint="انتخاب ستون و دانلود"
          icon={FileSpreadsheet}
          tone="violet"
        />
        <HubTab
          label="ثبت‌نام کامل"
          hint={`${toPersianDigits(String(stats.complete))} دانش‌آموز`}
          icon={BadgeCheck}
          active={filter.status === "complete"}
          onClick={() => setFilter((previous) => ({ ...previous, status: "complete" }))}
          tone="success"
        />
        <HubTab
          label="ثبت‌نام ناقص"
          hint={`${toPersianDigits(String(stats.incomplete))} نیازمند پیگیری`}
          icon={AlertTriangle}
          active={filter.status === "incomplete"}
          onClick={() => setFilter((previous) => ({ ...previous, status: "incomplete" }))}
          tone="orange"
        />
      </nav>

      <div className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <StatCard
          label="کل پرونده‌ها"
          value={toPersianDigits(String(stats.total))}
          hint="دانش‌آموز ثبت‌شده در سامانه"
          icon={Users}
          tone="primary"
        />
        <StatCard
          label="ثبت‌نام کامل"
          value={toPersianDigits(String(stats.complete))}
          hint="تیک ثبت‌نام خورده است"
          icon={BadgeCheck}
          tone="success"
        />
        <StatCard
          label="ناقص"
          value={toPersianDigits(String(stats.incomplete))}
          hint="نیازمند پیگیری"
          icon={AlertTriangle}
          tone="orange"
        />
        <StatCard
          label="مبلغ معوق"
          value={formatToman(stats.outstanding)}
          hint="ماندهٔ شهریهٔ همهٔ پرونده‌ها"
          icon={Wallet}
          tone="violet"
        />
      </div>

      <Card className="p-4 md:p-5">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-bold text-neutral-90">{title}</h2>
            <span className="rounded border border-neutral-8 bg-neutral-4 px-1.5 py-0.5 text-[10px] text-neutral-50">
              {toPersianDigits(String(rows.length))} نتیجه از {toPersianDigits(String(registrations.length))} پرونده
            </span>
            {filter.status !== "all" ? (
              <button
                type="button"
                onClick={() => setFilter((previous) => ({ ...previous, status: "all" }))}
                className="text-[10px] font-medium text-primary-50 transition hover:text-primary-60"
              >
                نمایش همه
              </button>
            ) : null}
          </div>
        </header>

        <div className="mt-3">
          <RegistrationFilters filter={filter} onChange={setFilter} settings={settings} showStatus={false} />
        </div>

        <div className="mt-3">
          {loading ? (
            <p className="flex items-center justify-center gap-2 py-14 text-xs text-neutral-50">
              <Loader2 className="size-4 animate-spin" strokeWidth={1.8} aria-hidden="true" />
              در حال بارگذاری پرونده‌ها…
            </p>
          ) : rows.length === 0 ? (
            <div className="py-14">
              <EmptyState
                icon={Users}
                title={registrations.length === 0 ? "هنوز پرونده‌ای ثبت نشده" : "پرونده‌ای با این مشخصات پیدا نشد"}
                description={
                  registrations.length === 0
                    ? "با دکمهٔ «ثبت‌نام دانش‌آموز جدید» اولین پرونده را بسازید."
                    : "جست‌وجو، بازهٔ تاریخ یا فیلتر وضعیت را تغییر دهید."
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-180 border-collapse">
                <thead>
                  <tr className="bg-neutral-2/80 text-[10px] text-neutral-50">
                    <th className="px-3 py-2 text-start font-medium">دانش‌آموز</th>
                    <th className="px-3 py-2 text-start font-medium">محصول</th>
                    {filter.searchMode === "financial" ? (
                      <th className="px-3 py-2 text-start font-medium">سند مالی مطابق</th>
                    ) : (
                      <th className="hidden px-3 py-2 text-start font-medium md:table-cell">تماس پدر</th>
                    )}
                    <th className="hidden px-3 py-2 text-start font-medium sm:table-cell">پرداخت / مانده</th>
                    <th className="px-3 py-2 text-start font-medium">وضعیت</th>
                    <th className="hidden px-3 py-2 text-start font-medium lg:table-cell">تاریخ ثبت</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ registration, price, paid, remaining, matchedPayments }) => {
                    const product = settings?.products.find((item) => item.id === registration.productId);
                    const href = `/panel/students/${registration.id}`;

                    return (
                      <tr key={registration.id} className="border-t border-neutral-8/60 transition hover:bg-neutral-2/60">
                        <td className="px-3 py-2.5">
                          <Link href={href} className="flex items-center gap-2">
                            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-4 text-xs font-semibold text-primary-60">
                              {registration.firstName.charAt(0)}
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-[11px] font-semibold text-neutral-90 hover:text-primary-60">
                                {fullName(registration.firstName, registration.lastName)}
                              </span>
                              <span className="block text-[10px] text-neutral-40">
                                شماره {toPersianDigits(registration.studentNumber)}
                                {registration.school ? ` — ${registration.school}` : ""}
                              </span>
                            </span>
                          </Link>
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="text-[11px] text-neutral-60">{product?.title ?? "محصول حذف‌شده"}</p>
                          <p className="text-[10px] tabular-nums text-neutral-40">{formatToman(price)}</p>
                        </td>

                        {filter.searchMode === "financial" ? (
                          <td className="px-3 py-2.5">
                            {matchedPayments.length === 0 ? (
                              <span className="text-[10px] text-neutral-30">—</span>
                            ) : (
                              <ul className="flex flex-col gap-0.5">
                                {matchedPayments.slice(0, 2).map((payment) => (
                                  <li key={payment.id} className="text-[10px] text-neutral-60">
                                    {paymentMethodLabels[payment.method]}
                                    {payment.checkNumber ? ` — چک ${toPersianDigits(payment.checkNumber)}` : ""}
                                    {payment.trackingNumber ? ` — پیگیری ${toPersianDigits(payment.trackingNumber)}` : ""}
                                    <span className="ms-1 tabular-nums text-neutral-40">{formatToman(payment.amount)}</span>
                                  </li>
                                ))}
                                {matchedPayments.length > 2 ? (
                                  <li className="text-[9px] text-neutral-40">
                                    و {toPersianDigits(String(matchedPayments.length - 2))} سند دیگر
                                  </li>
                                ) : null}
                              </ul>
                            )}
                          </td>
                        ) : (
                          <td className="hidden px-3 py-2.5 text-[11px] tabular-nums text-neutral-60 md:table-cell">
                            {toPersianDigits(registration.fatherPhone) || "—"}
                          </td>
                        )}

                        <td className="hidden px-3 py-2.5 sm:table-cell">
                          <p className="text-[11px] font-semibold tabular-nums text-neutral-80">{formatToman(paid)}</p>
                          <p className={cn("text-[10px] tabular-nums", remaining > 0 ? "text-error" : "text-success-ink")}>
                            {remaining > 0 ? `مانده ${formatToman(remaining)}` : "تسویه شده"}
                          </p>
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
                              registration.registered
                                ? "bg-success/12 text-success-ink"
                                : "bg-accent-gold/18 text-gold-ink",
                            )}
                          >
                            <span
                              className={cn("size-1.5 rounded-full", registration.registered ? "bg-success" : "bg-accent-gold")}
                              aria-hidden="true"
                            />
                            {registration.registered ? "ثبت‌نام کامل" : "ناقص — پیگیری"}
                          </span>
                        </td>
                        <td className="hidden px-3 py-2.5 text-[10px] text-neutral-50 lg:table-cell">
                          {formatJalali(jalaliValue(new Date(registration.createdAt)))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {rows.length > 0 ? (
          <p className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-8/70 pt-3 text-[10px] text-neutral-40">
            <span>برای دیدن یا ویرایش کامل پرونده، روی نام دانش‌آموز بزنید.</span>
            <Link href="/panel/students/reports" className="font-medium text-primary-50 transition hover:text-primary-60">
              رفتن به گزارش و خروجی اکسل
            </Link>
          </p>
        ) : null}
      </Card>
    </div>
  );
}

type Tone = "primary" | "neutral" | "violet" | "success" | "orange";

const toneStyles: Record<Tone, string> = {
  primary: "bg-primary-4/80 text-primary-50",
  neutral: "bg-neutral-6 text-neutral-60",
  violet: "bg-accent-violet/12 text-accent-violet",
  success: "bg-success/12 text-success-ink",
  orange: "bg-accent-orange/12 text-accent-orange",
};

function HubCard({
  href,
  label,
  hint,
  icon: Icon,
  tone,
}: {
  href: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  tone: Tone;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2.5 rounded-2xl border border-neutral-10 bg-white/80 p-2.5 transition hover:border-primary-20 hover:bg-white"
    >
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", toneStyles[tone])}>
        <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[11px] font-semibold text-neutral-90">{label}</span>
        <span className="block truncate text-[10px] text-neutral-40">{hint}</span>
      </span>
    </Link>
  );
}

function HubTab({
  label,
  hint,
  icon: Icon,
  active,
  onClick,
  tone,
}: {
  label: string;
  hint: string;
  icon: LucideIcon;
  active: boolean;
  onClick: () => void;
  tone: Tone;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex items-center gap-2.5 rounded-2xl border p-2.5 text-start transition",
        active ? "border-primary-30 bg-primary-2/70" : "border-neutral-10 bg-white/80 hover:border-primary-20 hover:bg-white",
      )}
    >
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", toneStyles[tone])}>
        <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className={cn("block truncate text-[11px] font-semibold", active ? "text-primary-60" : "text-neutral-90")}>
          {label}
        </span>
        <span className="block truncate text-[10px] text-neutral-40">{hint}</span>
      </span>
    </button>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  tone: Tone;
}) {
  return (
    <Card className="flex flex-col gap-1 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] text-neutral-50">{label}</span>
        <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg", toneStyles[tone])}>
          <Icon className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
        </span>
      </div>
      <p className="truncate text-lg font-bold tabular-nums text-neutral-90">{value}</p>
      <p className="truncate text-[10px] text-neutral-40">{hint}</p>
    </Card>
  );
}
