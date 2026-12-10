"use client";

import { useRef, useState } from "react";
import { Download, FileDown, FileUp, Loader2, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { formatJalaliDateTime } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import { BackupCard } from "@/components/maz/backup-card";
import type { ExportKind, ImportPreview, ImportResult } from "@/lib/maz/exchange-types";
import type { ActionResult } from "@/lib/maz/types";

const exportsList: { kind: ExportKind; label: string; note: string }[] = [
  { kind: "books", label: "کتاب‌ها", note: "موجودی، قیمت خرید و وضعیت هر کتاب" },
  { kind: "orders", label: "سفارش‌ها", note: "هر سطر یک کتاب، با وضعیت تحویل و مانده" },
  { kind: "pending", label: "کتاب‌های در انتظار تحویل", note: "فقط کتاب‌های تحویل‌نشده" },
  { kind: "customers", label: "مشتریان", note: "جمع خرید، پرداختی و ماندهٔ هر مشتری" },
];

const stateTone: Record<ImportPreview["rows"][number]["state"], string> = {
  new: "bg-success/10 text-success",
  existing: "bg-warning/10 text-warning",
  error: "bg-error/10 text-error",
};

const stateLabel: Record<ImportPreview["rows"][number]["state"], string> = {
  new: "جدید",
  existing: "تکراری",
  error: "خطا",
};

function summaryText(summary: ImportPreview["summary"]): string {
  return `${toPersianDigits(String(summary.total))} سطر: ${toPersianDigits(String(summary.ready))} تازه، ${toPersianDigits(String(summary.existing))} تکراری، ${toPersianDigits(String(summary.error))} خطا`;
}

// farnoudhosseini */ Data screen: file in, preview first, write only after a click; then export.
export function DataBoard({ history }: { history: { id: string; fileName: string; at: string; appliedAt: string | null; rows: number }[] }) {
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const uploadRef = useRef<HTMLInputElement>(null);

  const upload = async (file: File) => {
    setUploading(true);
    setPreview(null);
    setError("");
    setNotice("");

    const form = new FormData();
    form.set("file", file);
    const response = await fetch("/api/maz/import", { method: "POST", body: form });
    const result = (await response.json()) as ActionResult<ImportPreview>;
    setUploading(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setPreview(result.data);
  };

  const apply = async () => {
    if (!preview) return;
    setSaving(true);
    const response = await fetch("/api/maz/import/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ batchId: preview.batchId }),
    });
    const result = (await response.json()) as ActionResult<ImportResult>;
    setSaving(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setNotice(
      `${toPersianDigits(String(result.data.created))} کتاب ساخته شد، ${toPersianDigits(String(result.data.skipped))} سطر رد شد.` +
        (result.data.failures.length ? ` خطا: ${result.data.failures.join(" | ")}` : ""),
    );
    setPreview({ ...preview, appliedAt: new Date().toISOString(), rows: [] });
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-4">
        <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-neutral-90">
          <FileUp className="size-4" strokeWidth={1.9} aria-hidden="true" />
          ورود کتاب‌ها از اکسل
        </p>
        <p className="mb-3 text-[11px] leading-5 text-neutral-50">
          ستون‌های شناخته‌شده: «نام کتاب»، «قیمت خرید»، «موجودی»، «فعال». فایل <span dir="ltr">.xlsx</span> یا{" "}
          <span dir="ltr">.csv</span> قبول است. پیش از ثبت، همهٔ سطرها را می‌بینی.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={uploadRef}
            type="file"
            accept=".xlsx,.csv,text/csv"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void upload(file);
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => uploadRef.current?.click()}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white transition hover:bg-primary-60"
          >
            {uploading ? (
              <Loader2 className="size-4 animate-spin" strokeWidth={2} aria-hidden="true" />
            ) : (
              <FileUp className="size-4" strokeWidth={2} aria-hidden="true" />
            )}
            انتخاب فایل
          </button>

          {preview ? (
            <button
              type="button"
              onClick={() => void apply()}
              disabled={saving || Boolean(preview.appliedAt) || preview.summary.ready === 0}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-success px-4 text-[11px] font-semibold text-white disabled:opacity-40"
            >
              {saving ? (
                <Loader2 className="size-4 animate-spin" strokeWidth={2} aria-hidden="true" />
              ) : (
                <ShieldCheck className="size-4" strokeWidth={2} aria-hidden="true" />
              )}
              ثبت {toPersianDigits(String(preview.summary.ready))} کتاب
            </button>
          ) : null}
        </div>

        {error ? <p className="mt-3 text-[11px] font-medium text-error">{error}</p> : null}
        {notice ? <p className="mt-3 text-[11px] font-medium text-success">{notice}</p> : null}

        {preview ? (
          <div className="mt-4">
            <p className="mb-2 text-[11px] text-neutral-60">
              فایل «{preview.fileName}» — {summaryText(preview.summary)}
            </p>

            {preview.appliedAt ? (
              <p className="mb-2 rounded-lg bg-warning/10 px-3 py-2 text-[11px] text-warning">
                این فایل قبلاً در {formatJalaliDateTime(preview.appliedAt)} وارد شده است و دوباره ثبت نمی‌شود.
              </p>
            ) : null}

            {preview.rows.length ? (
              <div className="max-h-80 overflow-auto rounded-xl border border-neutral-10">
                <table className="w-full text-right text-[11px]">
                  <thead className="sticky top-0 bg-neutral-4 text-neutral-60">
                    <tr>
                      <th className="px-3 py-2 font-medium">سطر</th>
                      <th className="px-3 py-2 font-medium">نام کتاب</th>
                      <th className="px-3 py-2 font-medium">قیمت خرید</th>
                      <th className="px-3 py-2 font-medium">موجودی</th>
                      <th className="px-3 py-2 font-medium">وضعیت</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.map((row) => (
                      <tr key={`${row.line}-${row.name}`} className="border-t border-neutral-10">
                        <td className="px-3 py-1.5 text-neutral-50">{toPersianDigits(String(row.line))}</td>
                        <td className="px-3 py-1.5 text-neutral-90">{row.name || "—"}</td>
                        <td className="px-3 py-1.5">{row.purchasePrice || "—"}</td>
                        <td className="px-3 py-1.5">{row.stock || "—"}</td>
                        <td className="px-3 py-1.5">
                          <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", stateTone[row.state])}>
                            {stateLabel[row.state]}
                          </span>
                          <span className="ms-2 text-neutral-50">{row.message}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        ) : null}

        {history.length ? (
          <div className="mt-4">
            <p className="mb-2 text-[11px] font-medium text-neutral-60">فایل‌های اخیر</p>
            <div className="flex flex-col gap-1">
              {history.map((item) => (
                <p key={item.id} className="text-[10px] text-neutral-50">
                  <span className="text-neutral-70">{item.fileName}</span> — {toPersianDigits(String(item.rows))} سطر —{" "}
                  {item.appliedAt ? `ثبت‌شده در ${formatJalaliDateTime(item.appliedAt)}` : "ثبت نشده"}
                </p>
              ))}
            </div>
          </div>
        ) : null}
      </Card>

      <Card className="p-4">
        <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-neutral-90">
          <FileDown className="size-4" strokeWidth={1.9} aria-hidden="true" />
          خروجی اکسل
        </p>
        <p className="mb-3 text-[11px] text-neutral-50">هر فایل با Excel باز می‌شود؛ اعداد با رقم لاتین نوشته می‌شوند تا جمع بزنند.</p>

        <div className="grid gap-2 sm:grid-cols-2">
          {exportsList.map((item) => (
            <a
              key={item.kind}
              href={`/api/maz/export?kind=${item.kind}`}
              className="flex items-center gap-2 rounded-xl border border-neutral-10 px-3 py-2 transition hover:border-primary-30"
            >
              <Download className="size-4 text-primary-50" strokeWidth={1.9} aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-medium text-neutral-90">{item.label}</span>
                <span className="block text-[10px] text-neutral-50">{item.note}</span>
              </span>
            </a>
          ))}
        </div>
      </Card>

      <BackupCard />
    </div>
  );
}
