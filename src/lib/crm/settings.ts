// farnoudhosseini */ Global settings of the CRM. Every change keeps the old value, so an earlier rule can be
// restored and an old report can be rebuilt with the rule of its own time.
import { getDb, newId, withTransaction } from "./db";
import { recordAudit } from "./audit";
import { normalizeText } from "@/lib/maz/normalize";
import type { ActionResult, CrmSettings, ManagerBasis } from "./types";

const DEFAULTS: CrmSettings = {
  assignmentWindowDays: 60,
  defaultCommissionRate: 6,
  managerCommissionBasis: "sales",
  managerCommissionRate: 2,
  commissionNote: "نرخ هر کارشناس و مدیر را مدیر کل تعیین می‌کند.",
  assistantEnabled: true,
};

function read(key: string): string | null {
  const row = getDb().prepare("SELECT value FROM settings WHERE key = ?").get(key) as { value: string } | undefined;
  return row?.value ?? null;
}

export function getCrmSettings(): CrmSettings {
  const basis = read("manager_commission_basis");

  return {
    assignmentWindowDays: Number(read("assignment_window_days") ?? DEFAULTS.assignmentWindowDays),
    defaultCommissionRate: Number(read("default_commission_rate") ?? DEFAULTS.defaultCommissionRate),
    managerCommissionBasis: basis === "commission" ? "commission" : "sales",
    managerCommissionRate: Number(read("manager_commission_rate") ?? DEFAULTS.managerCommissionRate),
    commissionNote: read("commission_note") ?? DEFAULTS.commissionNote,
    assistantEnabled: read("assistant_enabled") !== "0",
  };
}

// farnoudhosseini */ The admin can close the assistant for everyone; the page and the service both read this.
export function assistantEnabled(): boolean {
  return read("assistant_enabled") !== "0";
}

export function saveCrmSettings(input: CrmSettings, actorId: string | null): ActionResult<CrmSettings> {
  if (!Number.isInteger(input.assignmentWindowDays) || input.assignmentWindowDays < 1 || input.assignmentWindowDays > 365)
    return { ok: false, error: "بازهٔ انتساب باید بین ۱ تا ۳۶۵ روز باشد." };

  if (!Number.isFinite(input.defaultCommissionRate) || input.defaultCommissionRate < 0 || input.defaultCommissionRate > 100)
    return { ok: false, error: "نرخ پیش‌فرض پورسانت باید بین ۰ تا ۱۰۰ درصد باشد." };

  if (!Number.isFinite(input.managerCommissionRate) || input.managerCommissionRate < 0 || input.managerCommissionRate > 100)
    return { ok: false, error: "نرخ پورسانت مدیر فروش باید بین ۰ تا ۱۰۰ درصد باشد." };

  const basis: ManagerBasis = input.managerCommissionBasis === "commission" ? "commission" : "sales";
  const before = getCrmSettings();
  const note = normalizeText(input.commissionNote) ? input.commissionNote.trim() : DEFAULTS.commissionNote;

  try {
    withTransaction((tx) => {
      const values: [string, string][] = [
        ["assignment_window_days", String(input.assignmentWindowDays)],
        ["default_commission_rate", String(input.defaultCommissionRate)],
        ["manager_commission_basis", basis],
        ["manager_commission_rate", String(input.managerCommissionRate)],
        ["commission_note", note],
        ["assistant_enabled", input.assistantEnabled ? "1" : "0"],
      ];

      const write = tx.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value");
      const history = tx.prepare(
        "INSERT INTO settings_history (id, key, before_value, after_value, actor_id, at) VALUES (?, ?, ?, ?, ?, ?)",
      );
      const timestamp = new Date().toISOString();

      for (const [key, value] of values) {
        const current = tx.prepare("SELECT value FROM settings WHERE key = ?").get(key) as { value: string } | undefined;
        if (current?.value === value) continue;

        write.run(key, value);
        history.run(newId("sethist"), key, current?.value ?? null, value, actorId, timestamp);
      }

      recordAudit(tx, {
        entity: "settings",
        entityId: "global",
        action: "update",
        actorId,
        before: before as unknown as Record<string, unknown>,
        after: { ...input, managerCommissionBasis: basis, commissionNote: note } as unknown as Record<string, unknown>,
      });
    });

    return { ok: true, data: getCrmSettings() };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ذخیرهٔ تنظیمات انجام نشد." };
  }
}

export function listSettingsHistory(limit = 20): { key: string; before: string | null; after: string; at: string }[] {
  const rows = getDb()
    .prepare("SELECT key, before_value, after_value, at FROM settings_history ORDER BY at DESC LIMIT ?")
    .all(limit) as { key: string; before_value: string | null; after_value: string; at: string }[];

  return rows.map((row) => ({ key: row.key, before: row.before_value, after: row.after_value, at: row.at }));
}
