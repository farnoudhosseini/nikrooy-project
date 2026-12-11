import type { Metadata } from "next";
import Link from "next/link";
import {
  Building2,
  Clock,
  Compass,
  ContactRound,
  FileSpreadsheet,
  History,
  MessageSquare,
  Settings2,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { Card } from "@/components/ui/card";
import { can, roleLabels, roleNotes } from "@/lib/crm/permissions";
import { roleDashboard } from "@/lib/crm/dashboard";
import { canSeeLeads } from "@/lib/crm/leads";
import { reportKindAllowed } from "@/lib/crm/reports";
import { leadStageLabels, leadStageTones } from "@/lib/crm/lead-stages";
import { formatMoney } from "@/lib/crm/finance-labels";
import { getCurrentUser } from "@/lib/crm/session";
import { formatJalaliDateTime } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";
import { cn } from "@/lib/cn";
import type { ReportKind } from "@/lib/crm/types";

export const metadata: Metadata = {
  title: "سیاره — داشبورد",
};

const exportLabels: Record<ReportKind, string> = {
  leads: "خروجی سرنخ‌ها",
  agents: "خروجی شاخص کارشناسان",
  sales: "خروجی فروش و پورسانت",
  followups: "خروجی پیگیری‌ها",
};

// farnoudhosseini */ Home of Sayareh for the role of the person: the numbers of his scope only, the two agent
// indices, the export of the rows he may see, and links to the pages he may open.
export default async function CrmHomePage() {
  const user = await getCurrentUser();
  const data = roleDashboard(user);

  const links = [
    { href: "/panel/crm/leads", label: "سرنخ‌ها", note: "پرونده، فیلتر و ارجاع", icon: ContactRound, show: canSeeLeads(user) },
    { href: "/panel/crm/followups", label: "پیگیری‌ها", note: "پیگیری‌های باز", icon: Clock, show: can(user.role, "followup.view.all") || can(user.role, "followup.view.own") },
    { href: "/panel/crm/messages", label: "پیام‌ها", note: "پیام داخلی بین حساب‌ها", icon: MessageSquare, show: can(user.role, "message.send") },
    { href: "/panel/crm/assistant", label: "دستیار", note: "پرسش از اعداد مجاز شما", icon: Sparkles, show: can(user.role, "ai.use") },
    { href: "/panel/crm/registrations", label: "ثبت‌نام‌ها", note: "تطبیق با سرنخ", icon: ShieldCheck, show: can(user.role, "registration.view") },
    { href: "/panel/crm/finance", label: "مالی", note: "فروش، وصولی و بدهی", icon: Wallet, show: reportKindAllowed(user, "sales") },
    { href: "/panel/crm/branches", label: "شعب", note: "ایجاد، مدیر فروش و وضعیت", icon: Building2, show: can(user.role, "branch.view") },
    { href: "/panel/crm/users", label: "کاربران و نقش‌ها", note: "نقش، شعبه و فعال‌سازی", icon: Users, show: can(user.role, "user.view") },
    { href: "/panel/crm/history", label: "تاریخچهٔ عملیات", note: "چه کسی، چه وقت، چه تغییری", icon: History, show: can(user.role, "audit.view") },
    { href: "/panel/crm/settings", label: "تنظیمات", note: "بازهٔ انتساب و قواعد پورسانت", icon: Settings2, show: can(user.role, "settings.manage") },
  ];

  const metrics: { label: string; value: string; note: string }[] = [];

  if (data.leads) {
    metrics.push({ label: "سرنخ فعال", value: toPersianDigits(String(data.leads.total)), note: `${toPersianDigits(String(data.leads.registered))} ثبت‌نام‌شده` });
    metrics.push({ label: "نرخ تبدیل", value: `${toPersianDigits(String(data.leads.conversion))}٪`, note: "ثبت‌نام‌شده ÷ سرنخ فعال" });
  }
  if (data.followups) {
    metrics.push({
      label: "پیگیری باز",
      value: toPersianDigits(String(data.followups.open)),
      note: `${toPersianDigits(String(data.followups.overdue))} گذشته از موعد`,
    });
  }
  if (data.registrations) {
    metrics.push({
      label: "ثبت‌نام منتظر",
      value: toPersianDigits(String(data.registrations.pending + data.registrations.ambiguous)),
      note: `${toPersianDigits(String(data.registrations.ambiguous))} چند گزینه`,
    });
  }
  if (data.finance) {
    metrics.push({ label: "بدهی مشتریان", value: formatMoney(data.finance.debt), note: `${formatMoney(data.finance.paid)} وصول‌شده` });
  }
  if (data.users) {
    metrics.push({ label: "کاربر فعال", value: `${toPersianDigits(String(data.users.active))} از ${toPersianDigits(String(data.users.total))}`, note: "کل حساب‌ها" });
  }
  if (data.branches) {
    metrics.push({ label: "شعبه", value: `${toPersianDigits(String(data.branches.active))} از ${toPersianDigits(String(data.branches.total))}`, note: "شعبهٔ فعال" });
  }

  const scope = can(user.role, "lead.view.all") || can(user.role, "finance.view.all")
    ? "همهٔ شعب"
    : user.branchName || "شعبهٔ شما";

  // farnoudhosseini */ A button appears only when the role may export that file and there is a row in it.
  const exportKinds = (["leads", "agents", "sales", "followups"] as ReportKind[]).filter(
    (kind) =>
      reportKindAllowed(user, kind) &&
      (kind === "leads"
        ? (data.leads?.total ?? 0) > 0
        : kind === "agents"
          ? (data.agents?.length ?? 0) > 0
          : kind === "followups"
            ? data.followups !== null
            : (data.finance?.sales ?? 0) > 0),
  );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="سیاره" subtitle={`${roleLabels[user.role]} — ${scope}`} icon={Compass} />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        {metrics.map((item) => (
          <Card key={item.label} className="px-3 py-2">
            <p className="text-[10px] text-neutral-50">{item.label}</p>
            <p className="mt-1 text-sm font-semibold text-neutral-90">{item.value}</p>
            <p className="text-[10px] text-neutral-40">{item.note}</p>
          </Card>
        ))}
      </div>

      {data.leads ? (
        <Card className="p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-neutral-90">سرنخ‌ها به تفکیک وضعیت</p>
            <Link href="/panel/crm/leads" className="text-[10px] text-primary-50">
              فهرست کامل
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.leads.byStage.map((item) => (
              <span
                key={item.stage}
                className={cn("rounded-full px-2.5 py-1 text-[10px] font-medium", item.count > 0 ? leadStageTones[item.stage] : "bg-neutral-4 text-neutral-40")}
              >
                {leadStageLabels[item.stage]}: {toPersianDigits(String(item.count))}
              </span>
            ))}
          </div>
        </Card>
      ) : null}

      {data.agents && data.agents.length > 0 ? (
        <Card className="p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
            <p className="text-sm font-semibold text-neutral-90">شاخص کارشناسان</p>
            <p className="text-[10px] text-neutral-50">دو شاخص مستقل: نرخ تبدیل، و سرعت اولین تماس</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-right text-[11px]">
              <thead className="bg-neutral-4 text-neutral-60">
                <tr>
                  <th className="px-3 py-2 font-medium">کارشناس</th>
                  <th className="px-3 py-2 font-medium">سرنخ</th>
                  <th className="px-3 py-2 font-medium">ثبت‌نام‌شده</th>
                  <th className="px-3 py-2 font-medium">نرخ تبدیل</th>
                  <th className="px-3 py-2 font-medium">سرنخ با تماس</th>
                  <th className="px-3 py-2 font-medium">میانگین تا اولین تماس</th>
                </tr>
              </thead>
              <tbody>
                {data.agents.map((agent) => (
                  <tr key={agent.userId} className="border-t border-neutral-10">
                    <td className="px-3 py-2 text-neutral-90">{agent.name}</td>
                    <td className="px-3 py-2 text-neutral-60">{toPersianDigits(String(agent.leads))}</td>
                    <td className="px-3 py-2 text-neutral-60">{toPersianDigits(String(agent.registered))}</td>
                    <td className="px-3 py-2 font-medium text-primary-50">{toPersianDigits(String(agent.conversion))}٪</td>
                    <td className="px-3 py-2 text-neutral-60">
                      {toPersianDigits(String(agent.contacted))}
                      <span className="text-neutral-40"> از {toPersianDigits(String(agent.leads))}</span>
                    </td>
                    <td className="px-3 py-2 text-neutral-60">
                      {agent.firstContactHours === null ? "—" : `${toPersianDigits(String(agent.firstContactHours))} ساعت`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      <Card className="p-4">
        <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-neutral-90">
          <FileSpreadsheet className="size-4 text-primary-50" strokeWidth={1.9} aria-hidden="true" />
          خروجی اکسل
        </p>
        <div className="flex flex-wrap gap-2">
          {exportKinds.length === 0 ? <p className="text-[11px] text-neutral-50">داده‌ای در محدودهٔ شما برای خروجی نیست.</p> : null}
          {exportKinds.map((kind) => (
                          <a
              key={kind}
              href={`/api/crm/reports/export?kind=${kind}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-10 px-3 text-[11px] text-neutral-60 transition hover:border-primary-30 hover:text-primary-50"
            >
              <FileSpreadsheet className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
              {exportLabels[kind]}
            </a>
          ))}
        </div>
        <p className="mt-2 text-[10px] text-neutral-40">هر خروجی فقط ردیف‌های همان محدودهٔ دسترسی شما را دارد.</p>
      </Card>

      <Card className="p-4">
        <p className="mb-1 text-sm font-semibold text-neutral-90">نقش فعلی: {roleLabels[user.role]}</p>
        <p className="mb-3 text-[11px] text-neutral-50">{roleNotes[user.role]}</p>

        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {links
            .filter((link) => link.show)
            .map(({ href, label, note, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-2 rounded-xl border border-neutral-10 px-3 py-2 transition hover:border-primary-30"
              >
                <Icon className="size-4 text-primary-50" strokeWidth={1.9} aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-[11px] font-medium text-neutral-90">{label}</span>
                  <span className="block text-[10px] text-neutral-50">{note}</span>
                </span>
              </Link>
            ))}
        </div>
      </Card>

      {data.lastAudit ? (
        <Card className="p-4">
          <p className="mb-1 text-sm font-semibold text-neutral-90">آخرین عملیات ثبت‌شده</p>
          <p className="text-[11px] text-neutral-60">
            {data.lastAudit.actorName || "سیستم"} — {data.lastAudit.entity} / {data.lastAudit.action} —{" "}
            {formatJalaliDateTime(data.lastAudit.at)}
          </p>
        </Card>
      ) : null}
    </div>
  );
}
