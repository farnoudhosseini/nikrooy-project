"use server";

// farnoudhosseini */ Server actions of the lead files. Each one reads the current account first; the service then
// checks the permission again, so a direct call from the browser changes nothing.
import { revalidatePath } from "next/cache";
import { addLeadNote, archiveLead, assignLead, mergeLeads, requestLeadArchive, restoreLead, saveLead, setLeadStage } from "./leads";
import { saveLeadColumns } from "./lead-columns";
import { getCurrentUser } from "./session";
import type { LeadStage } from "./lead-stages";
import type { LeadInput } from "./types";

function refresh(leadId?: string) {
  revalidatePath("/panel/crm/leads");
  revalidatePath("/panel/crm");
  if (leadId) revalidatePath(`/panel/crm/leads/${leadId}`);
}

export async function saveLeadAction(input: LeadInput) {
  const actor = await getCurrentUser();
  const result = saveLead(input, actor);
  refresh(result.ok ? result.data.id : input.id);

  return result;
}

export async function setLeadStageAction(leadId: string, stage: LeadStage) {
  const actor = await getCurrentUser();
  const result = setLeadStage(leadId, stage, actor);
  refresh(leadId);

  return result;
}

export async function assignLeadAction(leadId: string, ownerId: string) {
  const actor = await getCurrentUser();
  const result = assignLead(leadId, ownerId, actor);
  refresh(leadId);

  return result;
}

export async function archiveLeadAction(leadId: string) {
  const actor = await getCurrentUser();
  const result = archiveLead(leadId, actor);
  refresh(leadId);

  return result;
}

export async function restoreLeadAction(leadId: string) {
  const actor = await getCurrentUser();
  const result = restoreLead(leadId, actor);
  refresh(leadId);

  return result;
}

export async function requestLeadArchiveAction(leadId: string, reason: string) {
  const actor = await getCurrentUser();
  const result = requestLeadArchive(leadId, reason, actor);
  refresh(leadId);

  return result;
}

export async function mergeLeadAction(primaryId: string, duplicateId: string) {
  const actor = await getCurrentUser();
  const result = mergeLeads(primaryId, duplicateId, actor);
  refresh(primaryId);
  refresh(duplicateId);

  return result;
}

export async function addLeadNoteAction(leadId: string, body: string) {
  const actor = await getCurrentUser();
  const result = addLeadNote(leadId, body, actor);
  refresh(leadId);

  return result;
}

// farnoudhosseini */ The chosen columns belong to the account of the caller, not to the browser.
export async function saveLeadColumnsAction(columns: string[]) {
  const actor = await getCurrentUser();
  const result = saveLeadColumns(columns, actor);
  revalidatePath("/panel/crm/leads");

  return result;
}
