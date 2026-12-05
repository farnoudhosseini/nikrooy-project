import type { Metadata } from "next";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { StudentsBoard } from "@/components/students/students-board";

export const metadata: Metadata = {
  title: "ثبت‌نام دانش‌آموزان",
};

// farnoudhosseini */ Registration hub: summary numbers plus the list of every student file.
export default function StudentsPage() {
  return (
    <div className="flex flex-col gap-4 md:gap-8">
      <PageHeader
        title="ثبت‌نام دانش‌آموزان"
        subtitle="پرونده، محصول و پرداخت‌های هر دانش‌آموز در یک جا"
        icon={Users}
      />

      <StudentsBoard />
    </div>
  );
}
