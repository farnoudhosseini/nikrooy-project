// farnoudhosseini */ Internal notices of Sayareh: a lead given to a person, a branch transfer, an archive request.
// A person sees only his own notices, and only he can mark them read.
import { getDb } from "./db";
import type { ActionResult, CrmUser, NotificationItem } from "./types";

export function notificationsFor(user: CrmUser, limit = 12): NotificationItem[] {
  const rows = getDb()
    .prepare(
      `SELECT id, kind, title, body, entity_id, read_at, created_at
         FROM notifications WHERE user_id = ? ORDER BY read_at IS NOT NULL, created_at DESC LIMIT ?`,
    )
    .all(user.id, limit) as {
    id: string;
    kind: string;
    title: string;
    body: string;
    entity_id: string;
    read_at: string | null;
    created_at: string;
  }[];

  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    title: row.title,
    body: row.body,
    entityId: row.entity_id,
    read: Boolean(row.read_at),
    at: row.created_at,
  }));
}

export function unreadNotifications(user: CrmUser): number {
  const row = getDb().prepare("SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND read_at IS NULL").get(user.id) as
    | { count: number }
    | undefined;

  return Number(row?.count ?? 0);
}

export function markNotificationRead(id: string, user: CrmUser): ActionResult {
  const result = getDb()
    .prepare("UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ? AND read_at IS NULL")
    .run(new Date().toISOString(), id, user.id);

  if (Number(result.changes) === 0) return { ok: false, error: "این اعلان پیدا نشد یا قبلاً خوانده شده است." };

  return { ok: true, data: undefined };
}

export function markAllNotificationsRead(user: CrmUser): ActionResult<{ count: number }> {
  const result = getDb()
    .prepare("UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL")
    .run(new Date().toISOString(), user.id);

  return { ok: true, data: { count: Number(result.changes) } };
}
