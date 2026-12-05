import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FileSpreadsheet } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { StudentReports } from "@/components/students/student-reports";

export const metadata: Metadata = {
  title: "گزارش و خروجی اکسل",
};

// farnoudhosseini */ Report screen: filters, the chosen Excel columns and the download itself.
export default function StudentReportsPage() {
  return (
    <div className="flex flex-col gap-4 md:gap-8">
      <PageHeader
        title="گزارش و خروجی اکسل"
        subtitle="فیلتر دانش‌آموزان و ساختن فایل اکسل با ستون‌های دلخواه"
        icon={FileSpreadsheet}
      />

      <Link
        href="/panel/students"
        className="flex w-fit items-center gap-1 text-[11px] font-medium text-neutral-50 transition hover:text-primary-50"
      >
        <ArrowRight className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
        بازگشت به فهرست پرونده‌ها
      </Link>

      <StudentReports />
    </div>
  );
}
