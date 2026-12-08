"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Check, Download, FileSpreadsheet, Loader2, Settings2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { toPersianDigits } from "@/lib/persian-date";
import { buildRows, emptyFilter, paidOf, priceOf } from "@/lib/students/filter";
import type { RegistrationFilter } from "@/lib/students/filter";
import { buildExportTable, downloadExcel, downloadPaymentsExcel, enabledColumns } from "@/lib/students/export";
import { formatToman } from "@/lib/students/format";
import { getRegistrationSettings, listRegistrations } from "@/lib/students/store";
import type { RegistrationSettings, StudentRegistration } from "@/lib/students/types";
import { RegistrationFilters } from "./filters";

// farnoudhosseini */ The export screen sits apart from the file list on purpose: this is where the panel
// decides which students and which columns go into the Excel file, not where files are opened.
export function StudentReports() {
  const [registrations, setRegistrations] = useState<StudentRegistration[]>([]);
  const [settings, setSettings] = useState<RegistrationSettings | null>(null);
  const [filter, setFilter] = useState<RegistrationFilter>(emptyFilter);
  const [loading, setLoading] = useState(true);
  const [fileName, setFileName] = useState("");

  useEffect(() => {
    let active = true;

    Promise.all([listRegistrations(), getRegistrationSettings()]).then(([loadedRegistrations, loadedSettings]) => {
      if (!active) return;

      setRegistrations(loadedRegistrations);
      setSettings(loadedSettings);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const rows = useMemo(() => buildRows(registrations, settings, filter), [registrations, settings, filter]);
  const registrars = useMemo(
    () =>
      [...new Set(registrations.map((registration) => registration.registrar).filter((name) => name.length > 0))].sort(),
    [registrations],
  );
  const referrers = useMemo(
    () =>
      [...new Set(registrations.map((registration) => registration.referrer).filter((name) => name.length > 0))].sort(),
    [registrations],
  );
  const columns = useMemo(() => enabledColumns(settings), [settings]);
  const table = useMemo(() => buildExportTable(rows, settings), [rows, settings]);

  const totals = useMemo(
    () => ({
      price: rows.reduce((total, row) => total + priceOf(row.registration, settings), 0),
      paid: rows.reduce((total, row) => total + paidOf(row.registration), 0),
      remaining: rows.reduce((total, row) => total + row.remaining, 0),
    }),
    [rows, settings],
  );

  const exportNow = () => {
    const name = downloadExcel(rows, settings);
    setFileName(name ?? "");
  };

  // farnoudhosseini */ The second file carries the financial documents themselves, with the columns chosen
  // in the payment personalization, so cheques can be checked outside the panel.
  const exportPayments = () => {
    const name = downloadPaymentsExcel(rows, settings);
    setFileName(name ?? "");
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <Tile label="ردیف‌های خروجی" value={toPersianDigits(String(rows.length))} hint="پس از اعمال فیلترها" />
        <Tile label="جمع شهریه" value={formatToman(totals.price)} hint="قیمت محصول ردیف‌ها" />
        <Tile label="جمع پرداخت‌ها" value={formatToman(totals.paid)} hint="همهٔ اسناد مالی" />
        <Tile label="جمع مانده" value={formatToman(totals.remaining)} hint="باقی‌ماندهٔ شهریه" tone="error" />
      </div>

      <Card className="p-4 md:p-5">
        <header className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-neutral-90">خروجی اکسل</h2>
            <p className="mt-0.5 text-[10px] text-neutral-50">
              ستون‌های فایل از «شخصی‌سازی ثبت‌نام» خوانده می‌شود؛ هر ستونی که آنجا تیک داشته باشد اینجا هم هست.
            </p>
          </div>
          <Link
            href="/panel/students/settings"
            className="flex h-9 items-center gap-1.5 rounded-xl border border-neutral-10 bg-white px-3 text-[11px] font-medium text-neutral-60 transition hover:border-primary-20 hover:text-primary-50"
          >
            <Settings2 className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
            ویرایش ستون‌های اکسل
          </Link>
        </header>

        <div className="mt-3">
          <RegistrationFilters filter={filter} onChange={setFilter} settings={settings} registrars={registrars} referrers={referrers} />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-10 bg-neutral-2/50 p-3">
          <div className="min-w-0">
            <p className="text-[10px] text-neutral-50">ستون‌های فعلی خروجی ({toPersianDigits(String(columns.length))} ستون)</p>
            <p className="mt-0.5 flex flex-wrap gap-1 text-[10px] text-neutral-70">
              {columns.length === 0 ? (
                <span className="text-error">هیچ ستونی انتخاب نشده؛ در شخصی‌سازی حداقل یک ستون را تیک بزنید.</span>
              ) : (
                columns.map((column) => (
                  <span key={column.key} className="rounded bg-white px-1.5 py-0.5 shadow-sm">
                    {column.label}
                  </span>
                ))
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={exportNow}
            disabled={loading || rows.length === 0 || columns.length === 0}
            className="flex h-9 items-center gap-1.5 rounded-xl bg-primary-50 px-4 text-xs font-medium text-white shadow-sm transition hover:bg-primary-60 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="size-4 animate-spin" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Download className="size-4" strokeWidth={2} aria-hidden="true" />
            )}
            دانلود فایل اکسل
          </button>

          <button
            type="button"
            onClick={exportPayments}
            disabled={loading || rows.length === 0}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-neutral-10 bg-white px-3 text-[11px] font-medium text-neutral-60 transition hover:border-primary-20 hover:text-primary-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileSpreadsheet className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
            اکسل اسناد مالی
          </button>
        </div>

        {fileName ? (
          <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-success/8 px-3 py-2 text-[10px] text-success-ink">
            <Check className="size-3.5" strokeWidth={2} aria-hidden="true" />
            فایل «{fileName}» ساخته شد؛ با Excel باز می‌شود.
          </p>
        ) : null}
      </Card>

      <Card className="p-4 md:p-5">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-neutral-90">پیش‌نمایش خروجی</h2>
            <p className="mt-0.5 text-[10px] text-neutral-50">همان چیزی که در فایل ذخیره می‌شود؛ حداکثر ۲۰ ردیف اول.</p>
          </div>
          <span className="flex items-center gap-1 rounded border border-neutral-8 bg-neutral-4 px-1.5 py-0.5 text-[10px] text-neutral-50">
            <FileSpreadsheet className="size-3" strokeWidth={1.8} aria-hidden="true" />
            {toPersianDigits(String(rows.length))} ردیف
          </span>
        </header>

        <div className="mt-3">
          {loading ? (
            <p className="flex items-center justify-center gap-2 py-12 text-xs text-neutral-50">
              <Loader2 className="size-4 animate-spin" strokeWidth={1.8} aria-hidden="true" />
              در حال آماده‌سازی گزارش…
            </p>
          ) : rows.length === 0 || table.headers.length === 0 ? (
            <p className="rounded-xl border border-dashed border-neutral-20 px-3 py-10 text-center text-[11px] text-neutral-40">
              {table.headers.length === 0
                ? "برای ساختن خروجی، در شخصی‌سازی ثبت‌نام حداقل یک ستون اکسل را تیک بزنید."
                : "با فیلترهای فعلی ردیفی برای خروجی نیست."}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-max border-collapse">
                <thead>
                  <tr className="bg-neutral-2/80 text-[10px] text-neutral-50">
                    {table.headers.map((header) => (
                      <th key={header} className="whitespace-nowrap px-3 py-2 text-start font-medium">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.body.slice(0, 20).map((line, rowIndex) => (
                    <tr
                      key={rows[rowIndex]?.registration.id ?? rowIndex}
                      className={cn("border-t border-neutral-8/60", rowIndex % 2 === 1 && "bg-neutral-2/30")}
                    >
                      {line.map((cell, cellIndex) => (
                        <td
                          key={`${rowIndex}-${cellIndex}`}
                          className="whitespace-nowrap px-3 py-1.5 text-[10px] tabular-nums text-neutral-70"
                        >
                          {cell || "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

function Tile({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: string;
  hint: string;
  tone?: "neutral" | "error";
}) {
  return (
    <Card className="flex flex-col gap-1 p-3">
      <span className="text-[10px] text-neutral-50">{label}</span>
      <p className={cn("truncate text-sm font-bold tabular-nums", tone === "error" ? "text-error" : "text-neutral-90")}>
        {value}
      </p>
      <p className="truncate text-[10px] text-neutral-40">{hint}</p>
    </Card>
  );
}
