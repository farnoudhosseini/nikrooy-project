"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Columns3, ContactRound, Loader2, Pencil, Plus, Search, UserRoundCheck, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { controlClass } from "@/components/students/fields";
import { formatJalaliDate } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import { leadStageLabels, leadStages, leadStageTones, type LeadStage } from "@/lib/crm/lead-stages";
import { LeadDialog } from "@/components/crm/lead-dialog";
import { assignLeadsEvenlyAction, assignLeadsToAgentAction, transferLeadBranchAction } from "@/lib/crm/sales-ops-actions";
import { saveLeadColumnsAction } from "@/lib/crm/leads-actions";
import { leadColumnOptions, type LeadColumnKey } from "@/lib/crm/lead-column-labels";
import type { Lead } from "@/lib/crm/types";

type Filters = { search: string; stage: LeadStage | "all"; ownerId: string; archived: boolean };

// farnoudhosseini */ Lead list. The search, the stage filter and the archive view live in the address, so a link
// keeps the same view and a refresh shows the same rows.
export function LeadsBoard({
  rows,
  owners,
  branches,
  filters,
  columns,
  canCreate,
  canEditBase,
  canAssign,
  canTransfer,
}: {
  rows: Lead[];
  owners: { id: string; name: string }[];
  branches: { id: string; name: string }[];
  filters: Filters;
  columns: LeadColumnKey[];
  canCreate: boolean;
  canEditBase: boolean;
  canAssign: boolean;
  canTransfer: boolean;
}) {
  const router = useRouter();
  const [search, setSearch] = useState(filters.search);
  const [editing, setEditing] = useState<Lead | "new" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // farnoudhosseini */ Group work: pick rows, then assign them evenly, give them to one agent, or move them to
  // another branch. Every call goes through the server rules again.
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkOwner, setBulkOwner] = useState("");
  const [bulkBranch, setBulkBranch] = useState("");
  const [bulkReason, setBulkReason] = useState("");
  const [busy, setBusy] = useState("");

  // farnoudhosseini */ Each person chooses the columns of his own list; the choice is saved on his account.
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [columnKeys, setColumnKeys] = useState<LeadColumnKey[]>(columns);
  const [columnsError, setColumnsError] = useState("");

  const toggleColumn = async (key: LeadColumnKey) => {
    const next = columnKeys.includes(key) ? columnKeys.filter((item) => item !== key) : [...columnKeys, key];
    const ordered = leadColumnOptions.map((option) => option.key).filter((item) => next.includes(item));

    if (ordered.length === 0) {
      setColumnsError("حداقل یک ستون را نگه دارید.");
      return;
    }

    const before = columnKeys;
    setColumnKeys(ordered);
    setColumnsError("");

    const result = await saveLeadColumnsAction(ordered.map(String));
    if (!result.ok) {
      setColumnKeys(before);
      setColumnsError(result.error);
      return;
    }

    router.refresh();
  };

  const cellValue = (key: LeadColumnKey, lead: Lead): ReactNode => {
    if (key === "gradeCity") return [lead.grade, lead.city].filter(Boolean).join(" / ") || "—";
    if (key === "source") return lead.source || "—";
    if (key === "intent") return lead.intent || "—";
    if (key === "guardianName") return lead.guardianName || "—";
    if (key === "guardianPhone") return <span dir="ltr">{lead.guardianPhone || "—"}</span>;
    if (key === "note") return lead.note ? <span className="line-clamp-2 block max-w-48">{lead.note}</span> : "—";

    return formatJalaliDate(lead.createdAt);
  };

  const toggle = (id: string) => setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  const allSelected = rows.length > 0 && selected.length === rows.length;

  const runBulk = async (key: string, action: () => Promise<{ ok: boolean; error?: string }>, message: string) => {
    setBusy(key);
    setError("");
    setNotice("");
    const outcome = await action();
    setBusy("");

    if (!outcome.ok) {
      setError(outcome.error ?? "انجام نشد.");
      return;
    }

    setNotice(message);
    setSelected([]);
    router.refresh();
  };

  const apply = (next: Partial<Filters>) => {
    const merged = { ...filters, ...next };
    const params = new URLSearchParams();

    if (merged.search.trim()) params.set("q", merged.search.trim());
    if (merged.stage !== "all") params.set("stage", merged.stage);
    if (merged.ownerId) params.set("owner", merged.ownerId);
    if (merged.archived) params.set("archived", "1");

    const query = params.toString();
    router.push(`/panel/crm/leads${query ? `?${query}` : ""}`);
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-wrap items-end gap-2 p-4">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            apply({ search });
          }}
          className="flex items-end gap-2"
        >
          <label className="flex flex-col gap-1">
            <span className="text-[10px] text-neutral-50">جست‌وجو</span>
            <span className="relative">
              <Search className="pointer-events-none absolute end-2 top-1/2 size-3.5 -translate-y-1/2 text-neutral-30" strokeWidth={1.9} aria-hidden="true" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="کد، نام، شماره، شهر" className={cn(controlClass, "h-9 w-48 pe-8 text-[11px]")} />
            </span>
          </label>
          <button type="submit" className="h-9 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50">
            بگرد
          </button>
        </form>

        <label className="flex flex-col gap-1">
          <span className="text-[10px] text-neutral-50">وضعیت</span>
          <select
            value={filters.stage}
            onChange={(event) => apply({ stage: (event.target.value as LeadStage | "all") ?? "all" })}
            className={cn(controlClass, "h-9 w-36 text-[11px]")}
          >
            <option value="all">همه</option>
            {leadStages.map((stage) => (
              <option key={stage} value={stage}>
                {leadStageLabels[stage]}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[10px] text-neutral-50">کارشناس</span>
          <select value={filters.ownerId} onChange={(event) => apply({ ownerId: event.target.value })} className={cn(controlClass, "h-9 w-36 text-[11px]")}>
            <option value="">همه</option>
            {owners.map((owner) => (
              <option key={owner.id} value={owner.id}>
                {owner.name}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={() => apply({ archived: !filters.archived })}
          className={cn(
            "h-9 rounded-lg border px-3 text-[11px] transition",
            filters.archived ? "border-warning bg-warning/10 text-warning" : "border-neutral-10 text-neutral-60 hover:border-warning hover:text-warning",
          )}
        >
          {filters.archived ? "بازگشت به فهرست" : "آرشیو"}
        </button>

        <p className="text-[11px] text-neutral-50">{toPersianDigits(String(rows.length))} سرنخ</p>

        <button
          type="button"
          onClick={() => setColumnsOpen((open) => !open)}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[11px] transition",
            columnsOpen ? "border-primary-30 text-primary-50" : "border-neutral-10 text-neutral-60 hover:border-primary-30 hover:text-primary-50",
          )}
        >
          <Columns3 className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
          ستون‌های من
        </button>

        {canCreate ? (
          <button
            type="button"
            onClick={() => setEditing("new")}
            className="ms-auto inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white transition hover:bg-primary-60"
          >
            <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
            سرنخ جدید
          </button>
        ) : null}
      </Card>

      {error ? <p className="text-[11px] font-medium text-error">{error}</p> : null}
      {notice ? <p className="text-[11px] font-medium text-success">{notice}</p> : null}

      {columnsOpen ? (
        <Card className="p-4">
          <p className="mb-2 text-[11px] font-semibold text-neutral-90">ستون‌های فهرست برای حساب شما</p>
          <div className="flex flex-wrap gap-2">
            {leadColumnOptions.map((option) => (
              <label
                key={option.key}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[10px] transition",
                  columnKeys.includes(option.key)
                    ? "border-primary-30 bg-primary-5 text-primary-50"
                    : "border-neutral-10 text-neutral-60 hover:border-primary-30",
                )}
              >
                <input
                  type="checkbox"
                  checked={columnKeys.includes(option.key)}
                  onChange={() => void toggleColumn(option.key)}
                  className="size-3"
                />
                {option.label}
              </label>
            ))}
          </div>
          <p className="mt-2 text-[10px] text-neutral-40">کد، نام، همراه، وضعیت، کارشناس، شعبه و آخرین تغییر همیشه هستند.</p>
          {columnsError ? <p className="mt-1 text-[10px] font-medium text-error">{columnsError}</p> : null}
        </Card>
      ) : null}

      {selected.length > 0 ? (
        <Card className="flex flex-col gap-3 p-4">
          <div className="flex items-center gap-2">
            <p className="text-[11px] font-semibold text-neutral-90">{toPersianDigits(String(selected.length))} سرنخ انتخاب شده</p>
            <button type="button" onClick={() => setSelected([])} className="inline-flex items-center gap-1 text-[10px] text-neutral-50">
              <X className="size-3" strokeWidth={2} aria-hidden="true" />
              لغو انتخاب
            </button>
          </div>

          {canAssign ? (
            <div className="flex flex-wrap items-end gap-2 border-t border-neutral-10 pt-2">
              <button
                type="button"
                disabled={busy === "even"}
                onClick={() =>
                  void runBulk(
                    "even",
                    async () => {
                      const result = await assignLeadsEvenlyAction(selected);
                      return result;
                    },
                    "سرنخ‌ها بین کارشناسان شعبه تقسیم شد.",
                  )
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary-50 px-3 text-[11px] font-semibold text-white disabled:opacity-50"
              >
                {busy === "even" ? <Loader2 className="size-3.5 animate-spin" strokeWidth={2} aria-hidden="true" /> : <UserRoundCheck className="size-3.5" strokeWidth={2} aria-hidden="true" />}
                تقسیم یکنواخت بین کارشناسان
              </button>

              <span className="flex items-end gap-1">
                <select value={bulkOwner} onChange={(event) => setBulkOwner(event.target.value)} className={cn(controlClass, "h-9 w-40 text-[11px]")}>
                  <option value="">یک کارشناس…</option>
                  {owners.map((owner) => (
                    <option key={owner.id} value={owner.id}>
                      {owner.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!bulkOwner || busy === "one"}
                  onClick={() =>
                    void runBulk("one", () => assignLeadsToAgentAction(selected, bulkOwner), "سرنخ‌های انتخاب‌شده ارجاع شدند.")
                  }
                  className="h-9 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50 disabled:opacity-40"
                >
                  ارجاع به این کارشناس
                </button>
              </span>
            </div>
          ) : null}

          {canTransfer ? (
            <div className="flex flex-wrap items-end gap-2 border-t border-neutral-10 pt-2">
              <Building2 className="size-4 text-neutral-40" strokeWidth={1.9} aria-hidden="true" />
              <select value={bulkBranch} onChange={(event) => setBulkBranch(event.target.value)} className={cn(controlClass, "h-9 w-40 text-[11px]")}>
                <option value="">شعبهٔ مقصد…</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
              </select>
              <input
                value={bulkReason}
                onChange={(event) => setBulkReason(event.target.value)}
                placeholder="دلیل انتقال (اختیاری)"
                className={cn(controlClass, "h-9 w-48 text-[11px]")}
              />
              <button
                type="button"
                disabled={!bulkBranch || busy === "transfer"}
                onClick={() =>
                  void runBulk(
                    "transfer",
                    async () => {
                      let moved = 0;
                      let firstError = "";

                      for (const leadId of selected) {
                        const result = await transferLeadBranchAction(leadId, bulkBranch, bulkReason);
                        if (result.ok) moved += 1;
                        else firstError = firstError || result.error;
                      }

                      if (moved === 0) return { ok: false, error: firstError || "هیچ سرنخی منتقل نشد." };
                      return { ok: true };
                    },
                    "سرنخ‌های انتخاب‌شده به شعبهٔ مقصد منتقل شدند.",
                  )
                }
                className="h-9 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50 disabled:opacity-40"
              >
                انتقال به این شعبه
              </button>
            </div>
          ) : null}
        </Card>
      ) : null}

      <Card className="p-0">
        {rows.length === 0 ? (
          <div className="flex min-h-40 flex-col items-center justify-center gap-2 p-6 text-center">
            <ContactRound className="size-6 text-neutral-30" strokeWidth={1.6} aria-hidden="true" />
            <p className="text-xs text-neutral-50">{filters.archived ? "سرنخ آرشیوشده‌ای نیست." : "سرنخی با این شرایط پیدا نشد."}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-right text-[11px]">
              <thead className="bg-neutral-4 text-neutral-60">
                <tr>
                  <th className="px-3 py-2 font-medium">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={() => setSelected(allSelected ? [] : rows.map((row) => row.id))}
                      aria-label="انتخاب همه"
                    />
                  </th>
                  <th className="px-3 py-2 font-medium">کد</th>
                  <th className="px-3 py-2 font-medium">نام</th>
                  <th className="px-3 py-2 font-medium">همراه</th>
                  {columnKeys.map((key) => (
                    <th key={key} className="px-3 py-2 font-medium">
                      {leadColumnOptions.find((option) => option.key === key)?.label ?? key}
                    </th>
                  ))}
                  <th className="px-3 py-2 font-medium">وضعیت</th>
                  <th className="px-3 py-2 font-medium">کارشناس</th>
                  <th className="px-3 py-2 font-medium">شعبه</th>
                  <th className="px-3 py-2 font-medium">آخرین تغییر</th>
                  <th className="px-3 py-2 font-medium">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((lead) => (
                  <tr key={lead.id} className="border-t border-neutral-10">
                    <td className="px-3 py-2">
                      <input
                        type="checkbox"
                        checked={selected.includes(lead.id)}
                        onChange={() => toggle(lead.id)}
                        aria-label={`انتخاب ${lead.code}`}
                      />
                    </td>
                    <td className="px-3 py-2 text-neutral-50" dir="ltr">
                      {lead.code}
                    </td>
                    <td className="px-3 py-2">
                      <Link href={`/panel/crm/leads/${lead.id}`} className="font-medium text-neutral-90 transition hover:text-primary-50">
                        {lead.fullName}
                      </Link>
                    </td>
                    <td className="px-3 py-2 text-neutral-60" dir="ltr">
                      {lead.phone}
                    </td>
                    {columnKeys.map((key) => (
                      <td key={key} className="px-3 py-2 text-neutral-60">
                        {cellValue(key, lead)}
                      </td>
                    ))}
                    <td className="px-3 py-2">
                      <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", leadStageTones[lead.stage])}>{leadStageLabels[lead.stage]}</span>
                    </td>
                    <td className="px-3 py-2 text-neutral-60">{lead.ownerName || "بدون کارشناس"}</td>
                    <td className="px-3 py-2 text-neutral-60">{lead.branchName || "—"}</td>
                    <td className="px-3 py-2 text-neutral-50">{formatJalaliDate(lead.updatedAt)}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1">
                        <Link
                          href={`/panel/crm/leads/${lead.id}`}
                          className="rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
                        >
                          پرونده
                        </Link>
                        {canEditBase && !lead.archived ? (
                          <button
                            type="button"
                            onClick={() => setEditing(lead)}
                            className="inline-flex items-center gap-1 rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
                          >
                            <Pencil className="size-3" strokeWidth={1.9} aria-hidden="true" />
                            ویرایش
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {editing ? (
        <LeadDialog
          lead={editing === "new" ? null : editing}
          branches={branches}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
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
