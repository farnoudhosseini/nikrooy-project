import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FolderOpen } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { StudentDetail } from "@/components/students/student-detail";

export const metadata: Metadata = {
  title: "پروندهٔ دانش‌آموز",
};

// farnoudhosseini */ One student's full file; opening it is how a registered student is reviewed and edited.
export default async function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <div className="flex flex-col gap-4 md:gap-8">
      <PageHeader
        title="پروندهٔ دانش‌آموز"
        subtitle="اطلاعات، قوانین و امضاها و اسناد مالی یک پرونده"
        icon={FolderOpen}
      />

      <Link
        href="/panel/students"
        className="flex w-fit items-center gap-1 text-[11px] font-medium text-neutral-50 transition hover:text-primary-50"
      >
        <ArrowRight className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
        بازگشت به فهرست پرونده‌ها
      </Link>

      <StudentDetail id={id} />
    </div>
  );
}
