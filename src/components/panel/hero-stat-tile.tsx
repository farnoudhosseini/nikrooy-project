"use client";

import { useId, useState } from "react";
import { useEffect } from "react";
import Link from "next/link";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/persian-date";

export type HeroStat = {
  label: string;
  value: number;
  unit: string;
  icon: LucideIcon;
  // farnoudhosseini */ Oldest to newest, one point per day of the period below. Fewer than two points means no
  // history yet, so the tile shows the number and the place it leads to instead of a line.
  trend?: number[];
  trendLabels?: string[];
  // farnoudhosseini */ The comparison number behind the delta pill; falls back to the first point.
  previous?: number;
  goodWhen?: "up" | "down";
  period?: string;
  // farnoudhosseini */ Where the tile leads: the list behind the number.
  href?: string;
};

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const SPARK_W = 100;
const SPARK_H = 36;

// farnoudhosseini */ Newest sits on the left, matching the reading direction of the panel. The path is
// normalised into a fixed 100x36 box, so the tile never needs to measure itself.
function buildSparkline(trend: number[]) {
  const count = trend.length;

  if (count < 2) return { line: "", area: "" };

  const min = Math.min(...trend);
  const span = Math.max(...trend) - min || 1;
  const points = trend.map((value, index) => {
    const x = SPARK_W - (index / (count - 1)) * SPARK_W;
    const y = 4 + (1 - (value - min) / span) * (SPARK_H - 10);
    return [x, y] as const;
  });

  const line = points.reduce((path, point, index) => {
    if (index === 0) return `M${point[0].toFixed(2)} ${point[1].toFixed(2)}`;

    const previous = points[index - 1] ?? point;
    const beforePrevious = points[index - 2] ?? previous;
    const next = points[index + 1] ?? point;

    // farnoudhosseini */ Catmull-Rom to cubic Bézier: smooth without overshooting the data.
    const c1x = previous[0] + (point[0] - beforePrevious[0]) / 6;
    const c1y = previous[1] + (point[1] - beforePrevious[1]) / 6;
    const c2x = point[0] - (next[0] - previous[0]) / 6;
    const c2y = point[1] - (next[1] - previous[1]) / 6;

    return `${path} C${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${point[0].toFixed(2)} ${point[1].toFixed(2)}`;
  }, "");

  return { line, area: `${line} L0 ${SPARK_H} L${SPARK_W} ${SPARK_H} Z` };
}

const boxClass =
  "relative flex h-full min-w-0 flex-col rounded-xl border border-white/15 bg-white/8 p-3 outline-none transition-colors";

