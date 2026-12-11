import type { Metadata } from "next";
import { UserRound } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { Card } from "@/components/ui/card";
import { roleLabels } from "@/lib/crm/permissions";
import { getCurrentUser } from "@/lib/crm/session";

export const metadata: Metadata = {
  title: "سیاره — حساب من",
};

// farnoudhosseini */ The head account that the panel acts with: its name, role and branch. The panel has no login,
// so there is no username and no password here.
export default async function CrmAccountPage() {
  const user = await getCurrentUser();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="حساب من" subtitle="نام، نقش و شعبه" icon={UserRound} />

      <Card className="grid gap-2 p-4 sm:grid-cols-2">
        <Field label="نام" value={user.name} />
        <Field label="نقش" value={roleLabels[user.role]} />
        <Field label="شعبه" value={user.branchName || "بدون شعبه"} />
      </Card>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[10px] text-neutral-50">{label}</span>
      <span className="text-[12px] font-medium text-neutral-90">{value}</span>
    </div>
  );
}
