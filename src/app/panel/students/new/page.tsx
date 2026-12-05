import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, UserPlus } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { RegistrationForm } from "@/components/students/registration-form";

export const metadata: Metadata = {
  title: "ثبت‌نام دانش‌آموز جدید",
};

// farnoudhosseini */ Full registration form: student data, rules and signatures, payments, review.
export default function NewStudentPage() {
  return (
    <div className="flex flex-col gap-4 md:gap-8">
      <PageHeader
        title="ثبت‌نام دانش‌آموز جدید"
        subtitle="اطلاعات، قوانین و امضا، اطلاعات مالی و بازبینی در چهار گام"
        icon={UserPlus}
      />

      <Link
        href="/panel/students"
        className="flex w-fit items-center gap-1 text-[11px] font-medium text-neutral-50 transition hover:text-primary-50"
      >
        <ArrowRight className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
        بازگشت به فهرست پرونده‌ها
      </Link>

      <RegistrationForm />
    </div>
  );
}
