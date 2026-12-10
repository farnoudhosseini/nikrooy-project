// farnoudhosseini */ Operation history of the CRM. Nothing important changes without a row here: who, when,
// before, after and why. The table is append-only, so past reports can be rebuilt.
import type { DatabaseSync } from "node:sqlite";
import { getDb, newId } from "./db";
import type { AuditEntry } from "./types";

export const entityLabels: Record<string, string> = {
  branch: "شعبه",
  user: "کاربر",
  settings: "تنظیمات",
};

export const actionLabels: Record<string, string> = {
  create: "ایجاد",
  update: "ویرایش",
  activate: "فعال‌سازی",
  deactivate: "غیرفعال‌سازی",
};

export function recordAudit(
  db: DatabaseSync,
  input: {
    entity: string;
    entityId: string;
    action: string;
    actorId: string | null;
    before?: Record<string, unknown> | null;
    after?: Record<string, unknown> | null;
    reason?: string;
  },
) {
  db.prepare(
    "INSERT INTO audit_log (id, entity, entity_id, action, actor_id, before_json, after_json, reason, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(
    newId("audit"),
    input.entity,
    input.entityId,
    input.action,
    input.actorId,
    input.before ? JSON.stringify(input.before) : null,
    input.after ? JSON.stringify(input.after) : null,
    input.reason?.trim() ?? "",
    new Date().toISOString(),
  );
}

export function listAudit(input: { limit?: number; entity?: string } = {}): AuditEntry[] {
  const limit = Math.min(Math.max(input.limit ?? 100, 1), 500);
  const rows = getDb()
    .prepare(
      `SELECT a.id, a.entity, a.entity_id, a.action, a.actor_id, a.before_json, a.after_json, a.reason, a.at,
              COALESCE(u.name, '') AS actor_name
         FROM audit_log a
    LEFT JOIN users u ON u.id = a.actor_id
        ${input.entity ? "WHERE a.entity = ?" : ""}
     ORDER BY a.at DESC, a.id DESC
        LIMIT ?`,
    )
    .all(...(input.entity ? [input.entity, limit] : [limit])) as {
    id: string;
    entity: string;
    entity_id: string;
    action: string;
    actor_id: string | null;
    before_json: string | null;
    after_json: string | null;
    reason: string;
    at: string;
    actor_name: string;
  }[];

  return rows.map((row) => ({
    id: row.id,
    entity: row.entity,
    entityId: row.entity_id,
    action: row.action,
    actorId: row.actor_id,
    actorName: row.actor_name,
    reason: row.reason,
    at: row.at,
    before: row.before_json ? (JSON.parse(row.before_json) as Record<string, unknown>) : null,
    after: row.after_json ? (JSON.parse(row.after_json) as Record<string, unknown>) : null,
  }));
}
