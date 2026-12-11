// farnoudhosseini */ The panel has no login: every request acts with the head account of the CRM. The role table
// stays, so the data ranges, the notices and the audit log still name a real person.
import { redirect } from "next/navigation";
import { panelOwner } from "./directory";
import type { CrmUser } from "./types";

// farnoudhosseini */ Every screen and action reads this account. No cookie and no session row exists any more.
export async function getCurrentUser(): Promise<CrmUser> {
  const user = panelOwner();
  if (!user) redirect("/");

  return user;
}

export async function currentUserOrNull(): Promise<CrmUser | null> {
  return panelOwner();
}
