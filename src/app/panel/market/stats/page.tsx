import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BarChart3 } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { StatsBoard } from "@/components/maz/stats-board";
import { salesStats } from "@/lib/maz/stats";

export const metadata: Metadata = {
  title: "داده‌ها و آمار",
};

// farnoudhosseini */ Statistics screen: sales, profit, pending deliveries and low stock.
export default function StatsPage() {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader title="داده‌ها و آمار" subtitle="فروش، سود و کتاب‌های در انتظار تحویل" icon={BarChart3} />

      <Link href="/panel/market" className="flex w-fit items-center gap-1 text-[11px] font-medium text-neutral-50 transition hover:text-primary-50">
        <ArrowRight className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
        بازگشت به کتاب‌داری
      </Link>

      <StatsBoard initial={salesStats("30")} />
    </div>
  );
}
