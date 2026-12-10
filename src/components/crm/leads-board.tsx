"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ContactRound, Pencil, Plus, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { controlClass } from "@/components/students/fields";
import { formatJalaliDate } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import { leadStageLabels, leadStages, leadStageTones, type LeadStage } from "@/lib/crm/lead-stages";
import { LeadDialog } from "@/components/crm/lead-dialog";
import type { Lead } from "@/lib/crm/types";

type Filters = { search: string; stage: LeadStage | "all"; ownerId: string; archived: boolean };

// farnoudhosseini */ Lead list. The search, the stage filter and the archive view live in the address, so a link
// keeps the same view and a refresh shows the same rows.
export function LeadsBoard({
  rows,
  owners,
  branches,
  filters,
  canCreate,
  canEditBase,
}: {
  rows: Lead[];
  owners: { id: string; name: string }[];
  branches: { id: string; name: string }[];
  filters: Filters;
  canCreate: boolean;
  canEditBase: boolean;
}) {
  const router = useRouter();
  const [search, setSearch] = useState(filters.search);
  const [editing, setEditing] = useState<Lead | "new" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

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
                  <th className="px-3 py-2 font-medium">کد</th>
                  <th className="px-3 py-2 font-medium">نام</th>
                  <th className="px-3 py-2 font-medium">همراه</th>
                  <th className="px-3 py-2 font-medium">پایه/شهر</th>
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
                    <td className="px-3 py-2 text-neutral-60">{[lead.grade, lead.city].filter(Boolean).join(" / ") || "—"}</td>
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
