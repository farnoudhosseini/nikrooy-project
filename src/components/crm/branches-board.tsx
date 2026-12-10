"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Loader2, Pencil, Plus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { controlClass } from "@/components/students/fields";
import { formatJalaliDate } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import { saveBranchAction, setBranchActiveAction } from "@/lib/crm/actions";
import type { Branch } from "@/lib/crm/types";

// farnoudhosseini */ Branches screen. Only the admin sees the buttons; the server refuses the same calls for
// every other role.
export function BranchesBoard({ initial, managers, canManage }: { initial: Branch[]; managers: { id: string; name: string }[]; canManage: boolean }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [editing, setEditing] = useState<Branch | "new" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmId, setConfirmId] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => setRows(initial), [initial]);

  const toggle = async (branch: Branch) => {
    setBusy(true);
    const result = await setBranchActiveAction(branch.id, !branch.active);
    setBusy(false);
    setConfirmId("");

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setNotice(branch.active ? "شعبه غیرفعال شد." : "شعبه فعال شد.");
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-wrap items-center gap-2 p-4">
        <p className="text-[11px] text-neutral-50">
          {toPersianDigits(String(rows.length))} شعبه — {toPersianDigits(String(rows.filter((branch) => branch.active).length))} فعال
        </p>

        {canManage ? (
          <button
            type="button"
            onClick={() => setEditing("new")}
            className="ms-auto inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white transition hover:bg-primary-60"
          >
            <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
            شعبهٔ جدید
          </button>
        ) : null}
      </Card>

      {error ? <p className="text-[11px] font-medium text-error">{error}</p> : null}
      {notice ? <p className="text-[11px] font-medium text-success">{notice}</p> : null}

      <Card className="p-0">
        {rows.length === 0 ? (
          <div className="flex min-h-40 flex-col items-center justify-center gap-2 p-6 text-center">
            <Building2 className="size-6 text-neutral-30" strokeWidth={1.6} aria-hidden="true" />
            <p className="text-xs text-neutral-50">شعبه‌ای ثبت نشده است.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-right text-[11px]">
              <thead className="bg-neutral-4 text-neutral-60">
                <tr>
                  <th className="px-3 py-2 font-medium">کد</th>
                  <th className="px-3 py-2 font-medium">نام شعبه</th>
                  <th className="px-3 py-2 font-medium">مدیر فروش</th>
                  <th className="px-3 py-2 font-medium">کاربران فعال</th>
                  <th className="px-3 py-2 font-medium">تاریخ ایجاد</th>
                  <th className="px-3 py-2 font-medium">وضعیت</th>
                  {canManage ? <th className="px-3 py-2 font-medium">عملیات</th> : null}
                </tr>
              </thead>
              <tbody>
                {rows.map((branch) => (
                  <tr key={branch.id} className={cn("border-t border-neutral-10", !branch.active && "text-neutral-40")}>
                    <td className="px-3 py-2" dir="ltr">
                      {branch.code}
                    </td>
                    <td className="px-3 py-2 font-medium text-neutral-90">{branch.name}</td>
                    <td className="px-3 py-2 text-neutral-60">{branch.managerName || "—"}</td>
                    <td className="px-3 py-2">{toPersianDigits(String(branch.users))}</td>
                    <td className="px-3 py-2 text-neutral-60">{formatJalaliDate(branch.createdAt)}</td>
                    <td className="px-3 py-2">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-medium",
                          branch.active ? "bg-success/10 text-success" : "bg-neutral-10 text-neutral-50",
                        )}
                      >
                        {branch.active ? "فعال" : "غیرفعال"}
                      </span>
                    </td>
                    {canManage ? (
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditing(branch)}
                            className="inline-flex items-center gap-1 rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
                          >
                            <Pencil className="size-3" strokeWidth={1.9} aria-hidden="true" />
                            ویرایش
                          </button>

                          {confirmId === branch.id ? (
                            <span className="flex items-center gap-1">
                              <span className="text-[10px] text-warning">مطمئنی؟</span>
                              <button type="button" onClick={() => setConfirmId("")} className="rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60">
                                نه
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void toggle(branch)}
                                className="rounded-lg bg-warning px-2 py-1 text-[10px] font-semibold text-white disabled:opacity-50"
                              >
                                بله
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmId(branch.id)}
                              className="rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60 transition hover:border-warning hover:text-warning"
                            >
                              {branch.active ? "غیرفعال" : "فعال"}
                            </button>
                          )}
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {editing ? (
        <BranchDialog
          branch={editing === "new" ? null : editing}
          managers={managers}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            setNotice(message);
            setError("");
            router.refresh();
          }}
          onError={setError}
        />
      ) : null}
    </div>
  );
}

function BranchDialog({
  branch,
  managers,
  onClose,
  onSaved,
  onError,
}: {
  branch: Branch | null;
  managers: { id: string; name: string }[];
  onClose: () => void;
  onSaved: (message: string) => void;
  onError: (message: string) => void;
}) {
  const [code, setCode] = useState(branch?.code ?? "");
  const [name, setName] = useState(branch?.name ?? "");
  const [managerId, setManagerId] = useState(branch?.managerId ?? "");
  const [phone, setPhone] = useState(branch?.phone ?? "");
  const [address, setAddress] = useState(branch?.address ?? "");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    const result = await saveBranchAction({ id: branch?.id, code, name, managerId, phone, address });
    setSaving(false);

    if (!result.ok) {
      onError(result.error);
      return;
    }

    onSaved(branch ? "شعبه ویرایش شد." : "شعبه ساخته شد.");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-90/40 p-3" role="dialog" aria-modal="true">
      <Card className="w-full max-w-md p-4">
        <p className="mb-3 text-sm font-semibold text-neutral-90">{branch ? "ویرایش شعبه" : "شعبهٔ جدید"}</p>

        <div className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-neutral-60">کد شعبه</span>
              <input value={code} onChange={(event) => setCode(event.target.value)} dir="ltr" className={controlClass} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-neutral-60">نام شعبه</span>
              <input value={name} onChange={(event) => setName(event.target.value)} className={controlClass} />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">مدیر فروش</span>
            <select value={managerId} onChange={(event) => setManagerId(event.target.value)} className={controlClass}>
              <option value="">بدون مدیر</option>
              {managers.map((manager) => (
                <option key={manager.id} value={manager.id}>
                  {manager.name}
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-neutral-60">تلفن</span>
              <input value={phone} onChange={(event) => setPhone(event.target.value)} dir="ltr" className={controlClass} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-neutral-60">نشانی</span>
              <input value={address} onChange={(event) => setAddress(event.target.value)} className={controlClass} />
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
