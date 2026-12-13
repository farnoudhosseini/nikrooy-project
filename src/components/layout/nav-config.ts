import type { LucideIcon } from "lucide-react";
import {
  ChartColumn,
  CreditCard,
  GraduationCap,
  Headphones,
  Home,
  Library,
  MessageSquare,
  NotebookPen,
  Package,
  Sparkles,
  UserPlus,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  // farnoudhosseini */ A slice of the label painted with the brand gradient; only the sidebar assistant entry uses it.
  accent?: string;
};

// farnoudhosseini */ Primary panel information architecture, in sidebar order.
export const sidebarNav: NavItem[] = [
  { href: "/panel", label: "صفحه شخصی", icon: Home },
  // farnoudhosseini */ "پیام‌ها" is the internal messenger itself, a section of the panel and not a product.
  { href: "/panel/messages", label: "پیام‌ها", icon: MessageSquare },
  { href: "/panel/checkout", label: "تسویه‌حساب", icon: CreditCard },
  { href: "/panel/wallet", label: "کیف پول", icon: Wallet },
  { href: "/panel/assistant", label: "دستیار هوش مصنوعی و تحلیل داده", icon: Sparkles, accent: "هوش مصنوعی" },
];

// farnoudhosseini */ The single "محصولات" entry that opens the nested product list.
export const servicesItem = { label: "محصولات", icon: Package };

// farnoudhosseini */ Service tools, revealed inside the nested services panel.
export const serviceNav: NavItem[] = [
  { href: "/panel/students", label: "ثبت‌نام دانش‌آموزان", icon: UserPlus },
  { href: "/panel/tools", label: "ابزار آزمون", icon: Wrench },
  // farnoudhosseini */ Book selling and library module; the route stays /panel/market.
  { href: "/panel/market", label: "کتابداری", icon: Library },
  { href: "/panel/crm", label: "CRM", icon: Users },
  { href: "/panel/accounting", label: "حسابداری", icon: ChartColumn },
  { href: "/panel/planner", label: "برنامه‌نگار", icon: NotebookPen },
  { href: "/panel/study-planning", label: "برنامه‌ریزی تحصیلی", icon: GraduationCap },
];

// farnoudhosseini */ The header submenu shows the four headline modules; the products page lists all of
// them, which is what the "view all" entry in that row leads to.
export const featuredServiceNav: NavItem[] = serviceNav.slice(0, 4);

// farnoudhosseini */ Header shortcuts mirror the same sections, shortened for the top bar.
export const headerNav: NavItem[] = [
  { href: "/panel", label: "صفحه نخست", icon: Home },
  { href: "/panel/products", label: "محصولات", icon: Package },
  { href: "/panel/messages", label: "پیام‌ها", icon: MessageSquare },
  { href: "/panel/assistant", label: "دستیار هوش مصنوعی", icon: Sparkles },
  { href: "/panel/contact", label: "تماس با ما", icon: Headphones },
];

// farnoudhosseini */ Utility routes reachable from chrome but outside the sidebar order.
export const secondarySectionTitles: Record<string, string> = {
  calendar: "تقویم برنامه‌ها",
  cart: "سبد خرید",
  terms: "قوانین و مقررات",
  privacy: "حریم خصوصی",
  profile: "پروفایل کاربری",
  credits: "اعتبار حساب",
  support: "پشتیبانی",
  theme: "پوسته و ظاهر",
  logout: "خروج از حساب",
};

// farnoudhosseini */ Longest-prefix match: a parent entry is never marked active on a child route,
// and the personal page only matches exactly so /panel does not shadow its own children.
export function findActiveNavItem(items: NavItem[], pathname: string): NavItem | undefined {
  let match: NavItem | undefined;

  for (const item of items) {
    const isMatch =
      pathname === item.href ||
      (item.href !== "/panel" && pathname.startsWith(`${item.href}/`));

    if (isMatch && (!match || item.href.length > match.href.length)) {
      match = item;
    }
  }

  return match;
}
