// farnoudhosseini */ Monthly commission periods of Sayareh. Every payment carries the month it belongs to; when the
// admin closes that month, its numbers are written down once and never rebuilt, so a late payment or a new rate
// cannot change a closed payroll.
import { getDb, newId, withTransaction } from "./db";
import { recordAudit } from "./audit";
import { can } from "./permissions";
import { agentRateFor, ruleFor } from "./commission";
import { crmRoles, type CrmRole } from "./permissions";
import type {
  ActionResult,
  CommissionPeriod,
  CommissionPeriodStatus,
  CrmUser,
  PeriodLine,
  PeriodSummary,
} from "./types";

type PaymentRow = {
  amount: number;
  paid_at: string;
  sale_id: string;
  agent_id: string | null;
  branch_id: string | null;
  agent_name: string | null;
  manager_id: string | null;
  manager_name: string | null;
  branch_name: string | null;
};

type LineSql = {
  user_id: string;
  name: string;
  role: string;
  branch_id: string | null;
  sales: number;
  paid: number;
  commission: number;
};

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

function toRole(value: string): CrmRole {
  return crmRoles.find((role) => role === value) ?? "observer";
}

export function monthOf(value: string): string {
  return /^\d{4}-\d{2}/.test(value) ? value.slice(0, 7) : new Date().toISOString().slice(0, 7);
}

export function nextMonth(month: string): string {
  const [year, index] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year ?? 2000, (index ?? 1) - 1, 1));
  date.setUTCMonth(date.getUTCMonth() + 1);

  return date.toISOString().slice(0, 7);
}

export function periodStatus(month: string): CommissionPeriodStatus {
  const row = getDb().prepare("SELECT status FROM commission_periods WHERE month = ?").get(month) as
    | { status: string }
    | undefined;

  return row?.status === "closed" ? "closed" : "open";
}

export function isClosed(month: string): boolean {
  return periodStatus(month) === "closed";
}

// farnoudhosseini */ A payment belongs to the month of its own date. If that month is already closed, the payment
// goes to the first open month after it, so the closed numbers stay as they were.
export function openPeriodFor(paidAt: string): string {
  let month = monthOf(paidAt);

  for (let step = 0; step < 36 && isClosed(month); step += 1) month = nextMonth(month);

  return month;
}

function paymentRows(month: string): PaymentRow[] {
  return getDb()
    .prepare(
      `SELECT p.amount, p.paid_at, s.id AS sale_id, s.agent_id, s.branch_id,
              u.name AS agent_name, b.name AS branch_name, b.manager_id, m.name AS manager_name
         FROM sale_payments p
         JOIN sales s ON s.id = p.sale_id
    LEFT JOIN users u ON u.id = s.agent_id
    LEFT JOIN branches b ON b.id = s.branch_id
    LEFT JOIN users m ON m.id = b.manager_id
        WHERE p.status = 'valid' AND p.period = ? AND s.status = 'open'
     ORDER BY p.paid_at`,
    )
    .all(month) as PaymentRow[];
}

type Live = {
  payments: number;
  paid: number;
  agentCommission: number;
  managerCommission: number;
  agents: PeriodLine[];
  managers: PeriodLine[];
};

