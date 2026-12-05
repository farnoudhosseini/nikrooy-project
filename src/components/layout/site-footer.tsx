import Link from "next/link";
import { AvatarStack, type AvatarStackItem } from "@/components/ui/avatar-stack";
import { BrandLogo } from "./brand-logo";

// farnoudhosseini */ The two people behind the panel; hovering an avatar names the role.
const team: AvatarStackItem[] = [
  { id: "founder", src: "/team/founder.webp", alt: "بنیانگذار سیمس", role: "Founder" },
  { id: "developer", src: "/team/developer.webp", alt: "توسعه‌دهنده سیمس", role: "Developer" },
];

const footerLinks = [
  { href: "/panel/contact", label: "تماس با ما" },
  { href: "/panel/terms", label: "قوانین و مقررات" },
  { href: "/panel/privacy", label: "حریم خصوصی" },
];

// farnoudhosseini */ Footer card with the reference's top-rounded, full-bleed surface.
export function SiteFooter() {
  return (
    <footer className="glass-bar mt-auto border-t border-neutral-8/70">
      <div className="mx-auto flex w-full max-w-panel flex-col gap-3 px-4 py-5 md:flex-row md:items-center md:justify-between md:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <BrandLogo size="sm" className="[&>span:last-child]:hidden sm:[&>span:last-child]:flex" />
          <span className="text-xs text-neutral-50">© ۱۴۰۵ — تمامی حقوق محفوظ است.</span>
        </div>

        <div className="flex items-center gap-3">
          <AvatarStack avatars={team} size="md" overlap="md" label="اعضای تیم سیمس" />
          <span className="text-[11px] text-neutral-50">تیم سیمس</span>
        </div>

        <nav aria-label="ناوبری پایین صفحه" className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {footerLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-xs text-neutral-50 transition-colors hover:text-neutral-80"
            >
              {link.label}
            </Link>
          ))}
          <span className="rounded-full bg-neutral-4 px-2 py-0.5 text-[11px] text-neutral-50">
            نسخه ۰.۱.۰
          </span>
        </nav>
      </div>
    </footer>
  );
}
