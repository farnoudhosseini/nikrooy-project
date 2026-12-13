"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CalendarClock, ListTodo, MessageSquare, User } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  formatCount,
  formatPersianDate,
  getDayMinutes,
  getDayPeriod,
  greetingByPeriod,
  type DayPeriod,
} from "@/lib/persian-date";
import { HeroActivityChart } from "./hero-activity-chart";
import { HeroStatTile, type HeroStat } from "./hero-stat-tile";

// farnoudhosseini */ Plan label beside the greeting until billing exposes the real subscription.
const membershipLabel = "اشتراک الماسی";

// farnoudhosseini */ Fixed star field for the night sky: a calm, static scatter.
const stars = [
  { top: "16%", start: "18%", size: 2 },
  { top: "9%", start: "33%", size: 2 },
  { top: "24%", start: "45%", size: 1 },
  { top: "13%", start: "57%", size: 2 },
  { top: "31%", start: "26%", size: 1 },
  { top: "39%", start: "11%", size: 2 },
  { top: "19%", start: "70%", size: 1 },
  { top: "45%", start: "62%", size: 2 },
  { top: "35%", start: "84%", size: 1 },
  { top: "58%", start: "79%", size: 1 },
  { top: "63%", start: "37%", size: 1 },
  { top: "54%", start: "51%", size: 2 },
];

// farnoudhosseini */ The body on the dial changes with the day: a sun by day, a crescent moon at night.
const skyBodyByPeriod: Record<DayPeriod, string> = {
  morning: "size-6 bg-[#FFD68F] shadow-[0_0_22px_6px_rgb(255_214_143/0.45)]",
  noon: "size-8 bg-[#FFEDB0] shadow-[0_0_30px_9px_rgb(255_237_176/0.5)]",
  evening: "size-7 bg-[#FFB283] shadow-[0_0_24px_7px_rgb(255_178_131/0.42)]",
  night: "size-7 bg-[#E7EEFB] moon-crescent",
};

// Percent positions are rounded to 2 decimals: the browser reads CSS values back with limited
// precision, so long floating-point tails make the server HTML and the client disagree.
const percent = (value: number) => `${Math.round(value * 100) / 100}%`;

// farnoudhosseini */ Hour ticks around the orbit, positioned by trigonometry so RTL never mirrors them.
const hourTicks = Array.from({ length: 12 }, (_, index) => {
  const radians = ((index * 30 - 90) * Math.PI) / 180;

  return {
    key: index,
    left: percent(50 + 47 * Math.cos(radians)),
    top: percent(50 + 47 * Math.sin(radians)),
    isQuarter: index % 3 === 0,
  };
});

function persianTwoDigits(value: number) {
  return value.toLocaleString("fa-IR", { minimumIntegerDigits: 2, useGrouping: false });
}

// farnoudhosseini */ Sky dial: a twelve-hour clock face, so 12:00 sits at the top and 21:00 lands on
// the "9" mark exactly like an analogue clock. One body travels it: the sun by day, the crescent
// moon after dark, starting on the real hour and then orbiting like a clock hand.
function SunDial({ period, minutes }: { period: DayPeriod; minutes: number }) {
  // farnoudhosseini */ 30 exact degrees per hour: the server HTML and the client always agree on the
  // starting angle, with no floating-point tail between them.
  const startAngle = (minutes / (12 * 60)) * 360;
  const clock = `${persianTwoDigits(Math.floor(minutes / 60))}:${persianTwoDigits(minutes % 60)}`;
  const isNight = period === "night";

  return (
    <div
      role="img"
      aria-label={
        isNight
          ? `گردش ماه در آسمان شب؛ ساعت ${clock}`
          : `گردش خورشید در طول شبانه‌روز؛ ساعت ${clock}`
      }
      className="relative mx-auto size-28 shrink-0 md:size-40"
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-full border border-dashed border-white/20"
      />

      {hourTicks.map((tick) => (
        <span
          key={tick.key}
          aria-hidden="true"
          className={cn(
            "absolute -translate-x-1/2 -translate-y-1/2 rounded-full",
            tick.isQuarter ? "size-1 bg-white/45" : "size-1 bg-white/20",
          )}
          style={{ left: tick.left, top: tick.top }}
        />
      ))}

      {/* farnoudhosseini */} {/* Outer wrapper anchors the real clock angle; the inner one spins. */}
      <span
        aria-hidden="true"
        className="absolute inset-0"
        style={{ transform: `rotate(${startAngle}deg)` }}
      >
        <span className="sun-orbit absolute inset-0">
          <span
            className={cn(
              "orbit-upright absolute left-1/2 top-[6%] -translate-x-1/2 -translate-y-1/2 rounded-full transition-[width,height] duration-700 ease-out",
              skyBodyByPeriod[period],
            )}
          />
        </span>
      </span>

      <span className="absolute inset-0 grid place-items-center text-[11px] font-semibold text-white/60 md:text-xs">
        {clock}
      </span>
    </div>
  );
}