// farnoudhosseini */ Each payment is counted with the rate of its own agent on its own day. A sale with no agent
// still gives its manager a share when the basis is the received amount.
function liveSummary(month: string): Live {
  const rows = paymentRows(month);
  const agents = new Map<string, PeriodLine>();
  const managers = new Map<string, PeriodLine>();
  const agentSales = new Map<string, Set<string>>();
  const managerSales = new Map<string, Set<string>>();

  const live: Live = { payments: rows.length, paid: 0, agentCommission: 0, managerCommission: 0, agents: [], managers: [] };

  for (const row of rows) {
    const amount = Number(row.amount);
    const rate = agentRateFor(row.agent_id, row.paid_at);
    const rule = ruleFor(row.paid_at);

    const agentAmount = row.agent_id && rate ? Math.round((amount * rate.rate) / 100) : 0;
    const managerAmount = !rule
      ? 0
      : rule.managerBasis === "sales"
        ? Math.round((amount * rule.managerRate) / 100)
        : Math.round((agentAmount * rule.managerRate) / 100);

    live.paid += amount;
    live.agentCommission += agentAmount;
    live.managerCommission += managerAmount;

    if (row.agent_id) {
      const line =
        agents.get(row.agent_id) ??
        ({
          userId: row.agent_id,
          name: row.agent_name ?? "",
          role: "sales_agent" as CrmRole,
          branchId: row.branch_id,
          branchName: row.branch_name ?? "",
          sales: 0,
          paid: 0,
          commission: 0,
        } satisfies PeriodLine);

      line.paid += amount;
      line.commission += agentAmount;
      agents.set(row.agent_id, line);

      const seen = agentSales.get(row.agent_id) ?? new Set<string>();
      seen.add(row.sale_id);
      agentSales.set(row.agent_id, seen);
      line.sales = seen.size;
    }

    if (row.manager_id) {
      const line =
        managers.get(row.manager_id) ??
        ({
          userId: row.manager_id,
          name: row.manager_name ?? "",
          role: "sales_manager" as CrmRole,
          branchId: row.branch_id,
          branchName: row.branch_name ?? "",
          sales: 0,
          paid: 0,
          commission: 0,
        } satisfies PeriodLine);

      line.paid += amount;
      line.commission += managerAmount;
      managers.set(row.manager_id, line);

      const seen = managerSales.get(row.manager_id) ?? new Set<string>();
      seen.add(row.sale_id);
      managerSales.set(row.manager_id, seen);
      line.sales = seen.size;
    }
  }

  live.agents = [...agents.values()].sort((first, second) => second.paid - first.paid);
  live.managers = [...managers.values()].sort((first, second) => second.paid - first.paid);

  return live;
}

function frozenLines(month: string): LineSql[] {
  return getDb()
    .prepare("SELECT user_id, name, role, branch_id, sales, paid, commission FROM commission_period_lines WHERE month = ?")
    .all(month) as LineSql[];
}

function toLine(row: LineSql): PeriodLine {
  return {
    userId: row.user_id,
    name: row.name,
    role: toRole(row.role),
    branchId: row.branch_id,
    branchName: "",
    sales: Number(row.sales),
    paid: Number(row.paid),
    commission: Number(row.commission),
  };
}

function scoped(actor: CrmUser, line: PeriodLine): boolean {
  if (can(actor.role, "finance.view.all") || can(actor.role, "commission.manage")) return true;
  if (actor.role === "sales_manager") return line.branchId === (actor.branchId ?? "");

  return line.userId === actor.id;
}

export function canSeePeriods(actor: CrmUser): boolean {
  return can(actor.role, "commission.manage") || can(actor.role, "finance.view.all") || can(actor.role, "finance.view.own");
}

// farnoudhosseini */ The months that have a payment or a closing record, newest first.
export function periodMonths(actor: CrmUser, limit = 24): { month: string; status: CommissionPeriodStatus; closedAt: string | null }[] {
  if (!canSeePeriods(actor)) return [];

  const rows = getDb()
    .prepare(
      `SELECT month, status, closed_at FROM commission_periods
        UNION
       SELECT DISTINCT period AS month, 'open' AS status, NULL AS closed_at FROM sale_payments WHERE period <> ''`,
    )
    .all() as { month: string; status: string; closed_at: string | null }[];

  const byMonth = new Map<string, { month: string; status: CommissionPeriodStatus; closedAt: string | null }>();
  for (const row of rows)
    byMonth.set(row.month, {
      month: row.month,
      status: row.status === "closed" ? "closed" : "open",
      closedAt: row.closed_at,
    });

  return [...byMonth.values()].sort((first, second) => second.month.localeCompare(first.month)).slice(0, limit);
}

export function periodSummary(actor: CrmUser, month: string): PeriodSummary | null {
  if (!canSeePeriods(actor)) return null;
  if (!MONTH.test(month)) return null;

  const status = periodStatus(month);
  const record = getDb()
    .prepare(
      "SELECT p.closed_at, COALESCE(u.name, '') AS closed_by FROM commission_periods p LEFT JOIN users u ON u.id = p.closed_by WHERE p.month = ?",
    )
    .get(month) as { closed_at: string | null; closed_by: string } | undefined;

  const base: PeriodSummary = {
    month,
    status,
    closedAt: record?.closed_at ?? null,
    closedBy: record?.closed_by ?? "",
    payments: 0,
    paid: 0,
    agentCommission: 0,
    managerCommission: 0,
    agents: [],
    managers: [],
  };

  if (status === "closed") {
    const lines = frozenLines(month).map(toLine);
    const agents = lines.filter((line) => line.role !== "sales_manager" && scoped(actor, line));
    const managers = lines.filter((line) => line.role === "sales_manager" && scoped(actor, line));

    base.payments = lines.length;
    base.paid = agents.reduce((sum, line) => sum + line.paid, 0);
    base.agentCommission = agents.reduce((sum, line) => sum + line.commission, 0);
    base.managerCommission = managers.reduce((sum, line) => sum + line.commission, 0);
    base.agents = agents;
    base.managers = managers;

    return base;
  }

  const live = liveSummary(month);
  base.payments = live.payments;
  base.paid = live.paid;
  base.agentCommission = live.agentCommission;
  base.managerCommission = live.managerCommission;
  base.agents = live.agents.filter((line) => scoped(actor, line));
  base.managers = live.managers.filter((line) => scoped(actor, line));

  return base;
}

