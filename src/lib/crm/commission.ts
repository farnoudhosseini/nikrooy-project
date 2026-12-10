// farnoudhosseini */ Versioned commission rules of Sayareh. The agent rate belongs to one person, and every version
// has a start date, so a sale uses the rate of its own day: a later change never rewrites an old report. The global
// rule keeps the sales manager basis and the fallback rate for a person who has no rate of his own.
import { getDb, withTransaction } from "./db";
import { recordAudit } from "./audit";
import { can } from "./permissions";
import { crmRoles, type CrmRole } from "./permissions";
import type { ActionResult, AgentRateRow, CommissionBasis, CommissionRule, CrmUser, SaleCommission } from "./types";

type RuleSql = {
  id: string;
  effective_from: string;
  agent_rate: number;
  manager_basis: string;
  manager_rate: number;
  note: string;
  created_by: string | null;
  created_at: string;
};

type RateSql = {
  user_id: string;
  effective_from: string;
  rate: number;
  note: string;
  created_at: string;
  name: string;
  role: string;
};

const SELECT_RULE = `SELECT id, effective_from, agent_rate, manager_basis, manager_rate, note, created_by, created_at
                       FROM commission_rules`;

function isBasis(value: string): value is CommissionBasis {
  return value === "sales" || value === "commission";
}

function toRole(value: string): CrmRole {
  return crmRoles.find((role) => role === value) ?? "observer";
}

function mapRule(row: RuleSql): CommissionRule {
  return {
    id: row.id,
    effectiveFrom: row.effective_from,
    agentRate: Number(row.agent_rate),
    managerBasis: isBasis(row.manager_basis) ? row.manager_basis : "sales",
    managerRate: Number(row.manager_rate),
    note: row.note,
    createdBy: row.created_by ?? "",
    createdAt: row.created_at,
  };
}

function dayOf(dateIso: string): string {
  return /^\d{4}-\d{2}-\d{2}/.test(dateIso) ? dateIso.slice(0, 10) : new Date().toISOString().slice(0, 10);
}

export function canSeeCommission(actor: CrmUser): boolean {
  return can(actor.role, "commission.manage") || can(actor.role, "finance.view.all") || can(actor.role, "finance.view.own");
}

export function listCommissionRules(actor: CrmUser): CommissionRule[] {
  if (!canSeeCommission(actor)) return [];

  const rows = getDb().prepare(`${SELECT_RULE} ORDER BY effective_from DESC`).all() as RuleSql[];
  return rows.map(mapRule);
}

// farnoudhosseini */ The global rule of one day: the newest version that had already started.
export function ruleFor(dateIso: string): CommissionRule | null {
  const row = getDb()
    .prepare(`${SELECT_RULE} WHERE effective_from <= ? ORDER BY effective_from DESC LIMIT 1`)
    .get(dayOf(dateIso)) as RuleSql | undefined;

  return row ? mapRule(row) : null;
}

// farnoudhosseini */ The rate of one person on one day: his own newest version, or the fallback rate of the global
// rule when he has no version yet.
export function agentRateFor(userId: string | null, dateIso: string): { rate: number; effectiveFrom: string; own: boolean } | null {
  const day = dayOf(dateIso);

  if (userId) {
    const row = getDb()
      .prepare(
        `SELECT effective_from, rate FROM agent_rates
          WHERE user_id = ? AND effective_from <= ? ORDER BY effective_from DESC LIMIT 1`,
      )
      .get(userId, day) as { effective_from: string; rate: number } | undefined;

    if (row) return { rate: Number(row.rate), effectiveFrom: row.effective_from, own: true };
  }

  const rule = ruleFor(day);
  if (!rule) return null;

  return { rate: rule.agentRate, effectiveFrom: rule.effectiveFrom, own: false };
}

