// farnoudhosseini */ Versioned commission rules of Sayareh. A sale uses the rule of its own date, so an old report
// never changes when the admin writes a new rule. The agent takes a rate of the money received; the sales manager
// takes his rate of the sale volume, or of the agent commission, as the admin decides.
import { getDb, withTransaction } from "./db";
import { recordAudit } from "./audit";
import { can } from "./permissions";
import type { ActionResult, CommissionBasis, CommissionRule, CrmUser, SaleCommission } from "./types";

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

const SELECT_RULE = `SELECT id, effective_from, agent_rate, manager_basis, manager_rate, note, created_by, created_at
                       FROM commission_rules`;

function isBasis(value: string): value is CommissionBasis {
  return value === "sales" || value === "commission";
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

export function canSeeCommission(actor: CrmUser): boolean {
  return can(actor.role, "commission.manage") || can(actor.role, "finance.view.all") || can(actor.role, "finance.view.own");
}

export function listCommissionRules(actor: CrmUser): CommissionRule[] {
  if (!canSeeCommission(actor)) return [];

  const rows = getDb().prepare(`${SELECT_RULE} ORDER BY effective_from DESC`).all() as RuleSql[];
  return rows.map(mapRule);
}

// farnoudhosseini */ The rule of one day: the newest version that had already started.
export function ruleFor(dateIso: string): CommissionRule | null {
  const day = /^\d{4}-\d{2}-\d{2}/.test(dateIso) ? dateIso.slice(0, 10) : new Date().toISOString().slice(0, 10);
  const row = getDb()
    .prepare(`${SELECT_RULE} WHERE effective_from <= ? ORDER BY effective_from DESC LIMIT 1`)
    .get(day) as RuleSql | undefined;

  return row ? mapRule(row) : null;
}

export function commissionFor(sale: { soldAt: string; paid: number; agentId: string | null }): SaleCommission | null {
  const rule = ruleFor(sale.soldAt);
  if (!rule) return null;

  const paid = Math.max(0, Math.round(sale.paid));
  const agentAmount = sale.agentId ? Math.round((paid * rule.agentRate) / 100) : 0;
  const managerAmount =
    rule.managerBasis === "sales" ? Math.round((paid * rule.managerRate) / 100) : Math.round((agentAmount * rule.managerRate) / 100);

  return {
    effectiveFrom: rule.effectiveFrom,
    agentRate: rule.agentRate,
    managerBasis: rule.managerBasis,
    managerRate: rule.managerRate,
    agentAmount,
    managerAmount,
  };
}

// farnoudhosseini */ A new rule starts on a date; the old versions stay, so any earlier report can be rebuilt.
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
    return { ok: false, error: "نرخ پورسانت کارشناس باید بین ۰ تا ۱۰۰ درصد باشد." };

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
