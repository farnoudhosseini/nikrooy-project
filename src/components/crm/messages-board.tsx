"use client";

// farnoudhosseini */ Inbox, outbox and compose form of one account. A received message stays unread until this
// person opens it, and the server is the one that records the read.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, Loader2, Send } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { controlClass } from "@/components/students/fields";
import { formatJalaliDateTime } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import { roleLabels, type CrmRole } from "@/lib/crm/permissions";
import { markInboxReadAction, markMessageReadAction, sendMessageAction } from "@/lib/crm/messages-actions";
import type { CrmMessage, MessageContact } from "@/lib/crm/types";

type Tab = "in" | "out";

export function MessagesBoard({
  received,
  sent,
  contacts,
}: {
  received: CrmMessage[];
  sent: CrmMessage[];
  contacts: MessageContact[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("in");
  const [inboxRows, setInboxRows] = useState(received);
  const [sentRows, setSentRows] = useState(sent);
  const [openId, setOpenId] = useState("");
  const [toId, setToId] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setInboxRows(received);
    setSentRows(sent);
  }, [received, sent]);

  const unread = inboxRows.filter((item) => !item.read).length;

  const open = async (message: CrmMessage) => {
    setOpenId((current) => (current === message.id ? "" : message.id));
    if (message.read || tab === "out") return;

    const result = await markMessageReadAction(message.id);
    if (!result.ok) return;

    setInboxRows((rows) => rows.map((row) => (row.id === message.id ? { ...row, read: true } : row)));
    router.refresh();
  };

  const send = async () => {
    setBusy(true);
    setError("");
    setNotice("");

    const result = await sendMessageAction({ toId, body });
    setBusy(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setBody("");
    setNotice("پیام ارسال شد.");
    setTab("out");
    router.refresh();
  };

  const rows = tab === "in" ? inboxRows : sentRows;

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-4">
        <p className="mb-3 text-sm font-semibold text-neutral-90">پیام تازه</p>

        <div className="grid gap-3 sm:grid-cols-[220px_1fr]">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">گیرنده</span>
            <select value={toId} onChange={(event) => setToId(event.target.value)} className={controlClass}>
              <option value="">انتخاب کنید</option>
              {contacts.map((contact) => (
                <option key={contact.id} value={contact.id}>
                  {contact.name} — {roleLabels[contact.role as CrmRole] ?? contact.role}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">متن پیام</span>
            <textarea value={body} onChange={(event) => setBody(event.target.value)} rows={2} maxLength={2000} className={controlClass} />
          </label>
        </div>

        {error ? <p className="mt-2 text-[11px] font-medium text-error">{error}</p> : null}
        {notice ? <p className="mt-2 text-[11px] font-medium text-success">{notice}</p> : null}

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={() => void send()}
            disabled={busy || !toId || body.trim().length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white transition hover:bg-primary-60 disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-3.5 animate-spin" strokeWidth={2} aria-hidden="true" /> : <Send className="size-3.5" strokeWidth={1.9} aria-hidden="true" />}
            ارسال
          </button>
        </div>
      </Card>

      <Card className="p-0">
        <div className="flex flex-wrap items-center gap-2 px-3 py-2">
          <button
            type="button"
            onClick={() => setTab("in")}
            className={cn(
              "rounded-lg border px-3 py-1 text-[11px]",
              tab === "in" ? "border-primary-50 bg-primary-50 text-white" : "border-neutral-10 text-neutral-60",
            )}
          >
            دریافت‌شده
            {unread > 0 ? <span className="ms-1 rounded-full bg-error px-1.5 text-[9px] text-white">{toPersianDigits(String(unread))}</span> : null}
          </button>
          <button
            type="button"
            onClick={() => setTab("out")}
            className={cn(
              "rounded-lg border px-3 py-1 text-[11px]",
              tab === "out" ? "border-primary-50 bg-primary-50 text-white" : "border-neutral-10 text-neutral-60",
            )}
          >
            فرستاده‌شده
          </button>

          {tab === "in" && unread > 0 ? (
            <button
              type="button"
              onClick={async () => {
                await markInboxReadAction();
                setInboxRows((items) => items.map((item) => ({ ...item, read: true })));
                router.refresh();
              }}
              className="ms-auto inline-flex items-center gap-1 text-[10px] text-primary-50"
            >
              <CheckCheck className="size-3" strokeWidth={2} aria-hidden="true" />
              خواندن همه
            </button>
          ) : null}
        </div>

        {rows.length === 0 ? (
          <p className="px-3 py-6 text-center text-[11px] text-neutral-40">
            {tab === "in" ? "پیامی نرسیده است." : "پیامی نفرستاده‌اید."}
          </p>
        ) : (
          <div className="flex flex-col divide-y divide-neutral-10">
            {rows.map((message) => {
              const other = tab === "in" ? message.fromName : message.toName;

              return (
                <button key={message.id} type="button" onClick={() => void open(message)} className="flex flex-col gap-1 px-3 py-2 text-right transition hover:bg-neutral-4">
                  <span className="flex items-center gap-2">
                    <span className="text-[11px] font-medium text-neutral-90">{other}</span>
                    {!message.read && tab === "in" ? <span className="size-1.5 rounded-full bg-error" aria-label="خوانده نشده" /> : null}
                    <span className="ms-auto text-[9px] text-neutral-40">{formatJalaliDateTime(message.at)}</span>
                  </span>
                  <span className={cn("text-[11px] text-neutral-60", openId === message.id && "whitespace-pre-line text-neutral-80")}>
                    {openId === message.id ? message.body : message.body.length > 80 ? `${message.body.slice(0, 80)}…` : message.body}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
