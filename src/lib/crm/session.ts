// farnoudhosseini */ Current user of the CRM. The real account comes from the user management system; until it
// is connected, the account is chosen here and kept in a cookie. Only this file changes on integration.
import { cookies } from "next/headers";
import { firstActiveAdmin, getUser } from "./directory";
import type { CrmUser } from "./types";

export const SESSION_COOKIE = "crm_user";

export async function getCurrentUser(): Promise<CrmUser> {
  const store = await cookies();
  const id = store.get(SESSION_COOKIE)?.value ?? "";

  if (id) {
    const user = getUser(id);
    if (user?.active) return user;
  }

  const admin = firstActiveAdmin();
  if (admin) return admin;

  throw new Error("هیچ حساب فعالی در سامانهٔ سیاره نیست.");
}

export async function setSessionUser(userId: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, userId, { httpOnly: true, sameSite: "lax", path: "/" });
}
