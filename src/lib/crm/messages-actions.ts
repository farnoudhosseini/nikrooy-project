"use server";

// farnoudhosseini */ Message actions of the signed-in account. The service checks that the message belongs to the
// receiver before it is marked read.
import { revalidatePath } from "next/cache";
import { markInboxRead, markMessageRead, sendMessage } from "./messages";
import { getCurrentUser } from "./session";

function refresh() {
  revalidatePath("/panel/crm/messages");
  revalidatePath("/panel/crm");
}

export async function sendMessageAction(input: { toId: string; body: string }) {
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