export function commissionFor(sale: { soldAt: string; paid: number; agentId: string | null }): SaleCommission | null {
  const rule = ruleFor(sale.soldAt);
  if (!rule) return null;

  const agentRate = agentRateFor(sale.agentId, sale.soldAt);
  if (!agentRate) return null;

  const paid = Math.max(0, Math.round(sale.paid));
  const agentAmount = sale.agentId ? Math.round((paid * agentRate.rate) / 100) : 0;
  const managerAmount =
    rule.managerBasis === "sales" ? Math.round((paid * rule.managerRate) / 100) : Math.round((agentAmount * rule.managerRate) / 100);

  return {
    effectiveFrom: rule.effectiveFrom,
    agentRate: agentRate.rate,
    managerBasis: rule.managerBasis,
    managerRate: rule.managerRate,
    agentAmount,
    managerAmount,
  };
}

// farnoudhosseini */ A new global rule starts on a date; its agent rate is the fallback for people without one.
export function saveCommissionRule(
  input: { effectiveFrom: string; agentRate: number; managerBasis: string; managerRate: number; note: string },
  actor: CrmUser,
): ActionResult<{ id: string }> {
  if (!can(actor.role, "commission.manage")) return { ok: false, error: "تعیین نرخ پورسانت را فقط مدیر کل دارد." };

  const effectiveFrom = input.effectiveFrom.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveFrom) || Number.isNaN(Date.parse(effectiveFrom)))
    return { ok: false, error: "تاریخ شروع قاعده معتبر نیست." };

  const agentRate = Number(input.agentRate);
  if (!Number.isFinite(agentRate) || agentRate < 0 || agentRate > 100)
    return { ok: false, error: "نرخ پیش‌فرض کارشناس باید بین ۰ تا ۱۰۰ درصد باشد." };

  const managerRate = Number(input.managerRate);
  if (!Number.isFinite(managerRate) || managerRate < 0 || managerRate > 100)
    return { ok: false, error: "نرخ پورسانت مدیر فروش باید بین ۰ تا ۱۰۰ درصد باشد." };

  const basis: CommissionBasis = isBasis(input.managerBasis) ? input.managerBasis : "sales";
  const note = input.note.trim();

  const duplicate = getDb().prepare("SELECT id FROM commission_rules WHERE effective_from = ?").get(effectiveFrom) as
    | { id: string }
    | undefined;
  if (duplicate) return { ok: false, error: "برای این تاریخ قبلاً یک قاعده ثبت شده است." };

  try {
    return withTransaction((tx) => {
      const id = `rule-${effectiveFrom}`;
      const timestamp = new Date().toISOString();

      tx.prepare(
        "INSERT INTO commission_rules (id, effective_from, agent_rate, manager_basis, manager_rate, note, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      ).run(id, effectiveFrom, agentRate, basis, managerRate, note, actor.id, timestamp);

      recordAudit(tx, {
        entity: "commission_rule",
        entityId: id,
        action: "create",
        actorId: actor.id,
        after: { effectiveFrom, agentRate, managerBasis: basis, managerRate, note },
      });

      return { ok: true as const, data: { id } };
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ثبت قاعدهٔ پورسانت انجام نشد." };
  }
}

// farnoudhosseini */ One rate version for one person. The same person cannot have two versions on one day, and the
// old versions stay for the sales of their own day.
export function saveAgentRate(
  input: { userId: string; effectiveFrom: string; rate: number; note: string },
  actor: CrmUser,
): ActionResult<{ id: string }> {
  if (!can(actor.role, "commission.manage")) return { ok: false, error: "تعیین نرخ هر کارشناس را فقط مدیر کل دارد." };

  const user = getDb().prepare("SELECT id, name, role, active FROM users WHERE id = ?").get(input.userId.trim()) as
    | { id: string; name: string; role: string; active: number }
    | undefined;
  if (!user) return { ok: false, error: "این کاربر پیدا نشد." };
  if (user.active !== 1) return { ok: false, error: "این حساب غیرفعال است." };
  if (user.role !== "sales_agent" && user.role !== "sales_manager")
    return { ok: false, error: "نرخ پورسانت فقط برای کارشناس فروش و مدیر فروش تعیین می‌شود." };

  const effectiveFrom = input.effectiveFrom.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveFrom) || Number.isNaN(Date.parse(effectiveFrom)))
    return { ok: false, error: "تاریخ شروع نرخ معتبر نیست." };

  const rate = Number(input.rate);
  if (!Number.isFinite(rate) || rate < 0 || rate > 100) return { ok: false, error: "نرخ باید بین ۰ تا ۱۰۰ درصد باشد." };

  const duplicate = getDb()
    .prepare("SELECT id FROM agent_rates WHERE user_id = ? AND effective_from = ?")
    .get(user.id, effectiveFrom) as { id: string } | undefined;
  if (duplicate) return { ok: false, error: "برای این کاربر در این تاریخ قبلاً نرخی ثبت شده است." };

  try {
    return withTransaction((tx) => {
      const id = `arate-${user.id}-${effectiveFrom}`;
      const timestamp = new Date().toISOString();

      tx.prepare(
        "INSERT INTO agent_rates (id, user_id, effective_from, rate, note, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      ).run(id, user.id, effectiveFrom, rate, input.note.trim(), actor.id, timestamp);

      recordAudit(tx, {
        entity: "agent_rate",
        entityId: id,
        action: "create",
        actorId: actor.id,
        after: { userId: user.id, name: user.name, effectiveFrom, rate, note: input.note.trim() },
      });

      return { ok: true as const, data: { id } };
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ثبت نرخ کارشناس انجام نشد." };
  }
}

// farnoudhosseini */ The rate board shows each person with the rate of today and the date it started. A person
// without his own version shows the fallback, so no row is empty.
export function agentRateRows(actor: CrmUser, today = new Date().toISOString().slice(0, 10)): AgentRateRow[] {
  if (!canSeeCommission(actor)) return [];

  const filters = ["u.active = 1", "u.role IN ('sales_agent', 'sales_manager')"];
  const params: string[] = [];

  if (!can(actor.role, "finance.view.all") && !can(actor.role, "commission.manage")) {
    if (actor.role === "sales_manager") {
      filters.push("u.branch_id = ?");
      params.push(actor.branchId ?? "");
    } else {
      filters.push("u.id = ?");
      params.push(actor.id);
    }
  }

  const rows = getDb()
    .prepare(
      `SELECT u.id AS user_id, u.name, u.role,
              (SELECT r.effective_from FROM agent_rates r WHERE r.user_id = u.id AND r.effective_from <= ? ORDER BY r.effective_from DESC LIMIT 1) AS effective_from,
              (SELECT r.rate FROM agent_rates r WHERE r.user_id = u.id AND r.effective_from <= ? ORDER BY r.effective_from DESC LIMIT 1) AS rate,
              (SELECT r.note FROM agent_rates r WHERE r.user_id = u.id AND r.effective_from <= ? ORDER BY r.effective_from DESC LIMIT 1) AS note,
              '' AS created_at
         FROM users u
        WHERE ${filters.join(" AND ")}
     ORDER BY u.role, u.name`,
    )
    .all(today, today, today, ...params) as RateSql[];

  const fallback = agentRateFor(null, today);

  return rows.map((row) => {
    const own = row.rate === null || row.rate === undefined ? null : { rate: Number(row.rate), effectiveFrom: row.effective_from };

    return {
      userId: row.user_id,
      name: row.name,
      role: toRole(row.role),
      rate: own?.rate ?? fallback?.rate ?? 0,
      effectiveFrom: own?.effectiveFrom ?? fallback?.effectiveFrom ?? "",
      own: own !== null,
    };
  });
}

export function agentRateHistory(userId: string, actor: CrmUser): { effectiveFrom: string; rate: number; note: string }[] {
  if (!can(actor.role, "commission.manage")) return [];

  const rows = getDb()
    .prepare("SELECT effective_from, rate, note FROM agent_rates WHERE user_id = ? ORDER BY effective_from DESC")
    .all(userId) as { effective_from: string; rate: number; note: string }[];

  return rows.map((row) => ({ effectiveFrom: row.effective_from, rate: Number(row.rate), note: row.note }));
}
