"use server";

// farnoudhosseini */ Server actions of the registration match. The sync itself comes through a route handler,
// because it carries the list of files of the student section.
import { revalidatePath } from "next/cache";
import { cancelRegistration, resolveRegistration, searchLeadsForMatch } from "./registrations";
import { getCurrentUser } from "./session";

function refresh() {
  revalidatePath("/panel/crm/registrations");
  revalidatePath("/panel/crm/leads");
  revalidatePath("/panel/crm");
}

export async function resolveRegistrationAction(registrationId: string, leadId: string) {
  const actor = await getCurrentUser();
  const result = resolveRegistration(registrationId, leadId, actor);
  refresh();

  return result;
}

export async function cancelRegistrationAction(registrationId: string, reason: string) {
  const actor = await getCurrentUser();
  const result = cancelRegistration(registrationId, reason, actor);
  refresh();

  return result;
}

export async function searchLeadsForMatchAction(query: string) {
  const actor = await getCurrentUser();

  return searchLeadsForMatch(query, actor);
}
