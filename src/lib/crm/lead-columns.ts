// farnoudhosseini */ Personal columns of the lead list. Each account keeps its own choice in the database, so two
// people can open the same list with different fields. The keys are fixed here; the screen only shows them.
import { getDb } from "./db";
import { canSeeLeads } from "./leads";
import { isLeadColumnKey, leadColumnKeys as keys, type LeadColumnKey } from "./lead-column-labels";
import type { ActionResult, CrmUser } from "./types";

// farnoudhosseini */ A person who never chose gets the combined grade/city column, as before.
export const defaultLeadColumns: LeadColumnKey[] = ["gradeCity"];

export function leadColumnsFor(userId: string): LeadColumnKey[] {
  const rows = getDb().prepare("SELECT column_key FROM lead_view_columns WHERE user_id = ?").all(userId) as {
    column_key: string;
  }[];

  if (rows.length === 0) return defaultLeadColumns;

  const chosen = new Set(rows.map((row) => row.column_key));

  return keys.filter((key) => chosen.has(key));
}

export function saveLeadColumns(input: string[], actor: CrmUser): ActionResult<LeadColumnKey[]> {
  if (!canSeeLeads(actor)) return { ok: false, error: "فهرست سرنخ‌ها در دسترس شما نیست." };

  const wanted = [...new Set(input.filter(isLeadColumnKey))];
  if (wanted.length === 0) return { ok: false, error: "حداقل یک ستون را انتخاب کنید." };

  try {
    const db = getDb();
    const stamp = new Date().toISOString();

    db.exec("BEGIN IMMEDIATE");
    try {
      db.prepare("DELETE FROM lead_view_columns WHERE user_id = ?").run(actor.id);
      const insert = db.prepare("INSERT INTO lead_view_columns (user_id, column_key, created_at) VALUES (?, ?, ?)");

      for (const key of wanted) insert.run(actor.id, key, stamp);

      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }

    return { ok: true, data: leadColumnsFor(actor.id) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ذخیرهٔ ستون‌ها انجام نشد." };
  }
}
