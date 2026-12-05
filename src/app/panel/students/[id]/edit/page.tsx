import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Pencil } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { StudentEdit } from "@/components/students/student-edit";

export const metadata: Metadata = {
  title: "ویرایش پروندهٔ دانش‌آموز",
};

// farnoudhosseini */ The same four-step form over an existing file, step for step editable.
export default async function StudentEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <div className="flex flex-col gap-4 md:gap-8">
      <PageHeader
        title="ویرایش پروندهٔ دانش‌آموز"
        subtitle="اصلاح اطلاعات، قوانین، امضاها و اسناد مالی"
        icon={Pencil}
      />

      <Link
        href="/panel/students"
        className="flex w-fit items-center gap-1 text-[11px] font-medium text-neutral-50 transition hover:text-primary-50"
      >
        <ArrowRight className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
        بازگشت به فهرست پرونده‌ها
      </Link>

      <StudentEdit id={id} />
    </div>
  );
}
