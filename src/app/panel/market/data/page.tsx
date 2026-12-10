import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, DatabaseBackup } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { DataBoard } from "@/components/maz/data-board";
import { importHistory } from "@/lib/maz/exchange";

export const metadata: Metadata = {
  title: "داده‌ها و پشتیبان",
};

// farnoudhosseini */ Data screen: Excel in and out, and the database backup in one place.
export default function DataPage() {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader title="داده‌ها و پشتیبان" subtitle="ورود کتاب‌ها از اکسل، خروجی اکسل و پشتیبان‌گیری پایگاه‌داده" icon={DatabaseBackup} />

      <Link href="/panel/market" className="flex w-fit items-center gap-1 text-[11px] font-medium text-neutral-50 transition hover:text-primary-50">
        <ArrowRight className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
        بازگشت به کتاب‌داری
      </Link>

      <DataBoard history={importHistory()} />
    </div>
  );
}
