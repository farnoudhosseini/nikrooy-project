import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Receipt } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { NoAccess } from "@/components/crm/no-access";
import { SaleDetail } from "@/components/crm/sale-detail";
import { can } from "@/lib/crm/permissions";
import { canSeeFinance, getSale } from "@/lib/crm/finance";
import { getCurrentUser } from "@/lib/crm/session";

export const metadata: Metadata = {
  title: "سیاره — فروش",
};

// farnoudhosseini */ One sale with its receipts. The correction of a receipt needs its own permission, and the
// service checks the scope again, so a link cannot open a sale of another person.
export default async function CrmSalePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!canSeeFinance(user)) return <NoAccess what="این فروش" />;

  const sale = getSale(user, (await params).id);
  if (!sale) notFound();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={`فروش ${sale.code}`} subtitle="پرداخت‌های مرحله‌ای، اصلاحیه و پورسانت این فروش" icon={Receipt} />
      <Link href="/panel/crm/finance" className="self-start text-[11px] text-primary-50">
        بازگشت به فهرست فروش‌ها
      </Link>
      <SaleDetail
        sale={sale}
        canPay={can(user.role, "payment.record")}
        canCorrect={can(user.role, "payment.correct")}
        canCancel={can(user.role, "sale.cancel")}
      />
    </div>
  );
}
