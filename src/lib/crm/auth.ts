// farnoudhosseini */ Real accounts and sessions of Sayareh. A person enters his own username and password, the
// server opens a session row and sets an httpOnly cookie; every request reads that row again. The cookie holds a
// random token, and the database keeps only its SHA-256 hash, so a leaked copy of the database cannot be replayed.
import { createHash, randomBytes } from "node:crypto";
import { getDb, newId } from "./db";
import { getUser } from "./directory";
import { hashPassword, passwordProblem, verifyPassword } from "./password";
import type { ActionResult, CrmUser } from "./types";

export const SESSION_DAYS = 30;
export const MAX_FAILURES = 5;
export const FAILURE_WINDOW_MINUTES = 10;

function tokenHash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

type SessionRow = { user_id: string; expires_at: string; last_seen_at: string };

export function createSession(userId: string, userAgent = ""): { token: string; expiresAt: string } {
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();

  // farnoudhosseini */ A login is a good moment to drop the rows of expired sessions, so the table stays small.
  getDb().prepare("DELETE FROM sessions WHERE expires_at < ?").run(now.toISOString());

  getDb()
    .prepare("INSERT INTO sessions (token_hash, user_id, created_at, expires_at, last_seen_at, user_agent) VALUES (?, ?, ?, ?, ?, ?)")
    .run(tokenHash(token), userId, now.toISOString(), expiresAt, now.toISOString(), userAgent.slice(0, 200));

  return { token, expiresAt };
}

// farnoudhosseini */ The session row is the only proof of login; a disabled account loses it at the next request.
export function sessionUser(token: string): CrmUser | null {
  if (!token) return null;

  const row = getDb()
    .prepare("SELECT user_id, expires_at, last_seen_at FROM sessions WHERE token_hash = ?")
    .get(tokenHash(token)) as SessionRow | undefined;

  if (!row) return null;

  if (Date.parse(row.expires_at) < Date.now()) {
    deleteSession(token);
    return null;
  }

  const user = getUser(row.user_id);
  if (!user || !user.active) return null;

  // farnoudhosseini */ One small write every five minutes is enough to keep a "last seen" time.
  if (Date.now() - Date.parse(row.last_seen_at) > 5 * 60 * 1000) {
    getDb().prepare("UPDATE sessions SET last_seen_at = ? WHERE token_hash = ?").run(new Date().toISOString(), tokenHash(token));
  }

  return user;
}

export function deleteSession(token: string) {
  getDb().prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash(token));
}

export function revokeSessions(userId: string) {
  getDb().prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
}

function failures(username: string): number {
  const since = new Date(Date.now() - FAILURE_WINDOW_MINUTES * 60 * 1000).toISOString();
  const row = getDb()
    .prepare("SELECT COUNT(*) AS count FROM login_attempts WHERE username = ? AND ok = 0 AND at > ?")
    .get(username, since) as { count: number } | undefined;

  return Number(row?.count ?? 0);
}

function recordAttempt(username: string, ok: boolean, ip: string) {
  getDb()
    .prepare("INSERT INTO login_attempts (id, username, ip, ok, at) VALUES (?, ?, ?, ?, ?)")
    .run(newId("attempt"), username, ip, ok ? 1 : 0, new Date().toISOString());
}

// farnoudhosseini */ Five wrong passwords in ten minutes stop the account for a while, so a guessing script
// cannot walk through the list. The same message comes back for a wrong name and a wrong password.
export function authenticate(input: { username: string; password: string; ip?: string }): ActionResult<CrmUser> {
  const username = input.username.trim().toLowerCase();
  const ip = input.ip ?? "";

  if (!username || !input.password) return { ok: false, error: "نام کاربری و گذرواژه را وارد کنید." };
  if (failures(username) >= MAX_FAILURES)
    return { ok: false, error: `تلاش‌های ناموفق زیاد بود. ${FAILURE_WINDOW_MINUTES} دقیقه بعد دوباره تلاش کنید.` };

  const row = getDb()
    .prepare("SELECT id, password_hash, active FROM users WHERE LOWER(username) = ?")
    .get(username) as { id: string; password_hash: string; active: number } | undefined;

  if (!row || !row.password_hash || !verifyPassword(input.password, row.password_hash)) {
    recordAttempt(username, false, ip);
    return { ok: false, error: "نام کاربری یا گذرواژه درست نیست." };
  }

  if (row.active !== 1) return { ok: false, error: "این حساب غیرفعال است. با مدیر کل تماس بگیرید." };

  const user = getUser(row.id);
  if (!user) return { ok: false, error: "این حساب پیدا نشد." };

  recordAttempt(username, true, ip);

  return { ok: true, data: user };
}

export function changeOwnPassword(userId: string, current: string, next: string): ActionResult {
  const row = getDb().prepare("SELECT password_hash FROM users WHERE id = ?").get(userId) as { password_hash: string } | undefined;
  if (!row) return { ok: false, error: "این حساب پیدا نشد." };
  if (!verifyPassword(current, row.password_hash)) return { ok: false, error: "گذرواژهٔ فعلی درست نیست." };

  const problem = passwordProblem(next);
  if (problem) return { ok: false, error: problem };
  if (current === next) return { ok: false, error: "گذرواژهٔ تازه باید با گذرواژهٔ فعلی تفاوت داشته باشد." };

  const timestamp = new Date().toISOString();
  getDb()
    .prepare("UPDATE users SET password_hash = ?, must_change_password = 0, password_changed_at = ?, updated_at = ? WHERE id = ?")
    .run(hashPassword(next), timestamp, timestamp, userId);

  return { ok: true, data: undefined };
}

export function lastLoginOf(userId: string): string | null {
  const row = getDb()
    .prepare("SELECT expires_at FROM sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1")
    .get(userId) as { expires_at: string } | undefined;

  return row?.expires_at ?? null;
}
