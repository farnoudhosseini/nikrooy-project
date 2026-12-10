"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Loader2,
  Plus,
  Printer,
  Search,
  Trash2,
  Undo2,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { formatJalaliDate, formatToman } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import {
  deleteOrderAction,
  deliverAllItemsAction,
  loadOrdersAction,
  restoreOrderAction,
  setItemDeliveryAction,
  setOrderStatusAction,
  setPreorderAction,
} from "@/lib/maz/actions";
import type { OrderRow, OrdersResult, Settings } from "@/lib/maz/types";
import { controlClass } from "@/components/students/fields";
import { OrderForm } from "./order-form";
import { OrderReceipt } from "./receipt";

const summaryText: Record<OrderRow["deliverySummary"], string> = {
  none: "هیچ‌کدام تحویل نشده",
  partial: "تحویل جزئی",
  all: "همه تحویل شده",
  problem: "دارای مشکل در تحویل",
  empty: "بدون کتاب",
};

// farnoudhosseini */ Optional table columns. The choice stays on this computer.
type ColumnKey = "date" | "grade" | "summary" | "paid" | "preorder" | "warnings";

const columnLabels: Record<ColumnKey, string> = {
  date: "تاریخ",
  grade: "پایه / رشته",
  summary: "خلاصهٔ تحویل",
  paid: "پرداختی",
  preorder: "از قبل",
  warnings: "هشدار",
};

const COLUMN_STORAGE = "nk-orders-columns-v1";

const allColumns: Record<ColumnKey, boolean> = {
  date: true,
  grade: true,
  summary: true,
  paid: true,
  preorder: true,
  warnings: true,
};

