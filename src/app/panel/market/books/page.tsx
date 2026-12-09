import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { BooksBoard } from "@/components/maz/books-board";
import { getSettings, listBooks } from "@/lib/maz/service";

export const metadata: Metadata = {
  title: "موجودی کتاب‌ها",
};

// farnoudhosseini */ Inventory screen: stock comes from the ledger, never from a typed number.
export default function BooksPage() {
  const settings = getSettings();
  const books = listBooks();

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader title="موجودی کتاب‌ها" subtitle="شمارش اولیه، ورود کالا، اصلاح دستی و گردش هر کتاب" icon={BookOpen} />

      <Link href="/panel/market" className="flex w-fit items-center gap-1 text-[11px] font-medium text-neutral-50 transition hover:text-primary-50">
        <ArrowRight className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
        بازگشت به کتاب‌داری
      </Link>

      <BooksBoard initial={books} threshold={settings.lowStockThreshold} />
    </div>
  );
}
