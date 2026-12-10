"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GitMerge, Loader2, Phone, RotateCcw, Send, UserRoundCheck } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { controlClass } from "@/components/students/fields";
import { formatJalaliDateTime } from "@/lib/maz/format";
import { actionLabels, entityLabels } from "@/lib/crm/audit-labels";
import { leadStageLabels, leadStages, leadStageTones, type LeadStage } from "@/lib/crm/lead-stages";
import {
  addLeadNoteAction,
  archiveLeadAction,
  assignLeadAction,
  mergeLeadAction,
  requestLeadArchiveAction,
  restoreLeadAction,
  setLeadStageAction,
} from "@/lib/crm/leads-actions";
import { LeadDialog } from "@/components/crm/lead-dialog";
import { LeadOperations } from "@/components/crm/lead-operations";
import type { AuditEntry, Followup, Lead, LeadContact, LeadNote, MergeCandidate } from "@/lib/crm/types";

type Caps = {
  editBase: boolean;
  assign: boolean;
  archive: boolean;
  requestArchive: boolean;
  addNote: boolean;
  changeStage: boolean;
  merge: boolean;
  contact: boolean;
  followup: boolean;
};

// farnoudhosseini */ The lead file: who owns it, which stage it is in, every note and every change. Buttons
// appear only when the role allows them; the server checks again on each call.
export function LeadDetail({
  lead,
  owners,
  notes,
  history,
  branches,
  caps,
  mergeCandidates,
  contacts,
  followups,
}: {
  lead: Lead;
  owners: { id: string; name: string }[];
  notes: LeadNote[];
  history: AuditEntry[];
  branches: { id: string; name: string }[];
  caps: Caps;
  mergeCandidates: MergeCandidate[];
  contacts: LeadContact[];
  followups: Followup[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [editing, setEditing] = useState(false);
  const [merging, setMerging] = useState(false);
  const [mergeId, setMergeId] = useState("");

  const run = async (key: string, action: () => Promise<{ ok: boolean; error?: string }>, message: string) => {
    setBusy(key);
    setError("");
    setNotice("");
    const result = await action();
    setBusy("");

    if (!result.ok) {
      setError(result.error ?? "انجام نشد.");
      return false;
    }

    setNotice(message);
    router.refresh();
    return true;
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-4">
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-0">
            <p className="text-[10px] text-neutral-40" dir="ltr">
              {lead.code}
            </p>
            <p className="text-base font-semibold text-neutral-90">{lead.fullName}</p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-neutral-60">
              <span dir="ltr" className="inline-flex items-center gap-1">
                <Phone className="size-3" strokeWidth={1.9} aria-hidden="true" />
                {lead.phone}
              </span>
              <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", leadStageTones[lead.stage])}>{leadStageLabels[lead.stage]}</span>
              {lead.archived ? <span className="rounded-full bg-neutral-10 px-2 py-0.5 text-[10px]">آرشیو</span> : null}
              {lead.mergedInto ? <span className="rounded-full bg-warning/10 px-2 py-0.5 text-[10px] text-warning">ادغام‌شده در پروندهٔ دیگر</span> : null}
            </p>
          </div>

          <div className="ms-auto flex flex-wrap items-center gap-2">
            {caps.editBase && !lead.archived ? (
              <button type="button" onClick={() => setEditing(true)} className="h-9 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50">
                ویرایش اطلاعات
              </button>
            ) : null}

            {caps.archive && !lead.archived ? (
              <button
                type="button"
                disabled={busy === "archive"}
                onClick={() => void run("archive", () => archiveLeadAction(lead.id), "سرنخ آرشیو شد.")}
                className="h-9 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60 transition hover:border-warning hover:text-warning disabled:opacity-50"
              >
                آرشیو
              </button>
            ) : null}

            {caps.archive && lead.archived ? (
              <button
                type="button"
                disabled={busy === "restore"}
                onClick={() => void run("restore", () => restoreLeadAction(lead.id), "سرنخ بازگردانده شد.")}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60 transition hover:border-success hover:text-success disabled:opacity-50"
              >
                <RotateCcw className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
                بازگردانی
              </button>
            ) : null}

            {caps.merge && !lead.archived && mergeCandidates.length > 0 ? (
              <button
                type="button"
                onClick={() => setMerging((value) => !value)}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
              >
                <GitMerge className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
                ادغام پروندهٔ تکراری
              </button>
            ) : null}

            {caps.requestArchive && lead.ownerId ? (
              <button
                type="button"
                disabled={busy === "request"}
                onClick={() => void run("request", () => requestLeadArchiveAction(lead.id, reason), "درخواست آرشیو برای مدیر فروش ثبت شد.")}
                className="h-9 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60 transition hover:border-warning hover:text-warning disabled:opacity-50"
              >
                درخواست آرشیو
              </button>
            ) : null}
          </div>
        </div>

        {merging && !lead.archived ? (
          <div className="mt-3 rounded-xl border border-neutral-10 p-3">
            <p className="text-[11px] text-neutral-60">
              پروندهٔ تکراری را انتخاب کنید. اطلاعات خالی این پرونده از آن پرونده پر می‌شود و آن پرونده با پیوند به این پرونده آرشیو می‌شود.
            </p>

            <div className="mt-2 flex flex-col gap-1">
              {mergeCandidates.map((candidate) => (
                <label key={candidate.id} className="flex items-center gap-2 rounded-lg border border-neutral-10 px-2 py-1.5 text-[11px]">
                  <input type="radio" name="merge-target" value={candidate.id} checked={mergeId === candidate.id} onChange={() => setMergeId(candidate.id)} />
                  <span className="text-neutral-50" dir="ltr">
                    {candidate.code}
                  </span>
                  <span className="font-medium text-neutral-90">{candidate.fullName}</span>
                  <span className="text-neutral-60" dir="ltr">
                    {candidate.phone}
                  </span>
                  <span className="text-neutral-40">{candidate.reasons.join(" | ")}</span>
                </label>
              ))}
            </div>

            <div className="mt-2 flex justify-end gap-2">
              <button type="button" onClick={() => setMerging(false)} className="h-8 rounded-lg border border-neutral-10 px-3 text-[10px] text-neutral-60">
                انصراف
              </button>
              <button
                type="button"
                disabled={!mergeId || busy === "merge"}
                onClick={async () => {
                  const done = await run("merge", () => mergeLeadAction(lead.id, mergeId), "پرونده‌ها ادغام شدند.");
                  if (done) {
                    setMerging(false);
                    setMergeId("");
                  }
                }}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary-50 px-3 text-[10px] font-semibold text-white disabled:opacity-40"
              >
                {busy === "merge" ? <Loader2 className="size-3 animate-spin" strokeWidth={2} aria-hidden="true" /> : null}
                ادغام
              </button>
            </div>
          </div>
        ) : null}

        {caps.requestArchive ? (
          <label className="mt-3 flex flex-col gap-1">
            <span className="text-[10px] text-neutral-50">دلیل درخواست آرشیو (اختیاری)</span>
            <input value={reason} onChange={(event) => setReason(event.target.value)} className={cn(controlClass, "h-9 text-[11px]")} />
          </label>
        ) : null}

        {error ? <p className="mt-3 text-[11px] font-medium text-error">{error}</p> : null}
        {notice ? <p className="mt-3 text-[11px] font-medium text-success">{notice}</p> : null}

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-neutral-10 px-3 py-2">
            <p className="text-[10px] text-neutral-50">کارشناس</p>
            <p className="mt-1 text-[11px] font-medium text-neutral-90">{lead.ownerName || "بدون کارشناس"}</p>
          </div>
          <div className="rounded-xl border border-neutral-10 px-3 py-2">
            <p className="text-[10px] text-neutral-50">شعبه</p>
            <p className="mt-1 text-[11px] font-medium text-neutral-90">{lead.branchName || "—"}</p>
          </div>
          <div className="rounded-xl border border-neutral-10 px-3 py-2">
            <p className="text-[10px] text-neutral-50">پایه / شهر</p>
            <p className="mt-1 text-[11px] font-medium text-neutral-90">{[lead.grade, lead.city].filter(Boolean).join(" / ") || "—"}</p>
          </div>
          <div className="rounded-xl border border-neutral-10 px-3 py-2">
            <p className="text-[10px] text-neutral-50">منبع آشنایی</p>
            <p className="mt-1 text-[11px] font-medium text-neutral-90">{lead.source || "—"}</p>
          </div>
          <div className="rounded-xl border border-neutral-10 px-3 py-2">
            <p className="text-[10px] text-neutral-50">علاقه‌مندی</p>
            <p className="mt-1 text-[11px] font-medium text-neutral-90">{lead.intent || "—"}</p>
          </div>
          <div className="rounded-xl border border-neutral-10 px-3 py-2">
            <p className="text-[10px] text-neutral-50">ولی</p>
            <p className="mt-1 text-[11px] font-medium text-neutral-90">{lead.guardianName || "—"}</p>
          </div>
          <div className="rounded-xl border border-neutral-10 px-3 py-2">
            <p className="text-[10px] text-neutral-50">همراه ولی</p>
            <p className="mt-1 text-[11px] font-medium text-neutral-90" dir="ltr">
              {lead.guardianPhone || "—"}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-10 px-3 py-2">
            <p className="text-[10px] text-neutral-50">ثبت / آخرین تغییر</p>
            <p className="mt-1 text-[11px] text-neutral-70">
              {formatJalaliDateTime(lead.createdAt)} — {formatJalaliDateTime(lead.updatedAt)}
            </p>
          </div>
        </div>

        {lead.note ? <p className="mt-3 rounded-xl bg-neutral-4 px-3 py-2 text-[11px] text-neutral-70">{lead.note}</p> : null}
      </Card>

      <LeadOperations leadId={lead.id} contacts={contacts} followups={followups} canContact={caps.contact} canFollowup={caps.followup} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <p className="mb-2 text-sm font-semibold text-neutral-90">وضعیت و کارشناس</p>

          <div className="flex flex-col gap-2">
            <label className="flex flex-col gap-1">
              <span className="text-[10px] text-neutral-50">وضعیت پرونده</span>
              <select
                value={lead.stage}
                disabled={!caps.changeStage || lead.archived || busy === "stage"}
                onChange={(event) => void run("stage", () => setLeadStageAction(lead.id, event.target.value as LeadStage), "وضعیت پرونده تغییر کرد.")}
                className={cn(controlClass, "h-9 text-[11px] disabled:opacity-60")}
              >
                {leadStages.map((stage) => (
                  <option key={stage} value={stage}>
                    {leadStageLabels[stage]}
                  </option>
                ))}
              </select>
            </label>

            {caps.assign ? (
              <label className="flex flex-col gap-1">
                <span className="text-[10px] text-neutral-50">ارجاع به کارشناس</span>
                <span className="flex items-center gap-2">
                  <select
                    value={lead.ownerId ?? ""}
                    disabled={lead.archived || busy === "assign"}
                    onChange={(event) => {
                      const value = event.target.value;
                      if (value) void run("assign", () => assignLeadAction(lead.id, value), "سرنخ ارجاع شد.");
                    }}
                    className={cn(controlClass, "h-9 text-[11px]")}
                  >
                    <option value="">بدون کارشناس</option>
                    {owners.map((owner) => (
                      <option key={owner.id} value={owner.id}>
                        {owner.name}
                      </option>
                    ))}
                  </select>
                  {busy === "assign" ? <Loader2 className="size-3.5 animate-spin text-neutral-40" strokeWidth={2} aria-hidden="true" /> : null}
                </span>
              </label>
            ) : (
              <p className="text-[10px] text-neutral-40">
                <UserRoundCheck className="me-1 inline size-3" strokeWidth={1.9} aria-hidden="true" />
                ارجاع سرنخ با مدیر فروش است.
              </p>
            )}
          </div>
        </Card>

        <Card className="p-4">
          <p className="mb-2 text-sm font-semibold text-neutral-90">یادداشت</p>

          {caps.addNote ? (
            <div className="flex flex-col gap-2">
              <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} placeholder="نتیجهٔ تماس یا نکتهٔ مهم" className={controlClass} />
              <button
                type="button"
                disabled={busy === "note" || note.trim().length < 2}
                onClick={async () => {
                  const done = await run("note", () => addLeadNoteAction(lead.id, note), "یادداشت ثبت شد.");
                  if (done) setNote("");
                }}
                className="inline-flex h-9 items-center justify-center gap-1.5 self-start rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white disabled:opacity-50"
              >
                {busy === "note" ? <Loader2 className="size-3.5 animate-spin" strokeWidth={2} aria-hidden="true" /> : <Send className="size-3.5" strokeWidth={2} aria-hidden="true" />}
                ثبت یادداشت
              </button>
            </div>
          ) : null}

          <div className="mt-3 flex flex-col gap-2">
            {notes.length === 0 ? <p className="text-[10px] text-neutral-40">یادداشتی ثبت نشده است.</p> : null}
            {notes.map((item) => (
              <div key={item.id} className="rounded-xl border border-neutral-10 px-3 py-2">
                <p className="text-[11px] text-neutral-80">{item.body}</p>
                <p className="mt-1 text-[10px] text-neutral-40">
                  {item.actorName || "سیستم"} — {formatJalaliDateTime(item.at)}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <p className="mb-2 text-sm font-semibold text-neutral-90">تاریخچهٔ پرونده</p>

        {history.length === 0 ? (
          <p className="text-[10px] text-neutral-40">تغییری ثبت نشده است.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {history.map((entry) => (
              <div key={entry.id} className="flex flex-wrap items-baseline gap-2 border-b border-neutral-10 pb-1 text-[10px] last:border-0">
                <span className="text-neutral-40">{formatJalaliDateTime(entry.at)}</span>
                <span className="text-neutral-80">{entry.actorName || "سیستم"}</span>
                <span className="text-neutral-60">{actionLabels[entry.action] ?? entry.action}</span>
                <span className="text-neutral-50">{entityLabels[entry.entity] ?? entry.entity}</span>
                {entry.reason ? <span className="text-neutral-50">— {entry.reason}</span> : null}
              </div>
            ))}
          </div>
        )}
      </Card>

      <Link href="/panel/crm/leads" className="text-[11px] text-neutral-50 transition hover:text-primary-50">
        بازگشت به فهرست سرنخ‌ها
      </Link>

      {editing ? (
        <LeadDialog
          lead={lead}
          branches={branches}
          onClose={() => setEditing(false)}
          onSaved={(message) => {
            setEditing(false);
            setError("");
            setNotice(message);
            router.refresh();
          }}
          onError={setError}
        />
      ) : null}
    </div>
  );
}
