import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Compass, History, Settings2, Users } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { Card } from "@/components/ui/card";
import { can, roleLabels, roleNotes } from "@/lib/crm/permissions";
import { crmDashboard } from "@/lib/crm/directory";
import { canSeeLeads, leadSummary } from "@/lib/crm/leads";
import { leadStageLabels } from "@/lib/crm/lead-stages";
import { getCurrentUser } from "@/lib/crm/session";
import { formatJalaliDateTime } from "@/lib/maz/format";
import { toPersianDigits } from "@/lib/persian-date";

export const metadata: Metadata = {
  title: "سیاره — داشبورد",
};

// farnoudhosseini */ Home of Sayareh. It counts real rows of the CRM database and links only to allowed pages.
export default async function CrmHomePage() {
  const user = await getCurrentUser();
  const data = crmDashboard(user);
  const leads = canSeeLeads(user) ? leadSummary(user) : null;

  const links = [
    { href: "/panel/crm/branches", label: "شعب", note: "ایجاد، مدیر فروش و وضعیت فعالیت", icon: Building2, show: can(user.role, "branch.view") },
    { href: "/panel/crm/users", label: "کاربران و نقش‌ها", note: "نقش، شعبه و فعال‌سازی حساب", icon: Users, show: can(user.role, "user.view") },
    { href: "/panel/crm/history", label: "تاریخچهٔ عملیات", note: "چه کسی، چه وقت، چه تغییری", icon: History, show: can(user.role, "audit.view") },
    { href: "/panel/crm/settings", label: "تنظیمات", note: "بازهٔ انتساب و قواعد پورسانت", icon: Settings2, show: can(user.role, "settings.manage") },
  ];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="سیاره" subtitle="زیرساخت پایهٔ CRM: شعب، کاربران، نقش‌ها و تاریخچهٔ عملیات" icon={Compass} />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { label: "شعبه", value: `${toPersianDigits(String(data.activeBranches))} از ${toPersianDigits(String(data.branches))}` },
          { label: "کاربر فعال", value: `${toPersianDigits(String(data.activeUsers))} از ${toPersianDigits(String(data.users))}` },
          { label: "نقش شما", value: roleLabels[user.role] },
          { label: "شعبهٔ شما", value: user.branchName || "—" },
        ].map((item) => (
          <Card key={item.label} className="px-3 py-2">
            <p className="text-[10px] text-neutral-50">{item.label}</p>
            <p className="mt-1 text-sm font-semibold text-neutral-90">{item.value}</p>
          </Card>
        ))}
      </div>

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

      {leads ? (
        <Card className="p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-neutral-90">سرنخ‌ها</p>
            <Link href="/panel/crm/leads" className="text-[10px] text-primary-50">
              فهرست کامل
            </Link>
          </div>
          <p className="mb-2 text-[11px] text-neutral-60">
            {toPersianDigits(String(leads.active))} سرنخ فعال و {toPersianDigits(String(leads.archived))} آرشیوشده
          </p>
          <div className="flex flex-wrap gap-2">
            {leads.byStage
              .filter((item) => item.count > 0)
              .map((item) => (
                <span key={item.stage} className="rounded-full bg-neutral-4 px-2.5 py-1 text-[10px] text-neutral-70">
                  {leadStageLabels[item.stage]}: {toPersianDigits(String(item.count))}
                </span>
              ))}
          </div>
        </Card>
      ) : null}

      <Card className="p-4">
        <p className="mb-2 text-sm font-semibold text-neutral-90">کاربران به تفکیک نقش</p>
        <div className="flex flex-wrap gap-2">
          {data.byRole.map((item) => (
            <span key={item.role} className="rounded-full bg-neutral-4 px-2.5 py-1 text-[10px] text-neutral-70">
              {roleLabels[item.role]}: {toPersianDigits(String(item.count))}
            </span>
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
