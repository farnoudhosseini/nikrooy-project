"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { BookOpen, Loader2, Plus, RefreshCw, ScrollText, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { formatToman } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import { addStockAction, bookMovesAction, loadBooksAction, saveBookAction } from "@/lib/maz/actions";
import type { BookRow, StockMove, StockMoveKind } from "@/lib/maz/types";
import { controlClass } from "@/components/students/fields";

const statusLabel: Record<BookRow["status"], string> = {
  available: "موجود",
  low: "کم‌موجودی",
  out: "تمام شده",
};

const statusTone: Record<BookRow["status"], string> = {
  available: "bg-success/10 text-success",
  low: "bg-warning/10 text-warning",
  out: "bg-error/10 text-error",
};

const kindLabel: Record<StockMoveKind, string> = {
  initial: "موجودی اولیه",
  in: "ورود کالا",
  adjust: "اصلاح دستی",
  sale: "فروش",
  return: "برگشت",
};

// farnoudhosseini */ Books and the stock ledger. Stock is never typed as a number: every change is a ledger row.
export function BooksBoard({ initial, threshold }: { initial: BookRow[]; threshold: number }) {
  const [books, setBooks] = useState(initial);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [includeInactive, setIncludeInactive] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();
  const [refreshing, setRefreshing] = useState(false);

  const [editing, setEditing] = useState<BookRow | "new" | null>(null);
  const [stockFor, setStockFor] = useState<BookRow | null>(null);
  const [ledgerFor, setLedgerFor] = useState<BookRow | null>(null);

  const reload = useCallback(
    async (next?: { search?: string; status?: string; includeInactive?: boolean }) => {
      setRefreshing(true);
      const rows = await loadBooksAction({
        search: next?.search ?? search,
        status: next?.status ?? status,
        includeInactive: next?.includeInactive ?? includeInactive,
      });
      setBooks(rows);
      setRefreshing(false);
    },
    [search, status, includeInactive],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void reload({ search });
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const afterWrite = async (message: string) => {
    setNotice(message);
    setError("");
    await reload();
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative flex min-w-56 flex-1 items-center">
            <Search className="pointer-events-none absolute start-3 size-4 text-neutral-30" strokeWidth={1.8} aria-hidden="true" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="جست‌وجوی نام کتاب…"
              className={cn(controlClass, "ps-9")}
            />
          </label>

          <select value={status} onChange={(event) => { setStatus(event.target.value); void reload({ status: event.target.value }); }} className={cn(controlClass, "w-36")}>
            <option value="">همهٔ وضعیت‌ها</option>
            <option value="available">موجود</option>
            <option value="low">کم‌موجودی</option>
            <option value="out">تمام شده</option>
          </select>

          <label className="flex items-center gap-1.5 text-[11px] text-neutral-60">
            <input
              type="checkbox"
              checked={includeInactive}
              onChange={(event) => { setIncludeInactive(event.target.checked); void reload({ includeInactive: event.target.checked }); }}
              className="size-4 accent-primary-50"
            />
            نمایش کتاب‌های غیرفعال
          </label>

          <button
            type="button"
            onClick={() => void reload()}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-neutral-10 px-3 text-[11px] font-medium text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
          >
            {refreshing ? <Loader2 className="size-3.5 animate-spin" strokeWidth={1.9} aria-hidden="true" /> : <RefreshCw className="size-3.5" strokeWidth={1.9} aria-hidden="true" />}
            تازه‌سازی
          </button>

          <button
            type="button"
            onClick={() => setEditing("new")}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white transition hover:bg-primary-60"
          >
            <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
            کتاب جدید
          </button>
        </div>

        {error ? <p className="text-[11px] font-medium text-error">{error}</p> : null}
        {notice ? <p className="text-[11px] font-medium text-success">{notice}</p> : null}
      </Card>

      <Card className="overflow-x-auto p-0">
        {books.length === 0 ? (
          <div className="flex min-h-40 flex-col items-center justify-center gap-2 p-6 text-center">
            <BookOpen className="size-6 text-neutral-30" strokeWidth={1.6} aria-hidden="true" />
            <p className="text-xs text-neutral-50">کتابی پیدا نشد. فیلترها را بررسی کنید یا «کتاب جدید» را بزنید.</p>
          </div>
        ) : (
          <table className="w-full min-w-[720px] text-right text-[11px]">
            <thead className="bg-neutral-4 text-neutral-60">
              <tr>
                <th className="px-3 py-2 font-medium">نام کتاب</th>
                <th className="px-3 py-2 font-medium">موجودی</th>
                <th className="px-3 py-2 font-medium">فروخته‌شده</th>
                <th className="px-3 py-2 font-medium">قیمت خرید</th>
                <th className="px-3 py-2 font-medium">وضعیت</th>
                <th className="px-3 py-2 font-medium">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {books.map((book) => (
                <tr key={book.id} className={cn("border-t border-neutral-10", !book.active && "text-neutral-40")}>
                  <td className="px-3 py-2">
                    <span className="font-medium text-neutral-90">{book.name}</span>
                    {!book.active ? <span className="ms-2 rounded-full bg-neutral-10 px-2 py-0.5 text-[10px] text-neutral-50">غیرفعال</span> : null}
                  </td>
                  <td className="px-3 py-2">{toPersianDigits(String(book.stock))}</td>
                  <td className="px-3 py-2">{toPersianDigits(String(book.sold))}</td>
                  <td className="px-3 py-2">{formatToman(book.purchasePrice)}</td>
                  <td className="px-3 py-2">
                    <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", statusTone[book.status])}>
                      {statusLabel[book.status]}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      <button type="button" onClick={() => setStockFor(book)} className="rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50">
                        ورود / اصلاح موجودی
                      </button>
                      <button type="button" onClick={() => setEditing(book)} className="rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50">
                        ویرایش
                      </button>
                      <button type="button" onClick={() => setLedgerFor(book)} className="inline-flex items-center gap-1 rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50">
                        <ScrollText className="size-3" strokeWidth={1.9} aria-hidden="true" />
                        سوابق
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <p className="text-[10px] text-neutral-40">آستانهٔ کم‌موجودی: {toPersianDigits(String(threshold))} عدد — از تنظیمات قابل تغییر است.</p>

      {editing ? (
        <BookDialog
          book={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={async (message) => {
            setEditing(null);
            await afterWrite(message);
          }}
          onError={setError}
          pending={pending}
          startTransition={startTransition}
        />
      ) : null}

      {stockFor ? (
        <StockDialog
          book={stockFor}
          onClose={() => setStockFor(null)}
          onSaved={async (message) => {
            setStockFor(null);
            await afterWrite(message);
          }}
          onError={setError}
        />
      ) : null}

      {ledgerFor ? <LedgerDialog book={ledgerFor} onClose={() => setLedgerFor(null)} /> : null}
    </div>
  );
}

function BookDialog({
  book,
  onClose,
  onSaved,
  onError,
}: {
  book: BookRow | null;
  onClose: () => void;
  onSaved: (message: string) => void;
  onError: (message: string) => void;
  pending: boolean;
  startTransition: (callback: () => void) => void;
}) {
  const [name, setName] = useState(book?.name ?? "");
  const [price, setPrice] = useState(book?.purchasePrice !== null && book?.purchasePrice !== undefined ? String(book.purchasePrice) : "");
  const [active, setActive] = useState(book?.active ?? true);
  const [initialStock, setInitialStock] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    const result = await saveBookAction({ id: book?.id, name, purchasePrice: price, active, initialStock });
    setSaving(false);

    if (!result.ok) {
      onError(result.error);
      return;
    }

    onSaved(book ? "کتاب ویرایش شد." : "کتاب ثبت شد.");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-90/40 p-3" role="dialog" aria-modal="true">
      <Card className="w-full max-w-md p-4">
        <p className="mb-3 text-sm font-semibold text-neutral-90">{book ? "ویرایش کتاب" : "کتاب جدید"}</p>

        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">نام کتاب</span>
            <input value={name} onChange={(event) => setName(event.target.value)} className={controlClass} />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">قیمت خرید (تومان)</span>
            <input value={price} onChange={(event) => setPrice(event.target.value)} inputMode="numeric" className={controlClass} />
          </label>

          {!book ? (
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-neutral-60">موجودی اولیه (اختیاری، فقط یک بار)</span>
              <input value={initialStock} onChange={(event) => setInitialStock(event.target.value)} inputMode="numeric" className={controlClass} />
            </label>
          ) : null}

          <label className="flex items-center gap-2 text-[11px] text-neutral-60">
            <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} className="size-4 accent-primary-50" />
            کتاب فعال است
          </label>
        </div>

        <div className="mt-4 flex justify-end gap-2">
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
            ذخیره
          </button>
        </div>
      </Card>
    </div>
  );
}

function StockDialog({
  book,
  onClose,
  onSaved,
  onError,
}: {
  book: BookRow;
  onClose: () => void;
  onSaved: (message: string) => void;
  onError: (message: string) => void;
}) {
  const [kind, setKind] = useState<StockMoveKind>("in");
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState("");
  const [price, setPrice] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    const result = await addStockAction({ bookId: book.id, kind, qty, reason, newPurchasePrice: price });
    setSaving(false);

    if (!result.ok) {
      onError(result.error);
      return;
    }

    onSaved("موجودی ثبت شد.");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-90/40 p-3" role="dialog" aria-modal="true">
      <Card className="w-full max-w-md p-4">
        <p className="mb-1 text-sm font-semibold text-neutral-90">{book.name}</p>
        <p className="mb-3 text-[11px] text-neutral-50">موجودی فعلی: {toPersianDigits(String(book.stock))}</p>

        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">نوع عملیات</span>
            <select value={kind} onChange={(event) => setKind(event.target.value as StockMoveKind)} className={controlClass}>
              <option value="in">ورود کالا</option>
              <option value="initial">شمارش اولیه</option>
              <option value="adjust">اصلاح دستی</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">{kind === "adjust" ? "مقدار (مثبت یا منفی)" : "تعداد"}</span>
            <input value={qty} onChange={(event) => setQty(event.target.value)} inputMode="numeric" className={controlClass} />
          </label>

          {kind === "in" ? (
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-neutral-60">قیمت خرید جدید (اختیاری)</span>
              <input value={price} onChange={(event) => setPrice(event.target.value)} inputMode="numeric" className={controlClass} />
            </label>
          ) : null}

          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">{kind === "adjust" ? "دلیل (الزامی)" : "توضیح (اختیاری)"}</span>
            <input value={reason} onChange={(event) => setReason(event.target.value)} className={controlClass} />
          </label>
        </div>

        <div className="mt-4 flex justify-end gap-2">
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
            ثبت
          </button>
        </div>
      </Card>
    </div>
  );
}

function LedgerDialog({ book, onClose }: { book: BookRow; onClose: () => void }) {
  const [moves, setMoves] = useState<StockMove[] | null>(null);

  useEffect(() => {
    void bookMovesAction(book.id).then(setMoves);
  }, [book.id]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-90/40 p-3" role="dialog" aria-modal="true">
      <Card className="max-h-[80vh] w-full max-w-lg overflow-y-auto p-4">
        <p className="mb-1 text-sm font-semibold text-neutral-90">گردش موجودی — {book.name}</p>
        <p className="mb-3 text-[11px] text-neutral-50">۱۰۰ رکورد آخر</p>

        {moves === null ? (
          <p className="text-xs text-neutral-50">در حال بارگذاری…</p>
        ) : moves.length === 0 ? (
          <p className="text-xs text-neutral-50">هنوز گردشی برای این کتاب ثبت نشده است.</p>
        ) : (
          <table className="w-full text-right text-[11px]">
            <thead className="text-neutral-50">
              <tr>
                <th className="py-1 font-medium">نوع</th>
                <th className="py-1 font-medium">مقدار</th>
                <th className="py-1 font-medium">توضیح</th>
              </tr>
            </thead>
            <tbody>
              {moves.map((move) => (
                <tr key={move.id} className="border-t border-neutral-10">
                  <td className="py-1">{kindLabel[move.kind]}</td>
                  <td className={cn("py-1", move.qty < 0 ? "text-error" : "text-success")}>
                    {toPersianDigits(String(move.qty))}
                  </td>
                  <td className="py-1 text-neutral-60">{move.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="mt-4 flex justify-end">
          <button type="button" onClick={onClose} className="h-9 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60">
            بستن
          </button>
        </div>
      </Card>
    </div>
  );
}
