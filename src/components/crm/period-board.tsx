"use client";

// farnoudhosseini */ Monthly commission board. The admin closes the month he chooses; after that the table is the
// written record, not a fresh calculation.
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarCheck, Loader2, Lock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/crm/finance-labels";
import { formatJalaliDate } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import { closePeriodAction } from "@/lib/crm/finance-actions";
import type { CommissionPeriod, CommissionPeriodStatus, PeriodSummary } from "@/lib/crm/types";

function monthLabel(month: string): string {
  const date = new Date(`${month}-01T12:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return month;

  return new Intl.DateTimeFormat("fa-IR-u-nu-latn", { timeZone: "Asia/Tehran", year: "numeric", month: "long" }).format(date);
}

function LineTable({ title, rows, empty }: { title: string; rows: PeriodSummary["agents"]; empty: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[600px] text-right text-[11px]">
        <thead className="bg-neutral-4 text-neutral-60">
          <tr>
            <th className="px-3 py-2 font-medium">{title}</th>
            <th className="px-3 py-2 font-medium">فروش</th>
            <th className="px-3 py-2 font-medium">وصولی دوره</th>
            <th className="px-3 py-2 font-medium">پورسانت دوره</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={4} className="px-3 py-3 text-[11px] text-neutral-40">
                {empty}
              </td>
            </tr>
          ) : (
            rows.map((line) => (
              <tr key={line.userId} className="border-t border-neutral-10">
                <td className="px-3 py-2 text-neutral-90">{line.name}</td>
                <td className="px-3 py-2 text-neutral-60">{toPersianDigits(String(line.sales))}</td>
                <td className="px-3 py-2 text-neutral-60">{formatMoney(line.paid)}</td>
                <td className="px-3 py-2 font-medium text-success">{formatMoney(line.commission)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function PeriodBoard({
  months,
  summary,
  canClose,
}: {
  months: CommissionPeriod[];
  summary: PeriodSummary | null;
  canClose: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const close = async () => {
    if (!summary) return;
    setBusy(true);
    setError("");
    setNotice("");

    const result = await closePeriodAction(summary.month);
    setBusy(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setNotice(`دورهٔ ${monthLabel(summary.month)} بسته شد و عددهایش ثابت ماند.`);
    router.refresh();
  };

  const status: CommissionPeriodStatus = summary?.status ?? "open";

  return (
    <Card className="p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
        <p className="text-sm font-semibold text-neutral-90">دوره‌های پورسانت</p>
        <p className="text-[10px] text-neutral-50">هر پرداخت در دورهٔ خودش حساب می‌شود؛ دورهٔ بسته‌شده عوض نمی‌شود.</p>
      </div>

      <div className="flex flex-wrap gap-1 px-3 pb-2">
        {months.length === 0 ? <p className="text-[11px] text-neutral-40">هنوز پرداختی ثبت نشده است.</p> : null}
        {months.map((item) => {
          const active = item.month === summary?.month;

          return (
            <Link
              key={item.month}
              href={`/panel/crm/commission?month=${item.month}`}
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px]",
                active ? "border-primary-50 bg-primary-50 text-white" : "border-neutral-10 text-neutral-60 hover:border-primary-30",
              )}
            >
              {item.status === "closed" ? <Lock className="size-3" strokeWidth={1.9} aria-hidden="true" /> : null}
              {monthLabel(item.month)}
            </Link>
          );
        })}
      </div>

      {summary ? (
        <div className="border-t border-neutral-10">
          <div className="grid grid-cols-2 gap-2 px-3 py-2 sm:grid-cols-4">
            <Metric label="وصولی دوره" value={formatMoney(summary.paid)} />
            <Metric label="پورسانت کارشناسان" value={formatMoney(summary.agentCommission)} />
            <Metric label="پورسانت مدیران" value={formatMoney(summary.managerCommission)} />
            <Metric
              label="وضعیت"
              value={status === "closed" ? `بسته — ${formatJalaliDate(summary.closedAt)}` : "باز"}
              note={status === "closed" && summary.closedBy ? `بستن: ${summary.closedBy}` : undefined}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-neutral-10 px-3 py-2">
            {status === "open" ? (
              <p className="text-[10px] text-neutral-50">این دوره باز است؛ عددهایش با هر پرداخت تازه عوض می‌شود.</p>
            ) : (
              <p className="inline-flex items-center gap-1 text-[10px] text-neutral-50">
                <Lock className="size-3" strokeWidth={1.9} aria-hidden="true" />
                عددهای این دوره ثابت‌اند؛ پرداخت دیرهنگام در دورهٔ باز بعدی حساب می‌شود.
              </p>
            )}

            {canClose && status === "open" ? (
              <button
                type="button"
                onClick={() => void close()}
                disabled={busy}
                className="ms-auto inline-flex h-8 items-center gap-1 rounded-lg border border-primary-30 px-3 text-[10px] font-medium text-primary-50 transition hover:bg-primary-5 disabled:opacity-50"
              >
                {busy ? <Loader2 className="size-3 animate-spin" strokeWidth={2} aria-hidden="true" /> : <CalendarCheck className="size-3" strokeWidth={1.9} aria-hidden="true" />}
                بستن دورهٔ {monthLabel(summary.month)}
              </button>
            ) : null}
          </div>

          {error ? <p className="px-3 pb-2 text-[11px] font-medium text-error">{error}</p> : null}
          {notice ? <p className="px-3 pb-2 text-[11px] font-medium text-success">{notice}</p> : null}

          <LineTable title="کارشناس" rows={summary.agents} empty="در این دوره پرداختی برای کارشناسی نیست." />
          <LineTable title="مدیر فروش" rows={summary.managers} empty="شعبهٔ فروش این دوره مدیر فروش ندارد." />
        </div>
      ) : null}
    </Card>
  );
}

function Metric({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div>
      <p className="text-[10px] text-neutral-50">{label}</p>
      <p className="text-[11px] font-semibold text-neutral-90">{value}</p>
      {note ? <p className="text-[9px] text-neutral-40">{note}</p> : null}
    </div>
  );
}
