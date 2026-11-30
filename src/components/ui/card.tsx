import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

// farnoudhosseini */ Surface primitive: 16px radius over the quiet card material, with a soft entrance.
export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("glass-surface rise-in rounded-2xl", className)} {...props} />;
}
