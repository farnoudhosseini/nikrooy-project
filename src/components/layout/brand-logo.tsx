import { cn } from "@/lib/cn";

type BrandLogoProps = {
  size?: "sm" | "md";
  className?: string;
};

// farnoudhosseini */ Monogram tile plus the product name, so the header reads as a full brand lockup.
export function BrandLogo({ size = "md", className }: BrandLogoProps) {
  const isSmall = size === "sm";

  return (
    <span className={cn("flex items-center gap-2", className)}>
      <span
        className={cn(
          "accent-fill grid shrink-0 place-items-center rounded-xl font-extrabold leading-none text-white",
          isSmall ? "size-8 text-base" : "size-9 text-lg md:size-10 md:text-xl",
        )}
        aria-hidden="true"
      >
        S
      </span>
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
