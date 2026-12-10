"use server";

// farnoudhosseini */ Notices of the current account: read one or read all. The service checks that the notice
// belongs to this person.
import { revalidatePath } from "next/cache";
import { markAllNotificationsRead, markNotificationRead } from "./notifications";
import { getCurrentUser } from "./session";

function refresh() {
  revalidatePath("/panel/crm");
  revalidatePath("/panel/crm/leads");
  revalidatePath("/panel/crm/followups");
}

export async function markNotificationReadAction(id: string) {
  const actor = await getCurrentUser();
  const result = markNotificationRead(id, actor);
  refresh();

  return result;
}

export async function markAllNotificationsReadAction() {
  const actor = await getCurrentUser();
  const result = markAllNotificationsRead(actor);
  refresh();

  return result;
}