export function HeroStatTile({ stat }: { stat: HeroStat }) {
  const reduce = useReducedMotion();
  const gradientId = useId().replace(/:/g, "");
  const [active, setActive] = useState<number | null>(null);

  const points = stat.trend ?? [];
  const hasTrend = points.length > 1;
  const { line, area } = buildSparkline(points);
  const count = points.length;

  const previous = stat.previous ?? points[0] ?? stat.value;
  const delta = previous ? ((stat.value - previous) / Math.abs(previous)) * 100 : 0;
  const rounded = Math.round(delta * 10) / 10;
  const good = !hasTrend || rounded === 0 ? null : (stat.goodWhen ?? "up") === "up" ? rounded > 0 : rounded < 0;

  // farnoudhosseini */ The number counts up once, then follows the scrubbed point.
  const shown = useMotionValue(reduce ? stat.value : 0);
  const text = useTransform(shown, (value) => formatCount(Math.round(value)));

  useEffect(() => {
    const target = active === null ? stat.value : (points[active] ?? stat.value);
    const controls = animate(shown, target, {
      duration: reduce ? 0 : active === null ? 1.1 : 0.2,
      ease: [0.23, 1, 0.32, 1],
    });

    return () => controls.stop();
  }, [active, points, shown, reduce, stat.value]);

  const scrub = (event: React.PointerEvent<HTMLElement>) => {
    if (count < 2) return;

    const box = event.currentTarget.getBoundingClientRect();
    const ratio = clamp((event.clientX - box.left) / box.width, 0, 1);
    setActive(Math.round((1 - ratio) * (count - 1)));
  };

  const activePoint = active === null ? null : points[active];
  const activeLabel = active === null ? null : (stat.trendLabels?.[active] ?? null);

  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[11px] font-medium leading-5 text-white/80">{stat.label}</span>
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-white/10 text-white/85">
          <stat.icon className="size-3.5" strokeWidth={1.7} aria-hidden="true" />
        </span>
      </div>

      <div className="mt-0.5 flex items-end justify-between gap-2">
        <span className="flex items-baseline gap-1">
          <motion.span className="text-lg font-bold leading-6 tabular-nums">{text}</motion.span>
          <span className="text-[11px] text-white/65">{stat.unit}</span>
        </span>

        {hasTrend ? (
          <span
            className={cn(
              "flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-medium tabular-nums",
              good === null
                ? "bg-white/10 text-white/70"
                : good
                  ? "bg-[#03d54a]/15 text-[#93eeb2]"
                  : "bg-[#ff2400]/15 text-[#ffb6ab]",
            )}
          >
            {rounded !== 0 ? (
              <svg
                viewBox="0 0 10 10"
                className={cn("size-2 shrink-0", rounded < 0 && "rotate-180")}
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M5 1.5 9 7.5H1Z" />
              </svg>
            ) : null}
            {formatCount(Math.abs(rounded))}٪
          </span>
        ) : null}
      </div>

      <span className="mt-0.5 min-h-4 truncate text-[10px] text-white/55">
        {active !== null
          ? `${activeLabel ? `${activeLabel}: ` : ""}${formatCount(activePoint ?? 0)}`
          : (stat.period ?? "۷ روز گذشته")}
      </span>

      {hasTrend ? (
        <div className="relative mt-1.5 h-9">
          <svg
            viewBox={`0 0 ${SPARK_W} ${SPARK_H}`}
            preserveAspectRatio="none"
            className="h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`${gradientId}-fill`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="white" stopOpacity="0.22" />
                <stop offset="1" stopColor="white" stopOpacity="0" />
              </linearGradient>
            </defs>

            <path d={area} fill={`url(#${gradientId}-fill)`} />
            <path
              d={line}
              fill="none"
              stroke="white"
              strokeOpacity="0.85"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />

            {activePoint != null ? (
              <circle
                cx={SPARK_W - ((active ?? 0) / Math.max(1, count - 1)) * SPARK_W}
                cy={
                  4 +
                  (1 - (activePoint - Math.min(...points)) / (Math.max(...points) - Math.min(...points) || 1)) *
                    (SPARK_H - 10)
                }
                r={3}
                fill="white"
                stroke="rgb(255 255 255 / 0.35)"
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
              />
            ) : null}
          </svg>
        </div>
      ) : null}
    </>
  );

  const aria = `${stat.label}: ${formatCount(stat.value)} ${stat.unit}`;

  // farnoudhosseini */ With a destination the whole tile is one target: a tap opens the list behind the number.
  if (stat.href) {
    return (
      <li className="min-w-0">
        <Link
          href={stat.href}
          aria-label={aria}
          className={cn(
            boxClass,
            "hover:border-white/30 hover:bg-white/14 focus-visible:ring-2 focus-visible:ring-white/40",
          )}
        >
          {content}
        </Link>
      </li>
    );
  }

  return (
    <li
      role="group"
      aria-label={aria}
      tabIndex={0}
      onPointerMove={scrub}
      onPointerDown={scrub}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setActive(null);
      }}
      onBlur={() => setActive(null)}
      className={cn(boxClass, "focus-visible:ring-2 focus-visible:ring-white/40")}
    >
      {content}
    </li>
  );
}
