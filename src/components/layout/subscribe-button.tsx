"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Building2, Check, Gem, X } from "lucide-react";
import { PixelCard } from "@/components/ui/pixel-card";
import { cn } from "@/lib/cn";

// farnoudhosseini */ Three tiers: silver opens the door, diamond is the full product, organizational is sold
// by conversation. Prices are placeholders until billing is wired.
const plans = [
  {
    id: "silver",
    name: "نقرهای",
    tagline: "برای شروع",
    price: "۹۰٬۰۰۰",
    period: "تومان / ماه",
    features: ["+۵ ابزار پایه", "دستیار هوش مصنوعی با سهمیهٔ محدود", "پشتیبانی ایمیلی"],
    cta: "انتخاب نقرهای",
    href: "/panel/shop",
    icon: Gem,
    featured: false,
    colors: ["#cbd5e1", "#94a3b8", "#e2e8f0"],
    glowColor: "#94a3b8",
  },
  {
    id: "diamond",
    name: "الماسی",
    tagline: "کامل‌ترین انتخاب",
    price: "۲۹۰٬۰۰۰",
    period: "تومان / ماه",
    features: ["+۱۰ ابزار پیشرفته", "دستیار هوش مصنوعی و تحلیل داده", "پشتیبانی اختصاصی", "بدون محدودیت تعداد کاربر"],
    cta: "خرید اشتراک",
    href: "/panel/shop",
    // farnoudhosseini */ The diamond tier wears a silver gem, not a crown, so the metal reads at a glance.
    icon: Gem,
    featured: true,
    colors: ["#2b7bff", "#055aff", "#9cc3ff"],
    glowColor: "#055aff",
  },
  {
    id: "organization",
    name: "سازمانی",
    tagline: "برای تیم‌ها",
    price: "تماس",
    period: "قیمت اختصاصی",
    features: ["همهٔ امکانات الماسی", "کاربران و شعبه‌های نامحدود", "دسترسی API و گزارش سازمانی", "پشتیبانی با SLA"],
    cta: "درخواست دمو",
    href: "/panel/contact",
    icon: Building2,
    featured: false,
    colors: ["#6f5bd6", "#472b80", "#b9a7f2"],
    glowColor: "#5b44c9",
  },
];

