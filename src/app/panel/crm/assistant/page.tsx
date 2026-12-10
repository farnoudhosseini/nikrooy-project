import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { AssistantBoard } from "@/components/crm/assistant-board";
import { NoAccess } from "@/components/crm/no-access";
import { assistantBrief, listAssistantMessages, modelConfigured } from "@/lib/crm/assistant";
import { can } from "@/lib/crm/permissions";
import { getCurrentUser } from "@/lib/crm/session";
import { assistantEnabled } from "@/lib/crm/settings";

export const metadata: Metadata = {
  title: "سیاره — دستیار",
};

export const dynamic = "force-dynamic";

// farnoudhosseini */ The assistant page. Its answers use the numbers of this person's role only.
export default async function CrmAssistantPage() {
  const user = await getCurrentUser();
  if (!can(user.role, "ai.use")) return <NoAccess what="دستیار" />;

  if (!assistantEnabled())
    return (
      <Card className="flex min-h-44 items-center justify-center p-6">
        <EmptyState icon={Sparkles} title="دستیار بسته است" description="مدیر کل می‌تواند دستیار را در تنظیمات باز کند." />
      </Card>
    );

  const brief = assistantBrief(user);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="دستیار سیاره" subtitle={`پاسخ از اعداد ${brief.scope} — فقط محدودهٔ دسترسی شما`} icon={Sparkles} />
      <AssistantBoard
        history={listAssistantMessages(user)}
        model={modelConfigured()}
        samples={[
          "این ماه چقدر بدهی داریم؟",
          "نرخ تبدیل ما چطور است؟",
          "پیگیری‌های گذشته از موعد چند تا هستند؟",
          "عملکرد کارشناسان را خلاصه کن.",
        ]}
      />
    </div>
  );
}