// farnoudhosseini */ One point of the monthly trend. Oldest month first, so a chart reads from left to right.
export type PeriodTrendPoint = {
  month: string;
  status: CommissionPeriodStatus;
  paid: number;
  commission: number;
};

export function previousMonth(month: string): string {
  const [year, index] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year ?? 2000, (index ?? 1) - 1, 1));
  date.setUTCMonth(date.getUTCMonth() - 1);

  return date.toISOString().slice(0, 7);
}

// farnoudhosseini */ The trend reads each month through periodSummary, so it follows the same scope and the same
// frozen numbers as the period board.
export function periodTrend(actor: CrmUser, limit = 12): PeriodTrendPoint[] {
  return periodMonths(actor, limit)
    .map((row) => {
      const summary = periodSummary(actor, row.month);
      if (!summary) return null;

      return {
        month: summary.month,
        status: summary.status,
        paid: summary.paid,
        commission: summary.agentCommission + summary.managerCommission,
      } satisfies PeriodTrendPoint;
    })
    .filter((point): point is PeriodTrendPoint => point !== null)
    .reverse();
}

// farnoudhosseini */ The chosen month next to the month before it, so a manager sees the change at a glance.
export function comparePeriods(actor: CrmUser, month: string): { current: PeriodTrendPoint | null; previous: PeriodTrendPoint | null } {
  if (!canSeePeriods(actor)) return { current: null, previous: null };
  if (!MONTH.test(month)) return { current: null, previous: null };

  const current = periodSummary(actor, month);
  const previous = periodSummary(actor, previousMonth(month));

  return {
    current: current ? { month: current.month, status: current.status, paid: current.paid, commission: current.agentCommission + current.managerCommission } : null,
    previous: previous
      ? { month: previous.month, status: previous.status, paid: previous.paid, commission: previous.agentCommission + previous.managerCommission }
      : null,
  };
}

// farnoudhosseini */ Closing writes one row per person and the closing time. The service refuses a second close and
// a month without a payment, so a closed payroll always means something.
export function closePeriod(month: string, actor: CrmUser): ActionResult<{ month: string; lines: number }> {
  if (!can(actor.role, "commission.manage")) return { ok: false, error: "بستن دوره را فقط مدیر کل دارد." };

  const target = month.trim();
  if (!MONTH.test(target)) return { ok: false, error: "ماه دوره معتبر نیست." };
  if (isClosed(target)) return { ok: false, error: "این دوره قبلاً بسته شده است." };

  const live = liveSummary(target);
  if (live.payments === 0) return { ok: false, error: "در این دوره پرداختی ثبت نشده است." };

  try {
    return withTransaction((tx) => {
      const timestamp = new Date().toISOString();

      tx.prepare("INSERT INTO commission_periods (month, status, closed_at, closed_by, note) VALUES (?, 'closed', ?, ?, '')").run(
        target,
        timestamp,
        actor.id,
      );

      const insert = tx.prepare(
        `INSERT INTO commission_period_lines (id, month, user_id, name, role, branch_id, sales, paid, commission, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      );

      for (const line of [...live.agents, ...live.managers])
        insert.run(
          newId("pline"),
          target,
          line.userId,
          line.name,
          line.role,
          line.branchId,
          line.sales,
          line.paid,
          line.commission,
          timestamp,
        );

      recordAudit(tx, {
        entity: "commission_period",
        entityId: target,
        action: "close",
        actorId: actor.id,
        after: {
          month: target,
          paid: live.paid,
          agentCommission: live.agentCommission,
          managerCommission: live.managerCommission,
          people: live.agents.length + live.managers.length,
        },
      });

      return { ok: true as const, data: { month: target, lines: live.agents.length + live.managers.length } };
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "بستن دوره انجام نشد." };
  }
}
