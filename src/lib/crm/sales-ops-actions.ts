"use server";

// farnoudhosseini */ Server actions of the sales operations. Each one reads the current account first; the service
// checks the permission and the lead scope again, so a direct call from the browser changes nothing.
import { revalidatePath } from "next/cache";
import { assignLeadsEvenly, closeFollowup, createFollowup, logContact, transferLeadBranch } from "./sales-ops";
import { assignLead } from "./leads";
import { getCurrentUser } from "./session";
import type { ActionResult, AssignmentOutcome } from "./types";

function refresh(leadId?: string) {
  revalidatePath("/panel/crm/leads");
  revalidatePath("/panel/crm");
  revalidatePath("/panel/crm/followups");
  if (leadId) revalidatePath(`/panel/crm/leads/${leadId}`);
}

export async function logContactAction(
  leadId: string,
  input: { channel: string; result: string; note: string; stage?: string },
) {
  const actor = await getCurrentUser();
  const result = logContact(leadId, input, actor);
  refresh(leadId);

  return result;
}

export async function createFollowupAction(leadId: string, input: { priority: string; dueAt: string; note: string }) {
  const actor = await getCurrentUser();
  const result = createFollowup(leadId, input, actor);
  refresh(leadId);

  return result;
}

export async function closeFollowupAction(followupId: string, result: string, leadId?: string) {
  const actor = await getCurrentUser();
  const done = closeFollowup(followupId, result, actor);
  refresh(leadId);

  return done;
}

export async function assignLeadsEvenlyAction(leadIds: string[]) {
  const actor = await getCurrentUser();
  const result = assignLeadsEvenly(leadIds, actor);
  refresh();

  return result;
}

// farnoudhosseini */ Group assignment to one agent: each lead goes through the single assignment rule, so the
// branch check and the notice to the agent stay the same.
export async function assignLeadsToAgentAction(leadIds: string[], ownerId: string): Promise<ActionResult<AssignmentOutcome>> {
  const actor = await getCurrentUser();
  let assigned = 0;
  let skipped = 0;
  let firstError = "";

  for (const leadId of leadIds) {
    const result = assignLead(leadId, ownerId, actor);
    if (result.ok) assigned += 1;
    else {
      skipped += 1;
      firstError = firstError || result.error;
    }
  }

  refresh();

  if (assigned === 0) return { ok: false, error: firstError || "هیچ سرنخی ارجاع نشد." };

  return { ok: true, data: { assigned, skipped, perAgent: [] } };
}

export async function transferLeadBranchAction(leadId: string, toBranchId: string, reason: string) {
  const actor = await getCurrentUser();
  const result = transferLeadBranch(leadId, toBranchId, reason, actor);
  refresh(leadId);

  return result;
}
