"use client";

// farnoudhosseini */ Registration files in the CRM. The browser reads the files of the student section and sends
// them for matching; a doubt goes to a person, and a wrong match can be canceled with a reason.
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Link2, Loader2, RefreshCw, Search, XCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { controlClass } from "@/components/students/fields";
import { formatJalaliDateTime } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import { listRegistrations as listStudentRegistrations } from "@/lib/students/store";
import { cancelRegistrationAction, resolveRegistrationAction, searchLeadsForMatchAction } from "@/lib/crm/registrations-actions";
import type { ActionResult, CrmRegistration, RegistrationCandidate, RegistrationSyncOutcome } from "@/lib/crm/types";

const statusTone: Record<CrmRegistration["status"], string> = {
  matched: "bg-success/10 text-success",
  manual: "bg-primary-5 text-primary-50",
  ambiguous: "bg-warning/10 text-warning",
  pending: "bg-neutral-10 text-neutral-60",
  canceled: "bg-error/10 text-error",
};

const statusLabel: Record<CrmRegistration["status"], string> = {
  matched: "تطبیق خودکار",
  manual: "انتساب دستی",
  ambiguous: "چند گزینه",
  pending: "بدون تطبیق",
  canceled: "لغو‌شده",
};

const kindLabel: Record<CrmRegistration["matchKind"], string> = {
  phone: "شمارهٔ همراه",
  name: "نام",
  details: "مشخصات",
  none: "—",
};