export function SubscribeButton() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const opened = useRef(false);
  const reduce = useReducedMotion();

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  // farnoudhosseini */ Focus moves into the dialog and back to the trigger; the first page load never steals it.
  useEffect(() => {
    if (open) {
      opened.current = true;
      closeRef.current?.focus({ preventScroll: true });
      return;
    }
    if (opened.current) triggerRef.current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <>
      {/* farnoudhosseini */} {/* White orbit pill: the label stays put while a dark disc grows under the arrow
          and turns it white, so the CTA reads as one control rather than a text link. */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className="group relative inline-flex h-10 shrink-0 cursor-pointer appearance-none items-center justify-center overflow-hidden rounded-full border-0 bg-white p-0 text-neutral-90 shadow-[0_2px_10px_-4px_rgb(0_0_0/0.45)] transition-shadow duration-300 hover:shadow-[0_6px_18px_-8px_rgb(0_0_0/0.6)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98] [-webkit-tap-highlight-color:transparent]"
      >
        <span className="relative z-10 me-10 ms-5 whitespace-nowrap text-[12px] font-bold leading-none tracking-tight">
          خرید اشتراک
        </span>
        <span className="absolute end-1.5 grid size-7 place-items-center rounded-full text-neutral-90 transition-colors duration-150 delay-75 group-hover:text-white group-focus-visible:text-white">
          <span
            aria-hidden="true"
            className="absolute inset-0 scale-0 rounded-full bg-neutral-90 transition-transform duration-[420ms] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-100 group-focus-visible:scale-100 motion-reduce:transition-none"
          />
          <ArrowLeft
            className="relative z-10 size-4 transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:-rotate-45 group-focus-visible:-rotate-45 motion-reduce:transition-none"
            strokeWidth={2.4}
            aria-hidden="true"
          />
        </span>
      </button>

      {mounted
        ? createPortal(
            <AnimatePresence>
              {open ? (
                <motion.div
                  key="subscribe"
                  className="fixed inset-0 z-[9998] overflow-y-auto p-5 sm:p-8"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                >
                  <div
                    aria-hidden="true"
                    onClick={() => setOpen(false)}
                    className="fixed inset-0 bg-[#071229]/45 backdrop-blur-md"
                  />

                  <div className="relative flex min-h-full items-center justify-center">
                    <motion.div
                      role="dialog"
                      aria-modal="true"
                      aria-label="اشتراک‌ها"
                      className="relative w-full max-w-[980px]"
                      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    >
                      <button
                        ref={closeRef}
                        type="button"
                        onClick={() => setOpen(false)}
                        aria-label="بستن"
                        className="absolute -top-2 end-0 z-20 grid size-9 place-items-center rounded-full bg-white/95 text-neutral-60 shadow-lg backdrop-blur transition hover:text-neutral-90 active:scale-[0.96] md:-end-2"
                      >
                        <X className="size-4" strokeWidth={2} aria-hidden="true" />
                      </button>

                      <div className="flex flex-col items-center gap-5">
                        <header className="text-center text-white">
                          <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">اشتراک‌ها</h2>
                          <p className="mt-1 text-[11px] text-white/70 sm:text-xs">
                            هر سه سطح، دسترسی به پنل کامل دارند؛ تفاوت در ابزارها و پشتیبانی است.
                          </p>
                        </header>

                        <div className="grid w-full grid-cols-1 justify-items-center gap-4 md:grid-cols-3">
                          {plans.map((plan) => {
                            const Icon = plan.icon;

                            return (
                              <PixelCard
                                key={plan.id}
                                className="h-[420px] w-[300px] max-w-[calc(100vw-2.5rem)]"
                                colors={plan.colors}
                                glowColor={plan.glowColor}
                                gap={8}
                                pixelSize={3}
                                speed={plan.featured ? 26 : 34}
                                spotlight={0.7}
                                glow={0.45}
                                opacity={plan.featured ? 0.6 : 0.42}
                                fade={0.94}
                                trigger={plan.featured ? "always" : "hover"}
                                radius={26}
                              >
                                <div
                                  className={cn(
                                    "relative flex h-full w-full flex-col items-center gap-3 px-6 py-7 text-center",
                                    plan.featured && "pt-9",
                                  )}
                                >
                                  {plan.featured ? (
                                    <span className="absolute top-3 rounded-full bg-primary-60 px-2.5 py-0.5 text-[10px] font-semibold text-white shadow-sm">
                                      پیشنهاد سیمس
                                    </span>
                                  ) : null}

                                  <span
                                    className={cn(
                                      "grid size-11 place-items-center rounded-2xl",
                                      plan.id === "diamond"
                                        ? "bg-[linear-gradient(150deg,#ffffff_0%,#e6ebf2_42%,#b9c3d1_100%)] text-[#5c6b7f] ring-1 ring-white/70 shadow-[inset_0_1px_0_rgb(255_255_255/0.95),0_6px_14px_-8px_rgb(15_23_42/0.5)]"
                                        : plan.featured
                                          ? "bg-primary-6 text-primary-60"
                                          : "bg-neutral-6 text-neutral-60",
                                    )}
                                  >
                                    <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
                                  </span>

                                  <div>
                                    <p className="text-[11px] font-semibold text-primary-60">اشتراک {plan.name}</p>
                                    <h3 className="mt-1 text-lg font-extrabold tracking-tight text-neutral-90">
                                      {plan.tagline}
                                    </h3>
                                  </div>

                                  <p className="flex items-baseline gap-1.5 text-neutral-90">
                                    <span className="text-[26px] font-bold leading-none tracking-tight tabular-nums">
                                      {plan.price}
                                    </span>
                                    <span className="text-[11px] font-normal text-neutral-50">{plan.period}</span>
                                  </p>

                                  <ul className="w-full space-y-1.5">
                                    {plan.features.map((feature) => (
                                      <li
                                        key={feature}
                                        className="flex items-start gap-1.5 text-start text-[11.5px] leading-5 text-neutral-60"
                                      >
                                        <Check
                                          className="mt-0.5 size-3.5 shrink-0 text-primary-50"
                                          strokeWidth={2.4}
                                          aria-hidden="true"
                                        />
                                        {feature}
                                      </li>
                                    ))}
                                  </ul>

                                  <Link
                                    href={plan.href}
                                    onClick={() => setOpen(false)}
                                    className={cn(
                                      "mt-auto flex h-10 w-full items-center justify-center rounded-xl text-[12.5px] font-semibold transition active:scale-[0.98]",
                                      plan.featured
                                        ? "accent-fill text-white shadow-[0_10px_20px_-12px_rgb(5_90_255/0.9)] hover:brightness-105"
                                        : "border border-neutral-10 bg-white/85 text-neutral-80 hover:border-neutral-20 hover:text-neutral-90",
                                    )}
                                  >
                                    {plan.cta}
                                  </Link>
                                </div>
                              </PixelCard>
                            );
                          })}
                        </div>
                      </div>
                    </motion.div>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </>
  );
}
