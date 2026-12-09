"use client";

import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { saveSettingsAction } from "@/lib/maz/actions";
import type { Settings } from "@/lib/maz/types";
import { controlClass } from "@/components/students/fields";

// farnoudhosseini */ Status lists are edited as one name per line; the two fixed delivery names must stay.
export function SettingsBoard({ initial }: { initial: Settings }) {
  const [orderStatuses, setOrderStatuses] = useState(initial.orderStatuses.join("\n"));
  const [deliveryStatuses, setDeliveryStatuses] = useState(initial.deliveryStatuses.join("\n"));
  const [threshold, setThreshold] = useState(String(initial.lowStockThreshold));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const save = async () => {
    setSaving(true);
    setMessage("");
    const result = await saveSettingsAction({
      orderStatuses: orderStatuses.split("\n").map((item) => item.trim()).filter(Boolean),
      deliveryStatuses: deliveryStatuses.split("\n").map((item) => item.trim()).filter(Boolean),
      lowStockThreshold: Number(threshold),
    });
    setSaving(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setError("");
    setMessage("تنظیمات ذخیره شد.");
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="grid gap-4 p-4 md:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] font-medium text-neutral-70">وضعیت‌های سفارش (هر خط یکی)</span>
          <textarea value={orderStatuses} onChange={(event) => setOrderStatuses(event.target.value)} rows={6} className={cn(controlClass, "h-auto py-2 leading-6")} />
          <span className="text-[10px] text-neutral-40">«لغو شد» باید در لیست بماند، چون موجودی را برمی‌گرداند.</span>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] font-medium text-neutral-70">وضعیت‌های تحویل هر کتاب (هر خط یکی)</span>
          <textarea value={deliveryStatuses} onChange={(event) => setDeliveryStatuses(event.target.value)} rows={6} className={cn(controlClass, "h-auto py-2 leading-6")} />
          <span className="text-[10px] text-neutral-40">«تحویل داده شد» و «مشکل در تحویل» باید بمانند؛ اولی پیش‌فرض هر کتاب تازه است.</span>
        </label>
      </Card>

      <Card className="flex flex-wrap items-end gap-3 p-4">
        <label className="flex w-48 flex-col gap-1.5">
          <span className="text-[11px] font-medium text-neutral-70">آستانهٔ کم‌موجودی</span>
          <input value={threshold} onChange={(event) => setThreshold(event.target.value.replace(/[^\d]/g, ""))} inputMode="numeric" className={controlClass} />
        </label>

        <button
          type="button"
          onClick={() => void save()}
          disabled={saving}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary-50 px-4 text-xs font-semibold text-white disabled:opacity-50"
        >
          {saving ? <Loader2 className="size-4 animate-spin" strokeWidth={2} aria-hidden="true" /> : <Save className="size-4" strokeWidth={1.9} aria-hidden="true" />}
          ذخیره تنظیمات
        </button>

        {message ? <span className="text-[11px] font-medium text-success">{message}</span> : null}
        {error ? <span className="text-[11px] font-medium text-error">{error}</span> : null}
      </Card>
    </div>
  );
}
