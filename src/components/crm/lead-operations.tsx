"use client";

// farnoudhosseini */ Contact results and follow-ups of one lead. A follow-up may have no time and its closing may
// have no result; nothing here is forced, and the server keeps the same rule.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, Clock, Loader2, PhoneCall, Plus, Send } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { controlClass } from "@/components/students/fields";
import { formatJalaliDateTime } from "@/lib/maz/format";
import { leadStageLabels, leadStages, type LeadStage } from "@/lib/crm/lead-stages";
import { channelLabels, contactChannels, contactResults, followupPriorities, priorityLabels, priorityTones } from "@/lib/crm/sales-labels";
import { closeFollowupAction, createFollowupAction, logContactAction } from "@/lib/crm/sales-ops-actions";
import type { Followup, LeadContact } from "@/lib/crm/types";

export function LeadOperations({
  leadId,
  contacts,
  followups,
  canContact,
  canFollowup,
}: {
  leadId: string;
  contacts: LeadContact[];
  followups: Followup[];
  canContact: boolean;
  canFollowup: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [channel, setChannel] = useState("call");
  const [result, setResult] = useState(contactResults[0] ?? "");
  const [contactNote, setContactNote] = useState("");
  const [stage, setStage] = useState("");

  const [priority, setPriority] = useState("normal");
  const [dueAt, setDueAt] = useState("");
  const [followNote, setFollowNote] = useState("");

  const [closing, setClosing] = useState("");
  const [closeResult, setCloseResult] = useState("");

  const run = async (key: string, action: () => Promise<{ ok: boolean; error?: string }>, message: string) => {
    setBusy(key);
    setError("");
    setNotice("");
    const outcome = await action();
    setBusy("");

    if (!outcome.ok) {
      setError(outcome.error ?? "انجام نشد.");
      return false;
    }

    setNotice(message);
    router.refresh();
    return true;
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-4">
        <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-neutral-90">
          <PhoneCall className="size-4" strokeWidth={1.9} aria-hidden="true" />
          ثبت تماس
        </p>

        {canContact ? (
          <div className="flex flex-col gap-2">
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className="text-[10px] text-neutral-50">نوع تماس</span>
                <select value={channel} onChange={(event) => setChannel(event.target.value)} className={cn(controlClass, "h-9 text-[11px]")}>
                  {contactChannels.map((item) => (
                    <option key={item} value={item}>
                      {channelLabels[item]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[10px] text-neutral-50">وضعیت پس از تماس</span>
                <select value={stage} onChange={(event) => setStage(event.target.value)} className={cn(controlClass, "h-9 text-[11px]")}>
                  <option value="">بدون تغییر</option>
                  {leadStages
                    .filter((item) => item !== "registered")
                    .map((item) => (
                      <option key={item} value={item}>
                        {leadStageLabels[item]}
                      </option>
                    ))}
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-[10px] text-neutral-50">نتیجه</span>
              <input
                value={result}
                onChange={(event) => setResult(event.target.value)}
                list="contact-results"
                className={cn(controlClass, "h-9 text-[11px]")}
              />
              <datalist id="contact-results">
                {contactResults.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[10px] text-neutral-50">توضیح (اختیاری)</span>
              <input value={contactNote} onChange={(event) => setContactNote(event.target.value)} className={cn(controlClass, "h-9 text-[11px]")} />
            </label>

            <button
              type="button"
              disabled={busy === "contact" || result.trim().length < 2}
              onClick={async () => {
                const done = await run(
                  "contact",
                  () => logContactAction(leadId, { channel, result, note: contactNote, stage }),
                  "تماس ثبت شد.",
                );
                if (done) {
                  setContactNote("");
                  setStage("");
                }
              }}
              className="inline-flex h-9 items-center justify-center gap-1.5 self-start rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white disabled:opacity-50"
            >
              {busy === "contact" ? <Loader2 className="size-3.5 animate-spin" strokeWidth={2} aria-hidden="true" /> : <Send className="size-3.5" strokeWidth={2} aria-hidden="true" />}
              ثبت تماس
            </button>
          </div>
        ) : null}

        {error ? <p className="mt-2 text-[11px] font-medium text-error">{error}</p> : null}
        {notice ? <p className="mt-2 text-[11px] font-medium text-success">{notice}</p> : null}

        <div className="mt-3 flex flex-col gap-2">
          {contacts.length === 0 ? <p className="text-[10px] text-neutral-40">تماسی ثبت نشده است.</p> : null}
          {contacts.map((item) => (
            <div key={item.id} className="rounded-xl border border-neutral-10 px-3 py-2">
              <p className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-80">
                <span className="rounded-full bg-neutral-10 px-2 py-0.5 text-[10px] text-neutral-60">{channelLabels[item.channel]}</span>
                {item.result}
              </p>
              {item.note ? <p className="mt-1 text-[10px] text-neutral-60">{item.note}</p> : null}
              <p className="mt-1 text-[10px] text-neutral-40">
                {item.actorName || "سیستم"} — {formatJalaliDateTime(item.at)}
              </p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-4">
        <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-neutral-90">
          <Clock className="size-4" strokeWidth={1.9} aria-hidden="true" />
          پیگیری
        </p>

        {canFollowup ? (
          <div className="flex flex-col gap-2">
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className="text-[10px] text-neutral-50">اولویت</span>
                <select value={priority} onChange={(event) => setPriority(event.target.value)} className={cn(controlClass, "h-9 text-[11px]")}>
                  {followupPriorities.map((item) => (
                    <option key={item} value={item}>
                      {priorityLabels[item]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[10px] text-neutral-50">زمان (اختیاری)</span>
                <input
                  type="datetime-local"
                  value={dueAt}
                  onChange={(event) => setDueAt(event.target.value)}
                  className={cn(controlClass, "h-9 text-[11px]")}
                />
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-[10px] text-neutral-50">موضوع پیگیری</span>
              <input value={followNote} onChange={(event) => setFollowNote(event.target.value)} placeholder="مثلاً تماس دوباره برای مشاوره" className={cn(controlClass, "h-9 text-[11px]")} />
            </label>

            <button
              type="button"
              disabled={busy === "follow"}
              onClick={async () => {
                const done = await run(
                  "follow",
                  () =>
                    createFollowupAction(leadId, {
                      priority,
                      dueAt: dueAt ? new Date(dueAt).toISOString() : "",
                      note: followNote,
                    }),
                  "پیگیری ثبت شد.",
                );
                if (done) {
                  setFollowNote("");
                  setDueAt("");
                }
              }}
              className="inline-flex h-9 items-center justify-center gap-1.5 self-start rounded-lg border border-neutral-10 px-4 text-[11px] font-semibold text-neutral-60 transition hover:border-primary-30 hover:text-primary-50 disabled:opacity-50"
            >
              {busy === "follow" ? <Loader2 className="size-3.5 animate-spin" strokeWidth={2} aria-hidden="true" /> : <Plus className="size-3.5" strokeWidth={2} aria-hidden="true" />}
              افزودن پیگیری
            </button>
          </div>
        ) : null}

        <div className="mt-3 flex flex-col gap-2">
          {followups.length === 0 ? <p className="text-[10px] text-neutral-40">پیگیری بازی نیست.</p> : null}
          {followups.map((item) => (
            <div key={item.id} className="rounded-xl border border-neutral-10 px-3 py-2">
              <p className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-80">
                <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", priorityTones[item.priority])}>{priorityLabels[item.priority]}</span>
                {item.note || "بدون توضیح"}
              </p>
              <p className="mt-1 text-[10px] text-neutral-40">
                {item.ownerName || "بدون کارشناس"} — {item.dueAt ? `موعد ${formatJalaliDateTime(item.dueAt)}` : "بدون زمان"}
              </p>

              {closing === item.id ? (
                <div className="mt-2 flex flex-wrap items-end gap-2">
                  <input
                    value={closeResult}
                    onChange={(event) => setCloseResult(event.target.value)}
                    placeholder="نتیجه (اختیاری)"
                    className={cn(controlClass, "h-8 w-52 text-[10px]")}
                  />
                  <button
                    type="button"
                    disabled={busy === "close"}
                    onClick={async () => {
                      const done = await run("close", () => closeFollowupAction(item.id, closeResult, leadId), "پیگیری بسته شد.");
                      if (done) {
                        setClosing("");
                        setCloseResult("");
                      }
                    }}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-success px-3 text-[10px] font-semibold text-white disabled:opacity-50"
                  >
                    {busy === "close" ? <Loader2 className="size-3 animate-spin" strokeWidth={2} aria-hidden="true" /> : <CheckCheck className="size-3" strokeWidth={2} aria-hidden="true" />}
                    بستن
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => setClosing(item.id)} className="mt-1 text-[10px] text-primary-50">
                  بستن پیگیری
                </button>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