// farnoudhosseini */ Welcome hero: the sky changes by hour and the sun or moon travels the clock face.
export function WelcomeHero({
  initialPeriod,
  initialMinutes,
  userName,
  todayCount,
  tomorrowCount,
  unreadCount,
}: {
  initialPeriod: DayPeriod;
  initialMinutes: number;
  userName: string;
  todayCount: number;
  tomorrowCount: number;
  unreadCount: number;
}) {
  const [period, setPeriod] = useState<DayPeriod>(initialPeriod);
  const [minutes, setMinutes] = useState<number>(initialMinutes);
  const heroRef = useRef<HTMLElement>(null);
  const isNight = period === "night";

  // farnoudhosseini */ Three tiles of real work: the open tasks of today, of tomorrow, and the unread messages.
  // Each tile opens the list behind its number.
  const heroStats: HeroStat[] = [
    { label: "کارهای امروز", value: todayCount, unit: "کار", icon: ListTodo, href: "/panel/plan?day=today", period: "برنامهٔ امروز" },
    { label: "کارهای فردا", value: tomorrowCount, unit: "کار", icon: CalendarClock, href: "/panel/plan?day=tomorrow", period: "برنامهٔ فردا" },
    { label: "پیام خوانده‌نشده", value: unreadCount, unit: "پیام", icon: MessageSquare, href: "/panel/messages", period: "صندوق دریافت" },
  ];

  // farnoudhosseini */ The pointer light is painted from two CSS variables, so following the cursor costs
  // no React render; only the hover opacity is animated.
  const followPointer = (event: React.PointerEvent<HTMLElement>) => {
    const element = heroRef.current;
    if (!element) return;

    const rect = element.getBoundingClientRect();
    element.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
    element.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
  };

  // farnoudhosseini */ Re-check the clock so the scene moves while the panel stays open.
  useEffect(() => {
    const sync = () => {
      const now = new Date();
      setPeriod(getDayPeriod(now));
      setMinutes(getDayMinutes(now));
    };
    sync();

    const timer = window.setInterval(sync, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section
      ref={heroRef}
      data-tour="hero"
      onPointerMove={followPointer}
      className={cn(
        "group/hero rise-in relative isolate flex flex-col justify-between overflow-hidden rounded-2xl p-4 text-white md:min-h-[280px] md:p-6",
        isNight
          ? "bg-[linear-gradient(155deg,#0d1d3d_0%,#071229_58%,#050b1c_100%)]"
          : "bg-[linear-gradient(155deg,#1559d8_0%,#0a45b8_58%,#073694_100%)]",
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 -z-10",
          isNight
            ? "bg-[radial-gradient(90%_80%_at_88%_-14%,rgba(96,140,220,0.22)_0%,rgba(96,140,220,0)_60%)]"
            : "bg-[radial-gradient(90%_80%_at_88%_-14%,rgba(255,255,255,0.18)_0%,rgba(255,255,255,0)_62%)]",
        )}
      />

      {/* farnoudhosseini */} {/* Mouse light: a soft white spot follows the pointer and fades in only while
          the card is hovered, so an idle hero stays flat. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover/hero:opacity-100"
        style={{
          background:
            "radial-gradient(340px circle at var(--spot-x, 50%) var(--spot-y, 0%), rgb(255 255 255 / 0.16), transparent 72%)",
        }}
      />

      {/* farnoudhosseini */} {/* Faded activity wave: above the hero background, behind every card and the dial. */}
      <HeroActivityChart />

      {isNight
        ? stars.map((star) => (
            <span
              key={`${star.top}-${star.start}`}
              aria-hidden="true"
              className="pointer-events-none absolute -z-10 rounded-full bg-white/70"
              style={{
                top: star.top,
                insetInlineStart: star.start,
                width: star.size,
                height: star.size,
              }}
            />
          ))
        : null}

      <div className="flex flex-col gap-5 md:flex-row md:items-center md:gap-8">
        <div className="flex min-w-0 flex-1 flex-col gap-5 md:gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/12 ring-1 ring-white/20">
                <User className="size-5" strokeWidth={1.7} aria-hidden="true" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h2 className="text-xl font-extrabold tracking-tight md:text-2xl">
                    {greetingByPeriod[period]}، {userName}!
                  </h2>
                  <span className="rounded-full border border-white/20 bg-white/12 px-2 py-0.5 text-[10px] font-medium text-white/85 md:text-[11px]">
                    {membershipLabel}
                  </span>
                </div>
                {/* farnoudhosseini */} {/* One line, three doors: today, tomorrow and the unread inbox of this account. */}
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/75 md:text-sm">
                  {todayCount > 0 ? (
                    <>
                      <Link
                        href="/panel/plan?day=today"
                        className="underline decoration-white/35 underline-offset-4 transition hover:text-white hover:decoration-white/70"
                      >
                        {formatCount(todayCount)} کار امروز
                      </Link>
                      <span aria-hidden="true" className="text-white/40">
                        ·
                      </span>
                    </>
                  ) : (
                    <span>برای امروز برنامه‌ای باقی نمانده.</span>
                  )}

                  <Link
                    href="/panel/plan?day=tomorrow"
                    className="underline decoration-white/35 underline-offset-4 transition hover:text-white hover:decoration-white/70"
                  >
                    {formatCount(tomorrowCount)} کار فردا
                  </Link>

                  <span aria-hidden="true" className="text-white/40">
                    ·
                  </span>

                  <Link
                    href="/panel/messages"
                    className="underline decoration-white/35 underline-offset-4 transition hover:text-white hover:decoration-white/70"
                  >
                    {unreadCount > 0 ? `${formatCount(unreadCount)} پیام خوانده‌نشده` : "پیام خوانده‌نشده ندارید"}
                  </Link>
                </p>
              </div>
            </div>

            <div className="order-first flex h-8 shrink-0 items-center gap-1.5 self-start rounded-full border border-white/15 bg-white/10 px-3 text-[11px] text-white/85 md:order-none md:self-auto md:text-xs">
              <CalendarClock className="size-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
              <span>{formatPersianDate()}</span>
            </div>
          </div>

          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 md:gap-3">
            {heroStats.map((stat) => (
              <HeroStatTile key={stat.label} stat={stat} />
            ))}
          </ul>
        </div>

        <SunDial period={period} minutes={minutes} />
      </div>
    </section>
  );
}
