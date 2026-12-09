import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Settings2 } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { SettingsBoard } from "@/components/maz/settings-board";
import { getSettings } from "@/lib/maz/service";

export const metadata: Metadata = {
  title: "تنظیمات کتاب‌داری",
};

export default function LibrarySettingsPage() {
  const settings = getSettings();

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader title="تنظیمات کتاب‌داری" subtitle="وضعیت‌های سفارش و تحویل، و آستانهٔ کم‌موجودی" icon={Settings2} />

      <Link href="/panel/market" className="flex w-fit items-center gap-1 text-[11px] font-medium text-neutral-50 transition hover:text-primary-50">
        <ArrowRight className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
        بازگشت به کتاب‌داری
      </Link>

      <SettingsBoard initial={settings} />
    </div>
  );
}
