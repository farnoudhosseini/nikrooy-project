"use client";

import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/cn";

export type AvatarStackItem = {
  id: string | number;
  src?: string;
  alt?: string;
  name?: string;
  // farnoudhosseini */ Shown under the name in the hover card, e.g. the person's role on the team.
  role?: string;
  fallback?: string;
};

export type AvatarStackProps = {
  avatars: AvatarStackItem[];
  max?: number;
  size?: "sm" | "md" | "lg" | "xl";
  overlap?: "sm" | "md" | "lg";
  showCount?: boolean;
  showTooltip?: boolean;
  className?: string;
  label?: string;
};

const sizeClasses = {
  sm: "size-7 text-[10px]",
  md: "size-9 text-[11px]",
  lg: "size-11 text-sm",
  xl: "size-14 text-base",
};

// farnoudhosseini */ Logical margins: the stack overlaps towards the end of the line, so RTL mirrors for free.
const overlapClasses = {
  sm: "-ms-2",
  md: "-ms-3",
  lg: "-ms-4",
};

const pixelsBySize = { sm: 28, md: 36, lg: 44, xl: 56 };

function initialsOf(name?: string) {
  if (!name) return "?";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("");
}

// farnoudhosseini */ Overlapping avatars: hover lifts one forward and reveals who it is, with an optional
// "+N" counter for the rest of the team.
export function AvatarStack({
  avatars,
  max = 5,
  size = "lg",
  overlap = "md",
  showCount = true,
  showTooltip = true,
  className,
  label = "اعضای تیم",
}: AvatarStackProps) {
  const reduce = useReducedMotion();
  const [hovered, setHovered] = useState<number | null>(null);

  const visible = avatars.slice(0, max);
  const remaining = Math.max(avatars.length - max, 0);
  const px = pixelsBySize[size];

  return (
    <div className={cn("flex items-center", className)} role="group" aria-label={label}>
      {visible.map((avatar, index) => {
        const isHovered = hovered === index;
        const displayName = avatar.name ?? avatar.alt;

        return (
          <div
            key={avatar.id}
            className={cn("relative shrink-0 select-none", index > 0 && overlapClasses[overlap])}
            style={{ zIndex: isHovered ? 50 : visible.length - index }}
            onMouseEnter={() => setHovered(index)}
            onMouseLeave={() => setHovered(null)}
          >
            <AnimatePresence>
              {showTooltip && isHovered && (displayName || avatar.role) ? (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.85 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.9 }}
                  transition={{ type: "spring", stiffness: 450, damping: 25 }}
                  className="pointer-events-none absolute -top-11 left-1/2 z-[60] -translate-x-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-neutral-90 px-2.5 py-1 text-center text-[11px] font-medium text-white shadow-xl"
                >
                  {displayName ? <span className="block">{displayName}</span> : null}
                  {avatar.role ? (
                    <span className={cn("block text-[10px] font-normal text-white/60", !displayName && "text-white/85")}>
                      {avatar.role}
                    </span>
                  ) : null}
                  <span className="absolute -bottom-1 left-1/2 size-2 -translate-x-1/2 rotate-45 border-b border-e border-white/10 bg-neutral-90" />
                </motion.div>
              ) : null}
            </AnimatePresence>

            <motion.div
              animate={reduce ? undefined : { scale: isHovered ? 1.18 : 1, y: isHovered ? -5 : 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
              className={cn(
                "relative overflow-hidden rounded-full border-2 border-white bg-neutral-6",
                isHovered && "shadow-lg shadow-neutral-90/25 ring-2 ring-primary-30/60",
                sizeClasses[size],
              )}
            >
              {avatar.src ? (
                <Image
                  src={avatar.src}
                  alt={avatar.alt ?? ""}
                  width={px * 2}
                  height={px * 2}
                  className="block size-full object-cover"
                />
              ) : (
                <span className="flex size-full items-center justify-center font-medium text-neutral-60">
                  {avatar.fallback ?? initialsOf(avatar.alt)}
                </span>
              )}
            </motion.div>
          </div>
        );
      })}

      {showCount && remaining > 0 ? (
        <div
          aria-label={`${remaining} نفر دیگر`}
          className={cn(
            "relative z-10 flex shrink-0 items-center justify-center rounded-full border-2 border-white bg-neutral-6 font-medium text-neutral-50",
            overlapClasses[overlap],
            sizeClasses[size],
          )}
        >
          +{remaining}
        </div>
      ) : null}
    </div>
  );
}
