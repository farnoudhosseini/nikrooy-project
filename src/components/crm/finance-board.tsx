"use client";

// farnoudhosseini */ Money screen of Sayareh: the sales of this person, what came in, what is still owed, and the
// commission of the agent and the manager. A sale is made only from a registered lead, and every click goes
// through the server rule again.
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Wallet } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { controlClass } from "@/components/students/fields";
import { formatJalaliDate } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import { managerBasisLabels, paymentMethodLabels } from "@/lib/crm/finance-labels";
import { createSaleAction } from "@/lib/crm/finance-actions";
import type { FinanceReport, Sale } from "@/lib/crm/types";

const money = (value: number) => `${toPersianDigits(value.toLocaleString("en-US"))} تومان`;

export function FinanceBoard({
  sales,
  report,
  candidates,
  canRecord,
}: {
  sales: Sale[];
  report: FinanceReport | null;
  candidates: { id: string; code: string; fullName: string; ownerName: string }[];
  canRecord: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [leadId, setLeadId] = useState("");
  const [amount, setAmount] = useState("");
  const [soldAt, setSoldAt] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const save = async () => {
    setBusy(true);
    setError("");
    setNotice("");

    const result = await createSaleAction(leadId, Number(amount), soldAt ? new Date(soldAt).toISOString() : "", note);
    setBusy(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setOpen(false);
    setLeadId("");
    setAmount("");
    setSoldAt("");
    setNote("");
    setNotice(`فروش ${result.data.code} ثبت شد.`);
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-4">
      {report ? (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {[
            { label: "فروش باز", value: toPersianDigits(String(report.sales)) },
            { label: "مبلغ قرارداد", value: money(report.totalAmount) },
            { label: "وصول‌شده", value: money(report.paid) },
            { label: "بدهی", value: money(report.debt) },
            { label: "پورسانت کارشناسان", value: money(report.agentCommission) },
            { label: "پورسانت مدیران فروش", value: money(report.managerCommission) },
          ].map((item) => (
            <Card key={item.label} className="p-3">
              <p className="text-[10px] text-neutral-50">{item.label}</p>
              <p className="mt-1 text-[11px] font-semibold text-neutral-90">{item.value}</p>
            </Card>
          ))}
        </div>
      ) : null}

      <Card className="flex flex-wrap items-center gap-2 p-4">
        {canRecord ? (
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              setError("");
              setNotice("");
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white transition hover:bg-primary-60"
          >
            <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
            فروش جدید
          </button>
        ) : null}

        <p className="text-[11px] text-neutral-50">{toPersianDigits(String(sales.length))} فروش</p>
        {report?.byMethod.some((row) => row.amount > 0) ? (
          <p className="text-[10px] text-neutral-50">
            {report.byMethod
              .filter((row) => row.amount > 0)
              .map((row) => `${paymentMethodLabels[row.method]}: ${money(row.amount)}`)
              .join(" — ")}
          </p>
        ) : null}
      </Card>

      {error ? <p className="text-[11px] font-medium text-error">{error}</p> : null}
      {notice ? <p className="text-[11px] font-medium text-success">{notice}</p> : null}

      <Card className="p-0">
        {sales.length === 0 ? (
          <div className="flex min-h-40 flex-col items-center justify-center gap-2 p-6 text-center">
            <Wallet className="size-6 text-neutral-30" strokeWidth={1.6} aria-hidden="true" />
            <p className="text-xs text-neutral-50">هنوز فروشی ثبت نشده است.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-right text-[11px]">
              <thead className="bg-neutral-4 text-neutral-60">
                <tr>
                  <th className="px-3 py-2 font-medium">کد</th>
                  <th className="px-3 py-2 font-medium">سرنخ</th>
                  <th className="px-3 py-2 font-medium">کارشناس</th>
                  <th className="px-3 py-2 font-medium">مبلغ قرارداد</th>
                  <th className="px-3 py-2 font-medium">وصولی</th>
                  <th className="px-3 py-2 font-medium">بدهی</th>
                  <th className="px-3 py-2 font-medium">پورسانت کارشناس</th>
                  <th className="px-3 py-2 font-medium">پورسانت مدیر</th>
                  <th className="px-3 py-2 font-medium">تاریخ فروش</th>
                  <th className="px-3 py-2 font-medium"> </th>
                </tr>
              </thead>
              <tbody>
                {sales.map((sale) => (
                  <tr key={sale.id} className={cn("border-t border-neutral-10", sale.status === "canceled" && "opacity-60")}>
                    <td className="px-3 py-2 text-neutral-50" dir="ltr">
                      {sale.code}
                    </td>
                    <td className="px-3 py-2">
                      <Link href={`/panel/crm/leads/${sale.leadId}`} className="font-medium text-neutral-90 transition hover:text-primary-50">
                        {sale.leadName}
                      </Link>
                      <p className="text-[10px] text-neutral-40" dir="ltr">
                        {sale.leadCode}
                      </p>
                    </td>
                    <td className="px-3 py-2 text-neutral-60">
                      {sale.agentName || "بدون کارشناس"}
                      <p className="text-[10px] text-neutral-40">{sale.branchName || "—"}</p>
                    </td>
                    <td className="px-3 py-2 text-neutral-80">{money(sale.totalAmount)}</td>
                    <td className="px-3 py-2 text-success">{money(sale.paid)}</td>
                    <td className={cn("px-3 py-2", sale.debt > 0 ? "text-warning" : "text-neutral-50")}>{money(sale.debt)}</td>
                    <td className="px-3 py-2 text-neutral-70">
                      {sale.commission ? money(sale.commission.agentAmount) : "—"}
                      {sale.commission ? <p className="text-[10px] text-neutral-40">{toPersianDigits(String(sale.commission.agentRate))}٪</p> : null}
                    </td>
                    <td className="px-3 py-2 text-neutral-70">
                      {sale.commission ? money(sale.commission.managerAmount) : "—"}
                      {sale.commission ? (
                        <p className="text-[10px] text-neutral-40">
                          {toPersianDigits(String(sale.commission.managerRate))}٪ روی {managerBasisLabels[sale.commission.managerBasis]}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-3 py-2 text-neutral-50">{formatJalaliDate(sale.soldAt)}</td>
                    <td className="px-3 py-2">
                      {sale.status === "canceled" ? (
                        <span className="rounded-full bg-error/10 px-2 py-0.5 text-[10px] text-error">لغو‌شده</span>
                      ) : (
                        <Link
                          href={`/panel/crm/finance/${sale.id}`}
                          className="rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
                        >
                          پرداخت‌ها
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-neutral-90/40 p-3 sm:items-center" role="dialog" aria-modal="true">
          <Card className="my-4 w-full max-w-lg p-4">
            <p className="mb-3 text-sm font-semibold text-neutral-90">فروش جدید</p>

            <div className="grid gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-neutral-60">سرنخ با وضعیت «ثبت‌نام کرده»</span>
                <select value={leadId} onChange={(event) => setLeadId(event.target.value)} className={controlClass}>
                  <option value="">انتخاب کنید…</option>
                  {candidates.map((lead) => (
                    <option key={lead.id} value={lead.id}>
                      {lead.code} — {lead.fullName}
                      {lead.ownerName ? ` (${lead.ownerName})` : ""}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-neutral-60">مبلغ قرارداد (تومان)</span>
                  <input value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="numeric" dir="ltr" className={controlClass} />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-neutral-60">تاریخ فروش (اختیاری)</span>
                  <input type="datetime-local" value={soldAt} onChange={(event) => setSoldAt(event.target.value)} className={controlClass} />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-neutral-60">توضیح (اختیاری)</span>
                <input value={note} onChange={(event) => setNote(event.target.value)} className={controlClass} />
              </label>
            </div>

            {error ? <p className="mt-3 text-[11px] font-medium text-error">{error}</p> : null}

            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="h-9 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60">
                بستن
              </button>
              <button
                type="button"
                disabled={busy || !leadId || !amount}
                onClick={() => void save()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white disabled:opacity-50"
              >
                {busy ? <Loader2 className="size-3.5 animate-spin" strokeWidth={2} aria-hidden="true" /> : null}
                ذخیره
              </button>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
