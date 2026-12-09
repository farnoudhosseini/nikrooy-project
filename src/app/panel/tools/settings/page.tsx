import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Settings2 } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { ExamToolSettings } from "@/components/tools/exam-tool-settings";

export const metadata: Metadata = {
  title: "شخصی‌سازی ابزار آزمون",
};

// farnoudhosseini */ Personalization of the exam tool: brand name, logo, fonts and card defaults.
export default function ExamToolSettingsPage() {
  return (
    <div className="flex flex-col gap-4 md:gap-8">
      <PageHeader
        title="شخصی‌سازی ابزار آزمون"
        subtitle="لوگو، نام مجموعه، فونت‌ها و متن‌های پیش‌فرض کارت صندلی"
        icon={Settings2}
      />

      <Link
        href="/panel/tools"
        className="flex w-fit items-center gap-1 text-[11px] font-medium text-neutral-50 transition hover:text-primary-50"
      >
        <ArrowRight className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
        بازگشت به ابزار آزمون
      </Link>

      <ExamToolSettings />
    </div>
  );
}
