import { cn } from "@/lib/cn";

type BrandLogoProps = {
  size?: "sm" | "md";
  className?: string;
};

// farnoudhosseini */ Independent brand mark; no third-party logo or font asset is reused.
export function BrandLogo({ size = "md", className }: BrandLogoProps) {
  const isSmall = size === "sm";

  return (
    <span className={cn("flex items-center gap-2", className)}>
      <svg
        viewBox="0 0 40 40"
        aria-hidden="true"
        className={cn("shrink-0", isSmall ? "size-8" : "size-9 md:size-10")}
      >
        <defs>
          <linearGradient id="nk-mark" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2B7BFF" />
            <stop offset="100%" stopColor="#0048CC" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="12" fill="url(#nk-mark)" />
        <path
          d="M12.5 27.5V13L27.5 27.5V13"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="29" cy="29" r="2.4" fill="#FDBC02" />
      </svg>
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
          <span className="mt-1 hidden text-[10px] font-medium text-neutral-50 sm:block">
            سامانه یکپارچه مدیریت سازمانی
          </span>
        ) : null}
      </span>
    </span>
  );
}
