"use client";

// farnoudhosseini */ One sale: the amount, what came in, what is still owed, and every receipt in order. A wrong
// receipt is corrected with a reason; nothing is deleted, so the money trail stays whole.
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, Loader2, Plus, ShieldAlert, Undo2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { controlClass } from "@/components/students/fields";
import { formatJalaliDate, formatJalaliDateTime } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import { managerBasisLabels, paymentMethodLabels, paymentMethods } from "@/lib/crm/finance-labels";
import { addPaymentAction, cancelSaleAction, correctPaymentAction } from "@/lib/crm/finance-actions";
import type { Sale } from "@/lib/crm/types";

const money = (value: number) => `${toPersianDigits(value.toLocaleString("en-US"))} تومان`;

export function SaleDetail({
  sale,
  canPay,
  canCorrect,
  canCancel,
}: {
  sale: Sale;
  canPay: boolean;
  canCorrect: boolean;
  canCancel: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");

  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [paidAt, setPaidAt] = useState("");
  const [receiptNo, setReceiptNo] = useState("");
  const [note, setNote] = useState("");

  const [fixing, setFixing] = useState("");
  const [fixAmount, setFixAmount] = useState("");
  const [fixReason, setFixReason] = useState("");

  const [canceling, setCanceling] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  const run = async (key: string, action: () => Promise<{ ok: boolean; error?: string }>, message: string) => {
    setBusy(key);
    setError("");
    setNotice("");
    const outcome = await action();
    setBusy("");

    if (!outcome.ok) {
      setError(outcome.error ?? "انجام نشد.");
      return false;
    }

    setNotice(message);
    router.refresh();
    return true;
  };

  const pay = async () => {
    const done = await run(
      "pay",
      () => addPaymentAction(sale.id, { amount: Number(amount), method, paidAt: paidAt ? new Date(paidAt).toISOString() : "", receiptNo, note }),
      "پرداخت ثبت شد.",
    );

    if (done) {
      setAmount("");
      setPaidAt("");
      setReceiptNo("");
      setNote("");
    }
  };

  const fix = async (paymentId: string) => {
    const done = await run(
      "fix",
      () => correctPaymentAction(paymentId, Number(fixAmount), fixReason, sale.id),
      "پرداخت اصلاح شد و ردیف قبلی برگشت خورد.",
    );

    if (done) {
      setFixing("");
      setFixAmount("");
      setFixReason("");
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-4">
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-48">
            <p className="text-[10px] text-neutral-50" dir="ltr">
              {sale.code}
            </p>
            <Link href={`/panel/crm/leads/${sale.leadId}`} className="text-sm font-semibold text-neutral-90 transition hover:text-primary-50">
              {sale.leadName}
            </Link>
            <p className="text-[10px] text-neutral-40">
              {sale.agentName || "بدون کارشناس"} — {sale.branchName || "بدون شعبه"} — فروش {formatJalaliDate(sale.soldAt)}
            </p>
          </div>

          <div className="ms-auto grid gap-2 text-[11px] sm:grid-cols-3">
            <span className="rounded-lg bg-neutral-4 px-3 py-2">
              مبلغ قرارداد
              <b className="mt-1 block text-neutral-90">{money(sale.totalAmount)}</b>
            </span>
            <span className="rounded-lg bg-success/10 px-3 py-2">
              وصولی
              <b className="mt-1 block text-success">{money(sale.paid)}</b>
            </span>
            <span className="rounded-lg bg-warning/10 px-3 py-2">
              بدهی
              <b className="mt-1 block text-warning">{money(sale.debt)}</b>
            </span>
          </div>

          <div className="w-full border-t border-neutral-10 pt-2 text-[11px] text-neutral-60">
            {sale.commission ? (
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <BadgeCheck className="size-3.5 text-primary-50" strokeWidth={2} aria-hidden="true" />
                قاعدهٔ {formatJalaliDate(sale.commission.effectiveFrom)}: کارشناس {toPersianDigits(String(sale.commission.agentRate))}٪ ={" "}
                {money(sale.commission.agentAmount)} — مدیر فروش {toPersianDigits(String(sale.commission.managerRate))}٪ روی{" "}
                {managerBasisLabels[sale.commission.managerBasis]} = {money(sale.commission.managerAmount)}
                {sale.managerName ? ` (${sale.managerName})` : ""}
              </span>
            ) : (
              <span className="text-warning">برای تاریخ این فروش قاعدهٔ پورسانت ثبت نشده است.</span>
            )}
          </div>
        </div>
      </Card>

      {error ? <p className="text-[11px] font-medium text-error">{error}</p> : null}
      {notice ? <p className="text-[11px] font-medium text-success">{notice}</p> : null}

      {canPay && sale.status === "open" ? (
        <Card className="p-4">
          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-neutral-90">
            <Plus className="size-4" strokeWidth={1.9} aria-hidden="true" />
            ثبت پرداخت مرحله‌ای
          </p>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            <label className="flex flex-col gap-1">
              <span className="text-[10px] text-neutral-50">مبلغ (تومان)</span>
              <input value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="numeric" dir="ltr" className={cn(controlClass, "h-9 text-[11px]")} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] text-neutral-50">روش</span>
              <select value={method} onChange={(event) => setMethod(event.target.value)} className={cn(controlClass, "h-9 text-[11px]")}>
                {paymentMethods.map((item) => (
                  <option key={item} value={item}>
                    {paymentMethodLabels[item]}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] text-neutral-50">زمان (اختیاری)</span>
              <input type="datetime-local" value={paidAt} onChange={(event) => setPaidAt(event.target.value)} className={cn(controlClass, "h-9 text-[11px]")} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] text-neutral-50">شمارهٔ رسید</span>
              <input value={receiptNo} onChange={(event) => setReceiptNo(event.target.value)} dir="ltr" className={cn(controlClass, "h-9 text-[11px]")} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] text-neutral-50">توضیح</span>
              <input value={note} onChange={(event) => setNote(event.target.value)} className={cn(controlClass, "h-9 text-[11px]")} />
            </label>
          </div>

          <button
            type="button"
            disabled={busy === "pay" || !amount}
            onClick={() => void pay()}
            className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white disabled:opacity-50"
          >
            {busy === "pay" ? <Loader2 className="size-3.5 animate-spin" strokeWidth={2} aria-hidden="true" /> : <Plus className="size-3.5" strokeWidth={2} aria-hidden="true" />}
            ثبت پرداخت
          </button>
        </Card>
      ) : null}

      <Card className="p-0">
        <p className="px-3 py-2 text-sm font-semibold text-neutral-90">پرداخت‌ها</p>
        {sale.payments.length === 0 ? (
          <p className="px-3 pb-4 text-[11px] text-neutral-50">هنوز پرداختی ثبت نشده است.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-right text-[11px]">
              <thead className="bg-neutral-4 text-neutral-60">
                <tr>
                  <th className="px-3 py-2 font-medium">مبلغ</th>
                  <th className="px-3 py-2 font-medium">روش</th>
                  <th className="px-3 py-2 font-medium">رسید</th>
                  <th className="px-3 py-2 font-medium">زمان</th>
                  <th className="px-3 py-2 font-medium">ثبت‌کننده</th>
                  <th className="px-3 py-2 font-medium">وضعیت</th>
                  <th className="px-3 py-2 font-medium"> </th>
                </tr>
              </thead>
              <tbody>
                {sale.payments.map((payment) => (
                  <tr key={payment.id} className={cn("border-t border-neutral-10 align-top", payment.reversed && "opacity-60")}>
                    <td className={cn("px-3 py-2 font-medium", payment.reversed ? "text-neutral-50 line-through" : "text-neutral-90")}>{money(payment.amount)}</td>
                    <td className="px-3 py-2 text-neutral-60">{paymentMethodLabels[payment.method]}</td>
                    <td className="px-3 py-2 text-neutral-50" dir="ltr">
                      {payment.receiptNo || "—"}
                    </td>
                    <td className="px-3 py-2 text-neutral-60">{formatJalaliDateTime(payment.paidAt)}</td>
                    <td className="px-3 py-2 text-neutral-60">{payment.actorName || "سیستم"}</td>
                    <td className="px-3 py-2">
                      {payment.reversed ? (
                        <span className="rounded-full bg-error/10 px-2 py-0.5 text-[10px] text-error">برگشت‌خورده</span>
                      ) : (
                        <span className="rounded-full bg-success/10 px-2 py-0.5 text-[10px] text-success">معتبر</span>
                      )}
                      {payment.replacesId ? <p className="mt-1 text-[10px] text-neutral-40">اصلاح ردیف قبلی</p> : null}
                      {payment.note ? <p className="mt-1 text-[10px] text-neutral-40">{payment.note}</p> : null}
                    </td>
                    <td className="px-3 py-2">
                      {canCorrect && !payment.reversed && sale.status === "open" ? (
                        fixing === payment.id ? (
                          <div className="flex flex-col gap-1">
                            <input
                              value={fixAmount}
                              onChange={(event) => setFixAmount(event.target.value)}
                              placeholder="مبلغ درست"
                              inputMode="numeric"
                              dir="ltr"
                              className={cn(controlClass, "h-8 w-32 text-[10px]")}
                            />
                            <input
                              value={fixReason}
                              onChange={(event) => setFixReason(event.target.value)}
                              placeholder="دلیل اصلاح"
                              className={cn(controlClass, "h-8 w-40 text-[10px]")}
                            />
                            <button type="button" disabled={busy === "fix"} onClick={() => void fix(payment.id)} className="text-[10px] text-primary-50">
                              تأیید اصلاح
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setFixing(payment.id);
                              setFixAmount(String(payment.amount));
                              setFixReason("");
                            }}
                            className="inline-flex items-center gap-1 text-[10px] text-warning"
                          >
                            <Undo2 className="size-3" strokeWidth={2} aria-hidden="true" />
                            اصلاحیه
                          </button>
                        )
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {canCancel && sale.status === "open" ? (
        <Card className="p-4">
          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-neutral-90">
            <ShieldAlert className="size-4 text-warning" strokeWidth={1.9} aria-hidden="true" />
            لغو فروش
          </p>
          <p className="mb-2 text-[11px] text-neutral-50">فروشی که پرداخت دارد لغو نمی‌شود؛ اول پرداخت‌ها را اصلاح کنید.</p>

          {canceling ? (
            <div className="flex flex-wrap items-center gap-2">
              <input value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} placeholder="دلیل لغو" className={cn(controlClass, "h-9 w-64 text-[11px]")} />
              <button
                type="button"
                disabled={busy === "cancel"}
                onClick={async () => {
                  const done = await run("cancel", () => cancelSaleAction(sale.id, cancelReason), "فروش لغو شد.");
                  if (done) setCanceling(false);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-warning px-3 text-[11px] font-semibold text-white disabled:opacity-50"
              >
                {busy === "cancel" ? <Loader2 className="size-3.5 animate-spin" strokeWidth={2} aria-hidden="true" /> : null}
                تأیید لغو
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setCanceling(true)} className="text-[11px] text-warning">
              لغو این فروش
            </button>
          )}
        </Card>
      ) : null}
    </div>
  );
}
