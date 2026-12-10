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
import { managerBasisLabels } from "@/lib/crm/finance-labels";
import { saveCommissionRuleAction } from "@/lib/crm/finance-actions";
import type { CommissionPerson, CommissionRule } from "@/lib/crm/types";

const money = (value: number) => `${toPersianDigits(value.toLocaleString("en-US"))} تومان`;

export function CommissionBoard({
  rules,
  agents,
  managers,
  canManage,
}: {
  rules: CommissionRule[];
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
        <Card className="p-0">
          <p className="flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-neutral-90">
            <BadgePercent className="size-4 text-primary-50" strokeWidth={1.9} aria-hidden="true" />
            پورسانت کارشناسان (روی وصولی)
          </p>
          {agents.length === 0 ? (
            <p className="px-3 pb-4 text-[11px] text-neutral-50">هنوز فروشی برای محاسبه نیست.</p>
          ) : (
            <table className="w-full text-right text-[11px]">
              <thead className="bg-neutral-4 text-neutral-60">
                <tr>
                  <th className="px-3 py-2 font-medium">کارشناس</th>
                  <th className="px-3 py-2 font-medium">فروش</th>
                  <th className="px-3 py-2 font-medium">وصولی</th>
                  <th className="px-3 py-2 font-medium">پورسانت</th>
                </tr>
              </thead>
              <tbody>
                {agents.map((row) => (
                  <tr key={row.userId} className="border-t border-neutral-10">
                    <td className="px-3 py-2 text-neutral-90">{row.name}</td>
                    <td className="px-3 py-2 text-neutral-60">{toPersianDigits(String(row.sales))}</td>
                    <td className="px-3 py-2 text-neutral-60">{money(row.paid)}</td>
                    <td className="px-3 py-2 font-medium text-success">{money(row.commission)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card className="p-0">
          <p className="flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-neutral-90">
            <BadgePercent className="size-4 text-primary-50" strokeWidth={1.9} aria-hidden="true" />
            پورسانت مدیران فروش
          </p>
          {managers.length === 0 ? (
            <p className="px-3 pb-4 text-[11px] text-neutral-50">
              هنوز فروشی برای محاسبه نیست یا شعبهٔ آن فروش مدیر فروش ندارد؛ در این حالت پورسانت مدیر در گزارش مالی می‌ماند و به
              کسی نسبت داده نمی‌شود.
            </p>
          ) : (
            <table className="w-full text-right text-[11px]">
              <thead className="bg-neutral-4 text-neutral-60">
                <tr>
                  <th className="px-3 py-2 font-medium">مدیر</th>
                  <th className="px-3 py-2 font-medium">فروش</th>
                  <th className="px-3 py-2 font-medium">وصولی</th>
                  <th className="px-3 py-2 font-medium">پورسانت</th>
                </tr>
              </thead>
              <tbody>
                {managers.map((row) => (
                  <tr key={row.userId} className="border-t border-neutral-10">
                    <td className="px-3 py-2 text-neutral-90">{row.name}</td>
                    <td className="px-3 py-2 text-neutral-60">{toPersianDigits(String(row.sales))}</td>
                    <td className="px-3 py-2 text-neutral-60">{money(row.paid)}</td>
                    <td className="px-3 py-2 font-medium text-success">{money(row.commission)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>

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
              <span className="text-[10px] text-neutral-50">نرخ کارشناس (٪)</span>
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
                  <th className="px-3 py-2 font-medium">نرخ کارشناس</th>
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
