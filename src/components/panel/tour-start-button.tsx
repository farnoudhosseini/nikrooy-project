"use client";

import { Compass } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { openProductTourNow, requestProductTour } from "@/lib/tour";

// farnoudhosseini */ The tour highlights the panel home, so a start elsewhere stores the request and moves
// there first; from the home page it opens without a navigation. Manual starts ignore the opt-out flag.
export function TourStartButton() {
  const router = useRouter();
  const pathname = usePathname();

  const startTour = () => {
    requestProductTour();
    if (pathname === "/panel") openProductTourNow();
    else router.push("/panel");
  };

  return (
    <button
      type="button"
      onClick={startTour}
      className="group flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-neutral-10 bg-white/70 px-3 text-sm text-neutral-60 transition hover:border-primary-20 hover:bg-white hover:text-primary-60 active:scale-[0.98]"
    >
      <Compass
        className="size-4 transition-transform duration-500 ease-out group-hover:rotate-45"
        strokeWidth={1.8}
        aria-hidden="true"
      />
      شروع تور
    </button>
  );
}