export function RegistrationsBoard({ rows, canMatch }: { rows: CrmRegistration[]; canMatch: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [assigning, setAssigning] = useState("");
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<RegistrationCandidate[]>([]);
  const [canceling, setCanceling] = useState("");
  const [reason, setReason] = useState("");

  const sync = async () => {
    setBusy("sync");
    setError("");
    setNotice("");

    const registrations = await listStudentRegistrations();
    const response = await fetch("/api/crm/registrations/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: registrations.map((item) => ({
          id: item.id,
          studentNumber: item.studentNumber,
          firstName: item.firstName,
          lastName: item.lastName,
          fatherName: item.fatherName,
          studentPhone: item.studentPhone,
          fatherPhone: item.fatherPhone,
          motherPhone: item.motherPhone,
          referrer: item.referrer,
          productId: item.productId,
          registered: item.registered,
          createdAt: item.createdAt,
        })),
      }),
    });

    const result = (await response.json()) as ActionResult<RegistrationSyncOutcome>;
    setBusy("");

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setNotice(
      `${toPersianDigits(String(result.data.total))} ثبت‌نام بررسی شد: ${toPersianDigits(String(result.data.matched))} تطبیق، ${toPersianDigits(String(result.data.ambiguous))} چند گزینه، ${toPersianDigits(String(result.data.pending))} بدون تطبیق، ${toPersianDigits(String(result.data.updated))} تکراری و ${toPersianDigits(String(result.data.rematched))} تطبیق تازه از همگام‌سازی‌های قبل.`,
    );
    router.refresh();
  };

  const assign = async (registrationId: string, leadId: string) => {
    setBusy(`assign-${registrationId}`);
    setError("");
    const result = await resolveRegistrationAction(registrationId, leadId);
    setBusy("");

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setAssigning("");
    setFound([]);
    setQuery("");
    setNotice("سرنخ انتخاب‌شده به این ثبت‌نام وصل شد.");
    router.refresh();
  };

  const cancel = async (registrationId: string) => {
    setBusy(`cancel-${registrationId}`);
    setError("");
    const result = await cancelRegistrationAction(registrationId, reason);
    setBusy("");

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setCanceling("");
    setReason("");
    setNotice("ثبت‌نام لغو شد و وضعیت قبلی سرنخ برگشت.");
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-wrap items-center gap-2 p-4">
        {canMatch ? (
          <button
            type="button"
            disabled={busy === "sync"}
            onClick={() => void sync()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white disabled:opacity-50"
          >
            {busy === "sync" ? <Loader2 className="size-3.5 animate-spin" strokeWidth={2} aria-hidden="true" /> : <RefreshCw className="size-3.5" strokeWidth={2} aria-hidden="true" />}
            همگام‌سازی با بخش ثبت‌نام
          </button>
        ) : null}

        <p className="text-[11px] text-neutral-50">
          {toPersianDigits(String(rows.length))} ثبت‌نام در CRM
        </p>
      </Card>

      {error ? <p className="text-[11px] font-medium text-error">{error}</p> : null}
      {notice ? <p className="text-[11px] font-medium text-success">{notice}</p> : null}

      <Card className="p-0">
        {rows.length === 0 ? (
          <p className="p-6 text-center text-xs text-neutral-50">هنوز ثبت‌نامی همگام نشده است.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-right text-[11px]">
              <thead className="bg-neutral-4 text-neutral-60">
                <tr>
                  <th className="px-3 py-2 font-medium">دانش‌آموز</th>
                  <th className="px-3 py-2 font-medium">همراه</th>
                  <th className="px-3 py-2 font-medium">شمارهٔ پرونده</th>
                  <th className="px-3 py-2 font-medium">وضعیت</th>
                  <th className="px-3 py-2 font-medium">سرنخ</th>
                  <th className="px-3 py-2 font-medium">همگام‌سازی</th>
                  <th className="px-3 py-2 font-medium">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-t border-neutral-10 align-top">
                    <td className="px-3 py-2">
                      <p className="font-medium text-neutral-90">{row.fullName}</p>
                      {row.referrer ? <p className="text-[10px] text-neutral-40">معرف: {row.referrer}</p> : null}
                    </td>
                    <td className="px-3 py-2 text-neutral-60" dir="ltr">
                      {row.phone || row.guardianPhone || "—"}
                    </td>
                    <td className="px-3 py-2 text-neutral-50" dir="ltr">
                      {row.studentNumber || "—"}
                    </td>
                    <td className="px-3 py-2">
                      <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", statusTone[row.status])}>{statusLabel[row.status]}</span>
                      {row.matchKind !== "none" ? <p className="mt-1 text-[10px] text-neutral-40">از راه {kindLabel[row.matchKind]}</p> : null}
                      {row.note ? <p className="mt-1 text-[10px] text-neutral-40">{row.note}</p> : null}
                    </td>
                    <td className="px-3 py-2">
                      {row.leadId ? (
                        <Link href={`/panel/crm/leads/${row.leadId}`} className="text-primary-50">
                          {row.leadName || row.leadCode}
                        </Link>
                      ) : (
                        <div className="flex flex-col gap-1">
                          {row.candidates.map((candidate) => (
                            <button
                              key={candidate.id}
                              type="button"
                              disabled={!canMatch || busy === `assign-${row.id}`}
                              onClick={() => void assign(row.id, candidate.id)}
                              className="text-[10px] text-primary-50 disabled:opacity-50"
                            >
                              {candidate.code} — {candidate.fullName}
                            </button>
                          ))}
                          {row.candidates.length === 0 ? <span className="text-[10px] text-neutral-40">—</span> : null}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2 text-[10px] text-neutral-50">{formatJalaliDateTime(row.createdAt)}</td>
                    <td className="px-3 py-2">
                      {canMatch && row.status !== "canceled" ? (
                        <div className="flex flex-col gap-1">
                          {assigning === row.id ? (
                            <div className="flex flex-col gap-1">
                              <span className="flex items-center gap-1">
                                <input
                                  value={query}
                                  onChange={(event) => setQuery(event.target.value)}
                                  placeholder="نام یا شماره"
                                  className={cn(controlClass, "h-8 w-32 text-[10px]")}
                                />
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const list = await searchLeadsForMatchAction(query);
                                    setFound(list);
                                  }}
                                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-10 px-2 text-[10px] text-neutral-60"
                                >
                                  <Search className="size-3" strokeWidth={2} aria-hidden="true" />
                                </button>
                              </span>
                              {found.map((lead) => (
                                <button
                                  key={lead.id}
                                  type="button"
                                  disabled={busy === `assign-${row.id}`}
                                  onClick={() => void assign(row.id, lead.id)}
                                  className="inline-flex items-center gap-1 text-[10px] text-primary-50 disabled:opacity-50"
                                >
                                  <Link2 className="size-3" strokeWidth={2} aria-hidden="true" />
                                  {lead.code} — {lead.fullName}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <button type="button" onClick={() => { setAssigning(row.id); setFound([]); setQuery(""); }} className="text-[10px] text-primary-50">
                              انتساب دستی
                            </button>
                          )}

                          {canceling === row.id ? (
                            <span className="flex items-center gap-1">
                              <input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="دلیل لغو" className={cn(controlClass, "h-8 w-28 text-[10px]")} />
                              <button type="button" disabled={busy === `cancel-${row.id}`} onClick={() => void cancel(row.id)} className="text-[10px] text-error">
                                تأیید
                              </button>
                            </span>
                          ) : (
                            <button type="button" onClick={() => setCanceling(row.id)} className="inline-flex items-center gap-1 text-[10px] text-warning">
                              <XCircle className="size-3" strokeWidth={2} aria-hidden="true" />
                              لغو ثبت‌نام
                            </button>
                          )}
                        </div>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
