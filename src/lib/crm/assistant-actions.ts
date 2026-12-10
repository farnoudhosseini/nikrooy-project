"use server";

// farnoudhosseini */ The assistant action reads the person from the session, then the service builds the brief
// from that person's own scope.
import { revalidatePath } from "next/cache";
import { askAssistant, clearAssistantHistory } from "./assistant";
import { getCurrentUser } from "./session";

export async function askAssistantAction(question: string) {
  const actor = await getCurrentUser();
  const result = await askAssistant(question, actor);
  revalidatePath("/panel/crm/assistant");

  return result;
}

export async function clearAssistantAction() {
  const actor = await getCurrentUser();
  const result = clearAssistantHistory(actor);
  revalidatePath("/panel/crm/assistant");

  return result;
}
