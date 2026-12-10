import type { Metadata } from "next";
import Link from "next/link";
import { ContactRound } from "lucide-react";
import { PageHeader } from "@/components/panel/page-header";
import { Card } from "@/components/ui/card";
import { LeadDetail } from "@/components/crm/lead-detail";
import { NoAccess } from "@/components/crm/no-access";
import { listAudit } from "@/lib/crm/audit";
import { listBranches } from "@/lib/crm/directory";
import { getLead, leadOwners, listLeadNotes, mergeCandidates } from "@/lib/crm/leads";
import { listContacts, listFollowups } from "@/lib/crm/sales-ops";
import { can } from "@/lib/crm/permissions";
import { getCurrentUser } from "@/lib/crm/session";

export const metadata: Metadata = {
  title: "سیاره — پروندهٔ سرنخ",
};

type LeadPageProps = { params: Promise<{ id: string }> };

// farnoudhosseini */ One lead file. A person who cannot see this lead gets the same answer as a missing file, so
// the address does not show what exists.
export default async function CrmLeadPage({ params }: LeadPageProps) {
  const user = await getCurrentUser();
  const { id } = await params;
  const lead = getLead(user, id);

  if (!lead) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="پروندهٔ سرنخ" subtitle="این پرونده پیدا نشد" icon={ContactRound} />
        <Card className="p-4">
          <p className="text-xs text-neutral-60">
            {can(user.role, "lead.view.all") || can(user.role, "lead.view.branch") || can(user.role, "lead.view.own")
              ? "این سرنخ پیدا نشد یا در دسترس شما نیست."
              : "نقش شما اجازهٔ مشاهدهٔ سرنخ‌ها را ندارد."}
          </p>
          <Link href="/panel/crm/leads" className="mt-3 inline-block text-[11px] text-primary-50">
            بازگشت به فهرست سرنخ‌ها
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={lead.fullName} subtitle={`پروندهٔ ${lead.code}`} icon={ContactRound} />

      <LeadDetail
        lead={lead}
        owners={leadOwners(user).map((owner) => ({ id: owner.id, name: owner.name }))}
        notes={listLeadNotes(lead.id)}
        history={listAudit({ entity: "lead", entityId: lead.id, limit: 50 })}
        branches={listBranches(user).map((branch) => ({ id: branch.id, name: branch.name }))}
        caps={{
          editBase: can(user.role, "lead.edit.base") && !lead.archived,
          assign: can(user.role, "lead.assign"),
          archive: can(user.role, "lead.archive"),
          requestArchive: can(user.role, "lead.request_archive") && lead.ownerId === user.id,
          addNote: can(user.role, "lead.edit.notes"),
          changeStage: lead.ownerId === user.id || can(user.role, "lead.edit.base"),
          merge: can(user.role, "lead.merge") && !lead.archived,
          contact: can(user.role, "contact.log") && !lead.archived,
          followup: can(user.role, "followup.create") && !lead.archived,
        }}
        mergeCandidates={mergeCandidates(user, lead.id)}
        contacts={listContacts(lead.id, user)}
        followups={listFollowups(user, { leadId: lead.id, onlyOpen: true })}
      />
    </div>
  );
}
