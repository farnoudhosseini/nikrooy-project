"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, Pencil, Plus, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { controlClass } from "@/components/students/fields";
import { toPersianDigits } from "@/lib/persian-date";
import { crmRoles, roleLabels, roleNotes, type CrmRole } from "@/lib/crm/permissions";
import { saveUserAction, setUserActiveAction } from "@/lib/crm/actions";
import { setUserPasswordAction } from "@/lib/crm/auth-actions";
import type { CrmUser } from "@/lib/crm/types";

const roleTone: Record<CrmRole, string> = {
  admin: "bg-primary-10 text-primary-70",
  sales_manager: "bg-success/10 text-success",
  sales_agent: "bg-neutral-10 text-neutral-70",
  accountant: "bg-warning/10 text-warning",
  observer: "bg-neutral-10 text-neutral-50",
};

// farnoudhosseini */ Users screen. Each account has a real username and password, so the person signs in himself
// and the permissions act on that account.
export function UsersBoard({
  initial,
  branches,
  canManage,
  currentUserId,
}: {
  initial: CrmUser[];
  branches: { id: string; name: string; active: boolean }[];
  canManage: boolean;
  currentUserId: string;
}) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [editing, setEditing] = useState<CrmUser | "new" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");
  const [passwordFor, setPasswordFor] = useState<CrmUser | null>(null);

  useEffect(() => setRows(initial), [initial]);

  const toggle = async (user: CrmUser) => {
    setBusyId(user.id);
    const result = await setUserActiveAction(user.id, !user.active);
    setBusyId("");

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setNotice(user.active ? "کاربر غیرفعال شد." : "کاربر فعال شد.");
    setError("");
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-wrap items-center gap-2 p-4">
        <p className="text-[11px] text-neutral-50">
          {toPersianDigits(String(rows.length))} کاربر — {toPersianDigits(String(rows.filter((user) => user.active).length))} فعال
        </p>

        {canManage ? (
          <button
            type="button"
            onClick={() => setEditing("new")}
            className="ms-auto inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white transition hover:bg-primary-60"
          >
            <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
            کاربر جدید
          </button>
        ) : null}
      </Card>

      {error ? <p className="text-[11px] font-medium text-error">{error}</p> : null}
      {notice ? <p className="text-[11px] font-medium text-success">{notice}</p> : null}

      <Card className="p-0">
        {rows.length === 0 ? (
          <div className="flex min-h-40 flex-col items-center justify-center gap-2 p-6 text-center">
            <Users className="size-6 text-neutral-30" strokeWidth={1.6} aria-hidden="true" />
            <p className="text-xs text-neutral-50">کاربری در این محدوده نیست.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-right text-[11px]">
              <thead className="bg-neutral-4 text-neutral-60">
                <tr>
                  <th className="px-3 py-2 font-medium">نام</th>
                  <th className="px-3 py-2 font-medium">نام کاربری</th>
                  <th className="px-3 py-2 font-medium">همراه</th>
                  <th className="px-3 py-2 font-medium">نقش</th>
                  <th className="px-3 py-2 font-medium">شعبه</th>
                  <th className="px-3 py-2 font-medium">وضعیت</th>
                  {canManage ? <th className="px-3 py-2 font-medium">عملیات</th> : null}
                </tr>
              </thead>
              <tbody>
                {rows.map((user) => (
                  <tr key={user.id} className={cn("border-t border-neutral-10", !user.active && "text-neutral-40")}>
                    <td className="px-3 py-2 font-medium text-neutral-90">{user.name}</td>
                    <td className="px-3 py-2 text-neutral-60" dir="ltr">
                      {user.username || "—"}
                    </td>
                    <td className="px-3 py-2" dir="ltr">
                      {user.phone ? toPersianDigits(user.phone) : "—"}
                    </td>
                    <td className="px-3 py-2">
                      <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", roleTone[user.role])}>
                        {roleLabels[user.role]}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-neutral-60">{user.branchName || "—"}</td>
                    <td className="px-3 py-2">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-medium",
                          user.active ? "bg-success/10 text-success" : "bg-neutral-10 text-neutral-50",
                        )}
                      >
                        {user.active ? "فعال" : "غیرفعال"}
                      </span>
                    </td>
                    {canManage ? (
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap gap-1">
                          <button
                            type="button"
                            onClick={() => setEditing(user)}
                            className="inline-flex items-center gap-1 rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
                          >
                            <Pencil className="size-3" strokeWidth={1.9} aria-hidden="true" />
                            ویرایش
                          </button>

                          <button
                            type="button"
                            onClick={() => setPasswordFor(user)}
                            className="inline-flex items-center gap-1 rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
                          >
                            <KeyRound className="size-3" strokeWidth={1.9} aria-hidden="true" />
                            گذرواژه
                          </button>

                          {user.id === currentUserId ? (
                            <span className="text-[10px] text-neutral-40">حساب شما</span>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === user.id}
                              onClick={() => void toggle(user)}
                              className="rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60 transition hover:border-warning hover:text-warning disabled:opacity-50"
                            >
                              {user.active ? "غیرفعال" : "فعال"}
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

      {passwordFor ? (
        <PasswordDialog
          user={passwordFor}
          onClose={() => setPasswordFor(null)}
          onSaved={(message) => {
            setPasswordFor(null);
            setNotice(message);
            setError("");
            router.refresh();
          }}
          onError={setError}
        />
      ) : null}

      {editing ? (
        <UserDialog
          user={editing === "new" ? null : editing}
          branches={branches}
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

// farnoudhosseini */ The admin gives a starting password. The person must replace it at the next login, and every
// open session of that account ends.
function PasswordDialog({
  user,
  onClose,
  onSaved,
  onError,
}: {
  user: CrmUser;
  onClose: () => void;
  onSaved: (message: string) => void;
  onError: (message: string) => void;
}) {
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    const result = await setUserPasswordAction(user.id, password);
    setSaving(false);

    if (!result.ok) {
      onError(result.error);
      return;
    }

    onSaved(`گذرواژهٔ ${user.name} تعیین شد. او در ورود بعدی گذرواژهٔ تازه انتخاب می‌کند.`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-90/40 p-3" role="dialog" aria-modal="true">
      <Card className="w-full max-w-sm p-4">
        <p className="mb-1 text-sm font-semibold text-neutral-90">گذرواژهٔ تازه برای {user.name}</p>
        <p className="mb-3 text-[10px] text-neutral-50" dir="ltr">
          {user.username}
        </p>

        <label className="flex flex-col gap-1">
          <span className="text-[11px] text-neutral-60">گذرواژه</span>
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} dir="ltr" className={controlClass} />
          <span className="text-[10px] text-neutral-40">دست‌کم ۱۰ نویسه، با حرف لاتین و رقم.</span>
        </label>

        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="h-9 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60">
            بستن
          </button>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={saving || password.length < 10}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white disabled:opacity-50"
          >
            {saving ? <Loader2 className="size-3.5 animate-spin" strokeWidth={2} aria-hidden="true" /> : null}
            ثبت
          </button>
        </div>
      </Card>
    </div>
  );
}

function UserDialog({
  user,
  branches,
  onClose,
  onSaved,
  onError,
}: {
  user: CrmUser | null;
  branches: { id: string; name: string; active: boolean }[];
  onClose: () => void;
  onSaved: (message: string) => void;
  onError: (message: string) => void;
}) {
  const [name, setName] = useState(user?.name ?? "");
  const [username, setUsername] = useState(user?.username ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [role, setRole] = useState<CrmRole>(user?.role ?? "sales_agent");
  const [branchId, setBranchId] = useState(user?.branchId ?? "");
  const [active, setActive] = useState(user?.active ?? true);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    const result = await saveUserAction({ id: user?.id, name, username, phone, role, branchId, active });
    setSaving(false);

    if (!result.ok) {
      onError(result.error);
      return;
    }

    onSaved(user ? "کاربر ویرایش شد." : "کاربر ساخته شد.");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-90/40 p-3" role="dialog" aria-modal="true">
      <Card className="w-full max-w-md p-4">
        <p className="mb-3 text-sm font-semibold text-neutral-90">{user ? "ویرایش کاربر" : "کاربر جدید"}</p>

        <div className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-neutral-60">نام و نام خانوادگی</span>
              <input value={name} onChange={(event) => setName(event.target.value)} className={controlClass} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-neutral-60">شمارهٔ همراه</span>
              <input value={phone} onChange={(event) => setPhone(event.target.value)} dir="ltr" className={controlClass} />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">نام کاربری (برای ورود)</span>
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              dir="ltr"
              placeholder="ali.ahmadi"
              className={controlClass}
            />
            <span className="text-[10px] text-neutral-40">حروف لاتین کوچک، رقم، نقطه یا خط تیره؛ ۳ تا ۳۲ نویسه.</span>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">نقش</span>
            <select value={role} onChange={(event) => setRole(event.target.value as CrmRole)} className={controlClass}>
              {crmRoles.map((item) => (
                <option key={item} value={item}>
                  {roleLabels[item]}
                </option>
              ))}
            </select>
            <span className="text-[10px] text-neutral-40">{roleNotes[role]}</span>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">شعبه</span>
            <select value={branchId} onChange={(event) => setBranchId(event.target.value)} className={controlClass}>
              <option value="">بدون شعبه</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                  {branch.active ? "" : " (غیرفعال)"}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-[11px] text-neutral-60">
            <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} className="size-4 accent-primary-50" />
            حساب فعال است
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
