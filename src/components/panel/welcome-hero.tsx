"use client";

import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { CalendarDays, ClipboardList, MessageSquare, Monitor, User } from "lucide-react";
import {
  formatCount,
  formatPersianDate,
  getDayPeriod,
  greetingByPeriod,
  type DayPeriod,
} from "@/lib/persian-date";

type HeroStat = {
  label: string;
  value: number;
  unit: string;
  icon: LucideIcon;
};

// farnoudhosseini */ Derived placeholder counts until the dashboard is wired to real data.
const heroStats: HeroStat[] = [
  { label: "آزمون‌های پیش‌رو امروز", value: 0, unit: "آزمون", icon: ClipboardList },
  { label: "کلاس‌های پیش‌رو امروز", value: 0, unit: "کلاس", icon: Monitor },
  { label: "برنامه‌های فردا", value: 0, unit: "برنامه", icon: CalendarDays },
  { label: "پیام خوانده‌نشده", value: 0, unit: "پیام", icon: MessageSquare },
];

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

// farnoudhosseini */ Welcome hero: sky switches at 17:00 — sun by day, moon and stars at night.
export function WelcomeHero({ initialPeriod }: { initialPeriod: DayPeriod }) {
  const [period, setPeriod] = useState<DayPeriod>(initialPeriod);
  const isNight = period === "night";

  // farnoudhosseini */ Re-check the part of the day so the sky changes while the panel stays open.
  useEffect(() => {
    const sync = () => setPeriod(getDayPeriod());
    sync();

    const timer = window.setInterval(sync, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section
      className={
        isNight
          ? "rise-in relative isolate flex flex-col justify-between overflow-hidden rounded-2xl bg-[linear-gradient(155deg,#0d1d3d_0%,#071229_58%,#050b1c_100%)] p-4 text-white md:min-h-[280px] md:p-6"
          : "rise-in relative isolate flex flex-col justify-between overflow-hidden rounded-2xl bg-[linear-gradient(155deg,#1559d8_0%,#0a45b8_58%,#073694_100%)] p-4 text-white md:min-h-[280px] md:p-6"
      }
    >
      <div
        aria-hidden="true"
        className={
          isNight
            ? "pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(90%_80%_at_88%_-14%,rgba(96,140,220,0.22)_0%,rgba(96,140,220,0)_60%)]"
            : "pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(90%_80%_at_88%_-14%,rgba(255,255,255,0.18)_0%,rgba(255,255,255,0)_62%)]"
        }
      />

      {isNight ? (
        <>
          {/* farnoudhosseini */} {/* Night sky: a still moon with a soft halo and a few quiet stars. */}
          {stars.map((star) => (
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
          ))}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute end-[9%] top-6 -z-10 size-12 rounded-full bg-[#eef3ff] shadow-[0_0_50px_12px_rgb(196_214_255/0.2)]"
          >
            <span className="absolute start-[26%] top-[54%] size-2.5 rounded-full bg-[#cfdcf4]/70" />
            <span className="absolute start-[56%] top-[28%] size-1.5 rounded-full bg-[#cfdcf4]/60" />
          </div>
        </>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute end-[9%] top-6 -z-10 size-12 rounded-full bg-white/25"
        />
      )}

      <div className="flex flex-col gap-5 md:gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/12 ring-1 ring-white/20">
              <User className="size-5" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-xl font-extrabold tracking-tight md:text-2xl">
                {greetingByPeriod[period]} کاربر!
              </h2>
              <p className="mt-1 text-xs text-white/75 md:text-sm">
                {isNight ? "برای امشب برنامه‌ای باقی نمانده." : "برای امروز برنامه‌ای باقی نمانده."}
              </p>
            </div>
          </div>

          <div className="order-first flex h-8 shrink-0 items-center gap-1.5 self-start rounded-full border border-white/15 bg-white/10 px-3 text-[11px] text-white/85 md:order-none md:self-auto md:text-xs">
            <CalendarDays className="size-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
            <span>{formatPersianDate()}</span>
          </div>
        </div>

        <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-3">
          {heroStats.map((stat) => {
            const Icon = stat.icon;

            return (
              <li
                key={stat.label}
                className="flex flex-col gap-1 rounded-xl border border-white/15 bg-white/8 p-3"
              >
                <span className="text-[11px] font-medium leading-5 text-white/80">{stat.label}</span>
                <div className="flex items-end justify-between gap-2">
                  <span className="flex items-baseline gap-1">
                    <span className="text-lg font-bold leading-6">{formatCount(stat.value)}</span>
                    <span className="text-[11px] text-white/65">{stat.unit}</span>
                  </span>
                  <span className="grid size-8 place-items-center rounded-lg bg-white/10 text-white/85">
                    <Icon className="size-4" strokeWidth={1.7} aria-hidden="true" />
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
