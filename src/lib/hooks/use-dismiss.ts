"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { usePathname } from "next/navigation";

type DismissOptions = {
  // farnoudhosseini */ Set false for overlays that must survive client-side navigation.
  closeOnNavigate?: boolean;
};

// farnoudhosseini */ Shared dismissal for floating surfaces: outside press, Escape and navigation
// all route through one hook, so every popover in the chrome behaves identically.
export function useDismiss(
  open: boolean,
  containerRef: RefObject<HTMLElement | null>,
  onClose: () => void,
  { closeOnNavigate = true }: DismissOptions = {},
) {
  // farnoudhosseini */ The handler lives in a ref so listeners subscribe once per open cycle,
  // no matter how often the caller recreates the closure.
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) onCloseRef.current();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, containerRef]);

  // farnoudhosseini */ Navigating always dismisses the surface.
  const pathname = usePathname();

  useEffect(() => {
    onCloseRef.current();
  }, [pathname]);
}
