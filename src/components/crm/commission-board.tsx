"use client";

// farnoudhosseini */ Commission rules and the share of each person. The admin writes a new version with a start
// date; the old versions stay, and each sale uses the rule of its own day.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgePercent, Loader2, Plus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { controlClass } from "@/components/students/fields";
import { formatJalaliDate } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import { formatMoney, managerBasisLabels } from "@/lib/crm/finance-labels";
import { roleLabels } from "@/lib/crm/permissions";
import { saveAgentRateAction, saveCommissionRuleAction } from "@/lib/crm/finance-actions";
import type { AgentRateRow, CommissionPerson, CommissionRule } from "@/lib/crm/types";

// farnoudhosseini */ The first day that has no version yet: the day after the current one, but never before today.
function freeDay(lastFrom: string): string {
  const today = new Date().toISOString().slice(0, 10);
  if (!lastFrom) return today;

  const next = new Date(`${lastFrom}T00:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  const day = next.toISOString().slice(0, 10);

  return day > today ? day : today;
}

// farnoudhosseini */ One row of the rate board: the admin writes a new rate and the day it starts. The service
// checks the date, the role and the permission again.
function RateEditor({ userId, rate, lastFrom }: { userId: string; rate: number; lastFrom: string }) {
  const router = useRouter();
  const [value, setValue] = useState(String(rate));
  const [from, setFrom] = useState(freeDay(lastFrom));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const save = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    const result = await saveAgentRateAction({ userId, effectiveFrom: from, rate: Number(value), note: "" });
    setBusy(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setNotice(`ثبت شد؛ از ${formatJalaliDate(from)}`);
    router.refresh();
  };

  return (
    <div className="flex flex-wrap items-center gap-1">
      {/* farnoudhosseini */} The control style has a full width, so each field keeps its own width on a wrapper.
      <span className="w-16 shrink-0">
        <input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          inputMode="decimal"
          dir="ltr"
          className={cn(controlClass, "h-8 text-[11px]")}
          aria-label="نرخ تازه"
        />
      </span>
      <span className="w-32 shrink-0">
        <input
          type="date"
          value={from}
          onChange={(event) => setFrom(event.target.value)}
          className={cn(controlClass, "h-8 text-[10px]")}
          aria-label="تاریخ شروع"
        />
      </span>
      <button
        type="button"
        onClick={() => void save()}
        disabled={busy || value.trim() === ""}
        className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-10 px-2 text-[10px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50 disabled:opacity-50"
      >
        {busy ? <Loader2 className="size-3 animate-spin" strokeWidth={2} aria-hidden="true" /> : null}
        ثبت
      </button>
      {error ? <span className="text-[10px] text-error">{error}</span> : null}
      {notice ? <span className="text-[10px] text-success">{notice}</span> : null}
    </div>
  );
}

function ShareTable({ title, rows, empty }: { title: string; rows: CommissionPerson[]; empty: string }) {
  return (
    <Card className="p-0">
      <p className="flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-neutral-90">
        <BadgePercent className="size-4 text-primary-50" strokeWidth={1.9} aria-hidden="true" />
        {title}
      </p>

      {rows.length === 0 ? (
        <p className="px-3 pb-4 text-[11px] text-neutral-50">{empty}</p>
      ) : (
        <table className="w-full text-right text-[11px]">
          <thead className="bg-neutral-4 text-neutral-60">
            <tr>
              <th className="px-3 py-2 font-medium">نام</th>
              <th className="px-3 py-2 font-medium">فروش</th>
              <th className="px-3 py-2 font-medium">وصولی</th>
              <th className="px-3 py-2 font-medium">پورسانت</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.userId} className="border-t border-neutral-10">
                <td className="px-3 py-2 text-neutral-90">{row.name}</td>
                <td className="px-3 py-2 text-neutral-60">{toPersianDigits(String(row.sales))}</td>
                <td className="px-3 py-2 text-neutral-60">{formatMoney(row.paid)}</td>
                <td className="px-3 py-2 font-medium text-success">{formatMoney(row.commission)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}

export function CommissionBoard({
  rules,
  rates,
  agents,
  managers,
  canManage,
}: {
  rules: CommissionRule[];
  rates: AgentRateRow[];
  agents: CommissionPerson[];
  managers: CommissionPerson[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().slice(0, 10));
  const [agentRate, setAgentRate] = useState("6");
  const [managerBasis, setManagerBasis] = useState("sales");
  const [managerRate, setManagerRate] = useState("2");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const save = async () => {
    setBusy(true);
    setError("");
    setNotice("");

    const result = await saveCommissionRuleAction({
      effectiveFrom,
      agentRate: Number(agentRate),
      managerBasis,
      managerRate: Number(managerRate),
      note,
    });
    setBusy(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setNote("");
    setNotice(`قاعدهٔ ${effectiveFrom} ثبت شد و از این تاریخ اعمال می‌شود.`);
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-4">
      {error ? <p className="text-[11px] font-medium text-error">{error}</p> : null}
      {notice ? <p className="text-[11px] font-medium text-success">{notice}</p> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <ShareTable title="پورسانت کارشناسان (روی وصولی)" rows={agents} empty="هنوز فروشی برای محاسبه نیست." />
        <ShareTable
          title="پورسانت مدیران فروش"
          rows={managers}
          empty="فروشی برای محاسبه نیست، یا شعبهٔ آن فروش مدیر فروش ندارد؛ در این حالت پورسانت مدیر در جمع گزارش مالی می‌ماند."
        />
      </div>

      {rates.length > 0 ? (
        <Card className="p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
            <p className="text-sm font-semibold text-neutral-90">نرخ پورسانت هر کارشناس</p>
            <p className="text-[10px] text-neutral-50">هر نرخ از تاریخ خودش اعمال می‌شود؛ فروش قدیمی با نرخ همان روز حساب می‌ماند.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-right text-[11px]">
              <thead className="bg-neutral-4 text-neutral-60">
                <tr>
                  <th className="px-3 py-2 font-medium">نام</th>
                  <th className="px-3 py-2 font-medium">نقش</th>
                  <th className="px-3 py-2 font-medium">نرخ فعلی</th>
                  <th className="px-3 py-2 font-medium">از تاریخ</th>
                  {canManage ? <th className="px-3 py-2 font-medium">نرخ تازه</th> : null}
                </tr>
              </thead>
              <tbody>
                {rates.map((row) => (
                  <tr key={row.userId} className="border-t border-neutral-10">
                    <td className="px-3 py-2 text-neutral-90">{row.name}</td>
                    <td className="px-3 py-2 text-neutral-60">{roleLabels[row.role]}</td>
                    <td className="px-3 py-2 font-medium text-primary-50">
                      {toPersianDigits(String(row.rate))}٪
                      {row.own ? null : <span className="ms-1 text-[10px] text-neutral-40">(پیش‌فرض)</span>}
                    </td>
                    <td className="px-3 py-2 text-neutral-60">{row.effectiveFrom ? formatJalaliDate(row.effectiveFrom) : "—"}</td>
                    {canManage ? (
                      <td className="px-3 py-2">
                        <RateEditor userId={row.userId} rate={row.rate} lastFrom={row.effectiveFrom} />
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {canManage ? (
        <Card className="p-4">
          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-neutral-90">
            <Plus className="size-4" strokeWidth={1.9} aria-hidden="true" />
            قاعدهٔ تازه
          </p>
          <p className="mb-3 text-[11px] text-neutral-50">
            هر فروش با قاعدهٔ تاریخ خودش حساب می‌شود. قاعدهٔ تازه از تاریخ شروعش جایگزین می‌شود و نسخه‌های قبلی می‌مانند.
          </p>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <label className="flex flex-col gap-1">
              <span className="text-[10px] text-neutral-50">تاریخ شروع</span>
              <input type="date" value={effectiveFrom} onChange={(event) => setEffectiveFrom(event.target.value)} className={cn(controlClass, "h-9 text-[11px]")} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] text-neutral-50">نرخ پیش‌فرض کارشناسان (٪)</span>
              <input value={agentRate} onChange={(event) => setAgentRate(event.target.value)} inputMode="decimal" dir="ltr" className={cn(controlClass, "h-9 text-[11px]")} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] text-neutral-50">مبنای مدیر فروش</span>
              <select value={managerBasis} onChange={(event) => setManagerBasis(event.target.value)} className={cn(controlClass, "h-9 text-[11px]")}>
                <option value="sales">مبلغ وصولی</option>
                <option value="commission">پورسانت کارشناس</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] text-neutral-50">نرخ مدیر فروش (٪)</span>
              <input value={managerRate} onChange={(event) => setManagerRate(event.target.value)} inputMode="decimal" dir="ltr" className={cn(controlClass, "h-9 text-[11px]")} />
            </label>
          </div>

          <label className="mt-2 flex flex-col gap-1">
            <span className="text-[10px] text-neutral-50">توضیح (اختیاری)</span>
            <input value={note} onChange={(event) => setNote(event.target.value)} className={cn(controlClass, "h-9 text-[11px]")} />
          </label>

          <button
            type="button"
            disabled={busy}
            onClick={() => void save()}
            className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-3.5 animate-spin" strokeWidth={2} aria-hidden="true" /> : <Plus className="size-3.5" strokeWidth={2} aria-hidden="true" />}
            ثبت قاعده
          </button>
        </Card>
      ) : null}

      <Card className="p-0">
        <p className="px-3 py-2 text-sm font-semibold text-neutral-90">نسخه‌های قاعده</p>
        {rules.length === 0 ? (
          <p className="px-3 pb-4 text-[11px] text-neutral-50">قاعده‌ای ثبت نشده است.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-right text-[11px]">
              <thead className="bg-neutral-4 text-neutral-60">
                <tr>
                  <th className="px-3 py-2 font-medium">شروع</th>
                  <th className="px-3 py-2 font-medium">نرخ پیش‌فرض کارشناسان</th>
                  <th className="px-3 py-2 font-medium">مبنای مدیر فروش</th>
                  <th className="px-3 py-2 font-medium">نرخ مدیر فروش</th>
                  <th className="px-3 py-2 font-medium">توضیح</th>
                </tr>
              </thead>
              <tbody>
                {rules.map((rule, index) => (
                  <tr key={rule.id} className="border-t border-neutral-10">
                    <td className="px-3 py-2 text-neutral-80">
                      {formatJalaliDate(rule.effectiveFrom)}
                      {index === 0 ? <span className="ms-2 rounded-full bg-primary-5 px-2 py-0.5 text-[10px] text-primary-50">جاری</span> : null}
                    </td>
                    <td className="px-3 py-2 text-neutral-60">{toPersianDigits(String(rule.agentRate))}٪</td>
                    <td className="px-3 py-2 text-neutral-60">{managerBasisLabels[rule.managerBasis]}</td>
                    <td className="px-3 py-2 text-neutral-60">{toPersianDigits(String(rule.managerRate))}٪</td>
                    <td className="px-3 py-2 text-neutral-50">{rule.note || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