// farnoudhosseini */ Orders list. Delivery is a property of each book, so the table shows one coloured chip
// per book and the chip itself changes that book only. The same rows also render as cards on a phone.
export function OrdersBoard({ initial, settings }: { initial: OrdersResult; settings: Settings }) {
  const [result, setResult] = useState(initial);
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    deliveryView: "" as "" | "open" | "partial" | "all" | "problem",
    deliveryStatus: "",
    bookId: "",
    grade: "",
    deleted: false,
    sort: "date" as "date" | "total" | "balance" | "name",
    dir: "desc" as "asc" | "desc",
    page: 1,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState<{ order: OrderRow | null } | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<OrderRow | null>(null);
  const [columns, setColumns] = useState<Record<ColumnKey, boolean>>(allColumns);
  const [columnsOpen, setColumnsOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(COLUMN_STORAGE);
      if (saved) setColumns({ ...allColumns, ...(JSON.parse(saved) as Partial<Record<ColumnKey, boolean>>) });
    } catch {
      // farnoudhosseini */ A broken saved value only means the default columns.
    }
  }, []);

  const toggleColumn = (key: ColumnKey) => {
    setColumns((current) => {
      const next = { ...current, [key]: !current[key] };
      window.localStorage.setItem(COLUMN_STORAGE, JSON.stringify(next));
      return next;
    });
  };

  const reload = useCallback(
    async (next?: Partial<typeof filters>) => {
      const merged = { ...filters, ...next };
      setFilters(merged);
      setLoading(true);
      const data = await loadOrdersAction({
        search: merged.search,
        status: merged.status,
        deliveryView: merged.deliveryView,
        deliveryStatus: merged.deliveryStatus,
        bookId: merged.bookId,
        grade: merged.grade,
        deleted: merged.deleted,
        sort: merged.sort,
        dir: merged.dir,
        page: merged.page,
      });
      setResult(data);
      setLoading(false);
    },
    [filters],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void reload({ search: filters.search, page: 1 });
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.search]);

  const statusTone = (status: string) => {
    if (status === settings.cancelStatus) return "bg-error/10 text-error";
    if (status === settings.orderStatuses.at(-2)) return "bg-success/10 text-success";
    return "bg-primary-10 text-primary-70";
  };

  const deliveryTone = (status: string) => {
    if (status === settings.deliveredStatus) return "bg-success/10 text-success border-success/20";
    if (status === settings.problemStatus) return "bg-error/10 text-error border-error/20";
    if (status === settings.deliveryStatuses[0]) return "bg-primary-4 text-primary-60 border-primary-20";
    return "bg-warning/10 text-warning border-warning/20";
  };

  const changeDelivery = async (order: OrderRow, itemId: string, status: string) => {
    setMenu(null);
    const response = await setItemDeliveryAction(order.id, itemId, status);
    if (!response.ok) {
      setError(response.error);
      return;
    }
    setNotice("وضعیت تحویل همان کتاب ثبت شد.");
    await reload({ page: filters.page });
  };

  const changeStatus = async (order: OrderRow, status: string) => {
    if (status === order.status) return;

    const delivered = order.items.filter((item) => item.deliveryStatus === settings.deliveredStatus);
    let returns: string[] = [];

    if (status === settings.cancelStatus && delivered.length) {
      const confirmed = window.confirm(
        `سفارش لغو می‌شود. کتاب‌های تحویل‌نشده به موجودی برمی‌گردند.\n${delivered.length} کتاب تحویل‌شده دارد؛ کتاب فیزیکی برگشت داده شده را تأیید می‌کنید؟`,
      );
      returns = confirmed ? delivered.map((item) => item.id) : [];
    }

    const response = await setOrderStatusAction(order.id, status, order.version, returns);
    if (!response.ok) {
      setError(response.error);
      await reload({ page: filters.page });
      return;
    }
    setNotice("وضعیت سفارش تغییر کرد.");
    await reload({ page: filters.page });
  };

  const deliverAll = async (order: OrderRow) => {
    const response = await deliverAllItemsAction(order.id, order.version);
    if (!response.ok) {
      setError(response.error);
      await reload({ page: filters.page });
      return;
    }
    setNotice(`همهٔ کتاب‌های این سفارش تحویل شد: ${toPersianDigits(String(response.data.changed))} کتاب.`);
    await reload({ page: filters.page });
  };

  const togglePreorder = async (order: OrderRow, value: boolean) => {
    const response = await setPreorderAction(order.id, value, order.version);
    if (!response.ok) {
      setError(response.error);
      await reload({ page: filters.page });
      return;
    }
    await reload({ page: filters.page });
  };

  const remove = async (order: OrderRow) => {
    if (!window.confirm("حذف سفارش: سفارش به سطل زباله می‌رود و موجودی برمی‌گردد. (می‌توانید بازگردانی کنید)")) return;

    const response = await deleteOrderAction(order.id);
    if (!response.ok) {
      setError(response.error);
      return;
    }
    setNotice("سفارش به سطل زباله رفت و موجودی برگشت.");
    await reload({ page: filters.page });
  };

  const restore = async (order: OrderRow) => {
    const response = await restoreOrderAction(order.id);
    if (!response.ok) {
      setError(response.error);
      return;
    }
    setNotice("سفارش بازگردانی شد.");
    await reload({ page: filters.page });
  };

  const cards = useMemo(
    () => [
      { label: "تعداد سفارش", value: toPersianDigits(String(result.summary.count)) },
      { label: "جمع فروش", value: formatToman(result.summary.sales) },
      { label: "جمع پرداختی", value: formatToman(result.summary.paid) },
      { label: "جمع مانده", value: formatToman(result.summary.balance) },
      { label: "سفارش از قبل", value: toPersianDigits(String(result.summary.preorder)) },
      { label: "لغوشده", value: toPersianDigits(String(result.summary.cancelled)) },
      { label: "نیازمند بررسی", value: toPersianDigits(String(result.summary.needsReview)) },
    ],
    [result.summary],
  );

  const itemsCell = (order: OrderRow) => (
    <div className="flex flex-col items-start gap-1">
      {order.items.map((item) => (
        <div key={item.id} className="relative">
          <button
            type="button"
            onClick={() => setMenu(menu === item.id ? null : item.id)}
            className={cn("rounded-full border px-2 py-0.5 text-[10px] font-medium", deliveryTone(item.deliveryStatus))}
            title="تغییر وضعیت تحویل همین کتاب"
          >
            {item.bookName} · {item.deliveryStatus}
          </button>

          {menu === item.id ? (
            <div className="absolute z-30 mt-1 w-40 rounded-lg border border-neutral-10 bg-white p-1 shadow-lg">
              {settings.deliveryStatuses.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => void changeDelivery(order, item.id, status)}
                  className="block w-full rounded px-2 py-1 text-right text-[10px] text-neutral-70 hover:bg-primary-4"
                >
                  {status}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ))}
      {order.items.length === 0 ? <span className="text-neutral-40">بدون کتاب</span> : null}
    </div>
  );

  const statusSelect = (order: OrderRow) => (
    <select
      value={order.status}
      onChange={(event) => void changeStatus(order, event.target.value)}
      className={cn("rounded-full border-0 px-2 py-1 text-[10px] font-medium", statusTone(order.status))}
    >
      {result.options.statuses.map((status) => (
        <option key={status} value={status}>
          {status}
        </option>
      ))}
    </select>
  );

  const rowActions = (order: OrderRow, compact = false) => (
    <div className={cn("flex flex-wrap gap-1", compact && "justify-end")}>
      <button
        type="button"
        onClick={() => setReceipt(order)}
        className="inline-flex items-center gap-1 rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60 hover:border-primary-30 hover:text-primary-50"
      >
        <Printer className="size-3" strokeWidth={1.9} aria-hidden="true" />
        رسید
      </button>

      {!filters.deleted && order.items.some((item) => item.deliveryStatus !== settings.deliveredStatus) ? (
        <button
          type="button"
          onClick={() => void deliverAll(order)}
          className="inline-flex items-center gap-1 rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60 hover:border-success hover:text-success"
        >
          <CheckCheck className="size-3" strokeWidth={1.9} aria-hidden="true" />
          تحویل همه
        </button>
      ) : null}

      {filters.deleted ? (
        <button
          type="button"
          onClick={() => void restore(order)}
          className="inline-flex items-center gap-1 rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60 hover:border-success hover:text-success"
        >
          <Undo2 className="size-3" strokeWidth={1.9} aria-hidden="true" />
          بازگردانی
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void remove(order)}
          className="inline-flex items-center gap-1 rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60 hover:border-error hover:text-error"
        >
          <Trash2 className="size-3" strokeWidth={1.9} aria-hidden="true" />
          حذف
        </button>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
        {cards.map((card) => (
          <Card key={card.label} className="px-3 py-2">
            <p className="text-[10px] text-neutral-50">{card.label}</p>
            <p className="mt-1 text-sm font-semibold text-neutral-90">{card.value}</p>
          </Card>
        ))}
      </div>

      <Card className="flex flex-col gap-2 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative flex min-w-52 flex-1 items-center">
            <Search className="pointer-events-none absolute start-3 size-4 text-neutral-30" strokeWidth={1.8} aria-hidden="true" />
            <input
              value={filters.search}
              onChange={(event) => setFilters((previous) => ({ ...previous, search: event.target.value }))}
              placeholder="جست‌وجو: نام، کتاب، شماره، شهر…"
              className={cn(controlClass, "ps-9")}
            />
          </label>

          <select value={filters.status} onChange={(event) => void reload({ status: event.target.value, page: 1 })} className={cn(controlClass, "w-36")}>
            <option value="">همهٔ وضعیت‌ها</option>
            {result.options.statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <select
            value={filters.deliveryView}
            onChange={(event) => void reload({ deliveryView: event.target.value as typeof filters.deliveryView, page: 1 })}
            className={cn(controlClass, "w-40")}
          >
            <option value="">همهٔ تحویل‌ها</option>
            <option value="open">دارای کتاب تحویل‌نشده</option>
            <option value="partial">تحویل جزئی</option>
            <option value="all">کاملاً تحویل‌شده</option>
            <option value="problem">دارای مشکل در تحویل</option>
          </select>

          <select value={filters.bookId} onChange={(event) => void reload({ bookId: event.target.value, page: 1 })} className={cn(controlClass, "w-40")}>
            <option value="">همهٔ کتاب‌ها</option>
            {result.options.books.map((book) => (
              <option key={book.id} value={book.id}>
                {book.name}
              </option>
            ))}
          </select>

          <select
            value={`${filters.sort}:${filters.dir}`}
            onChange={(event) => {
              const [sort, dir] = event.target.value.split(":");
              void reload({ sort: (sort ?? "date") as typeof filters.sort, dir: (dir ?? "desc") as typeof filters.dir, page: 1 });
            }}
            className={cn(controlClass, "w-44")}
          >
            <option value="date:desc">تاریخ، تازه‌ترین</option>
            <option value="date:asc">تاریخ، قدیمی‌ترین</option>
            <option value="total:desc">جمع، بیشترین</option>
            <option value="total:asc">جمع، کمترین</option>
            <option value="balance:desc">مانده، بیشترین</option>
            <option value="name:asc">نام، الفبا</option>
          </select>

          <div className="relative">
            <button
              type="button"
              onClick={() => setColumnsOpen((open) => !open)}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-neutral-10 px-3 text-[11px] font-medium text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
            >
              <Columns3 className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
              ستون‌ها
            </button>

            {columnsOpen ? (
              <div className="absolute end-0 z-30 mt-1 w-48 rounded-lg border border-neutral-10 bg-white p-2 shadow-lg">
                {(Object.keys(columnLabels) as ColumnKey[]).map((key) => (
                  <label key={key} className="flex items-center gap-2 px-1 py-1 text-[11px] text-neutral-70">
                    <input type="checkbox" checked={columns[key]} onChange={() => toggleColumn(key)} className="size-3.5 accent-primary-50" />
                    {columnLabels[key]}
                  </label>
                ))}
              </div>
            ) : null}
          </div>

          <label className="flex items-center gap-1.5 text-[11px] text-neutral-60">
            <input
              type="checkbox"
              checked={filters.deleted}
              onChange={(event) => void reload({ deleted: event.target.checked, page: 1 })}
              className="size-4 accent-primary-50"
            />
            سطل زباله
          </label>

          <button
            type="button"
            onClick={() => setForm({ order: null })}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white transition hover:bg-primary-60"
          >
            <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
            سفارش جدید
          </button>
        </div>

        {error ? <p className="text-[11px] font-medium text-error">{error}</p> : null}
        {notice ? <p className="text-[11px] font-medium text-success">{notice}</p> : null}
      </Card>

      <Card className="p-0">
        {loading ? (
          <div className="flex min-h-24 items-center justify-center gap-2 text-xs text-neutral-50">
            <Loader2 className="size-4 animate-spin" strokeWidth={1.8} aria-hidden="true" />
            در حال بارگذاری…
          </div>
        ) : result.rows.length === 0 ? (
          <div className="flex min-h-40 items-center justify-center p-6 text-center text-xs text-neutral-50">
            موردی پیدا نشد. فیلترها را بررسی کنید یا «سفارش جدید» را بزنید.
          </div>
        ) : (
          <>
            {/* farnoudhosseini: phone layout, each order becomes a card. */}
            <div className="flex flex-col md:hidden">
              {result.rows.map((order) => (
                <div key={order.id} className="border-b border-neutral-10 p-3 last:border-b-0">
                  <div className="flex items-start justify-between gap-2">
                    <button type="button" onClick={() => setForm({ order })} className="text-right">
                      <span className="block text-[12px] font-semibold text-neutral-90">{order.customerName || "بدون نام"}</span>
                      <span className="mt-0.5 block text-[10px] text-neutral-40" dir="ltr">
                        {order.phone || "—"}
                      </span>
                    </button>
                    {statusSelect(order)}
                  </div>

                  <p className="mt-2 text-[10px] text-neutral-50">
                    {order.imported ? "—" : formatJalaliDate(order.createdAt)} — {summaryText[order.deliverySummary]}
                  </p>

                  <div className="mt-2">{itemsCell(order)}</div>

                  <div className="mt-2 grid grid-cols-3 gap-2 text-[10px]">
                    <span className="rounded-lg bg-neutral-4 px-2 py-1">جمع: {formatToman(order.total)}</span>
                    <span className="rounded-lg bg-neutral-4 px-2 py-1">پرداختی: {formatToman(order.paid)}</span>
                    <span className={cn("rounded-lg px-2 py-1", order.balance && order.balance > 0 ? "bg-error/10 text-error" : "bg-neutral-4")}>
                      مانده: {order.balance === null || order.status === settings.cancelStatus ? "—" : formatToman(order.balance)}
                    </span>
                  </div>

                  <div className="mt-2">{rowActions(order, true)}</div>
                </div>
              ))}
            </div>

            {/* farnoudhosseini: wide layout from a tablet up. */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[900px] text-right text-[11px]">
                <thead className="bg-neutral-4 text-neutral-60">
                  <tr>
                    {columns.date ? <th className="px-2 py-2 font-medium">تاریخ</th> : null}
                    <th className="px-2 py-2 font-medium">نام</th>
                    {columns.grade ? <th className="px-2 py-2 font-medium">پایه / رشته</th> : null}
                    <th className="px-2 py-2 font-medium">کتاب‌ها و وضعیت تحویل</th>
                    {columns.summary ? <th className="px-2 py-2 font-medium">خلاصهٔ تحویل</th> : null}
                    <th className="px-2 py-2 font-medium">جمع</th>
                    {columns.paid ? <th className="px-2 py-2 font-medium">پرداختی</th> : null}
                    <th className="px-2 py-2 font-medium">مانده</th>
                    {columns.preorder ? <th className="px-2 py-2 font-medium">از قبل</th> : null}
                    <th className="px-2 py-2 font-medium">وضعیت</th>
                    {columns.warnings ? <th className="px-2 py-2 font-medium">هشدار</th> : null}
                    <th className="px-2 py-2 font-medium">عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((order) => (
                    <tr key={order.id} className="border-t border-neutral-10 align-top">
                      {columns.date ? <td className="px-2 py-2 text-neutral-60">{order.imported ? "—" : formatJalaliDate(order.createdAt)}</td> : null}
                      <td className="px-2 py-2">
                        <button type="button" onClick={() => setForm({ order })} className="text-right font-medium text-neutral-90 hover:text-primary-50">
                          {order.customerName || "بدون نام"}
                        </button>
                        <p className="text-[10px] text-neutral-40" dir="ltr">
                          {order.phone || "—"}
                        </p>
                      </td>
                      {columns.grade ? (
                        <td className="px-2 py-2 text-neutral-60">
                          {order.grade || "—"}
                          {order.field ? ` / ${order.field}` : ""}
                        </td>
                      ) : null}
                      <td className="px-2 py-2">{itemsCell(order)}</td>
                      {columns.summary ? (
                        <td className="px-2 py-2 text-neutral-60">
                          {summaryText[order.deliverySummary]}
                          {order.deliverySummary === "partial"
                            ? ` (${toPersianDigits(String(order.deliveredCount))} از ${toPersianDigits(String(order.itemCount))})`
                            : ""}
                        </td>
                      ) : null}
                      <td className="px-2 py-2">{formatToman(order.total)}</td>
                      {columns.paid ? (
                        <td className="px-2 py-2">
                          {order.paidRaw && order.paid === null ? <span className="text-warning">{order.paidRaw}</span> : formatToman(order.paid)}
                        </td>
                      ) : null}
                      <td className={cn("px-2 py-2", order.balance && order.balance > 0 ? "text-error" : order.balance === 0 ? "text-success" : "")}>
                        {order.status === settings.cancelStatus ? "—" : order.balance === null ? "—" : formatToman(order.balance)}
                      </td>
                      {columns.preorder ? (
                        <td className="px-2 py-2">
                          <input
                            type="checkbox"
                            checked={order.preorder}
                            onChange={(event) => void togglePreorder(order, event.target.checked)}
                            className="size-4 accent-primary-50"
                          />
                        </td>
                      ) : null}
                      <td className="px-2 py-2">{statusSelect(order)}</td>
                      {columns.warnings ? <td className="max-w-40 px-2 py-2 text-[10px] text-warning">{order.warnings.join("، ")}</td> : null}
                      <td className="px-2 py-2">{rowActions(order)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      <div className="flex items-center justify-between text-[11px] text-neutral-50">
        <span>
          صفحه {toPersianDigits(String(result.page))} از {toPersianDigits(String(result.pages))} — {toPersianDigits(String(result.total))} سفارش
        </span>
        <div className="flex gap-1">
          <button
            type="button"
            disabled={result.page <= 1}
            onClick={() => void reload({ page: result.page - 1 })}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-10 px-2 disabled:opacity-40"
          >
            <ChevronRight className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
            قبلی
          </button>
          <button
            type="button"
            disabled={result.page >= result.pages}
            onClick={() => void reload({ page: result.page + 1 })}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-10 px-2 disabled:opacity-40"
          >
            بعدی
            <ChevronLeft className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
          </button>
        </div>
      </div>

      {form ? (
        <OrderForm
          order={form.order}
          settings={settings}
          books={result.options.books}
          onClose={() => setForm(null)}
          onSaved={async () => {
            setForm(null);
            setNotice("سفارش ذخیره شد.");
            await reload({ page: filters.page });
          }}
          onError={setError}
        />
      ) : null}

      {receipt ? <OrderReceipt order={receipt} onClose={() => setReceipt(null)} /> : null}
    </div>
  );
}
