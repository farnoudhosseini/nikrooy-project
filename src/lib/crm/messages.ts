// farnoudhosseini */ Internal messages of Sayareh. A person writes to one active account; the server checks the
// sender, the receiver and the text, and the receiver gets an internal notice with the message.
import { getDb, newId, withTransaction } from "./db";
import { can } from "./permissions";
import type { ActionResult, CrmMessage, CrmUser, MessageContact } from "./types";

type MessageSql = {
  id: string;
  from_id: string;
  to_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
  from_name: string;
  to_name: string;
};

function mapMessage(row: MessageSql): CrmMessage {
  return {
    id: row.id,
    fromId: row.from_id,
    fromName: row.from_name,
    toId: row.to_id,
    toName: row.to_name,
    body: row.body,
    read: Boolean(row.read_at),
    at: row.created_at,
  };
}

// farnoudhosseini */ Every active account is reachable, so an agent can answer a manager without the user list.
export function messageContacts(actor: CrmUser): MessageContact[] {
  if (!can(actor.role, "message.send")) return [];

  const rows = getDb()
    .prepare(
      `SELECT u.id, u.name, u.role, COALESCE(b.name, '') AS branch_name
         FROM users u LEFT JOIN branches b ON b.id = u.branch_id
        WHERE u.active = 1 AND u.id <> ? ORDER BY u.name`,
    )
    .all(actor.id) as { id: string; name: string; role: string; branch_name: string }[];

  return rows.map((row) => ({ id: row.id, name: row.name, role: row.role, branchName: row.branch_name }));
}

export function sendMessage(input: { toId: string; body: string }, actor: CrmUser): ActionResult<{ id: string }> {
  if (!can(actor.role, "message.send")) return { ok: false, error: "این نقش اجازهٔ ارسال پیام ندارد." };

  const body = input.body.trim();
  if (body.length < 1) return { ok: false, error: "متن پیام خالی است." };
  if (body.length > 2000) return { ok: false, error: "پیام باید کمتر از ۲۰۰۰ نویسه باشد." };
  if (!input.toId || input.toId === actor.id) return { ok: false, error: "گیرنده را انتخاب کنید." };

  const receiver = getDb().prepare("SELECT id, active FROM users WHERE id = ?").get(input.toId) as
    | { id: string; active: number }
    | undefined;
  if (!receiver || receiver.active !== 1) return { ok: false, error: "گیرنده فعال نیست." };

  const id = newId("msg");
  const at = new Date().toISOString();

  try {
    withTransaction((tx) => {
      tx.prepare("INSERT INTO messages (id, from_id, to_id, body, read_at, created_at) VALUES (?, ?, ?, ?, NULL, ?)").run(
        id,
        actor.id,
        input.toId,
        body,
        at,
      );

      tx.prepare(
        "INSERT INTO notifications (id, user_id, kind, title, body, entity, entity_id, read_at, created_at) VALUES (?, ?, 'message', ?, ?, 'message', ?, NULL, ?)",
      ).run(newId("notif"), input.toId, `پیام تازه از ${actor.name}`, body.slice(0, 120), id, at);
    });

    return { ok: true, data: { id } };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ارسال پیام انجام نشد." };
  }
}

function read(column: "to_id" | "from_id", actor: CrmUser, limit: number): CrmMessage[] {
  const rows = getDb()
    .prepare(
      `SELECT m.id, m.from_id, m.to_id, m.body, m.read_at, m.created_at,
              COALESCE(f.name, '') AS from_name, COALESCE(t.name, '') AS to_name
         FROM messages m
    LEFT JOIN users f ON f.id = m.from_id
    LEFT JOIN users t ON t.id = m.to_id
        WHERE m.${column} = ? ORDER BY m.created_at DESC LIMIT ?`,
    )
    .all(actor.id, limit) as MessageSql[];

  return rows.map(mapMessage);
}

export function inbox(actor: CrmUser, limit = 50): CrmMessage[] {
  if (!can(actor.role, "message.send")) return [];
  return read("to_id", actor, limit);
}

export function sentMessages(actor: CrmUser, limit = 50): CrmMessage[] {
  if (!can(actor.role, "message.send")) return [];
  return read("from_id", actor, limit);
}

export function unreadMessages(actor: CrmUser): number {
  if (!can(actor.role, "message.send")) return 0;

  const row = getDb().prepare("SELECT COUNT(*) AS count FROM messages WHERE to_id = ? AND read_at IS NULL").get(actor.id) as
    | { count: number }
    | undefined;

  return Number(row?.count ?? 0);
}

// farnoudhosseini */ Only the receiver can mark a message read, and only once.
export function markMessageRead(id: string, actor: CrmUser): ActionResult {
  const result = getDb()
    .prepare("UPDATE messages SET read_at = ? WHERE id = ? AND to_id = ? AND read_at IS NULL")
    .run(new Date().toISOString(), id, actor.id);

  if (Number(result.changes) === 0) return { ok: false, error: "این پیام پیدا نشد یا قبلاً خوانده شده است." };

  return { ok: true, data: undefined };
}

export function markInboxRead(actor: CrmUser): ActionResult<{ count: number }> {
  const result = getDb()
    .prepare("UPDATE messages SET read_at = ? WHERE to_id = ? AND read_at IS NULL")
    .run(new Date().toISOString(), actor.id);

  return { ok: true, data: { count: Number(result.changes) } };
}
