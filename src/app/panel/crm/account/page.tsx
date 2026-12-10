import type { Metadata } from "next";
import { UserRound } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { Card } from "@/components/ui/card";
import { ChangePasswordForm } from "@/components/crm/change-password-form";
import { roleLabels } from "@/lib/crm/permissions";
import { getCurrentUser } from "@/lib/crm/session";

export const metadata: Metadata = {
  title: "سیاره — حساب من",
};

// farnoudhosseini */ The account of the person who is signed in: the real username, the role, and the form that
// changes his own password.
export default async function CrmAccountPage() {
  const user = await getCurrentUser();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="حساب من" subtitle="نام کاربری، نقش و گذرواژه" icon={UserRound} />

      <Card className="grid gap-2 p-4 sm:grid-cols-2">
        <Field label="نام" value={user.name} />
        <Field label="نام کاربری" value={user.username} latin />
        <Field label="نقش" value={roleLabels[user.role]} />
        <Field label="شعبه" value={user.branchName || "بدون شعبه"} />
      </Card>

      <ChangePasswordForm />
    </div>
  );
}

function Field({ label, value, latin = false }: { label: string; value: string; latin?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[10px] text-neutral-50">{label}</span>
      <span className="text-[12px] font-medium text-neutral-90" dir={latin ? "ltr" : undefined}>
        {value}
      </span>
    </div>
  );
}
