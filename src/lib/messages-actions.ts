"use server";

// farnoudhosseini */ Actions of the panel messenger. They live at the panel level, because messages are a section
// of the panel and not a part of a product.
import { revalidatePath } from "next/cache";
import { markInboxRead, markMessageRead, sendMessage } from "./messages";
import { getCurrentUser } from "./crm/session";

function refresh() {
  revalidatePath("/panel/messages");
  revalidatePath("/panel");
}

export async function sendMessageAction(input: { toIds: string[]; body: string }) {
  const actor = await getCurrentUser();
  const result = sendMessage(input, actor);
  refresh();

  return result;
}

export async function markMessageReadAction(id: string) {
  const actor = await getCurrentUser();
  const result = markMessageRead(id, actor);
  refresh();

  return result;
}

export async function markInboxReadAction() {
  const actor = await getCurrentUser();
  const result = markInboxRead(actor);
  refresh();

  return result;
}
