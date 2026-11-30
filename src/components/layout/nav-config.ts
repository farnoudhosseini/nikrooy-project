import type { LucideIcon } from "lucide-react";
import {
  Building2,
  ChartColumn,
  ClipboardList,
  CreditCard,
  Headphones,
  Home,
  MessageSquare,
  PhoneCall,
  Sparkles,
  Store,
  Users,
  Wallet,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

// farnoudhosseini */ Primary panel information architecture, in sidebar order.
export const sidebarNav: NavItem[] = [
  { href: "/panel", label: "صفحه شخصی", icon: Home },
  { href: "/panel/notifications", label: "پیام‌ها", icon: MessageSquare },
  { href: "/panel/checkout", label: "تسویه‌حساب", icon: CreditCard },
  { href: "/panel/exams", label: "آزمون‌ها", icon: ClipboardList },
  { href: "/panel/wallet", label: "کیف پول", icon: Wallet },
  { href: "/panel/calls", label: "اقدامات تماس", icon: PhoneCall },
  { href: "/panel/hrm", label: "مدیریت منابع انسانی", icon: Users },
  { href: "/panel/corp", label: "مدیریت سازمان", icon: Building2 },
  { href: "/panel/analytics", label: "تحلیل داده و نمودارها", icon: ChartColumn },
  { href: "/panel/assistant", label: "دستیار هوش مصنوعی", icon: Sparkles },
  { href: "/panel/market", label: "ماز مارکت", icon: Store },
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

// farnoudhosseini */ Header shortcuts mirror the same sections, shortened for the top bar.
export const headerNav: NavItem[] = [
  { href: "/panel/market", label: "ماز مارکت", icon: Store },
  { href: "/panel/analytics", label: "تحلیل داده", icon: ChartColumn },
  { href: "/panel/assistant", label: "دستیار هوش مصنوعی", icon: Sparkles },
  { href: "/panel/contact", label: "تماس با ما", icon: Headphones },
];
