import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export type IconTone = "primary" | "info" | "success" | "error" | "orange" | "violet" | "gold" | "neutral";
export type IconTileSize = "sm" | "md" | "lg";

// farnoudhosseini */ Flat tinted chips; no glass effects, so they read as simple colour.
const toneClasses: Record<IconTone, string> = {
  primary: "bg-primary-4/80 text-primary-50",
  info: "bg-info/12 text-info",
  success: "bg-success/12 text-success-ink",
  error: "bg-error/12 text-error",
  orange: "bg-accent-orange/12 text-accent-orange",
  violet: "bg-accent-violet/12 text-accent-violet",
  gold: "bg-accent-gold/18 text-gold-ink",
  neutral: "bg-white/60 text-neutral-60",
};

const sizeClasses: Record<IconTileSize, string> = {
  sm: "size-9 rounded-lg [&>svg]:size-4",
  md: "size-11 rounded-xl [&>svg]:size-5",
  lg: "size-14 rounded-2xl [&>svg]:size-6",
};

type IconTileProps = ComponentProps<"span"> & {
  tone?: IconTone;
  size?: IconTileSize;
};

// farnoudhosseini */ Tinted icon container used across cards and navigation.
export function IconTile({ className, tone = "primary", size = "md", ...props }: IconTileProps) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center [&>svg]:shrink-0",
        sizeClasses[size],
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  );
}
