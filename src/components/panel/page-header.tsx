import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { TourStartButton } from "./tour-start-button";

type PageHeaderProps = {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  className?: string;
};

// farnoudhosseini */ Page title card: 92px minimum height, 16px radius, page hint action.
export function PageHeader({ title, subtitle, icon: Icon, className }: PageHeaderProps) {
  return (
    <section
      className={cn(
        "glass-surface rise-in flex min-h-23 items-center justify-between gap-3 rounded-2xl p-4",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        {Icon ? (
          <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-primary-4 text-primary-50">
            <Icon className="size-6" strokeWidth={1.6} aria-hidden="true" />
          </span>
        ) : null}
        <div className="min-w-0">
          <h1 className="text-lg font-bold text-neutral-90">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-neutral-50">{subtitle}</p> : null}
        </div>
      </div>

      <TourStartButton />
    </section>
  );
}
