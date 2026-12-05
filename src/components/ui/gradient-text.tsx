"use client";

import { type CSSProperties, type ReactNode, useRef } from "react";
import { cn } from "@/lib/cn";

type GradientTextProps = {
  children: ReactNode;
  colors: string[];
  // farnoudhosseini */ Seconds for one full colour cycle.
  speed?: number;
  // farnoudhosseini */ Opacity of the blurred copy underneath; 0 turns the glow off.
  glow?: number;
  followPointer?: boolean;
  className?: string;
};

// farnoudhosseini */ A gradient clipped to the glyphs: one flowing layer, a blurred copy for the glow, and a
// highlight that follows the pointer. Only the colours are painted, so the text itself stays selectable.
export function GradientText({
  children,
  colors,
  speed = 8,
  glow = 0.4,
  followPointer = false,
  className,
}: GradientTextProps) {
  const rootRef = useRef<HTMLSpanElement>(null);

  // farnoudhosseini */ Repeating the first colour closes the ramp, so a full background shift loops seamlessly.
  const ramp = [...colors, colors[0]].join(", ");
  const paint: CSSProperties = {
    backgroundImage: `linear-gradient(90deg, ${ramp})`,
    animationDuration: `${speed}s`,
  };

  const track = (event: React.PointerEvent<HTMLSpanElement>) => {
    const element = rootRef.current;
    if (!element) return;

    const box = element.getBoundingClientRect();
    element.style.setProperty("--gx", `${event.clientX - box.left}px`);
    element.style.setProperty("--gy", `${event.clientY - box.top}px`);
  };

  return (
    <span
      ref={rootRef}
      onPointerMove={followPointer ? track : undefined}
      className={cn("group/gradient relative inline-block", className)}
    >
      {glow > 0 ? (
        <span
          aria-hidden="true"
          style={{ ...paint, opacity: glow }}
          className="gradient-flow pointer-events-none absolute inset-0 select-none bg-clip-text text-transparent blur-[6px]"
        >
          {children}
        </span>
      ) : null}

      <span style={paint} className="gradient-flow relative bg-clip-text text-transparent">
        {children}
      </span>

      {followPointer ? (
        <span
          aria-hidden="true"
          style={{
            backgroundImage:
              "radial-gradient(60px circle at var(--gx, 50%) var(--gy, 50%), rgb(255 255 255 / 0.85), transparent 70%)",
          }}
          className="pointer-events-none absolute inset-0 select-none bg-clip-text text-transparent opacity-0 transition-opacity duration-200 group-hover/gradient:opacity-100"
        >
          {children}
        </span>
      ) : null}
    </span>
  );
}
