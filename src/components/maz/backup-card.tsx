"use client";

import { useState } from "react";
import { DatabaseBackup, Download, FileUp, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { ActionResult } from "@/lib/maz/types";

// farnoudhosseini */ Backup card: one file out, one checked file back. The server keeps a safety copy first.
export function BackupCard() {
  const [file, setFile] = useState<File | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const restore = async () => {
    if (!file) return;
    setRestoring(true);
    setError("");
    setNotice("");

    const form = new FormData();
    form.set("file", file);
    const response = await fetch("/api/maz/backup", { method: "POST", body: form });
    const result = (await response.json()) as ActionResult<{ bytes: number; tables: number }>;
    setRestoring(false);
    setConfirm(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setNotice("پایگاه‌دادهٔ کتاب‌داری بازیابی شد.");
    setFile(null);
  };

  return (
    <Card className="p-4">
      <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-neutral-90">
        <DatabaseBackup className="size-4" strokeWidth={1.9} aria-hidden="true" />
        پشتیبان‌گیری و بازیابی
      </p>
      <p className="mb-3 text-[11px] leading-5 text-neutral-50">
        پشتیبان یک فایل SQLite است. بازیابی، دادهٔ فعلی را جایگزین می‌کند؛ پیش از جایگزینی یک نسخهٔ ایمنی کنار فایل اصلی ذخیره می‌شود.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <a
          href="/api/maz/backup"
          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white transition hover:bg-primary-60"
        >
          <Download className="size-4" strokeWidth={2} aria-hidden="true" />
          دانلود پشتیبان
        </a>

        <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50">
          <FileUp className="size-4" strokeWidth={1.9} aria-hidden="true" />
          {file ? file.name : "انتخاب فایل پشتیبان"}
          <input
            type="file"
            accept=".sqlite,.db,application/x-sqlite3"
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              setConfirm(false);
            }}
            className="hidden"
          />
        </label>

        {file ? (
          confirm ? (
            <span className="flex items-center gap-2">
              <span className="text-[10px] text-warning">بازیابی، دادهٔ فعلی را جایگزین می‌کند.</span>
              <button type="button" onClick={() => setConfirm(false)} className="h-9 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60">
                نه
              </button>
              <button
                type="button"
                onClick={() => void restore()}
                disabled={restoring}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-warning px-3 text-[11px] font-semibold text-white disabled:opacity-50"
              >
                {restoring ? <Loader2 className="size-3.5 animate-spin" strokeWidth={2} aria-hidden="true" /> : null}
                بله، بازیابی کن
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirm(true)}
              className="h-10 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60 transition hover:border-warning hover:text-warning"
            >
              بازیابی این فایل
            </button>
          )
        ) : null}
      </div>

      {error ? <p className="mt-3 text-[11px] font-medium text-error">{error}</p> : null}
      {notice ? <p className="mt-3 text-[11px] font-medium text-success">{notice}</p> : null}
    </Card>
  );
}
