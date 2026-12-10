"use client";

// farnoudhosseini */ The assistant screen: ask, read the answer, and keep the history of this account. A local
// answer is marked, so nobody thinks a model wrote it.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { controlClass } from "@/components/students/fields";
import { formatJalaliDateTime } from "@/lib/maz/format";
import { askAssistantAction, clearAssistantAction } from "@/lib/crm/assistant-actions";
import type { AssistantMessage } from "@/lib/crm/types";

export function AssistantBoard({
  history,
  model,
  samples,
}: {
  history: AssistantMessage[];
  model: boolean;
  samples: string[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState(history);
  const [question, setQuestion] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => setRows(history), [history]);

  const ask = async () => {
    setBusy(true);
    setError("");
    const result = await askAssistantAction(question);
    setBusy(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setQuestion("");
    setRows((current) => [result.data, ...current]);
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-4">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] text-neutral-60">پرسش شما</span>
          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            rows={2}
            placeholder="مثلاً: پیگیری‌های گذشته از موعد را نشان بده"
            className={controlClass}
          />
        </label>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1">
            {samples.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setQuestion(sample)}
                className="rounded-full border border-neutral-10 px-2 py-1 text-[10px] text-neutral-50 transition hover:border-primary-30 hover:text-primary-50"
              >
                {sample}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void ask()}
            disabled={busy || question.trim().length < 3}
            className="ms-auto inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white transition hover:bg-primary-60 disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-3.5 animate-spin" strokeWidth={2} aria-hidden="true" /> : <Sparkles className="size-3.5" strokeWidth={1.9} aria-hidden="true" />}
            بپرس
          </button>
        </div>

        <p className="mt-2 text-[10px] text-neutral-40">
          {model
            ? "پاسخ با مدل هوش مصنوعی و از روی خلاصهٔ اعداد مجاز شما ساخته می‌شود."
            : "کلید مدل تنظیم نشده است؛ پاسخ‌ها محلی و از روی همان اعداد ساخته می‌شوند."}
        </p>

        {error ? <p className="mt-2 text-[11px] font-medium text-error">{error}</p> : null}
      </Card>

      <Card className="p-0">
        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <p className="text-sm font-semibold text-neutral-90">تاریخچهٔ پرسش‌های من</p>
          {rows.length > 0 ? (
            <button
              type="button"
              onClick={async () => {
                await clearAssistantAction();
                setRows([]);
                router.refresh();
              }}
              className="inline-flex items-center gap-1 text-[10px] text-neutral-40 transition hover:text-error"
            >
              <Trash2 className="size-3" strokeWidth={1.9} aria-hidden="true" />
              پاک کردن
            </button>
          ) : null}
        </div>

        {rows.length === 0 ? (
          <p className="px-3 py-6 text-center text-[11px] text-neutral-40">هنوز پرسشی ثبت نشده است.</p>
        ) : (
          <div className="flex flex-col divide-y divide-neutral-10">
            {rows.map((row) => (
              <div key={row.id} className="flex flex-col gap-1 px-3 py-2">
                <p className="text-[11px] font-medium text-neutral-90">{row.question}</p>
                <p className="whitespace-pre-line text-[11px] leading-6 text-neutral-70">{row.body}</p>
                <p className="text-[9px] text-neutral-40">
                  {row.source === "model" ? "پاسخ مدل" : "پاسخ محلی"} — {formatJalaliDateTime(row.at)}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
