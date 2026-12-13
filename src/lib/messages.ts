// farnoudhosseini */ The panel messenger. A message belongs to two accounts, not to a product: every person who
// has a panel account can receive and send, even when he may open nothing else. The server checks the sender, the
// receivers and the text.
import { getDb, newId, withTransaction } from "./crm/db";
import { toSection } from "./crm/sections";
import type { CrmUser } from "./crm/types";
import type { MessageContact, PanelMessage } from "./message-types";
import type { ActionResult } from "./crm/types";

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

function mapMessage(row: MessageSql): PanelMessage {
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
// The section and the role of each account build the two levels of the recipient picker.
export function messageContacts(actor: CrmUser): MessageContact[] {
  const rows = getDb()
    .prepare(
      `SELECT u.id, u.name, u.role, u.section, COALESCE(b.name, '') AS branch_name
         FROM users u LEFT JOIN branches b ON b.id = u.branch_id
        WHERE u.active = 1 AND u.id <> ? ORDER BY u.section, u.role, u.name`,
    )
    .all(actor.id) as { id: string; name: string; role: string; section: string; branch_name: string }[];

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    role: row.role,
    section: toSection(row.section),
    branchName: row.branch_name,
  }));
}

// farnoudhosseini */ One text may go to one person, to a whole role group or to everybody: each receiver gets his
// own row and his own notice, so the inbox stays personal.
export function sendMessage(input: { toIds: string[]; body: string }, actor: CrmUser): ActionResult<{ sent: number; ids: string[] }> {
  const body = input.body.trim();
  if (body.length < 1) return { ok: false, error: "متن پیام خالی است." };
  if (body.length > 2000) return { ok: false, error: "پیام باید کمتر از ۲۰۰۰ نویسه باشد." };

  const ids = [...new Set(input.toIds.map((id) => id.trim()).filter(Boolean))].filter((id) => id !== actor.id);
  if (ids.length === 0) return { ok: false, error: "گیرنده را انتخاب کنید." };
  if (ids.length > 500) return { ok: false, error: "برای هر پیام حداکثر ۵۰۰ گیرنده است." };

  const placeholders = ids.map(() => "?").join(", ");
  const receivers = getDb()
    .prepare(`SELECT id FROM users WHERE active = 1 AND id IN (${placeholders})`)
    .all(...ids) as { id: string }[];

  if (receivers.length !== ids.length) return { ok: false, error: "یکی از گیرندگان فعال نیست." };

  const at = new Date().toISOString();

  try {
    withTransaction((tx) => {
      for (const toId of ids) {
        const id = newId("msg");

        tx.prepare("INSERT INTO messages (id, from_id, to_id, body, read_at, created_at) VALUES (?, ?, ?, ?, NULL, ?)").run(
          id,
          actor.id,
          toId,
          body,
          at,
        );

        tx.prepare(
          "INSERT INTO notifications (id, user_id, kind, title, body, entity, entity_id, read_at, created_at) VALUES (?, ?, 'message', ?, ?, 'message', ?, NULL, ?)",
        ).run(newId("notif"), toId, `پیام تازه از ${actor.name}`, body.slice(0, 120), id, at);
      }
    });

    return { ok: true, data: { sent: ids.length, ids } };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ارسال پیام انجام نشد." };
  }
}

function read(column: "to_id" | "from_id", actor: CrmUser, limit: number): PanelMessage[] {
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

export function inbox(actor: CrmUser, limit = 50): PanelMessage[] {
  return read("to_id", actor, limit);
}

export function sentMessages(actor: CrmUser, limit = 50): PanelMessage[] {
  return read("from_id", actor, limit);
}

export function unreadMessages(actor: CrmUser): number {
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
