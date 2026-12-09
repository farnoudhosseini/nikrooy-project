import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Settings2, Wrench } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "ابزار آزمون",
};

// farnoudhosseini */ The exam tool is a self-contained page in public/tools; the panel only frames it and
// links to its personalization screen.
export default function ExamToolsPage() {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageHeader
        title="ابزار آزمون"
        subtitle="از اکسل داوطلبان، فایل‌های Word آزمون بسازید: حضور و غیاب، کارت صندلی، درب کلاس و زمان‌بندی"
        icon={Wrench}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/panel/tools/settings"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-10 bg-white px-3 text-[11px] font-medium text-neutral-70 transition hover:border-primary-30 hover:text-primary-50"
        >
          <Settings2 className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
          شخصی‌سازی ابزار (لوگو، نام، فونت و متن‌ها)
        </Link>
        <a
          href="/tools/exam-tool.html"
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-10 bg-white px-3 text-[11px] font-medium text-neutral-70 transition hover:border-primary-30 hover:text-primary-50"
        >
          <ExternalLink className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
          باز کردن در تب جدید
        </a>
        <span className="text-[10px] text-neutral-40">
          همه‌ی داده‌ها روی همین کامپیوتر و بدون اینترنت کار می‌کنند.
        </span>
      </div>

      <Card className="overflow-hidden p-0">
        <iframe
          src="/tools/exam-tool.html"
          title="ابزار ساخت فایل‌های آزمون"
          className="h-[calc(100dvh-15rem)] min-h-[560px] w-full border-0"
        />
      </Card>
    </div>
  );
}
