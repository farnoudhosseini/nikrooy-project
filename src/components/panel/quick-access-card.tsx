import Link from "next/link";
import { ChartColumn, ClipboardList, CreditCard, LayoutGrid, MessageSquare, Store, Wallet } from "lucide-react";
import { Card } from "@/components/ui/card";
import { IconTile, type IconTone } from "@/components/ui/icon-tile";

type QuickAccessItem = {
  href: string;
  label: string;
  tone: IconTone;
  icon: typeof MessageSquare;
};

const quickAccessItems: QuickAccessItem[] = [
  { href: "/panel/notifications", label: "پیام‌ها", tone: "primary", icon: MessageSquare },
  { href: "/panel/exams", label: "آزمون‌ها", tone: "orange", icon: ClipboardList },
  { href: "/panel/checkout", label: "تسویه‌حساب", tone: "info", icon: CreditCard },
  { href: "/panel/wallet", label: "کیف پول", tone: "gold", icon: Wallet },
  { href: "/panel/analytics", label: "تحلیل داده", tone: "success", icon: ChartColumn },
  { href: "/panel/market", label: "ماز مارکت", tone: "violet", icon: Store },
];

// farnoudhosseini */ Shortcut grid mirroring the reference's 3x2 arrangement.
export function QuickAccessCard() {
  return (
    <Card className="p-4 md:p-5">
      <header className="flex items-center gap-2.5">
        <IconTile tone="primary">
          <LayoutGrid strokeWidth={1.7} aria-hidden="true" />
        </IconTile>
        <h2 className="text-sm font-bold text-neutral-90">دسترسی سریع</h2>
      </header>

      <ul className="mt-4 grid grid-cols-3 gap-2">
        {quickAccessItems.map((item) => {
          const Icon = item.icon;

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className="flex flex-col items-center gap-2 rounded-xl px-1 py-2 text-center transition-colors hover:bg-neutral-4"
              >
                <IconTile tone={item.tone} className="size-11">
                  <Icon strokeWidth={1.7} aria-hidden="true" />
                </IconTile>
                <span className="text-[11px] leading-4 text-neutral-70">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
