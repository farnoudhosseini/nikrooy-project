"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { Card } from "@/components/ui/card";
import { controlClass } from "@/components/students/fields";
import { formatJalaliDateTime } from "@/lib/maz/format";
import { saveSettingsAction } from "@/lib/crm/actions";
import type { CrmSettings, ManagerBasis } from "@/lib/crm/types";

const basisLabels: Record<ManagerBasis, string> = {
  sales: "مجموع فروش کارشناسان",
  commission: "مجموع پورسانت کارشناسان",
};

// farnoudhosseini */ Base rules of Sayareh. The commission rate of each person stays with the admin, and each
// change keeps the old value in the settings history.
export function SettingsForm({
  initial,
  history,
}: {
  initial: CrmSettings;
  history: { key: string; before: string | null; after: string; at: string }[];
}) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const update = <K extends keyof CrmSettings>(key: K, value: CrmSettings[K]) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async () => {
    setSaving(true);
    const result = await saveSettingsAction(form);
    setSaving(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setError("");
    setNotice("تنظیمات ذخیره شد.");
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-4">
        <p className="mb-3 text-sm font-semibold text-neutral-90">قواعد پایه</p>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">بازهٔ انتساب ثبت‌نام (روز)</span>
            <input
              value={String(form.assignmentWindowDays)}
              onChange={(event) => update("assignmentWindowDays", Number(event.target.value.replace(/[^\d]/g, "") || 0))}
              inputMode="numeric"
              className={controlClass}
            />
            <span className="text-[10px] text-neutral-40">در این بازه، آخرین کارشناس تماس‌گیرنده پیشنهاد می‌شود.</span>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">نرخ پیش‌فرض پورسانت کارشناس (درصد)</span>
            <input
              value={String(form.defaultCommissionRate)}
              onChange={(event) => update("defaultCommissionRate", Number(event.target.value.replace(/[^\d.]/g, "") || 0))}
              inputMode="decimal"
              className={controlClass}
            />
            <span className="text-[10px] text-neutral-40">برای کارشناسی که نرخ اختصاصی ندارد؛ نرخ هر کارشناس را مدیر کل تعیین می‌کند.</span>
          </label>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">مبنای پورسانت مدیر فروش</span>
            <select
              value={form.managerCommissionBasis}
              onChange={(event) => update("managerCommissionBasis", event.target.value as ManagerBasis)}
              className={controlClass}
            >
              {(Object.keys(basisLabels) as ManagerBasis[]).map((basis) => (
                <option key={basis} value={basis}>
                  {basisLabels[basis]}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">نرخ پورسانت مدیر فروش (درصد)</span>
            <input
              value={String(form.managerCommissionRate)}
              onChange={(event) => update("managerCommissionRate", Number(event.target.value.replace(/[^\d.]/g, "") || 0))}
              inputMode="decimal"
              className={controlClass}
            />
          </label>
        </div>

        <label className="mt-3 flex flex-col gap-1">
          <span className="text-[11px] text-neutral-60">یادداشت قواعد پورسانت</span>
          <textarea
            value={form.commissionNote}
            onChange={(event) => update("commissionNote", event.target.value)}
            rows={2}
            className={controlClass}
          />
        </label>

        <label className="mt-3 flex items-center gap-2 text-[11px] text-neutral-60">
          <input
            type="checkbox"
            checked={form.assistantEnabled}
            onChange={(event) => update("assistantEnabled", event.target.checked)}
            className="size-4 accent-primary-50"
          />
          دستیار هوش مصنوعی برای همهٔ نقش‌ها باز باشد
        </label>

        {error ? <p className="mt-3 text-[11px] font-medium text-error">{error}</p> : null}
        {notice ? <p className="mt-3 text-[11px] font-medium text-success">{notice}</p> : null}

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => void submit()}
            disabled={saving}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white disabled:opacity-50"
          >
            {saving ? <Loader2 className="size-4 animate-spin" strokeWidth={2} aria-hidden="true" /> : <Save className="size-4" strokeWidth={2} aria-hidden="true" />}
            ذخیرهٔ تنظیمات
          </button>
        </div>
      </Card>

      <Card className="p-4">
        <p className="mb-3 text-sm font-semibold text-neutral-90">آخرین تغییرها</p>

        {history.length === 0 ? (
          <p className="text-xs text-neutral-50">هنوز تغییری در تنظیمات ثبت نشده است.</p>
        ) : (
          <div className="flex flex-col gap-1">
            {history.map((item, index) => (
              <p key={`${item.key}-${index}`} className="text-[10px] text-neutral-50">
                <span className="text-neutral-70" dir="ltr">
                  {item.key}
                </span>{" "}
                — از «{item.before ?? "—"}» به «{item.after}» — {formatJalaliDateTime(item.at)}
              </p>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
