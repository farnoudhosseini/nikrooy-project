"use server";

// farnoudhosseini */ Login, logout and password actions. Each one talks to the auth service; the screen never
// decides who is signed in.
import { headers } from "next/headers";
import { authenticate, changeOwnPassword, revokeSessions } from "./auth";
import { setUserPassword } from "./directory";
import { endSession, getCurrentUser, startSession } from "./session";
import type { ActionResult } from "./types";

export async function loginAction(input: { username: string; password: string }): Promise<ActionResult> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  const result = authenticate({ username: input.username, password: input.password, ip });

  if (!result.ok) return result;

  await startSession(result.data.id);

  return { ok: true, data: undefined };
}

export async function logoutAction(): Promise<ActionResult> {
  await endSession();

  return { ok: true, data: undefined };
}

export async function changeOwnPasswordAction(input: { current: string; next: string }): Promise<ActionResult> {
  const user = await getCurrentUser();
  const result = changeOwnPassword(user.id, input.current, input.next);

  if (!result.ok) return result;

  // farnoudhosseini */ The password changed, so every old cookie of this account stops working and this browser
  // gets a fresh session.
  revokeSessions(user.id);
  await endSession();
  await startSession(user.id);

  return { ok: true, data: undefined };
}

export async function setUserPasswordAction(userId: string, password: string): Promise<ActionResult> {
  const actor = await getCurrentUser();
  return setUserPassword(userId, password, actor);
}
