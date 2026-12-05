import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Settings2 } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { RegistrationSettingsScreen } from "@/components/students/registration-settings";

export const metadata: Metadata = {
  title: "شخصی‌سازی ثبت‌نام",
};

// farnoudhosseini */ Settings behind the form: products, the rules text and destination accounts.
export default function StudentSettingsPage() {
  return (
    <div className="flex flex-col gap-4 md:gap-8">
      <PageHeader
        title="شخصی‌سازی ثبت‌نام"
        subtitle="محصولات، قوانین و تعهدات و حساب‌های مقصد فرم ثبت‌نام"
        icon={Settings2}
      />

      <Link
        href="/panel/students"
        className="flex w-fit items-center gap-1 text-[11px] font-medium text-neutral-50 transition hover:text-primary-50"
      >
        <ArrowRight className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
        بازگشت به فهرست پرونده‌ها
      </Link>

      <RegistrationSettingsScreen />
    </div>
  );
}
