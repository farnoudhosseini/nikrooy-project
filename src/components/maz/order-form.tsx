"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { formatToman, groupedDigits } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import { loadBooksAction, saveOrderAction } from "@/lib/maz/actions";
import type { BookRow, OrderRow, Settings } from "@/lib/maz/types";
import { controlClass } from "@/components/students/fields";

type Row = { key: string; bookId: string; price: string; deliveryStatus: string };

const rowKey = () => Math.random().toString(36).slice(2, 9);

// farnoudhosseini */ Order form. Every book row has its own delivery status, so a half-delivered order is normal.
export function OrderForm({
  order,
  settings,
  books: initialBooks,
  onClose,
  onSaved,
  onError,
}: {
  order: OrderRow | null;
  settings: Settings;
  books: { id: string; name: string }[];
  onClose: () => void;
  onSaved: () => void;
  onError: (message: string) => void;
}) {
  const [books, setBooks] = useState<BookRow[]>([]);
  const [name, setName] = useState(order?.customerName ?? "");
  const [grade, setGrade] = useState(order?.grade ?? "");
  const [field, setField] = useState(order?.field ?? "");
  const [city, setCity] = useState(order?.city ?? "");
  const [phone, setPhone] = useState(order?.phone ?? "");
  const [status, setStatus] = useState(order?.status ?? settings.orderStatuses[0] ?? "ثبت‌شده");
  const [paid, setPaid] = useState(order?.paidRaw ?? (order?.paid !== null && order?.paid !== undefined ? String(order.paid) : ""));
  const [preorder, setPreorder] = useState(order?.preorder ?? false);
  const [rows, setRows] = useState<Row[]>(
    order
      ? order.items.map((item) => ({
          key: rowKey(),
          bookId: item.bookId ?? "",
          price: item.salePrice !== null ? String(item.salePrice) : item.salePriceRaw,
          deliveryStatus: item.deliveryStatus,
        }))
      : [{ key: rowKey(), bookId: "", price: "", deliveryStatus: (settings.deliveryStatuses[0] ?? "") }],
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void loadBooksAction({ includeInactive: Boolean(order) }).then(setBooks);
  }, [order]);

  const stockOf = (bookId: string) => books.find((book) => book.id === bookId)?.stock ?? 0;

  const totals = useMemo(() => {
    const total = rows.reduce((sum, row) => sum + (Number(row.price.replace(/[^\d]/g, "")) || 0), 0);
    const paidValue = paid.trim() ? Number(paid.replace(/[^\d]/g, "")) || 0 : null;
    return { total, balance: paidValue === null ? null : total - paidValue };
  }, [rows, paid]);

  const updateRow = (key: string, patch: Partial<Row>) => {
    setRows((previous) => previous.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  };

  const submit = async () => {
    setSaving(true);
    const result = await saveOrderAction(
      {
        customerName: name,
        grade,
        field,
        city,
        phone,
        status,
        paid,
        preorder,
        items: rows.map((row) => ({
          bookId: row.bookId,
          bookName: books.find((book) => book.id === row.bookId)?.name ?? "",
          salePrice: row.price,
          deliveryStatus: row.deliveryStatus,
        })),
      },
      order?.id,
      order?.version,
    );
    setSaving(false);

    if (!result.ok) {
      onError(result.error);
      return;
    }

    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-neutral-90/40 p-3" role="dialog" aria-modal="true">
      <Card className="my-4 w-full max-w-3xl p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-neutral-90">{order ? "ویرایش سفارش" : "سفارش جدید"}</p>
          {order?.imported ? (
            <p className="text-[10px] text-warning">این سفارش از اکسل وارد شده؛ تغییر آن روی موجودی اثری ندارد.</p>
          ) : null}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">نام و نام خانوادگی</span>
            <input value={name} onChange={(event) => setName(event.target.value)} className={controlClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">شماره تماس</span>
            <input value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" className={controlClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">پایه</span>
            <input value={grade} onChange={(event) => setGrade(event.target.value)} className={controlClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">رشته</span>
            <input value={field} onChange={(event) => setField(event.target.value)} className={controlClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">شهر</span>
            <input value={city} onChange={(event) => setCity(event.target.value)} className={controlClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">وضعیت سفارش</span>
            <select value={status} onChange={(event) => setStatus(event.target.value)} className={controlClass}>
              {settings.orderStatuses.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">مبلغ پرداختی (تومان)</span>
            <div className="flex gap-1">
              <input value={paid} onChange={(event) => setPaid(event.target.value)} inputMode="numeric" className={controlClass} />
              <button
                type="button"
                onClick={() => setPaid(String(totals.total))}
                className="h-10 shrink-0 rounded-lg border border-neutral-10 px-2 text-[10px] text-neutral-60 hover:border-primary-30 hover:text-primary-50"
              >
                تسویه کامل
              </button>
            </div>
          </label>
          <label className="flex items-end gap-2 pb-1 text-[11px] text-neutral-60">
            <input type="checkbox" checked={preorder} onChange={(event) => setPreorder(event.target.checked)} className="size-4 accent-primary-50" />
            سفارش از قبل
          </label>
        </div>

        <div className="mt-4">
          <p className="mb-2 text-[11px] font-medium text-neutral-70">کتاب‌ها — وضعیت تحویل هر کتاب جداگانه است</p>

          <div className="flex flex-col gap-2">
            {rows.map((row, index) => {
              const used = rows.filter((item) => item.bookId && item.bookId === row.bookId).length;

              return (
                <div key={row.key} className="grid gap-2 rounded-xl border border-neutral-10 p-2 sm:grid-cols-[2fr_1fr_1.2fr_auto]">
                  <label className="flex flex-col gap-1">
                    <span className="text-[10px] text-neutral-50">کتاب {toPersianDigits(String(index + 1))}</span>
                    <select
                      value={row.bookId}
                      onChange={(event) => updateRow(row.key, { bookId: event.target.value })}
                      className={controlClass}
                    >
                      <option value="">انتخاب کتاب…</option>
                      {(books.length ? books : (initialBooks as BookRow[])).map((book) => (
                        <option key={book.id} value={book.id}>
                          {book.name}
                          {"stock" in book ? ` (موجودی ${toPersianDigits(String(book.stock))})` : ""}
                        </option>
                      ))}
                    </select>
                    {row.bookId && used > 1 ? <span className="text-[10px] text-error">این کتاب در سفارش تکرار شده است.</span> : null}
                    {row.bookId && stockOf(row.bookId) <= 0 && !order?.imported ? (
                      <span className="text-[10px] text-warning">موجودی این کتاب تمام شده است؛ سفارش ثبت می‌شود و موجودی منفی خواهد شد.</span>
                    ) : null}
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[10px] text-neutral-50">قیمت فروش (تومان)</span>
                    <input
                      value={groupedDigits(row.price)}
                      onChange={(event) => updateRow(row.key, { price: event.target.value.replace(/[^\d۰-۹٠-٩]/g, "") })}
                      inputMode="numeric"
                      className={controlClass}
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[10px] text-neutral-50">وضعیت تحویل همین کتاب</span>
                    <select
                      value={row.deliveryStatus}
                      onChange={(event) => updateRow(row.key, { deliveryStatus: event.target.value })}
                      className={controlClass}
                    >
                      {settings.deliveryStatuses.map((item) => (
                        <option key={item} value={item}>{item}</option>
                      ))}
                    </select>
                  </label>

                  <div className="flex items-end pb-0.5">
                    <button
                      type="button"
                      onClick={() => setRows((previous) => (previous.length === 1 ? previous : previous.filter((item) => item.key !== row.key)))}
                      className="inline-flex h-10 items-center gap-1 rounded-lg border border-neutral-10 px-2 text-[10px] text-neutral-60 hover:border-error hover:text-error"
                    >
                      <Trash2 className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
                      حذف
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setRows((previous) => [...previous, { key: rowKey(), bookId: "", price: "", deliveryStatus: (settings.deliveryStatuses[0] ?? "") }])}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60 hover:border-primary-30 hover:text-primary-50"
            >
              <Plus className="size-3.5" strokeWidth={2} aria-hidden="true" />
              افزودن کتاب
            </button>

            <button
              type="button"
              onClick={() => setRows((previous) => previous.map((row) => ({ ...row, deliveryStatus: settings.deliveredStatus })))}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-success/40 px-3 text-[11px] text-success"
            >
              همهٔ کتاب‌های این سفارش تحویل شد
            </button>
          </div>
        </div>

        <div className={cn("mt-3 rounded-xl bg-primary-4 px-3 py-2 text-[11px] text-primary-80")}>
          جمع قیمت: {formatToman(totals.total)} تومان | مانده: {totals.balance === null ? "—" : `${formatToman(totals.balance)} تومان`}
        </div>

        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className="h-9 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60">
            بستن
          </button>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={saving}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white disabled:opacity-50"
          >
            {saving ? <Loader2 className="size-3.5 animate-spin" strokeWidth={2} aria-hidden="true" /> : null}
            {saving ? "در حال ذخیره…" : "ذخیره"}
          </button>
        </div>
      </Card>
    </div>
  );
}
