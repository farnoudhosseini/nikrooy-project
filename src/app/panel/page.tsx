import type { Metadata } from "next";
import { Home } from "lucide-react";
import { MessagesCard } from "@/components/panel/messages-card";
import { PageHeader } from "@/components/panel/page-header";
import { ScheduleCard } from "@/components/panel/schedule-card";
import { WelcomeHero } from "@/components/panel/welcome-hero";
import { WelcomeTour } from "@/components/tour/welcome-tour";
import { getDayMinutes, getDayPeriod } from "@/lib/persian-date";

export const metadata: Metadata = {
  title: "صفحه مدیریت",
};

// farnoudhosseini */ The hero clock and the date chip resolve per request; static prerendering
// would freeze them at build time and flash the wrong scene until hydration.
export const dynamic = "force-dynamic";

// farnoudhosseini */ Personal page: header card, welcome hero, messages, schedule.
export default function PanelHomePage() {
  // farnoudhosseini */ Resolved per request so the hero scene matches the current hour on first paint.
  const now = new Date();
  const period = getDayPeriod(now);
  const minutes = getDayMinutes(now);

  return (
    <div className="flex flex-col gap-4 md:gap-8">
      <PageHeader
        title="صفحه مدیریت"
        subtitle="هرچی لازم داری همین‌جاست!"
        icon={Home}
      />

      <WelcomeHero initialPeriod={period} initialMinutes={minutes} />

      <MessagesCard />

      <ScheduleCard />

      {/* farnoudhosseini */} {/* Client island: the tour decides on its own whether to greet this visitor. */}
      <WelcomeTour />
    </div>
  );
}
