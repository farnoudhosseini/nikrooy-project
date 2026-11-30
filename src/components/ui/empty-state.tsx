import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description?: string;
  className?: string;
};

// farnoudhosseini */ Consistent empty state for cards without data yet.
export function EmptyState({ icon: Icon, title, description, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-2 text-center", className)}>
      <span className="grid size-11 place-items-center rounded-full bg-neutral-4 text-neutral-40">
        <Icon className="size-5" strokeWidth={1.6} aria-hidden="true" />
      </span>
      <p className="text-sm text-neutral-50">{title}</p>
      {description ? <p className="text-xs text-neutral-40">{description}</p> : null}
    </div>
  );
}
