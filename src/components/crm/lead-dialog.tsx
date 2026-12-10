"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { controlClass } from "@/components/students/fields";
import { saveLeadAction } from "@/lib/crm/leads-actions";
import type { Lead } from "@/lib/crm/types";

// farnoudhosseini */ One form for a new lead and for the basic fields of an old one. The server checks the phone
// again and refuses a duplicate, even if the browser skips this screen.
export function LeadDialog({
  lead,
  branches,
  onClose,
  onSaved,
  onError,
}: {
  lead: Lead | null;
  branches: { id: string; name: string }[];
  onClose: () => void;
  onSaved: (message: string) => void;
  onError: (message: string) => void;
}) {
  const [fullName, setFullName] = useState(lead?.fullName ?? "");
  const [phone, setPhone] = useState(lead?.phone ?? "");
  const [grade, setGrade] = useState(lead?.grade ?? "");
  const [city, setCity] = useState(lead?.city ?? "");
  const [source, setSource] = useState(lead?.source ?? "");
  const [intent, setIntent] = useState(lead?.intent ?? "");
  const [branchId, setBranchId] = useState(lead?.branchId ?? branches[0]?.id ?? "");
  const [guardianName, setGuardianName] = useState(lead?.guardianName ?? "");
  const [guardianPhone, setGuardianPhone] = useState(lead?.guardianPhone ?? "");
  const [note, setNote] = useState(lead?.note ?? "");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    const result = await saveLeadAction({
      id: lead?.id,
      fullName,
      phone,
      grade,
      city,
      source,
      intent,
      branchId,
      guardianName,
      guardianPhone,
      note,
    });
    setSaving(false);

    if (!result.ok) {
      onError(result.error);
      return;
    }

    onSaved(lead ? "سرنخ ویرایش شد." : `سرنخ ${result.data.code} ساخته شد.`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-neutral-90/40 p-3 sm:items-center" role="dialog" aria-modal="true">
      <Card className="my-4 w-full max-w-lg p-4">
        <p className="mb-3 text-sm font-semibold text-neutral-90">{lead ? `ویرایش سرنخ ${lead.code}` : "سرنخ جدید"}</p>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">نام و نام خانوادگی</span>
            <input value={fullName} onChange={(event) => setFullName(event.target.value)} className={controlClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">شمارهٔ همراه</span>
            <input value={phone} onChange={(event) => setPhone(event.target.value)} dir="ltr" inputMode="tel" className={controlClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">پایه</span>
            <input value={grade} onChange={(event) => setGrade(event.target.value)} placeholder="مثلاً دهم" className={controlClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">شهر</span>
            <input value={city} onChange={(event) => setCity(event.target.value)} className={controlClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">منبع آشنایی</span>
            <input value={source} onChange={(event) => setSource(event.target.value)} placeholder="مثلاً اینستاگرام" className={controlClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">علاقه‌مندی</span>
            <input value={intent} onChange={(event) => setIntent(event.target.value)} className={controlClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">شعبه</span>
            <select value={branchId} onChange={(event) => setBranchId(event.target.value)} className={controlClass}>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">همراه ولی</span>
            <input value={guardianPhone} onChange={(event) => setGuardianPhone(event.target.value)} dir="ltr" inputMode="tel" className={controlClass} />
          </label>
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-[11px] text-neutral-60">نام ولی</span>
            <input value={guardianName} onChange={(event) => setGuardianName(event.target.value)} className={controlClass} />
          </label>
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-[11px] text-neutral-60">توضیح</span>
            <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={2} className={controlClass} />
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
