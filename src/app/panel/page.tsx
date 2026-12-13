import type { Metadata } from "next";
import { Home } from "lucide-react";
import { MessagesCard } from "@/components/panel/messages-card";
import { PageHeader } from "@/components/panel/page-header";
import { ScheduleCard } from "@/components/panel/schedule-card";
import { WelcomeHero } from "@/components/panel/welcome-hero";
import { WelcomeTour } from "@/components/tour/welcome-tour";
import { planCounts } from "@/lib/crm/plan";
import { getCurrentUser } from "@/lib/crm/session";
import { inbox, unreadMessages } from "@/lib/messages";
import { getDayMinutes, getDayPeriod } from "@/lib/persian-date";

export const metadata: Metadata = {
  title: "صفحه مدیریت",
};

// farnoudhosseini */ The hero clock, the date chip and the day counts resolve per request; static prerendering
// would freeze them at build time and flash the wrong scene until hydration.
export const dynamic = "force-dynamic";

// farnoudhosseini */ Personal page: header card, welcome hero with today and tomorrow, messages, schedule.
export default async function PanelHomePage() {
  // farnoudhosseini */ Resolved per request so the hero scene matches the current hour on first paint.
  const now = new Date();
  const period = getDayPeriod(now);
  const minutes = getDayMinutes(now);

  // farnoudhosseini */ The panel has no login: the hero greets the account that every request acts with.
  const user = await getCurrentUser();
  const counts = planCounts(user);

  return (
    <div className="flex flex-col gap-4 md:gap-8">
      <PageHeader
        title="صفحه مدیریت"
        subtitle="هرچی لازم داری همین‌جاست!"
        icon={Home}
      />

      <WelcomeHero
        initialPeriod={period}
        initialMinutes={minutes}
        userName={user.name}
        todayCount={counts.today}
        tomorrowCount={counts.tomorrow}
        unreadCount={unreadMessages(user)}
      />

      <MessagesCard unreadCount={unreadMessages(user)} messages={inbox(user, 5)} />

      <ScheduleCard />

      {/* farnoudhosseini */} {/* Client island: the tour decides on its own whether to greet this visitor. */}
      <WelcomeTour />
    </div>
  );
}
