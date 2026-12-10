// farnoudhosseini */ The current account of the CRM. It comes from the real login: the cookie holds a session
// token, and the session row in the database names the person. No development switcher is left.
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSession, deleteSession, sessionUser } from "./auth";
import type { CrmUser } from "./types";

export const SESSION_COOKIE = "crm_session";

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

async function tokenFromCookie(): Promise<string> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value ?? "";
}

// farnoudhosseini */ Every screen and action reads the person from the session. A page without a valid session
// goes to the login screen, so a direct address cannot open the CRM.
export async function getCurrentUser(): Promise<CrmUser> {
  const user = sessionUser(await tokenFromCookie());
  if (!user) redirect("/login");

  return user;
}

export async function currentUserOrNull(): Promise<CrmUser | null> {
  return sessionUser(await tokenFromCookie());
}

export async function startSession(userId: string) {
  const store = await cookies();
  const agent = (await headers()).get("user-agent") ?? "";
  const { token } = createSession(userId, agent);

  store.set(SESSION_COOKIE, token, { ...COOKIE_OPTIONS, maxAge: 30 * 24 * 60 * 60 });
}

export async function endSession() {
  const token = await tokenFromCookie();
  if (token) deleteSession(token);

  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
