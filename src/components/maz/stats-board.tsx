"use client";

import { useState, useTransition } from "react";
import { AlertTriangle, BookOpen, Loader2, ShoppingBag } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { formatJalaliDate, formatToman } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import { statsAction } from "@/lib/maz/stats-actions";
import type { StatsRange, StatsSnapshot } from "@/lib/maz/stats-types";

const ranges: { value: StatsRange; label: string }[] = [
  { value: "7", label: "۷ روز" },
  { value: "30", label: "۳۰ روز" },
  { value: "90", label: "۹۰ روز" },
  { value: "365", label: "۱ سال" },
  { value: "all", label: "همه" },
];

// farnoudhosseini */ One snapshot per range: the server sums the numbers, the screen only draws them.
export function StatsBoard({ initial }: { initial: StatsSnapshot }) {
  const [snapshot, setSnapshot] = useState(initial);
  const [pending, startTransition] = useTransition();

  const change = (range: StatsRange) => {
    startTransition(() => {
      void statsAction(range).then(setSnapshot);
    });
  };

  const peak = Math.max(1, ...snapshot.monthly.map((month) => month.sales));

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-wrap items-center gap-2 p-4">
        <div className="flex flex-wrap gap-1">
          {ranges.map((range) => (
            <button
              key={range.value}
              type="button"
              onClick={() => change(range.value)}
              className={cn(
                "h-8 rounded-lg border px-3 text-[11px] font-medium transition",
                snapshot.range === range.value
                  ? "border-primary-50 bg-primary-50 text-white"
                  : "border-neutral-10 text-neutral-60 hover:border-primary-30 hover:text-primary-50",
              )}
            >
              {range.label}
            </button>
          ))}
        </div>

        {pending ? <Loader2 className="size-4 animate-spin text-neutral-40" strokeWidth={1.9} aria-hidden="true" /> : null}

        <p className="ms-auto text-[11px] text-neutral-50">
          {snapshot.from ? `از ${formatJalaliDate(snapshot.from)} تا امروز` : "همهٔ سفارش‌های ثبت‌شده"}
        </p>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "فروش", value: formatToman(snapshot.totals.sales), tone: "text-primary-50" },
          { label: "سود (فروش منهای خرید)", value: formatToman(snapshot.totals.profit), tone: "text-success" },
          { label: "دریافت‌شده", value: formatToman(snapshot.totals.paid), tone: "text-neutral-90" },
          { label: "ماندهٔ حساب", value: formatToman(snapshot.totals.balance), tone: "text-error" },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-[10px] text-neutral-50">{item.label}</p>
            <p className={cn("mt-1 text-lg font-semibold", item.tone)}>{item.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "سفارش", value: snapshot.totals.orders, icon: ShoppingBag },
          { label: "کتاب فروخته‌شده", value: snapshot.totals.items, icon: BookOpen },
          { label: "کتاب تحویل‌نشده", value: snapshot.totals.undelivered, icon: AlertTriangle },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="flex items-center gap-3 p-4">
              <Icon className="size-5 text-neutral-40" strokeWidth={1.7} aria-hidden="true" />
              <div>
                <p className="text-[10px] text-neutral-50">{item.label}</p>
                <p className="text-base font-semibold text-neutral-90">{toPersianDigits(String(item.value))}</p>
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="p-4">
        <p className="mb-1 text-sm font-semibold text-neutral-90">فروش ماهانه</p>
        <p className="mb-4 text-[11px] text-neutral-50">تا ۱۲ ماه آخر، به ترتیب ماه</p>

        {snapshot.monthly.length === 0 ? (
          <p className="text-xs text-neutral-50">در این بازه فروشی ثبت نشده است.</p>
        ) : (
          <div className="flex h-44 items-end gap-2 overflow-x-auto">
            {snapshot.monthly.map((month) => (
              <div key={month.key} className="flex min-w-10 flex-1 flex-col items-center gap-1">
                <span className="text-[9px] text-neutral-50">{formatToman(month.sales)}</span>
                <div
                  className="w-full rounded-t-md bg-primary-50/80"
                  style={{ height: `${Math.max(4, Math.round((month.sales / peak) * 120))}px` }}
                  title={`${month.label}: ${formatToman(month.sales)} تومان`}
                />
                <span className="whitespace-nowrap text-[9px] text-neutral-50">{month.label}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="p-4">
          <p className="mb-3 text-sm font-semibold text-neutral-90">پرفروش‌ترین کتاب‌ها</p>

          {snapshot.topBooks.length === 0 ? (
            <p className="text-xs text-neutral-50">کتابی فروخته نشده است.</p>
          ) : (
            <table className="w-full text-right text-[11px]">
              <thead className="text-neutral-50">
                <tr>
                  <th className="py-1 font-medium">کتاب</th>
                  <th className="py-1 font-medium">تعداد</th>
                  <th className="py-1 font-medium">فروش</th>
                  <th className="py-1 font-medium">سود</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.topBooks.map((book) => (
                  <tr key={`${book.id}-${book.name}`} className="border-t border-neutral-10">
                    <td className="py-1.5 text-neutral-90">{book.name}</td>
                    <td className="py-1.5">{toPersianDigits(String(book.count))}</td>
                    <td className="py-1.5">{formatToman(book.sales)}</td>
                    <td className="py-1.5 text-success">{formatToman(book.profit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card className="p-4">
          <p className="mb-3 text-sm font-semibold text-neutral-90">کتاب‌های در انتظار تحویل</p>

          {snapshot.pending.length === 0 ? (
            <p className="text-xs text-neutral-50">همهٔ کتاب‌های این بازه تحویل شده‌اند.</p>
          ) : (
            <table className="w-full text-right text-[11px]">
              <thead className="text-neutral-50">
                <tr>
                  <th className="py-1 font-medium">مشتری</th>
                  <th className="py-1 font-medium">کتاب</th>
                  <th className="py-1 font-medium">وضعیت</th>
                  <th className="py-1 font-medium">تاریخ</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.pending.map((row, index) => (
                  <tr key={`${row.orderId}-${index}`} className="border-t border-neutral-10">
                    <td className="py-1.5 text-neutral-90">{row.customerName || "بدون نام"}</td>
                    <td className="py-1.5">{row.bookName}</td>
                    <td className="py-1.5 text-warning">{row.status}</td>
                    <td className="py-1.5 text-neutral-50">{formatJalaliDate(row.at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>

      <Card className="p-4">
        <p className="mb-3 text-sm font-semibold text-neutral-90">کتاب‌های کم‌موجود یا تمام‌شده</p>

        {snapshot.lowStock.length === 0 ? (
          <p className="text-xs text-neutral-50">موجودی همهٔ کتاب‌ها بالای آستانه است.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {snapshot.lowStock.map((book) => (
              <span
                key={book.id}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[10px] font-medium",
                  book.stock <= 0 ? "bg-error/10 text-error" : "bg-warning/10 text-warning",
                )}
              >
                {book.name} — {toPersianDigits(String(book.stock))}
              </span>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
