"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertTriangle,
  BadgePercent,
  Building2,
  Clock,
  ContactRound,
  FileUp,
  History,
  LayoutDashboard,
  LogOut,
  Settings2,
  ShieldCheck,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { NotificationsMenu } from "@/components/crm/notifications-menu";
import { cn } from "@/lib/cn";
import { roleLabels } from "@/lib/crm/permissions";
import { logoutAction } from "@/lib/crm/auth-actions";
import type { CrmUser, NotificationItem } from "@/lib/crm/types";

const tabs = [
  { href: "/panel/crm", label: "داشبورد", icon: LayoutDashboard, exact: true },
  { href: "/panel/crm/leads", label: "سرنخ‌ها", icon: ContactRound },
  { href: "/panel/crm/followups", label: "پیگیری‌ها", icon: Clock },
  { href: "/panel/crm/registrations", label: "ثبت‌نام‌ها", icon: ShieldCheck },
  { href: "/panel/crm/finance", label: "مالی", icon: Wallet },
  { href: "/panel/crm/commission", label: "پورسانت", icon: BadgePercent },
  { href: "/panel/crm/import", label: "ورود اکسل", icon: FileUp },
  { href: "/panel/crm/failures", label: "موارد ناموفق", icon: AlertTriangle },
  { href: "/panel/crm/branches", label: "شعب", icon: Building2 },
  { href: "/panel/crm/users", label: "کاربران و نقش‌ها", icon: Users },
  { href: "/panel/crm/history", label: "تاریخچهٔ عملیات", icon: History },
  { href: "/panel/crm/settings", label: "تنظیمات", icon: Settings2 },
];

// farnoudhosseini */ Chrome of the CRM: section tabs and the real account card. The account comes from the login
// session; the card only links to it and signs out.
export function CrmShell({
  user,
  notifications,
  unread,
}: {
  user: CrmUser;
  notifications: NotificationItem[];
  unread: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, setPending] = useState(false);

  const signOut = async () => {
    setPending(true);
    await logoutAction();
    router.replace("/login");
    router.refresh();
    setPending(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <nav className="flex flex-wrap gap-1">
          {tabs.map((tab) => {
            const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
            const Icon = tab.icon;

            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[11px] font-medium transition",
                  active
                    ? "border-primary-50 bg-primary-50 text-white"
                    : "border-neutral-10 text-neutral-60 hover:border-primary-30 hover:text-primary-50",
                )}
              >
                <Icon className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
                {tab.label}
              </Link>
            );
          })}
        </nav>

        <div className="ms-auto flex items-center gap-2">
          <NotificationsMenu items={notifications} unread={unread} />
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-neutral-10 bg-white px-3 py-1.5">
          <UserRound className="size-4 text-neutral-40" strokeWidth={1.8} aria-hidden="true" />
          <div className="text-[10px] leading-4">
            <p className="font-semibold text-neutral-90">{user.name}</p>
            <p className="text-neutral-50">
              {roleLabels[user.role]}
              {user.branchName ? ` — ${user.branchName}` : ""}
            </p>
          </div>

          <Link
            href="/panel/crm/account"
            className="rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-50 transition hover:border-primary-30 hover:text-primary-50"
          >
            حساب من
          </Link>

          <button
            type="button"
            onClick={() => void signOut()}
            disabled={pending}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-10 px-2 py-1 text-[10px] text-neutral-50 transition hover:border-error hover:text-error disabled:opacity-50"
            title="خروج از حساب"
          >
            <LogOut className="size-3" strokeWidth={2} aria-hidden="true" />
            خروج
          </button>
        </div>
      </div>
    </div>
  );
}
