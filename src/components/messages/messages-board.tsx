"use client";

// farnoudhosseini */ Inbox, outbox and compose form of one account. The compose form finds receivers in two ways:
// by the section of the panel and the role group inside it, or by a name search. A group is either everybody or
// one by one. A received message stays unread until this person opens it, and the server records the read.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, Loader2, Search, Send, Users, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { controlClass } from "@/components/students/fields";
import { formatJalaliDateTime } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import { crmRoles, roleLabels, type CrmRole } from "@/lib/crm/permissions";
import { crmSections, sectionLabels } from "@/lib/crm/sections";
import { markInboxReadAction, markMessageReadAction, sendMessageAction } from "@/lib/messages-actions";
import type { MessageContact, PanelMessage } from "@/lib/message-types";

type Tab = "in" | "out";

// farnoudhosseini */ The picker speaks in groups of people, not in the singular role name of the user screen.
const roleGroupLabels: Record<CrmRole, string> = {
  admin: "مدیران کل",
  sales_manager: "مدیران فروش",
  sales_agent: "کارشناسان فروش",
  accountant: "حسابداران",
  observer: "ناظران",
};

export function MessagesBoard({
  received,
  sent,
  contacts,
}: {
  received: PanelMessage[];
  sent: PanelMessage[];
  contacts: MessageContact[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("in");
  const [inboxRows, setInboxRows] = useState(received);
  const [sentRows, setSentRows] = useState(sent);
  const [openId, setOpenId] = useState("");
  const [query, setQuery] = useState("");
  const [section, setSection] = useState("");
  const [role, setRole] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setInboxRows(received);
    setSentRows(sent);
  }, [received, sent]);

  const unread = inboxRows.filter((item) => !item.read).length;

  // farnoudhosseini */ Only sections and groups that hold a reachable account appear, so no empty choice is shown.
  const sections = crmSections
    .map((item) => ({ id: item, label: sectionLabels[item], people: contacts.filter((contact) => contact.section === item) }))
    .filter((item) => item.people.length > 0);

  const activeSection = sections.find((item) => item.id === section) ?? null;

  const groups = activeSection
    ? crmRoles
        .map((item) => ({
          role: item,
          label: roleGroupLabels[item],
          people: activeSection.people.filter((contact) => contact.role === item),
        }))
        .filter((item) => item.people.length > 0)
    : [];

  const activeGroup = groups.find((item) => item.role === role) ?? null;
  const searching = query.trim().length > 0;
  const matches = searching ? contacts.filter((contact) => contact.name.includes(query.trim())) : [];
  const chosen = contacts.filter((contact) => selected.includes(contact.id));

  const toggle = (id: string) => {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  const toggleGroup = (people: MessageContact[]) => {
    const ids = people.map((person) => person.id);
    const allChosen = ids.every((id) => selected.includes(id));

    setSelected((current) => (allChosen ? current.filter((id) => !ids.includes(id)) : [...new Set([...current, ...ids])]));
  };

  const open = async (message: PanelMessage) => {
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

    const result = await sendMessageAction({ toIds: selected, body });
    setBusy(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setBody("");
    setSelected([]);
    setQuery("");
    setNotice(`پیام برای ${toPersianDigits(String(result.data.sent))} نفر ارسال شد.`);
    setTab("out");
    router.refresh();
  };

  // farnoudhosseini */ One row of a person: the checkbox, the name and where he works.
  const personRow = (person: MessageContact) => (
    <label
      key={person.id}
      className="flex items-center gap-2 rounded-lg px-2 py-1 text-[11px] text-neutral-70 transition hover:bg-neutral-4"
    >
      <input
        type="checkbox"
        checked={selected.includes(person.id)}
        onChange={() => toggle(person.id)}
        className="size-4 accent-primary-50"
      />
      <span className="min-w-0 truncate">{person.name}</span>
      <span className="text-[10px] text-neutral-40">
        {sectionLabels[person.section]} — {roleLabels[person.role as CrmRole] ?? roleLabels.observer}
      </span>
    </label>
  );

  const rows = tab === "in" ? inboxRows : sentRows;

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-4">
        <p className="mb-3 text-sm font-semibold text-neutral-90">پیام تازه</p>

        <div className="flex flex-col gap-3">
          <label className="relative flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">جست‌وجوی نام گیرنده</span>
            <span className="relative">
              <Search className="pointer-events-none absolute end-3 top-1/2 size-3.5 -translate-y-1/2 text-neutral-30" strokeWidth={2} aria-hidden="true" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="نام را بنویسید"
                className={cn(controlClass, "pe-9")}
                aria-label="جست‌وجوی نام گیرنده"
              />
            </span>
          </label>

          {searching ? (
            <div className="rounded-xl border border-neutral-10">
              <p className="border-b border-neutral-10 px-3 py-2 text-[11px] font-medium text-neutral-80">
                {matches.length === 0
                  ? "کسی با این نام پیدا نشد."
                  : `${toPersianDigits(String(matches.length))} نتیجه`}
              </p>

              {matches.length > 0 ? <div className="grid gap-1 p-2 sm:grid-cols-2">{matches.map(personRow)}</div> : null}
            </div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-neutral-60">بخش</span>
                  <select
                    value={section}
                    onChange={(event) => {
                      setSection(event.target.value);
                      setRole("");
                    }}
                    className={controlClass}
                    aria-label="بخش گیرندگان"
                  >
                    <option value="">انتخاب بخش</option>
                    {sections.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label} — {toPersianDigits(String(item.people.length))} نفر
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-neutral-60">گروه</span>
                  <select
                    value={role}
                    onChange={(event) => setRole(event.target.value)}
                    disabled={!activeSection}
                    className={controlClass}
                    aria-label="گروه گیرندگان"
                  >
                    <option value="">{activeSection ? "انتخاب گروه" : "اول بخش را انتخاب کنید"}</option>
                    {groups.map((item) => (
                      <option key={item.role} value={item.role}>
                        {item.label} — {toPersianDigits(String(item.people.length))} نفر
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {activeGroup ? (
                <div className="rounded-xl border border-neutral-10">
                  <div className="flex flex-wrap items-center gap-2 border-b border-neutral-10 px-3 py-2">
                    <p className="text-[11px] font-medium text-neutral-80">
                      {activeGroup.label} {activeSection ? `— ${activeSection.label}` : ""}
                    </p>
                    <button
                      type="button"
                      onClick={() => toggleGroup(activeGroup.people)}
                      className="ms-auto inline-flex items-center gap-1 rounded-lg border border-primary-30 px-2 py-1 text-[10px] text-primary-50 transition hover:bg-primary-2"
                    >
                      <Users className="size-3" strokeWidth={1.9} aria-hidden="true" />
                      {activeGroup.people.every((person) => selected.includes(person.id)) ? "برداشتن همه" : "همهٔ این گروه"}
                    </button>
                  </div>

                  <div className="grid gap-1 p-2 sm:grid-cols-2">{activeGroup.people.map(personRow)}</div>
                </div>
              ) : null}
            </>
          )}

          <div className="flex flex-wrap items-center gap-1.5">
            {chosen.length === 0 ? (
              <p className="text-[11px] text-neutral-40">هنوز گیرنده‌ای انتخاب نشده است.</p>
            ) : (
              chosen.map((person) => (
                <span
                  key={person.id}
                  className="inline-flex items-center gap-1 rounded-full bg-primary-2 px-2 py-1 text-[10px] text-primary-70"
                >
                  {person.name}
                  <button type="button" onClick={() => toggle(person.id)} aria-label={`برداشتن ${person.name}`}>
                    <X className="size-3" strokeWidth={2.2} aria-hidden="true" />
                  </button>
                </span>
              ))
            )}

            {contacts.length > 1 && selected.length !== contacts.length ? (
              <button
                type="button"
                onClick={() => setSelected(contacts.map((person) => person.id))}
                className="ms-auto rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
              >
                همهٔ حساب‌ها
              </button>
            ) : null}
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-60">متن پیام</span>
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={3}
              maxLength={2000}
              className={cn(controlClass, "h-auto py-2")}
            />
          </label>
        </div>

        {error ? <p className="mt-2 text-[11px] font-medium text-error">{error}</p> : null}
        {notice ? <p className="mt-2 text-[11px] font-medium text-success">{notice}</p> : null}

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={() => void send()}
            disabled={busy || selected.length === 0 || body.trim().length === 0}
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
