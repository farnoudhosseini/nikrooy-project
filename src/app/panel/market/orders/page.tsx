import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { OrdersBoard } from "@/components/maz/orders-board";
import { getSettings, listOrders } from "@/lib/maz/service";

export const metadata: Metadata = {
  title: "سفارشات کتاب",
};

// farnoudhosseini */ Server-rendered first page; the board asks the server again for every filter change.
export default function OrdersPage() {
  const settings = getSettings();
  const result = listOrders({});

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader title="سفارشات" subtitle="هر سفارش چند کتاب دارد و وضعیت تحویل هر کتاب جدا ثبت می‌شود" icon={ShoppingBag} />

      <Link href="/panel/market" className="flex w-fit items-center gap-1 text-[11px] font-medium text-neutral-50 transition hover:text-primary-50">
        <ArrowRight className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
        بازگشت به کتاب‌داری
      </Link>

      <OrdersBoard initial={result} settings={settings} />
    </div>
  );
}
