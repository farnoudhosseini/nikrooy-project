"use client";

import { useEffect, useState } from "react";
import { ProductTour, type TourStep } from "./product-tour";
import { TOUR_OPEN_EVENT, TOUR_OPT_OUT_KEY, takeTourRequest } from "@/lib/tour";

const steps: TourStep[] = [
  {
    title: "به سیمس خوش آمدی",
    body: "یک تور کوتاه تا ببینی هر بخش کجاست و از کجا شروع کنی. با «بعدی» جلو برو؛ کلیدهای جهت هم کار می‌کنند.",
    radius: 24,
  },
  {
    target: '[data-tour="sidebar-search"]',
    title: "جست‌وجوی سریع",
    body: "هر جای پنل که باشی، کلید / را بزن تا کادر جست‌وجو فوکوس شود و بخش یا محصول مورد نظرت را پیدا کنی.",
    placement: "left",
  },
  {
    target: '[data-tour="sidebar-nav"]',
    title: "مسیرها و محصولات",
    body: "صفحه‌های اصلی اینجا هستند و زیر گروه «محصولات» همهٔ ماژول‌ها. سایدبار را می‌توانی از لبه بکشی یا با Ctrl+B جمع کنی.",
    placement: "left",
  },
  {
    target: '[data-tour="header-products"]',
    title: "محصولات در هدر",
    body: "با بردن موس روی «محصولات»، ردیف ماژول‌ها باز می‌شود و «مشاهده همه» فهرست کامل را نشان می‌دهد.",
    placement: "bottom",
  },
  {
    target: '[data-tour="hero"]',
    title: "نمای امروز",
    body: "ساعت، وضعیت روز و کارهای امروز و فردا اینجاست؛ نور کارت هم با حرکت موس همراه می‌شود.",
    placement: "bottom",
  },
  {
    target: '[data-tour="schedule"]',
    title: "برنامهٔ من",
    body: "بین امروز و فردا جابه‌جا شو و برنامهٔ تازه اضافه کن. شروع کار از همین‌جا ساده است.",
    placement: "top",
  },
];

// farnoudhosseini */ Follows the panel home on first paint; the tour itself only persists the opt-out flag.
export function WelcomeTour() {
  const [open, setOpen] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  // farnoudhosseini */ The only thing that ever silences the auto tour is an explicit opt-out. Closing it any
  // other way changes nothing, so a new visitor keeps seeing it on every visit until they tick the box.
  useEffect(() => {
    const requested = takeTourRequest();
    if (requested) {
      setOpen(true);
      return;
    }
    if (window.localStorage.getItem(TOUR_OPT_OUT_KEY) === "1") return;

    // farnoudhosseini */ A short delay lets the chrome and fonts settle, so the cut-out lands on final geometry.
    const timer = window.setTimeout(() => setOpen(true), 700);
    return () => window.clearTimeout(timer);
  }, []);

  // farnoudhosseini */ A manual start from the header always replays the tour, even after opting out.
  useEffect(() => {
    const open = () => {
      setDontShowAgain(false);
      setOpen(true);
    };

    window.addEventListener(TOUR_OPEN_EVENT, open);
    return () => window.removeEventListener(TOUR_OPEN_EVENT, open);
  }, []);

  const close = () => {
    if (dontShowAgain) window.localStorage.setItem(TOUR_OPT_OUT_KEY, "1");

    setOpen(false);
    setDontShowAgain(false);
  };

  return (
    <ProductTour
      open={open}
      steps={steps}
      onClose={close}
      dontShowAgain={dontShowAgain}
      onDontShowAgainChange={setDontShowAgain}
    />
  );
}
