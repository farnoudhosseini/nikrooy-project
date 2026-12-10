import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BarChart3, BookOpen, DatabaseBackup, Library, Settings2, ShoppingBag, Users } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { Card } from "@/components/ui/card";
import { IconTile } from "@/components/ui/icon-tile";
import { dashboard } from "@/lib/maz/service";
import { toPersianDigits } from "@/lib/persian-date";

export const metadata: Metadata = {
  title: "کتاب‌داری",
};

const tiles = [
  { href: "/panel/market/books", title: "موجودی کتاب‌ها", note: "شمارش اولیه، ورود کالا و گردش هر کتاب", icon: BookOpen },
  { href: "/panel/market/orders", title: "سفارشات", note: "ثبت سفارش چندکتابی با وضعیت تحویل هر کتاب", icon: ShoppingBag },
  { href: "/panel/market/customers", title: "مشتریان", note: "پروندهٔ مشتری، مانده و ادغام تکراری‌ها", icon: Users },
  { href: "/panel/market/stats", title: "داده‌ها و آمار", note: "فروش، سود و کتاب‌های در انتظار تحویل", icon: BarChart3 },
  { href: "/panel/market/data", title: "داده‌ها و پشتیبان", note: "ورود و خروجی اکسل، و پشتیبان‌گیری پایگاه‌داده", icon: DatabaseBackup },
];

// farnoudhosseini */ Home of the library module: four sections plus the live storage counts.
export default function LibraryHomePage() {
  const counts = dashboard();

  return (
    <div className="flex flex-col gap-4 md:gap-8">
      <PageHeader
        title="کتاب‌داری"
        subtitle="دفتر سفارش‌های کتاب: موجودی، سفارش، تحویل هر کتاب و ماندهٔ حساب"
        icon={Library}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {tiles.map(({ href, title, note, icon: Icon }) => (
          <Link key={href} href={href} className="group">
            <Card className="flex h-full items-center gap-3 p-4 transition-colors hover:border-primary-20">
              <IconTile tone="primary">
                <Icon strokeWidth={1.7} aria-hidden="true" />
              </IconTile>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-neutral-90">{title}</p>
                <p className="mt-1 text-[11px] leading-5 text-neutral-50">{note}</p>
              </div>
              <ArrowLeft className="size-4 shrink-0 text-neutral-30 transition-colors group-hover:text-primary-50" strokeWidth={1.9} aria-hidden="true" />
            </Card>
          </Link>
        ))}
      </div>

      <Card className="p-4 md:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-neutral-90">وضعیت فعلی</p>
          <Link
            href="/panel/market/settings"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-50 transition hover:text-primary-50"
          >
            <Settings2 className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
            تنظیمات
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "سفارش‌های فعال", value: counts.orders },
            { label: "کتاب‌های فعال", value: counts.books },
            { label: "مشتریان", value: counts.customers },
            { label: "در سطل زباله", value: counts.trash },
            { label: "کتاب تحویل‌نشده", value: counts.openDeliveries },
            { label: "تحویل جزئی", value: counts.partial },
            { label: "کتاب تمام‌شده", value: counts.outOfStock },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-neutral-10 bg-white px-3 py-2">
              <p className="text-[10px] text-neutral-50">{item.label}</p>
              <p className="mt-1 text-lg font-semibold text-neutral-90">{toPersianDigits(String(item.value))}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
