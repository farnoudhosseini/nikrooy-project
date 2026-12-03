import type { Metadata } from "next";
import { Construction } from "lucide-react";
import {
  headerNav,
  secondarySectionTitles,
  serviceNav,
  sidebarNav,
} from "@/components/layout/nav-config";
import { PageHeader } from "@/components/panel/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = {
  title: "در حال آماده‌سازی",
};

type SectionPageProps = {
  params: Promise<{ section: string[] }>;
};

// farnoudhosseini */ Placeholder for sections scheduled in later phases, so navigation never 404s.
export default async function PanelSectionPage({ params }: SectionPageProps) {
  const { section } = await params;
  const href = `/panel/${section.join("/")}`;
  // farnoudhosseini */ Longest matching route wins, so /panel does not swallow every child route.
  const match = [...sidebarNav, ...serviceNav, ...headerNav]
    .filter(
      (item) =>
        item.href === href || (item.href !== "/panel" && href.startsWith(`${item.href}/`)),
    )
    .sort((a, b) => b.href.length - a.href.length)[0];
  const fallbackTitle = secondarySectionTitles[section.at(-1) ?? ""];

  return (
    <div className="flex flex-col gap-4 md:gap-8">
      <PageHeader
        title={match?.label ?? fallbackTitle ?? "بخش مورد نظر"}
        subtitle="این بخش در گام بعدی پیاده‌سازی می‌شود."
        icon={Construction}
      />

      <Card className="flex min-h-60 items-center justify-center p-6">
        <EmptyState
          icon={Construction}
          title="در حال آماده‌سازی"
          description="ساختار ناوبری و پوسته پنل آماده است؛ محتوای این بخش در فاز بعدی اضافه می‌شود."
        />
      </Card>
    </div>
  );
}
