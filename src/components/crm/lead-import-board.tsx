"use client";

// farnoudhosseini */ Lead import card: file in, every row on screen, write only after a click. A file is known by
// its bytes, so a second upload of the same file shows the old result instead of making the leads again.
import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, FileUp, Loader2, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { formatJalaliDateTime } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import type { ActionResult, ImportBatch, LeadImportPreview, LeadImportResult } from "@/lib/crm/types";

const stateTone: Record<LeadImportPreview["rows"][number]["state"], string> = {
  new: "bg-success/10 text-success",
  existing: "bg-warning/10 text-warning",
  error: "bg-error/10 text-error",
};

const stateLabel: Record<LeadImportPreview["rows"][number]["state"], string> = {
  new: "جدید",
  existing: "تکراری",
  error: "خطا",
};

export function LeadImportBoard({ history }: { history: ImportBatch[] }) {
  const router = useRouter();
  const [preview, setPreview] = useState<LeadImportPreview | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const upload = async (file: File) => {
    setUploading(true);
    setPreview(null);
    setError("");
    setNotice("");

    const form = new FormData();
    form.set("file", file);
    const response = await fetch("/api/crm/leads/import", { method: "POST", body: form });
    const result = (await response.json()) as ActionResult<LeadImportPreview>;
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
    const response = await fetch("/api/crm/leads/import/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ batchId: preview.batchId }),
    });
    const result = (await response.json()) as ActionResult<LeadImportResult>;
    setSaving(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setNotice(
      `${toPersianDigits(String(result.data.created))} سرنخ ساخته شد، ${toPersianDigits(String(result.data.skipped))} سطر رد شد، ${toPersianDigits(String(result.data.failures))} مورد در مرکز موارد ناموفق ثبت شد.`,
    );
    setPreview({ ...preview, appliedAt: new Date().toISOString(), rows: [] });
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-4">
        <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-neutral-90">
          <FileUp className="size-4" strokeWidth={1.9} aria-hidden="true" />
          ورود سرنخ‌ها از اکسل
        </p>
        <p className="mb-3 text-[11px] leading-5 text-neutral-50">
          ستون‌های شناخته‌شده: «نام و نام خانوادگی»، «شماره همراه»، «پایه»، «شهر»، «منبع آشنایی»، «شعبه»، «ولی»، «همراه ولی»،
          «توضیح». فایل <span dir="ltr">.xlsx</span> یا <span dir="ltr">.csv</span> قبول است. هیچ سطری پیش از تأیید شما ثبت نمی‌شود.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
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
            onClick={() => fileRef.current?.click()}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-neutral-10 px-4 text-[11px] font-semibold text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
          >
            {uploading ? <Loader2 className="size-4 animate-spin" strokeWidth={2} aria-hidden="true" /> : <FileUp className="size-4" strokeWidth={2} aria-hidden="true" />}
            انتخاب فایل
          </button>

          {preview ? (
            <button
              type="button"
              onClick={() => void apply()}
              disabled={saving || Boolean(preview.appliedAt) || preview.summary.ready === 0}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white transition hover:bg-primary-60 disabled:opacity-40"
            >
              {saving ? <Loader2 className="size-4 animate-spin" strokeWidth={2} aria-hidden="true" /> : <ShieldCheck className="size-4" strokeWidth={2} aria-hidden="true" />}
              ثبت {toPersianDigits(String(preview.summary.ready))} سرنخ
            </button>
          ) : null}
        </div>

        {error ? <p className="mt-3 text-[11px] font-medium text-error">{error}</p> : null}
        {notice ? <p className="mt-3 text-[11px] font-medium text-success">{notice}</p> : null}

        {preview ? (
          <div className="mt-4">
            <p className="mb-2 text-[11px] text-neutral-60">
              فایل «{preview.fileName}» — {toPersianDigits(String(preview.summary.total))} سطر:{" "}
              {toPersianDigits(String(preview.summary.ready))} تازه، {toPersianDigits(String(preview.summary.existing))} تکراری،{" "}
              {toPersianDigits(String(preview.summary.error))} خطا
            </p>

            {preview.appliedAt ? (
              <p className="mb-2 rounded-lg bg-warning/10 px-3 py-2 text-[11px] text-warning">
                این فایل قبلاً در {formatJalaliDateTime(preview.appliedAt)} وارد شده است و دوباره ثبت نمی‌شود.
              </p>
            ) : null}

            {preview.rows.length ? (
              <div className="max-h-80 overflow-auto rounded-xl border border-neutral-10">
                <table className="w-full min-w-[640px] text-right text-[11px]">
                  <thead className="sticky top-0 bg-neutral-4 text-neutral-60">
                    <tr>
                      <th className="px-3 py-2 font-medium">سطر</th>
                      <th className="px-3 py-2 font-medium">نام</th>
                      <th className="px-3 py-2 font-medium">همراه</th>
                      <th className="px-3 py-2 font-medium">شعبه</th>
                      <th className="px-3 py-2 font-medium">وضعیت</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.map((row) => (
                      <tr key={`${row.line}-${row.phone}`} className="border-t border-neutral-10">
                        <td className="px-3 py-1.5 text-neutral-50">{toPersianDigits(String(row.line))}</td>
                        <td className="px-3 py-1.5 text-neutral-90">{row.fullName || "—"}</td>
                        <td className="px-3 py-1.5 text-neutral-70" dir="ltr">
                          {row.phone || "—"}
                        </td>
                        <td className="px-3 py-1.5 text-neutral-60">{row.branchName || "—"}</td>
                        <td className="px-3 py-1.5">
                          <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", stateTone[row.state])}>{stateLabel[row.state]}</span>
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
      </Card>

      <Card className="p-4">
        <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-neutral-90">
          <AlertTriangle className="size-4 text-warning" strokeWidth={1.9} aria-hidden="true" />
          موارد ناموفق
        </p>
        <p className="mb-2 text-[11px] text-neutral-50">هر سطری که ثبت نشد، با دلیل، در مرکز موارد ناموفق می‌ماند.</p>
        <Link href="/panel/crm/failures" className="text-[11px] text-primary-50">
          دیدن مرکز موارد ناموفق
        </Link>
      </Card>

      {history.length ? (
        <Card className="p-4">
          <p className="mb-2 text-sm font-semibold text-neutral-90">فایل‌های اخیر</p>
          <div className="flex flex-col gap-1">
            {history.map((item) => (
              <p key={item.id} className="text-[10px] text-neutral-50">
                <span className="text-neutral-70">{item.fileName}</span> — {toPersianDigits(String(item.rows))} سطر —{" "}
                {item.appliedAt ? `ثبت‌شده در ${formatJalaliDateTime(item.appliedAt)}` : "ثبت نشده"}
              </p>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
