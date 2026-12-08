"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Check, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { IconTile } from "@/components/ui/icon-tile";
import { cn } from "@/lib/cn";
import { formatJalali, jalaliValue } from "@/lib/jalali";
import { toPersianDigits } from "@/lib/persian-date";
import { paymentColumnCatalog, studentColumnCatalog } from "@/lib/students/columns";
import { defaultSettings } from "@/lib/students/defaults";
import { excelColumnCatalog } from "@/lib/students/export";
import { digitsOnly, formatToman } from "@/lib/students/format";
import { getRegistrationSettings, saveRegistrationSettings } from "@/lib/students/store";
import type {
  DestinationAccount,
  DisplayColumn,
  ExcelColumn,
  ExcelColumnKey,
  PaymentColumnKey,
  Product,
  RegistrationSettings,
  StudentColumnKey,
} from "@/lib/students/types";
import { controlClass } from "./fields";

// farnoudhosseini */ What the registration form may offer: products with their price, the single rules
// text and the destination accounts behind cheques and card-to-card payments.
export function RegistrationSettingsScreen() {
  const [settings, setSettings] = useState<RegistrationSettings | null>(null);
  const [saved, setSaved] = useState<RegistrationSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    getRegistrationSettings().then((loaded) => {
      if (!active) return;

      setSettings(loaded);
      setSaved(loaded);
    });

    return () => {
      active = false;
    };
  }, []);

  const changed = useMemo(() => {
    if (!settings || !saved) return false;

    return JSON.stringify(settings) !== JSON.stringify(saved);
  }, [settings, saved]);

  if (!settings) {
    return (
      <Card className="flex min-h-60 items-center justify-center gap-2 p-6 text-xs text-neutral-50">
        <Loader2 className="size-4 animate-spin" strokeWidth={1.8} aria-hidden="true" />
        در حال بارگذاری تنظیمات…
      </Card>
    );
  }

  const updateProduct = (id: string, patch: Partial<Product>) => {
    setSettings((previous) =>
      previous
        ? { ...previous, products: previous.products.map((product) => (product.id === id ? { ...product, ...patch } : product)) }
        : previous,
    );
  };

  const addProduct = () => {
    setSettings((previous) =>
      previous
        ? {
            ...previous,
            products: [
              ...previous.products,
              { id: `product-${Date.now().toString(36)}`, title: "", price: 0, active: true },
            ],
          }
        : previous,
    );
  };

  const removeProduct = (id: string) => {
    setSettings((previous) =>
      previous ? { ...previous, products: previous.products.filter((product) => product.id !== id) } : previous,
    );
  };

  const updateAccount = (id: string, patch: Partial<DestinationAccount>) => {
    setSettings((previous) =>
      previous
        ? { ...previous, accounts: previous.accounts.map((account) => (account.id === id ? { ...account, ...patch } : account)) }
        : previous,
    );
  };

  const addAccount = () => {
    setSettings((previous) =>
      previous
        ? {
            ...previous,
            accounts: [
              ...previous.accounts,
              { id: `account-${Date.now().toString(36)}`, bank: "", accountNumber: "", iban: "", branch: "" },
            ],
          }
        : previous,
    );
  };

  const removeAccount = (id: string) => {
    setSettings((previous) =>
      previous ? { ...previous, accounts: previous.accounts.filter((account) => account.id !== id) } : previous,
    );
  };

  const updateRules = (text: string) => {
    setSettings((previous) => (previous ? { ...previous, rules: { ...previous.rules, text } } : previous));
  };

  const updateColumn = (key: ExcelColumnKey, patch: Partial<ExcelColumn>) => {
    setSettings((previous) =>
      previous
        ? {
            ...previous,
            excelColumns: previous.excelColumns.map((column) =>
              column.key === key ? { ...column, ...patch } : column,
            ),
          }
        : previous,
    );
  };

  // farnoudhosseini */ The list order is the column order in the file, so moving a row up or down moves
  // that column in the Excel export.
  const moveColumn = (index: number, direction: -1 | 1) => {
    setSettings((previous) => {
      if (!previous) return previous;

      const target = index + direction;
      if (target < 0 || target >= previous.excelColumns.length) return previous;

      const columns = [...previous.excelColumns];
      const current = columns[index];
      const swap = columns[target];
      if (!current || !swap) return previous;

      columns[index] = swap;
      columns[target] = current;

      return { ...previous, excelColumns: columns };
    });
  };

  // farnoudhosseini */ Both lists of the two tables are edited the same way: a checkbox decides whether the
  // column is shown, the arrows decide its place. The catalogs supply the label of every key.
  const updateStudentColumn = (key: StudentColumnKey, enabled: boolean) => {
    setSettings((previous) =>
      previous
        ? {
            ...previous,
            studentColumns: previous.studentColumns.map((column) =>
              column.key === key ? { ...column, enabled } : column,
            ),
          }
        : previous,
    );
  };

  const moveStudentColumn = (index: number, direction: -1 | 1) => {
    setSettings((previous) => {
      if (!previous) return previous;

      const target = index + direction;
      const current = previous.studentColumns[index];
      const swap = previous.studentColumns[target];
      if (!current || !swap) return previous;

      const columns = [...previous.studentColumns];
      columns[index] = swap;
      columns[target] = current;

      return { ...previous, studentColumns: columns };
    });
  };

  const updatePaymentColumn = (key: PaymentColumnKey, enabled: boolean) => {
    setSettings((previous) =>
      previous
        ? {
            ...previous,
            paymentColumns: previous.paymentColumns.map((column) =>
              column.key === key ? { ...column, enabled } : column,
            ),
          }
        : previous,
    );
  };

  const movePaymentColumn = (index: number, direction: -1 | 1) => {
    setSettings((previous) => {
      if (!previous) return previous;

      const target = index + direction;
      const current = previous.paymentColumns[index];
      const swap = previous.paymentColumns[target];
      if (!current || !swap) return previous;

      const columns = [...previous.paymentColumns];
      columns[index] = swap;
      columns[target] = current;

      return { ...previous, paymentColumns: columns };
    });
  };

  const save = async () => {
    if (!settings) return;

    setSaving(true);
    setNotice("");

    const rulesChanged = saved ? saved.rules.text !== settings.rules.text : false;
    const next: RegistrationSettings = {
      ...settings,
      products: settings.products
        .map((product) => ({ ...product, title: product.title.trim() }))
        .filter((product) => product.title.length > 0),
      accounts: settings.accounts.filter((account) => account.bank.trim().length > 0 || account.accountNumber.trim().length > 0),
      excelColumns: settings.excelColumns.map((column) => ({
        ...column,
        label: column.label.trim() || (excelColumnCatalog.find((item) => item.key === column.key)?.label ?? ""),
      })),
      staffName: settings.staffName.trim() || defaultSettings.staffName,
      studentColumns: settings.studentColumns.map((column) => ({
        ...column,
        label: column.label.trim() || (studentColumnCatalog.find((item) => item.key === column.key)?.label ?? ""),
      })),
      paymentColumns: settings.paymentColumns.map((column) => ({
        ...column,
        label: column.label.trim() || (paymentColumnCatalog.find((item) => item.key === column.key)?.label ?? ""),
      })),
      rules: {
        text: settings.rules.text,
        version: rulesChanged ? settings.rules.version + 1 : settings.rules.version,
        updatedAt: rulesChanged ? jalaliValue() : settings.rules.updatedAt,
      },
    };

    const stored = await saveRegistrationSettings(next);
    setSettings(stored);
    setSaved(stored);
    setSaving(false);
    setNotice(rulesChanged ? "ذخیره شد؛ نسخهٔ قوانین یک شماره بالا رفت." : "تنظیمات ذخیره شد.");
  };

  const activeProducts = settings.products.filter((product) => product.active);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <SummaryTile label="محصولات فعال" value={toPersianDigits(String(activeProducts.length))} />
        <SummaryTile label="نسخهٔ قوانین" value={toPersianDigits(String(settings.rules.version))} />
        <SummaryTile label="حساب‌های مقصد" value={toPersianDigits(String(settings.accounts.length))} />
        <SummaryTile
          label="ستون‌های اکسل"
          value={`${toPersianDigits(String(settings.excelColumns.filter((column) => column.enabled).length))} از ${toPersianDigits(String(settings.excelColumns.length))}`}
        />
      </div>

      <Card className="p-4 md:p-5">
        <SectionHeader
          title="محصولات"
          description="فقط محصولات فعال در فرم ثبت‌نام به‌عنوان «محصول مورد تأیید» قابل انتخاب‌اند."
          onAdd={addProduct}
          addLabel="افزودن محصول"
        />

        <div className="mt-3 flex flex-col gap-2">
          {settings.products.length === 0 ? (
            <p className="rounded-xl border border-dashed border-neutral-20 px-3 py-6 text-center text-[11px] text-neutral-40">
              محصولی وجود ندارد؛ بدون محصول، ثبت‌نام جدید کامل نمی‌شود.
            </p>
          ) : null}

          {settings.products.map((product, index) => (
            <div
              key={product.id}
              className="grid gap-2 rounded-xl border border-neutral-10 bg-white/70 p-2.5 sm:grid-cols-[1fr_150px_auto_auto] sm:items-center"
            >
              <input
                value={product.title}
                onChange={(event) => updateProduct(product.id, { title: event.target.value })}
                placeholder={`نام محصول ${toPersianDigits(String(index + 1))}`}
                aria-label="نام محصول"
                className={cn(controlClass, "h-9")}
              />
              <input
                value={product.price > 0 ? String(product.price) : ""}
                onChange={(event) => {
                  const digits = digitsOnly(event.target.value).slice(0, 12);
                  updateProduct(product.id, { price: digits ? Number(digits) : 0 });
                }}
                placeholder="قیمت (تومان)"
                aria-label="قیمت محصول"
                inputMode="numeric"
                dir="ltr"
                className={cn(controlClass, "h-9 text-left tabular-nums")}
              />
              <label className="flex items-center justify-center gap-1.5 text-[10px] text-neutral-60">
                <input
                  type="checkbox"
                  checked={product.active}
                  onChange={(event) => updateProduct(product.id, { active: event.target.checked })}
                  className="size-3.5 accent-primary-50"
                />
                فعال
              </label>
              <button
                type="button"
                onClick={() => removeProduct(product.id)}
                aria-label={`حذف ${product.title || "محصول"}`}
                className="grid size-8 place-items-center rounded-lg text-neutral-40 transition hover:bg-error/8 hover:text-error"
              >
                <Trash2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
              </button>
              {product.price > 0 ? (
                <p className="text-[10px] text-neutral-40 sm:col-span-4">قیمت نمایشی: {formatToman(product.price)}</p>
              ) : null}
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-4 md:p-5">
        <SectionHeader
          title="قوانین و تعهدات"
          description="همین متن در گام دوم فرم ثبت‌نام نمایش داده می‌شود؛ تغییر متن، نسخه را بالا می‌برد."
        />

        <div className="mt-3">
          <textarea
            value={settings.rules.text}
            onChange={(event) => updateRules(event.target.value)}
            rows={8}
            aria-label="متن قوانین و تعهدات"
            placeholder="متن قوانین و تعهدات ثبت‌نام…"
            className="w-full resize-y rounded-xl border border-neutral-10 bg-white px-3 py-2 text-[11px] leading-6 text-neutral-90 outline-none transition placeholder:text-neutral-30 focus:border-primary-30 focus:ring-2 focus:ring-primary-10"
          />
          <p className="mt-1.5 text-[10px] text-neutral-40">
            نسخهٔ فعلی {toPersianDigits(String(settings.rules.version))} — آخرین ویرایش {formatJalali(settings.rules.updatedAt)}
          </p>
        </div>
      </Card>

      <Card className="p-4 md:p-5">
        <SectionHeader
          title="مسئول ثبت‌نام"
          description="هر پرونده‌ای که از این اکانت ثبت شود، این نام را به‌عنوان مسئول ثبت‌نام می‌گیرد؛ در همان فرم هم قابل ویرایش است."
        />

        <div className="mt-3 max-w-sm">
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] font-medium text-neutral-70">نام اکانت فعلی / مسئول ثبت‌نام</span>
            <input
              value={settings.staffName}
              onChange={(event) => setSettings((previous) => (previous ? { ...previous, staffName: event.target.value } : previous))}
              placeholder="مثلاً: ف. حسینی"
              aria-label="نام مسئول ثبت‌نام"
              className={cn(controlClass, "h-9")}
            />
            <span className="text-[10px] text-neutral-40">
              تا وقتی حساب کاربری واقعی وصل نشود، این نام نقش اکانت فعلی را دارد و در فرم ثبت‌نام خودکار پر می‌شود.
            </span>
          </label>
        </div>
      </Card>

      <Card className="p-4 md:p-5">
        <SectionHeader
          title="ستون‌های فهرست دانش‌آموزان"
          description="فهرست همهٔ پرونده‌ها و صفحهٔ «ثبت‌نام کامل / ناقص» فقط همین ستون‌های تیک‌خورده را نشان می‌دهند."
        />

        <div className="mt-3">
          <ColumnPicker
            columns={settings.studentColumns.map((column) => ({
              ...column,
              label: studentColumnCatalog.find((item) => item.key === column.key)?.label ?? column.label,
            }))}
            onToggle={updateStudentColumn}
            onMove={moveStudentColumn}
            suffix="در فهرست"
          />
        </div>
      </Card>

      <Card className="p-4 md:p-5">
        <SectionHeader
          title="ستون‌های اسناد مالی"
          description="در جست‌وجوی «اسناد مالی»، کنار هر چک یا رسید فقط همین بخش‌ها دیده می‌شود؛ تصویر سند و تیک وصول هم از همین‌جا قابل خاموش کردن است."
        />

        <div className="mt-3">
          <ColumnPicker
            columns={settings.paymentColumns.map((column) => ({
              ...column,
              label: paymentColumnCatalog.find((item) => item.key === column.key)?.label ?? column.label,
            }))}
            onToggle={updatePaymentColumn}
            onMove={movePaymentColumn}
            suffix="در سند"
          />
        </div>
      </Card>

      <Card className="p-4 md:p-5">
        <SectionHeader
          title="ستون‌های خروجی اکسل"
          description="ستون‌هایی که فایل اکسل گزارش می‌گیرد؛ ترتیب همین فهرست است و تیک هر ردیف یعنی آن ستون در خروجی باشد."
        />

        <div className="mt-3 flex flex-col gap-2">
          {settings.excelColumns.map((column, index) => (
            <div
              key={column.key}
              className={cn(
                "flex flex-wrap items-center gap-2 rounded-xl border p-2 transition",
                column.enabled ? "border-neutral-10 bg-white/70" : "border-dashed border-neutral-20 bg-neutral-2/40",
              )}
            >
              <label className="flex min-w-24 items-center gap-1.5 text-[10px] text-neutral-60">
                <input
                  type="checkbox"
                  checked={column.enabled}
                  onChange={(event) => updateColumn(column.key, { enabled: event.target.checked })}
                  aria-label={`نمایش ستون ${column.label} در اکسل`}
                  className="size-3.5 accent-primary-50"
                />
                <span className={column.enabled ? "text-neutral-80" : "text-neutral-40"}>
                  {column.enabled ? "در خروجی" : "کنار گذاشته"}
                </span>
              </label>

              <input
                value={column.label}
                onChange={(event) => updateColumn(column.key, { label: event.target.value })}
                aria-label="عنوان ستون"
                className={cn(controlClass, "h-8 min-w-32 flex-1 text-[11px]")}
              />

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveColumn(index, -1)}
                  disabled={index === 0}
                  aria-label={`جابه‌جایی ${column.label} به بالا`}
                  className="grid size-7 place-items-center rounded-lg text-neutral-40 transition hover:bg-neutral-4 hover:text-neutral-80 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ArrowUp className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => moveColumn(index, 1)}
                  disabled={index === settings.excelColumns.length - 1}
                  aria-label={`جابه‌جایی ${column.label} به پایین`}
                  className="grid size-7 place-items-center rounded-lg text-neutral-40 transition hover:bg-neutral-4 hover:text-neutral-80 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ArrowDown className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <p className="mt-2 text-[10px] leading-5 text-neutral-40">
          شش ستون اول (کد دانش‌آموزی، نام، نام خانوادگی، کد ملی، محصول و قیمت) پیش‌فرض روشن‌اند؛ بقیه — پرداخت،
          مانده، وضعیت، شمارهٔ چک، تلفن‌ها و تاریخ ثبت — را هر وقت لازم شد تیک بزنید.
        </p>
      </Card>

      <Card className="p-4 md:p-5">
        <SectionHeader
          title="حساب‌های مقصد"
          description="در چک و کارت‌به‌کارت، بانک و حساب مقصد از همین فهرست انتخاب می‌شود."
          onAdd={addAccount}
          addLabel="افزودن حساب"
        />

        <div className="mt-3 flex flex-col gap-2">
          {settings.accounts.length === 0 ? (
            <p className="rounded-xl border border-dashed border-neutral-20 px-3 py-6 text-center text-[11px] text-neutral-40">
              حسابی ثبت نشده؛ برای پرداخت چک و کارت‌به‌کارت حداقل یک حساب لازم است.
            </p>
          ) : null}

          {settings.accounts.map((account, index) => (
            <div key={account.id} className="grid gap-2 rounded-xl border border-neutral-10 bg-white/70 p-2.5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.4fr_1fr_auto]">
              <input
                value={account.bank}
                onChange={(event) => updateAccount(account.id, { bank: event.target.value })}
                placeholder="بانک"
                aria-label={`بانک حساب ${toPersianDigits(String(index + 1))}`}
                className={cn(controlClass, "h-9")}
              />
              <input
                value={account.accountNumber}
                onChange={(event) => updateAccount(account.id, { accountNumber: digitsOnly(event.target.value) })}
                placeholder="شماره حساب"
                aria-label="شماره حساب"
                inputMode="numeric"
                dir="ltr"
                className={cn(controlClass, "h-9 text-left tabular-nums")}
              />
              <input
                value={account.iban}
                onChange={(event) => updateAccount(account.id, { iban: event.target.value.toUpperCase() })}
                placeholder="شبا (IR…)"
                aria-label="شبا"
                dir="ltr"
                className={cn(controlClass, "h-9 text-left tabular-nums")}
              />
              <input
                value={account.branch}
                onChange={(event) => updateAccount(account.id, { branch: event.target.value })}
                placeholder="شعبه"
                aria-label="شعبه"
                className={cn(controlClass, "h-9")}
              />
              <button
                type="button"
                onClick={() => removeAccount(account.id)}
                aria-label={`حذف حساب ${account.bank || ""}`}
                className="grid size-8 place-items-center justify-self-end rounded-lg text-neutral-40 transition hover:bg-error/8 hover:text-error"
              >
                <Trash2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </Card>

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-10 bg-white/95 p-3 shadow-[0_18px_40px_-28px_rgb(16_24_40/0.35)] backdrop-blur">
        <p className="flex items-center gap-1.5 text-[11px] text-neutral-50">
          {notice ? (
            <>
              <Check className="size-3.5 text-success-ink" strokeWidth={2} aria-hidden="true" />
              {notice}
            </>
          ) : changed ? (
            "تغییرات ذخیره نشده است."
          ) : (
            "تنظیمات با آخرین ذخیره هم‌خوان است."
          )}
        </p>

        <button
          type="button"
          onClick={save}
          disabled={saving || !changed}
          className="flex h-9 items-center gap-1.5 rounded-xl bg-primary-50 px-4 text-xs font-medium text-white shadow-sm transition hover:bg-primary-60 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? (
            <Loader2 className="size-4 animate-spin" strokeWidth={2} aria-hidden="true" />
          ) : (
            <Save className="size-4" strokeWidth={2} aria-hidden="true" />
          )}
          ذخیرهٔ تنظیمات
        </button>
      </div>
    </div>
  );
}

// farnoudhosseini */ One reusable list for both tables: the checkbox says "show this column", the arrows
// say where it sits. Labels come from the catalog, so a column can never lose its name.
function ColumnPicker<K extends string>({
  columns,
  onToggle,
  onMove,
  suffix,
}: {
  columns: DisplayColumn<K>[];
  onToggle: (key: K, enabled: boolean) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  suffix: string;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {columns.map((column, index) => (
        <div
          key={column.key}
          className={cn(
            "flex items-center gap-2 rounded-xl border p-2 transition",
            column.enabled ? "border-neutral-10 bg-white/70" : "border-dashed border-neutral-20 bg-neutral-2/40",
          )}
        >
          <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={column.enabled}
              onChange={(event) => onToggle(column.key, event.target.checked)}
              aria-label={`نمایش ستون ${column.label} ${suffix}`}
              className="size-3.5 shrink-0 accent-primary-50"
            />
            <span
              className={cn(
                "truncate text-[11px]",
                column.enabled ? "font-medium text-neutral-80" : "text-neutral-40",
              )}
            >
              {column.label}
            </span>
          </label>

          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={() => onMove(index, -1)}
              disabled={index === 0}
              aria-label={`جابه‌جایی ${column.label} به بالا`}
              className="grid size-6 place-items-center rounded-md text-neutral-40 transition hover:bg-neutral-4 hover:text-neutral-80 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ArrowUp className="size-3" strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onMove(index, 1)}
              disabled={index === columns.length - 1}
              aria-label={`جابه‌جایی ${column.label} به پایین`}
              className="grid size-6 place-items-center rounded-md text-neutral-40 transition hover:bg-neutral-4 hover:text-neutral-80 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ArrowDown className="size-3" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function SectionHeader({
  title,
  description,
  onAdd,
  addLabel,
}: {
  title: string;
  description: string;
  onAdd?: () => void;
  addLabel?: string;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="text-sm font-bold text-neutral-90">{title}</h2>
        <p className="mt-0.5 text-[10px] text-neutral-50">{description}</p>
      </div>

      {onAdd && addLabel ? (
        <button
          type="button"
          onClick={onAdd}
          className="flex h-8 items-center gap-1 rounded-lg border border-primary-20 bg-primary-2/50 px-2.5 text-[10px] font-medium text-primary-60 transition hover:bg-primary-2"
        >
          <Plus className="size-3.5" strokeWidth={2} aria-hidden="true" />
          {addLabel}
        </button>
      ) : null}
    </header>
  );
}

function SummaryTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass-surface rise-in flex items-center justify-between gap-2 rounded-2xl p-3">
      <div className="flex items-center gap-2">
        <IconTile tone="primary" size="sm">
          <Save className="size-4" strokeWidth={1.8} aria-hidden="true" />
        </IconTile>
        <span className="text-[11px] text-neutral-50">{label}</span>
      </div>
      <span className="text-sm font-bold tabular-nums text-neutral-90">{value}</span>
    </div>
  );
}
