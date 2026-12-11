// farnoudhosseini */ Chart of the last months and the chosen month next to the month before it. The rows come
// from periodTrend and comparePeriods, so the chart reads the same numbers as the period board.
import { ArrowDownRight, ArrowUpRight, BarChart3, Lock, Minus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/crm/finance-labels";
import { toPersianDigits } from "@/lib/persian-date";
import type { PeriodTrendPoint } from "@/lib/crm/periods";

function monthLabel(month: string): string {
  const date = new Date(`${month}-01T12:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return month;

  return new Intl.DateTimeFormat("fa-IR-u-nu-latn", { timeZone: "Asia/Tehran", year: "numeric", month: "short" }).format(date);
}

function percentChange(current: number, previous: number): { text: string; tone: string } {
  if (previous === 0) return { text: current === 0 ? "—" : "تازه", tone: "text-primary-50" };

  const percent = Math.round(((current - previous) / previous) * 1000) / 10;
  if (percent === 0) return { text: "بدون تغییر", tone: "text-neutral-50" };

  return {
    text: `${percent > 0 ? "+" : "−"}${toPersianDigits(String(Math.abs(percent)))}٪`,
    tone: percent > 0 ? "text-success" : "text-warning",
  };
}

export function PeriodTrend({
  points,
  current,
  previous,
}: {
  points: PeriodTrendPoint[];
  current: PeriodTrendPoint | null;
  previous: PeriodTrendPoint | null;
}) {
  const top = Math.max(1, ...points.map((point) => point.paid));
  const rows = [
    { label: "وصولی دوره", current: current?.paid ?? 0, previous: previous?.paid ?? 0, money: true },
    { label: "پورسانت کل", current: current?.commission ?? 0, previous: previous?.commission ?? 0, money: true },
  ];

  return (
    <Card className="p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
        <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-90">
          <BarChart3 className="size-4 text-primary-50" strokeWidth={1.9} aria-hidden="true" />
          روند دوره‌ها
        </p>
        <p className="text-[10px] text-neutral-50">وصولی هر ماه، قدیمی‌ترین ماه در سمت راست</p>
      </div>

      {points.length === 0 ? (
        <p className="px-3 pb-3 text-[11px] text-neutral-40">دوره‌ای برای نمایش نیست.</p>
      ) : (
        <div className="flex flex-col gap-1.5 px-3 pb-3">
          {points.map((point) => (
            <div key={point.month} className="flex items-center gap-2">
              <span className="flex w-20 shrink-0 items-center gap-1 text-[10px] text-neutral-60">
                {point.status === "closed" ? <Lock className="size-2.5 text-neutral-40" strokeWidth={2} aria-hidden="true" /> : null}
                {monthLabel(point.month)}
              </span>
              <span className="relative h-4 flex-1 overflow-hidden rounded bg-neutral-4">
                <span
                  className={cn("absolute inset-y-0 start-0 rounded", point.month === current?.month ? "bg-primary-50" : "bg-primary-30")}
                  style={{ width: `${Math.max(2, Math.round((point.paid / top) * 100))}%` }}
                />
              </span>
              <span className="w-28 shrink-0 text-[10px] text-neutral-60">{formatMoney(point.paid)}</span>
              <span className="w-24 shrink-0 text-[10px] text-success">{formatMoney(point.commission)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="border-t border-neutral-10">
        <p className="px-3 py-2 text-[11px] font-semibold text-neutral-90">
          مقایسهٔ {current ? monthLabel(current.month) : "—"} با {previous ? monthLabel(previous.month) : "ماه قبل"}
        </p>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-right text-[11px]">
            <thead className="bg-neutral-4 text-neutral-60">
              <tr>
                <th className="px-3 py-2 font-medium">شاخص</th>
                <th className="px-3 py-2 font-medium">{previous ? monthLabel(previous.month) : "ماه قبل"}</th>
                <th className="px-3 py-2 font-medium">{current ? monthLabel(current.month) : "این ماه"}</th>
                <th className="px-3 py-2 font-medium">تغییر</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const change = percentChange(row.current, row.previous);
                const Icon = row.current > row.previous ? ArrowUpRight : row.current < row.previous ? ArrowDownRight : Minus;

                return (
                  <tr key={row.label} className="border-t border-neutral-10">
                    <td className="px-3 py-2 text-neutral-90">{row.label}</td>
                    <td className="px-3 py-2 text-neutral-60">{formatMoney(row.previous)}</td>
                    <td className="px-3 py-2 font-medium text-neutral-90">{formatMoney(row.current)}</td>
                    <td className={cn("px-3 py-2 font-medium", change.tone)}>
                      <span className="inline-flex items-center gap-1">
                        <Icon className="size-3" strokeWidth={2} aria-hidden="true" />
                        {change.text}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  );
}
