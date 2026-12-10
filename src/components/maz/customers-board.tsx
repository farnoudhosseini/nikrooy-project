"use client";

import { useCallback, useEffect, useState } from "react";
import { GitMerge, Loader2, Pencil, Search, UserRound, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { formatJalaliDate, formatToman } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import {
  customerProfileAction,
  duplicateCustomersAction,
  loadCustomersAction,
  mergeCustomersAction,
  saveCustomerAction,
} from "@/lib/maz/customer-actions";
import type { CustomerProfile, CustomerRow, DuplicateGroup } from "@/lib/maz/customer-types";
import { controlClass } from "@/components/students/fields";

// farnoudhosseini */ Customer file screen: one row per person, a profile with their orders, and a merge
// for likely duplicates. Every write goes through the server actions.
export function CustomersBoard({ initial, duplicates }: { initial: CustomerRow[]; duplicates: DuplicateGroup[] }) {
  const [rows, setRows] = useState(initial);
  const [groups, setGroups] = useState(duplicates);
  const [query, setQuery] = useState("");
  const [onlyDebt, setOnlyDebt] = useState(false);
  const [onlyPhoneless, setOnlyPhoneless] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [editing, setEditing] = useState<CustomerRow | null>(null);

  const reload = useCallback(
    async (next?: { query?: string; onlyDebt?: boolean; onlyPhoneless?: boolean }) => {
      setLoading(true);
      const [list, nextGroups] = await Promise.all([
        loadCustomersAction({
          search: next?.query ?? query,
          onlyDebt: next?.onlyDebt ?? onlyDebt,
          onlyPhoneless: next?.onlyPhoneless ?? onlyPhoneless,
        }),
        duplicateCustomersAction(),
      ]);
      setRows(list);
      setGroups(nextGroups);
      setLoading(false);
    },
    [query, onlyDebt, onlyPhoneless],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void reload({ query });
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, onlyDebt, onlyPhoneless]);

  const afterWrite = async (message: string) => {
    setNotice(message);
    setError("");
    setProfile(null);
    setEditing(null);
    await reload();
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-wrap items-center gap-2 p-4">
        <label className="relative flex min-w-56 flex-1 items-center">
          <Search className="pointer-events-none absolute start-3 size-4 text-neutral-30" strokeWidth={1.8} aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="جست‌وجوی نام، همراه یا شهر…"
            className={cn(controlClass, "ps-9")}
          />
        </label>

        <label className="flex items-center gap-1.5 text-[11px] text-neutral-60">
          <input
            type="checkbox"
            checked={onlyDebt}
            onChange={(event) => setOnlyDebt(event.target.checked)}
            className="size-4 accent-primary-50"
          />
          فقط بدهکاران
        </label>

        <label className="flex items-center gap-1.5 text-[11px] text-neutral-60">
          <input
            type="checkbox"
            checked={onlyPhoneless}
            onChange={(event) => setOnlyPhoneless(event.target.checked)}
            className="size-4 accent-primary-50"
          />
          بدون شمارهٔ همراه
        </label>

        {loading ? <Loader2 className="size-4 animate-spin text-neutral-40" strokeWidth={1.9} aria-hidden="true" /> : null}
      </Card>

      {error ? <p className="text-[11px] font-medium text-error">{error}</p> : null}
      {notice ? <p className="text-[11px] font-medium text-success">{notice}</p> : null}

      {groups.length ? (
        <DuplicatesCard
          groups={groups}
          onMerged={async (message) => {
            await afterWrite(message);
          }}
          onError={setError}
        />
      ) : null}

      <Card className="overflow-x-auto p-0">
        {rows.length === 0 ? (
          <div className="flex min-h-40 flex-col items-center justify-center gap-2 p-6 text-center">
            <Users className="size-6 text-neutral-30" strokeWidth={1.6} aria-hidden="true" />
            <p className="text-xs text-neutral-50">مشتری‌ای پیدا نشد. مشتری با ثبت سفارش ساخته می‌شود.</p>
          </div>
        ) : (
          <div>
            {/* farnoudhosseini: phone layout, one card per customer. */}
            <div className="flex flex-col md:hidden">
              {rows.map((customer) => (
                <div key={customer.id} className="border-b border-neutral-10 p-3 last:border-b-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[12px] font-semibold text-neutral-90">{customer.name || "بدون نام"}</p>
                      <p className="mt-0.5 text-[10px] text-neutral-40" dir="ltr">
                        {customer.phone ? toPersianDigits(customer.phone) : "—"}
                      </p>
                    </div>
                    <p className={cn("text-[11px] font-medium", customer.balance > 0 ? "text-error" : "text-success")}>
                      مانده: {formatToman(customer.balance)}
                    </p>
                  </div>

                  <p className="mt-1 text-[10px] text-neutral-50">
                    {[customer.grade, customer.field, customer.city].filter(Boolean).join(" / ") || "—"} —{" "}
                    {toPersianDigits(String(customer.orders))} سفارش
                  </p>

                  <div className="mt-2 flex gap-1">
                    <button
                      type="button"
                      onClick={async () => {
                        const data = await customerProfileAction(customer.id);
                        setProfile(data);
                      }}
                      className="rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60"
                    >
                      پرونده
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(customer)}
                      className="rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60"
                    >
                      ویرایش
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[880px] text-right text-[11px]">
            <thead className="bg-neutral-4 text-neutral-60">
              <tr>
                <th className="px-3 py-2 font-medium">مشتری</th>
                <th className="px-3 py-2 font-medium">همراه</th>
                <th className="px-3 py-2 font-medium">پایه / رشته</th>
                <th className="px-3 py-2 font-medium">شهر</th>
                <th className="px-3 py-2 font-medium">سفارش</th>
                <th className="px-3 py-2 font-medium">جمع خرید</th>
                <th className="px-3 py-2 font-medium">پرداختی</th>
                <th className="px-3 py-2 font-medium">مانده</th>
                <th className="px-3 py-2 font-medium">آخرین سفارش</th>
                <th className="px-3 py-2 font-medium">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((customer) => (
                <tr key={customer.id} className="border-t border-neutral-10">
                  <td className="px-3 py-2 font-medium text-neutral-90">{customer.name || "بدون نام"}</td>
                  <td className="px-3 py-2" dir="ltr">
                    {customer.phone ? toPersianDigits(customer.phone) : "—"}
                  </td>
                  <td className="px-3 py-2 text-neutral-60">{[customer.grade, customer.field].filter(Boolean).join(" / ") || "—"}</td>
                  <td className="px-3 py-2 text-neutral-60">{customer.city || "—"}</td>
                  <td className="px-3 py-2">{toPersianDigits(String(customer.orders))}</td>
                  <td className="px-3 py-2">{formatToman(customer.total)}</td>
                  <td className="px-3 py-2">{formatToman(customer.paid)}</td>
                  <td className={cn("px-3 py-2 font-medium", customer.balance > 0 ? "text-error" : "text-success")}>
                    {formatToman(customer.balance)}
                  </td>
                  <td className="px-3 py-2 text-neutral-60">{formatJalaliDate(customer.lastOrderAt)}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={async () => {
                          const data = await customerProfileAction(customer.id);
                          setProfile(data);
                        }}
                        className="rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
                      >
                        پرونده
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(customer)}
                        className="inline-flex items-center gap-1 rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
                      >
                        <Pencil className="size-3" strokeWidth={1.9} aria-hidden="true" />
                        ویرایش
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
            </div>
          </div>
        )}
      </Card>

      {profile ? (
        <ProfileDialog
          profile={profile}
          onClose={() => setProfile(null)}
          onEdit={(customer) => {
            setProfile(null);
            setEditing(customer);
          }}
        />
      ) : null}

      {editing ? (
        <EditDialog
          customer={editing}
          onClose={() => setEditing(null)}
          onSaved={afterWrite}
          onError={setError}
        />
      ) : null}
    </div>
  );
}

function DuplicatesCard({
  groups,
  onMerged,
  onError,
}: {
  groups: DuplicateGroup[];
  onMerged: (message: string) => void;
  onError: (message: string) => void;
}) {
  const [targets, setTargets] = useState<Record<string, string>>({});
  const [confirmKey, setConfirmKey] = useState("");
  const [busy, setBusy] = useState(false);

  const merge = async (group: DuplicateGroup) => {
    const targetId = targets[group.key] ?? group.customers[0]?.id ?? "";
    if (!targetId) return;

    setBusy(true);
    const result = await mergeCustomersAction(
      targetId,
      group.customers.map((customer) => customer.id),
    );
    setBusy(false);

    if (!result.ok) {
      onError(result.error);
      return;
    }

    setConfirmKey("");
    onMerged(`پرونده‌ها ادغام شد؛ ${toPersianDigits(String(result.data.moved))} سفارش جابه‌جا شد.`);
  };

  return (
    <Card className="p-4">
      <div className="mb-2 flex items-center gap-2">
        <GitMerge className="size-4 text-warning" strokeWidth={1.9} aria-hidden="true" />
        <p className="text-sm font-semibold text-neutral-90">مشتریان تکراری احتمالی</p>
      </div>
      <p className="mb-3 text-[11px] text-neutral-50">
        این پرونده‌ها شمارهٔ همراه یا نام یکسان دارند. یک پرونده را انتخاب کن؛ بقیه در آن ادغام می‌شوند.
      </p>

      <div className="flex flex-col gap-3">
        {groups.map((group) => (
          <div key={group.key} className="rounded-xl border border-neutral-10 p-3">
            <p className="mb-2 text-[11px] font-medium text-neutral-60">
              {group.reason === "phone" ? "همراه یکسان" : "نام یکسان بدون شمارهٔ همراه"}
            </p>

            <div className="flex flex-col gap-1">
              {group.customers.map((customer) => (
                <label key={customer.id} className="flex items-center gap-2 text-[11px] text-neutral-70">
                  <input
                    type="radio"
                    name={group.key}
                    checked={(targets[group.key] ?? group.customers[0]?.id) === customer.id}
                    onChange={() => setTargets((current) => ({ ...current, [group.key]: customer.id }))}
                    className="size-3.5 accent-primary-50"
                  />
                  <span className="font-medium text-neutral-90">{customer.name || "بدون نام"}</span>
                  <span dir="ltr" className="text-neutral-50">
                    {customer.phone ? toPersianDigits(customer.phone) : "—"}
                  </span>
                  <span className="text-neutral-40">
                    {toPersianDigits(String(customer.orders))} سفارش
                  </span>
                </label>
              ))}
            </div>

            <div className="mt-2 flex items-center justify-end gap-2">
              {confirmKey === group.key ? (
                <>
                  <span className="text-[10px] text-warning">ادغام برگشت‌پذیر نیست. مطمئنی؟</span>
                  <button
                    type="button"
                    onClick={() => setConfirmKey("")}
                    className="h-8 rounded-lg border border-neutral-10 px-2 text-[10px] text-neutral-60"
                  >
                    نه
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void merge(group)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-warning px-3 text-[10px] font-semibold text-white disabled:opacity-50"
                  >
                    {busy ? <Loader2 className="size-3 animate-spin" strokeWidth={2} aria-hidden="true" /> : null}
                    بله، ادغام کن
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmKey(group.key)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-10 px-3 text-[10px] text-neutral-60 transition hover:border-warning hover:text-warning"
                >
                  <GitMerge className="size-3" strokeWidth={1.9} aria-hidden="true" />
                  ادغام
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function ProfileDialog({
  profile,
  onClose,
  onEdit,
}: {
  profile: CustomerProfile;
  onClose: () => void;
  onEdit: (customer: CustomerRow) => void;
}) {
  const { customer, orders } = profile;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-90/40 p-3" role="dialog" aria-modal="true">
      <Card className="max-h-[85vh] w-full max-w-2xl overflow-y-auto p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-neutral-90">{customer.name || "بدون نام"}</p>
            <p className="mt-1 text-[11px] text-neutral-50">
              {[customer.grade, customer.field, customer.city].filter(Boolean).join(" / ") || "بدون پایه و شهر"}
              {customer.phone ? ` — ${toPersianDigits(customer.phone)}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onEdit(customer)}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-10 px-2 text-[10px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
          >
            <Pencil className="size-3" strokeWidth={1.9} aria-hidden="true" />
            ویرایش پرونده
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: "سفارش", value: toPersianDigits(String(customer.orders)) },
            { label: "جمع خرید", value: formatToman(customer.total) },
            { label: "پرداختی", value: formatToman(customer.paid) },
            { label: "مانده", value: formatToman(customer.balance) },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-neutral-10 bg-white px-3 py-2">
              <p className="text-[10px] text-neutral-50">{item.label}</p>
              <p className="mt-1 text-sm font-semibold text-neutral-90">{item.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {orders.length === 0 ? (
            <p className="text-xs text-neutral-50">این مشتری سفارش فعالی ندارد.</p>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="rounded-xl border border-neutral-10 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-medium text-neutral-90">
                    {formatJalaliDate(order.createdAt)} — {order.status}
                  </p>
                  <p className="text-[11px] text-neutral-60">
                    {formatToman(order.total)} تومان
                    {order.balance !== null && order.balance > 0 ? (
                      <span className="ms-2 text-error">مانده {formatToman(order.balance)}</span>
                    ) : null}
                  </p>
                </div>

                <div className="mt-2 flex flex-wrap gap-1">
                  {order.items.map((item) => (
                    <span
                      key={item.id}
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px]",
                        item.deliveredAt ? "bg-success/10 text-success" : "bg-warning/10 text-warning",
                      )}
                    >
                      {item.bookName} — {item.deliveryStatus}
                    </span>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-4 flex justify-end">
          <button type="button" onClick={onClose} className="h-9 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60">
            بستن
          </button>
        </div>
      </Card>
    </div>
  );
}

function EditDialog({
  customer,
  onClose,
  onSaved,
  onError,
}: {
  customer: CustomerRow;
  onClose: () => void;
  onSaved: (message: string) => void;
  onError: (message: string) => void;
}) {
  const [name, setName] = useState(customer.name);
  const [grade, setGrade] = useState(customer.grade);
  const [field, setField] = useState(customer.field);
  const [city, setCity] = useState(customer.city);
  const [phone, setPhone] = useState(customer.phone);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    const result = await saveCustomerAction({ id: customer.id, name, grade, field, city, phone });
    setSaving(false);

    if (!result.ok) {
      onError(result.error);
      return;
    }

    onSaved("پروندهٔ مشتری ذخیره شد.");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-90/40 p-3" role="dialog" aria-modal="true">
      <Card className="w-full max-w-md p-4">
        <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-neutral-90">
          <UserRound className="size-4" strokeWidth={1.9} aria-hidden="true" />
          ویرایش پروندهٔ مشتری
        </p>
        <p className="mb-3 text-[11px] text-neutral-50">سفارش‌های قبلی نام خودشان را نگه می‌دارند.</p>

        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">نام و نام خانوادگی</span>
            <input value={name} onChange={(event) => setName(event.target.value)} className={controlClass} />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-neutral-60">پایه</span>
              <input value={grade} onChange={(event) => setGrade(event.target.value)} className={controlClass} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-neutral-60">رشته</span>
              <input value={field} onChange={(event) => setField(event.target.value)} className={controlClass} />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-neutral-60">شهر</span>
              <input value={city} onChange={(event) => setCity(event.target.value)} className={controlClass} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-neutral-60">شمارهٔ همراه</span>
              <input value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" dir="ltr" className={controlClass} />
            </label>
          </div>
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
