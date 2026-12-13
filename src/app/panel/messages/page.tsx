import type { Metadata } from "next";
import { MessageSquare } from "lucide-react";
import { MessagesBoard } from "@/components/messages/messages-board";
import { PageHeader } from "@/components/panel/page-header";
import { getCurrentUser } from "@/lib/crm/session";
import { inbox, messageContacts, sentMessages } from "@/lib/messages";

export const metadata: Metadata = {
  title: "پیام‌ها",
};

export const dynamic = "force-dynamic";

// farnoudhosseini */ Messages are a section of the panel, not a product: every account receives and sends here, even
// when it may open no other part of the panel.
export default async function PanelMessagesPage() {
  const user = await getCurrentUser();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="پیام‌ها" subtitle="پیام‌رسان داخلی حساب‌های پنل" icon={MessageSquare} />
      <MessagesBoard received={inbox(user)} sent={sentMessages(user)} contacts={messageContacts(user)} />
    </div>
  );
}
