import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BarChart3, Construction, Users } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

const content = {
  customers: {
    title: "مشتریان",
    subtitle: "پروندهٔ مرکزی مشتری، مانده و ادغام تکراری‌ها",
    icon: Users,
    note: "این بخش در مرحلهٔ بعد ساخته می‌شود: پروندهٔ مشتری، فهرست تکراری‌های احتمالی و ادغام با تأیید.",
  },
  stats: {
    title: "داده‌ها و آمار",
    subtitle: "فروش، سود و کتاب‌های در انتظار تحویل",
    icon: BarChart3,
    note: "این بخش در مرحلهٔ بعد ساخته می‌شود: کارت‌های جمع، نمودار فروش و جدول کتاب‌های در انتظار تحویل.",
  },
} as const;

// farnoudhosseini */ Honest placeholders: the links work, and the page says which stage fills them.
export function LibraryPlaceholder({ section }: { section: keyof typeof content }) {
  const item = content[section];
  const Icon = item.icon;

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader title={item.title} subtitle={item.subtitle} icon={Icon} />

      <Link href="/panel/market" className="flex w-fit items-center gap-1 text-[11px] font-medium text-neutral-50 transition hover:text-primary-50">
        <ArrowRight className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
        بازگشت به کتاب‌داری
      </Link>

      <Card className="flex min-h-52 items-center justify-center p-6">
        <EmptyState icon={Construction} title="در حال آماده‌سازی" description={item.note} />
      </Card>
    </div>
  );
}

export const metadata: Metadata = {
  title: "کتاب‌داری",
};
