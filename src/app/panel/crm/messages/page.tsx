import type { Metadata } from "next";
import { MessageSquare } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { MessagesBoard } from "@/components/crm/messages-board";
import { NoAccess } from "@/components/crm/no-access";
import { inbox, messageContacts, sentMessages } from "@/lib/crm/messages";
import { can } from "@/lib/crm/permissions";
import { getCurrentUser } from "@/lib/crm/session";

export const metadata: Metadata = {
  title: "سیاره — پیام‌ها",
};

export const dynamic = "force-dynamic";

// farnoudhosseini */ Internal messages: one inbox, one outbox and one compose form for the signed-in account.
export default async function CrmMessagesPage() {
  const user = await getCurrentUser();
  if (!can(user.role, "message.send")) return <NoAccess what="پیام‌ها" />;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="پیام‌ها" subtitle="پیام داخلی بین حساب‌های سیاره" icon={MessageSquare} />
      <MessagesBoard received={inbox(user)} sent={sentMessages(user)} contacts={messageContacts(user)} />
    </div>
  );
}
