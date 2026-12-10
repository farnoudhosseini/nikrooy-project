"use server";

// farnoudhosseini */ Server actions of the CRM base. Each one reads the current account, then the service checks
// the permission again, so the browser cannot bypass a rule by calling the action directly.
import { revalidatePath } from "next/cache";
import { getUser, saveBranch, saveUser, setBranchActive, setUserActive } from "./directory";
import { getCurrentUser, setSessionUser } from "./session";
import { saveCrmSettings } from "./settings";
import type { CrmRole } from "./permissions";
import type { CrmSettings } from "./types";

export async function switchUserAction(userId: string) {
  const user = getUser(userId);
  if (!user || !user.active) return { ok: false as const, error: "این حساب فعال نیست." };

  await setSessionUser(user.id);
  revalidatePath("/panel/crm");
  return { ok: true as const, data: undefined };
}

export async function saveBranchAction(input: {
  id?: string;
  code: string;
  name: string;
  managerId: string;
  phone: string;
  address: string;
}) {
  const actor = await getCurrentUser();
  const result = saveBranch(input, actor);
  revalidatePath("/panel/crm/branches");
  revalidatePath("/panel/crm");

  return result;
}

export async function setBranchActiveAction(branchId: string, active: boolean) {
  const actor = await getCurrentUser();
  const result = setBranchActive(branchId, active, actor);
  revalidatePath("/panel/crm/branches");
  revalidatePath("/panel/crm");

  return result;
}

export async function saveUserAction(input: {
  id?: string;
  name: string;
  phone: string;
  role: CrmRole;
  branchId: string;
  active: boolean;
}) {
  const actor = await getCurrentUser();
  const result = saveUser(input, actor);
  revalidatePath("/panel/crm/users");
  revalidatePath("/panel/crm");

  return result;
}

export async function setUserActiveAction(userId: string, active: boolean) {
  const actor = await getCurrentUser();
  const result = setUserActive(userId, active, actor);
  revalidatePath("/panel/crm/users");
  revalidatePath("/panel/crm");

  return result;
}

export async function saveSettingsAction(input: CrmSettings) {
  const actor = await getCurrentUser();
  const result = saveCrmSettings(input, actor.id);
  revalidatePath("/panel/crm/settings");

  return result;
}
