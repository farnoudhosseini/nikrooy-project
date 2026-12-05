import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Package } from "lucide-react";
import { serviceNav } from "@/components/layout/nav-config";
import { PageHeader } from "@/components/panel/page-header";
import { Card } from "@/components/ui/card";
import { IconTile } from "@/components/ui/icon-tile";

export const metadata: Metadata = {
  title: "محصولات",
};

// farnoudhosseini */ Products hub: the same list the sidebar group reveals, laid out as link cards.
export default function ProductsPage() {
  return (
    <div className="flex flex-col gap-4 md:gap-8">
      <PageHeader
        title="محصولات"
        subtitle="ماژول‌های سیمس؛ هر محصول جداگانه فعال یا خریداری می‌شود."
        icon={Package}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {serviceNav.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="group">
            <Card className="flex h-full items-center gap-3 p-4 transition-colors hover:border-primary-20">
              <IconTile tone="primary">{<Icon strokeWidth={1.7} aria-hidden="true" />}</IconTile>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-neutral-90">{label}</p>
                <p className="mt-1 text-[11px] text-neutral-50">مشاهده ماژول</p>
              </div>
              <ArrowLeft
                className="size-4 shrink-0 text-neutral-30 transition-colors group-hover:text-primary-50"
                strokeWidth={1.9}
                aria-hidden="true"
              />
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
