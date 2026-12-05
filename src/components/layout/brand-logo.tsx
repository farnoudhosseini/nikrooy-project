import Image from "next/image";
import { cn } from "@/lib/cn";

type BrandLogoProps = {
  size?: "sm" | "md";
  className?: string;
};

// farnoudhosseini */ Brand mark plus the product name, so the header reads as a full brand lockup.
// The mark is a transparent PNG; its own aspect ratio sets the width for each height step.
export function BrandLogo({ size = "md", className }: BrandLogoProps) {
  const isSmall = size === "sm";

  return (
    <span className={cn("flex items-center gap-2", className)}>
      <Image
        src="/brand/sims-mark.png"
        alt=""
        width={320}
        height={204}
        priority
        className={cn("w-auto shrink-0 object-contain", isSmall ? "h-8" : "h-9 md:h-10")}
      />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-extrabold tracking-tight text-neutral-90",
            isSmall ? "text-base" : "text-lg md:text-xl",
          )}
        >
          سیمس
        </span>
        {!isSmall ? (
          <span className="mt-1 hidden whitespace-nowrap text-[9px] font-medium text-neutral-50 sm:block md:text-[10px]">
            سامانه یکپارچه مدیریت سازمانی
          </span>
        ) : null}
      </span>
    </span>
  );
}
