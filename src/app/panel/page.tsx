import type { Metadata } from "next";
import { Home } from "lucide-react";
import { MessagesCard } from "@/components/panel/messages-card";
import { PageHeader } from "@/components/panel/page-header";
import { QuickAccessCard } from "@/components/panel/quick-access-card";
import { ScheduleCard } from "@/components/panel/schedule-card";
import { WelcomeHero } from "@/components/panel/welcome-hero";
import { getDayPeriod } from "@/lib/persian-date";

export const metadata: Metadata = {
  title: "صفحه شخصی",
};

// farnoudhosseini */ Personal page: header card, welcome hero, messages + quick access, schedule.
export default function PanelHomePage() {
  // farnoudhosseini */ Resolved per request so the hero sky matches the current hour on first paint.
  const period = getDayPeriod();

  return (
    <div className="flex flex-col gap-4 md:gap-8">
      <PageHeader
        title="صفحه شخصی"
        subtitle="هرچی لازم داری، همین‌جاست!"
        icon={Home}
      />

      <WelcomeHero initialPeriod={period} />

      <div className="grid gap-4 md:grid-cols-3 md:gap-8">
        <MessagesCard className="md:col-span-2" />
        <QuickAccessCard />
      </div>

      <ScheduleCard />
    </div>
  );
}
