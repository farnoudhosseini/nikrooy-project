"use client";

import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";
import { formatJalaliDate, formatToman } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import type { OrderRow } from "@/lib/maz/types";

// farnoudhosseini */ Print receipt of one order. It lives in a portal, so the rest of the page stays out of the
// printed sheet; the print rules are in globals.css under the class receipt-layer.
export function OrderReceipt({ order, onClose }: { order: OrderRow; onClose: () => void }) {
  if (typeof document === "undefined") return null;

  const unpaid = order.balance === null ? null : order.balance;

  return createPortal(
    <div className="receipt-layer fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-neutral-90/50 p-3 print:bg-white print:p-0">
      <div className="w-full max-w-md rounded-xl bg-white p-5 text-neutral-90 shadow-xl print:max-w-none print:rounded-none print:shadow-none">
        <div className="receipt-toolbar mb-4 flex items-center justify-between print:hidden">
          <p className="text-sm font-semibold">رسید سفارش</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary-50 px-3 text-[11px] font-semibold text-white"
            >
              <Printer className="size-3.5" strokeWidth={2} aria-hidden="true" />
              چاپ
            </button>
            <button type="button" onClick={onClose} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60">
              <X className="size-3.5" strokeWidth={2} aria-hidden="true" />
              بستن
            </button>
          </div>
        </div>

        <div className="border-b border-dashed border-neutral-20 pb-3 text-center">
          <p className="text-base font-bold">کتاب‌داری</p>
          <p className="mt-1 text-[11px] text-neutral-50">رسید سفارش</p>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-y-1 text-[11px]">
          <span className="text-neutral-50">تاریخ</span>
          <span className="text-left">{formatJalaliDate(order.createdAt)}</span>
          <span className="text-neutral-50">شمارهٔ سفارش</span>
          <span className="text-left" dir="ltr">
            {order.id.slice(-8)}
          </span>
          <span className="text-neutral-50">مشتری</span>
          <span className="text-left">{order.customerName || "بدون نام"}</span>
          <span className="text-neutral-50">همراه</span>
          <span className="text-left" dir="ltr">
            {order.phone ? toPersianDigits(order.phone) : "—"}
          </span>
          <span className="text-neutral-50">پایه و رشته</span>
          <span className="text-left">{[order.grade, order.field].filter(Boolean).join(" / ") || "—"}</span>
          <span className="text-neutral-50">وضعیت</span>
          <span className="text-left">{order.status}</span>
        </div>

        <table className="mt-3 w-full text-right text-[11px]">
          <thead className="border-y border-neutral-20 text-neutral-50">
            <tr>
              <th className="py-1.5 font-medium">کتاب</th>
              <th className="py-1.5 font-medium">قیمت</th>
              <th className="py-1.5 font-medium">تحویل</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id} className="border-b border-dashed border-neutral-10">
                <td className="py-1.5">{item.bookName}</td>
                <td className="py-1.5">{formatToman(item.salePrice)}</td>
                <td className="py-1.5 text-neutral-60">{item.deliveryStatus}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-3 flex flex-col gap-1 text-[11px]">
          <div className="flex justify-between">
            <span className="text-neutral-50">جمع</span>
            <span className="font-semibold">{formatToman(order.total)} تومان</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-50">پرداختی</span>
            <span>{formatToman(order.paid)} تومان</span>
          </div>
          <div className="flex justify-between border-t border-neutral-20 pt-1">
            <span className="text-neutral-50">مانده</span>
            <span className="font-semibold">{unpaid === null ? "—" : `${formatToman(unpaid)} تومان`}</span>
          </div>
        </div>

        <p className="mt-4 text-center text-[10px] text-neutral-40">این رسید از پایگاه‌دادهٔ کتاب‌داری صادر شده است.</p>
      </div>
    </div>,
    document.body,
  );
}
