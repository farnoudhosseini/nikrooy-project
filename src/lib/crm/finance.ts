// farnoudhosseini */ Sales of Sayareh: a registered lead becomes a sale with one amount, the money comes in
// stages, a wrong receipt is corrected instead of deleted, and the report shows the debt and the commission of
// each person. Only a sale in its scope reaches the screens of a person.
import type { DatabaseSync } from "node:sqlite";
import { getDb, newId, withTransaction } from "./db";
import { recordAudit } from "./audit";
import { can } from "./permissions";
import { getLead, listLeads } from "./leads";
import { protectedStage } from "./lead-stages";
import { commissionFor } from "./commission";
import { isClosed, monthOf, openPeriodFor } from "./periods";
import type {
  ActionResult,
  CommissionPerson,
  CrmUser,
  FinanceReport,
  PaymentMethod,
  Sale,
  SalePayment,
  SaleStatus,
} from "./types";

type SaleSql = {
  id: string;
  code: string;
  lead_id: string;
  agent_id: string | null;
  branch_id: string | null;
  total_amount: number;
  sold_at: string;
  status: string;
  note: string;
  created_at: string;
  lead_code: string | null;
  lead_name: string | null;
  agent_name: string | null;
  branch_name: string | null;
  manager_id: string | null;
  manager_name: string | null;
  paid: number;
};

type PaymentSql = {
  id: string;
  amount: number;
  method: string;
  paid_at: string;
  receipt_no: string;
  note: string;
  status: string;
  replaces_id: string | null;
  created_at: string;
  actor_name: string | null;
};

const methods: PaymentMethod[] = ["cash", "card", "transfer", "cheque"];

const SELECT_SALE = `
  SELECT s.id, s.code, s.lead_id, s.agent_id, s.branch_id, s.total_amount, s.sold_at, s.status, s.note, s.created_at,
         l.code AS lead_code, l.full_name AS lead_name,
         u.name AS agent_name, b.name AS branch_name, b.manager_id, m.name AS manager_name,
         COALESCE((SELECT SUM(p.amount) FROM sale_payments p WHERE p.sale_id = s.id AND p.status = 'valid'), 0) AS paid
    FROM sales s
    LEFT JOIN leads l ON l.id = s.lead_id
    LEFT JOIN users u ON u.id = s.agent_id
    LEFT JOIN branches b ON b.id = s.branch_id
    LEFT JOIN users m ON m.id = b.manager_id
`;

function isMethod(value: string): value is PaymentMethod {
  return (methods as string[]).includes(value);
}

function isStatus(value: string): value is SaleStatus {
  return value === "open" || value === "canceled";
}

function isAmount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 1_000_000_000_000;
}

// farnoudhosseini */ The finance scope: the whole organization for an admin or an accountant, the branch for a
// sales manager, and his own sales for an agent.
function scopeOf(actor: CrmUser): { where: string; params: string[] } | null {
  if (can(actor.role, "finance.view.all")) return { where: "", params: [] };
  if (!can(actor.role, "finance.view.own")) return null;
  if (actor.role === "sales_manager") return { where: "s.branch_id = ?", params: [actor.branchId ?? ""] };

  return { where: "s.agent_id = ?", params: [actor.id] };
}

export function canSeeFinance(actor: CrmUser): boolean {
  return scopeOf(actor) !== null;
}

function mapSale(row: SaleSql, payments: SalePayment[] = []): Sale {
  const paid = Number(row.paid);

  return {
    id: row.id,
    code: row.code,
    leadId: row.lead_id,
    leadCode: row.lead_code ?? "",
    leadName: row.lead_name ?? "",
    agentId: row.agent_id,
    agentName: row.agent_name ?? "",
    branchId: row.branch_id,
    branchName: row.branch_name ?? "",
    managerName: row.manager_name ?? "",
    totalAmount: Number(row.total_amount),
    soldAt: row.sold_at,
    status: isStatus(row.status) ? row.status : "open",
    note: row.note,
    paid,
    debt: Math.max(0, Number(row.total_amount) - paid),
    commission: commissionFor({ soldAt: row.sold_at, paid, agentId: row.agent_id }),
    payments,
    createdAt: row.created_at,
  };
}

function mapPayment(row: PaymentSql): SalePayment {
  return {
    id: row.id,
    amount: Number(row.amount),
    method: isMethod(row.method) ? row.method : "cash",
    paidAt: row.paid_at,
    receiptNo: row.receipt_no,
    note: row.note,
    reversed: row.status === "reversed",
    replacesId: row.replaces_id,
    actorName: row.actor_name ?? "",
    createdAt: row.created_at,
  };
}

function paymentsOf(saleId: string): SalePayment[] {
  const rows = getDb()
    .prepare(
      `SELECT p.id, p.amount, p.method, p.paid_at, p.receipt_no, p.note, p.status, p.replaces_id, p.created_at,
              COALESCE(u.name, '') AS actor_name
         FROM sale_payments p LEFT JOIN users u ON u.id = p.actor_id
        WHERE p.sale_id = ? ORDER BY p.paid_at, p.created_at`,
    )
    .all(saleId) as PaymentSql[];

  return rows.map(mapPayment);
}

export function listSales(actor: CrmUser): Sale[] {
  const scope = scopeOf(actor);
  if (!scope) return [];

  const filters = scope.where ? [scope.where] : [];
  const rows = getDb()
    .prepare(`${SELECT_SALE} ${filters.length ? `WHERE ${filters.join(" AND ")}` : ""} ORDER BY s.sold_at DESC LIMIT 200`)
    .all(...scope.params) as SaleSql[];

  return rows.map((row) => mapSale(row));
}

export function getSale(actor: CrmUser, saleId: string): Sale | null {
  const scope = scopeOf(actor);
  if (!scope) return null;

  const filters = ["s.id = ?", ...(scope.where ? [scope.where] : [])];
  const row = getDb()
    .prepare(`${SELECT_SALE} WHERE ${filters.join(" AND ")}`)
    .get(saleId, ...scope.params) as SaleSql | undefined;

  return row ? mapSale(row, paymentsOf(row.id)) : null;
}

// farnoudhosseini */ Only a lead that already has the protected stage can turn into a sale, and only once.
export function saleCandidates(actor: CrmUser): { id: string; code: string; fullName: string; ownerName: string }[] {
  if (!can(actor.role, "sale.record")) return [];

  const open = new Set(
    (getDb().prepare("SELECT lead_id FROM sales WHERE status = 'open'").all() as { lead_id: string }[]).map((row) => row.lead_id),
  );

  return listLeads(actor, { stage: protectedStage })
    .filter((lead) => !open.has(lead.id))
    .map((lead) => ({ id: lead.id, code: lead.code, fullName: lead.fullName, ownerName: lead.ownerName }));
}

function nextSaleCode(tx: DatabaseSync): string {
  const row = tx.prepare("SELECT value FROM counters WHERE name = 'sale'").get() as { value: number } | undefined;
  const next = Number(row?.value ?? 0) + 1;

  tx.prepare("INSERT INTO counters (name, value) VALUES ('sale', ?) ON CONFLICT(name) DO UPDATE SET value = excluded.value").run(next);

  return `SL-${String(next).padStart(6, "0")}`;
}

export function createSale(
  input: { leadId: string; totalAmount: number; soldAt: string; note: string },
  actor: CrmUser,
): ActionResult<{ id: string; code: string }> {
  if (!can(actor.role, "sale.record")) return { ok: false, error: "ثبت فروش را ندارید." };

  const lead = getLead(actor, input.leadId);
  if (!lead) return { ok: false, error: "این سرنخ پیدا نشد." };
  if (lead.archived) return { ok: false, error: "سرنخ آرشیوشده را اول بازگردانید." };
  if (lead.stage !== protectedStage) return { ok: false, error: "فروش فقط برای سرنخی ثبت می‌شود که «ثبت‌نام کرده» است." };

  if (!isAmount(Number(input.totalAmount))) return { ok: false, error: "مبلغ قرارداد باید عددی درست و بزرگ‌تر از صفر باشد." };

  const soldAt = input.soldAt.trim();
  if (soldAt && Number.isNaN(Date.parse(soldAt))) return { ok: false, error: "تاریخ فروش معتبر نیست." };

  const openSale = getDb().prepare("SELECT code FROM sales WHERE lead_id = ? AND status = 'open'").get(lead.id) as
    | { code: string }
    | undefined;
  if (openSale) return { ok: false, error: `این سرنخ قبلاً فروش باز ${openSale.code} دارد.` };

  try {
    return withTransaction((tx) => {
      const id = newId("sale");
      const code = nextSaleCode(tx);
      const timestamp = new Date().toISOString();

      tx.prepare(
        `INSERT INTO sales (id, code, lead_id, agent_id, branch_id, total_amount, sold_at, status, note, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?, ?)`,
      ).run(
        id,
        code,
        lead.id,
        lead.ownerId,
        lead.branchId,
        Number(input.totalAmount),
        soldAt || timestamp,
        input.note.trim(),
        actor.id,
        timestamp,
        timestamp,
      );

      recordAudit(tx, {
        entity: "sale",
        entityId: id,
        action: "create",
        actorId: actor.id,
        after: { code, leadCode: lead.code, totalAmount: Number(input.totalAmount), agentId: lead.ownerId, soldAt: soldAt || timestamp },
      });

      return { ok: true as const, data: { id, code } };
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ثبت فروش انجام نشد." };
  }
}

function paidOf(tx: DatabaseSync, saleId: string, exceptPaymentId = ""): number {
  const row = tx
    .prepare("SELECT COALESCE(SUM(amount), 0) AS paid FROM sale_payments WHERE sale_id = ? AND status = 'valid' AND id <> ?")
    .get(saleId, exceptPaymentId) as { paid: number } | undefined;

  return Number(row?.paid ?? 0);
}

export function addPayment(
  saleId: string,
  input: { amount: number; method: string; paidAt: string; receiptNo: string; note: string },
  actor: CrmUser,
): ActionResult<{ id: string }> {
  if (!can(actor.role, "payment.record")) return { ok: false, error: "ثبت پرداخت را ندارید." };

  const sale = getSale(actor, saleId);
  if (!sale) return { ok: false, error: "این فروش پیدا نشد." };
  if (sale.status !== "open") return { ok: false, error: "فروش لغوشده پرداخت نمی‌گیرد." };

  const amount = Number(input.amount);
  if (!isAmount(amount)) return { ok: false, error: "مبلغ پرداخت باید عددی درست و بزرگ‌تر از صفر باشد." };
  if (sale.paid + amount > sale.totalAmount) return { ok: false, error: "این مبلغ از بدهی باقی‌مانده بیشتر است." };

  const paidAt = input.paidAt.trim();
  if (paidAt && Number.isNaN(Date.parse(paidAt))) return { ok: false, error: "تاریخ پرداخت معتبر نیست." };

  const method: PaymentMethod = isMethod(input.method) ? input.method : "cash";

  // farnoudhosseini */ The payment goes to the month of its own date; a month already closed sends it to the next
  // open month, and the note says so, so nobody thinks the closed payroll is wrong.
  const paidOn = paidAt || new Date().toISOString();
  const period = openPeriodFor(paidOn);
  const note =
    period === monthOf(paidOn)
      ? input.note.trim()
      : `${input.note.trim()}${input.note.trim() ? " — " : ""}دیرهنگام؛ دورهٔ ${monthOf(paidOn)} بسته بود`;

  try {
    return withTransaction((tx) => {
      const id = newId("pay");
      const timestamp = new Date().toISOString();

      tx.prepare(
        `INSERT INTO sale_payments (id, sale_id, amount, method, paid_at, receipt_no, note, status, replaces_id, actor_id, created_at, period)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'valid', NULL, ?, ?, ?)`,
      ).run(id, saleId, amount, method, paidOn, input.receiptNo.trim(), note, actor.id, timestamp, period);

      tx.prepare("UPDATE sales SET updated_at = ? WHERE id = ?").run(timestamp, saleId);

      recordAudit(tx, {
        entity: "sale",
        entityId: saleId,
        action: "payment",
        actorId: actor.id,
        after: { paymentId: id, amount, method, paidAt: paidAt || timestamp, receiptNo: input.receiptNo.trim() },
      });

      return { ok: true as const, data: { id } };
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ثبت پرداخت انجام نشد." };
  }
}

// farnoudhosseini */ A wrong receipt is not deleted: it stays as reversed, the corrected amount takes its place,
// and the reason is kept with the name of the person who changed it.
export function correctPayment(
  paymentId: string,
  input: { amount: number; reason: string },
  actor: CrmUser,
): ActionResult<{ paymentId: string | null }> {
  if (!can(actor.role, "payment.correct")) return { ok: false, error: "اصلاح پرداخت را ندارید." };

  const row = getDb()
    .prepare("SELECT id, sale_id, amount, method, paid_at, receipt_no, status, period FROM sale_payments WHERE id = ?")
    .get(paymentId) as
    | { id: string; sale_id: string; amount: number; method: string; paid_at: string; receipt_no: string; status: string; period: string }
    | undefined;

  if (!row) return { ok: false, error: "این پرداخت پیدا نشد." };
  if (row.status !== "valid") return { ok: false, error: "این پرداخت قبلاً اصلاح شده است." };

  // farnoudhosseini */ A closed period is a written payroll: its rows stay as they are.
  if (isClosed(row.period))
    return { ok: false, error: `دورهٔ ${row.period} بسته شده است؛ پرداخت آن دوره دیگر اصلاح نمی‌شود.` };

  const sale = getSale(actor, row.sale_id);
  if (!sale) return { ok: false, error: "این فروش در دسترس شما نیست." };
  if (sale.status !== "open") return { ok: false, error: "فروش لغوشده اصلاح پرداخت نمی‌گیرد." };

  const amount = Number(input.amount);
  if (!Number.isInteger(amount) || amount < 0 || amount > 1_000_000_000_000)
    return { ok: false, error: "مبلغ درست باید عددی صحیح و نامنفی باشد." };

  const reason = input.reason.trim();
  if (reason.length < 3) return { ok: false, error: "دلیل اصلاح را بنویسید." };

  try {
    return withTransaction((tx) => {
      const others = paidOf(tx, row.sale_id, row.id);
      if (others + amount > sale.totalAmount) return { ok: false, error: "مبلغ درست از بدهی باقی‌مانده بیشتر است." };

      const timestamp = new Date().toISOString();
      const newPaymentId = amount > 0 ? newId("pay") : null;

      tx.prepare("UPDATE sale_payments SET status = 'reversed' WHERE id = ?").run(row.id);

      if (newPaymentId) {
        tx.prepare(
          `INSERT INTO sale_payments (id, sale_id, amount, method, paid_at, receipt_no, note, status, replaces_id, actor_id, created_at, period)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'valid', ?, ?, ?, ?)`,
        ).run(
          newPaymentId,
          row.sale_id,
          amount,
          isMethod(row.method) ? row.method : "cash",
          row.paid_at,
          row.receipt_no,
          `اصلاح ${Number(row.amount).toLocaleString("en-US")} — ${reason}`,
          row.id,
          actor.id,
          timestamp,
          row.period,
        );
      }

      tx.prepare(
        `INSERT INTO payment_corrections (id, payment_id, sale_id, before_amount, after_amount, reason, actor_id, new_payment_id, at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(newId("fix"), row.id, row.sale_id, Number(row.amount), amount, reason, actor.id, newPaymentId, timestamp);

      tx.prepare("UPDATE sales SET updated_at = ? WHERE id = ?").run(timestamp, row.sale_id);

      recordAudit(tx, {
        entity: "sale",
        entityId: row.sale_id,
        action: "payment_correct",
        actorId: actor.id,
        before: { paymentId: row.id, amount: Number(row.amount) },
        after: { paymentId: newPaymentId, amount, reason },
      });

      return { ok: true as const, data: { paymentId: newPaymentId } };
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "اصلاح پرداخت انجام نشد." };
  }
}

// farnoudhosseini */ A canceled sale stays with its reason; it is not deleted, and its money must be corrected first.
export function cancelSale(saleId: string, reason: string, actor: CrmUser): ActionResult {
  if (!can(actor.role, "sale.cancel")) return { ok: false, error: "لغو فروش را ندارید." };

  const sale = getSale(actor, saleId);
  if (!sale) return { ok: false, error: "این فروش پیدا نشد." };
  if (sale.status === "canceled") return { ok: false, error: "این فروش قبلاً لغو شده است." };
  if (sale.paid > 0) return { ok: false, error: "این فروش پرداخت دارد؛ اول پرداخت‌ها را اصلاح کنید." };

  const note = reason.trim();
  if (note.length < 3) return { ok: false, error: "دلیل لغو را بنویسید." };

  try {
    withTransaction((tx) => {
      const timestamp = new Date().toISOString();
      tx.prepare("UPDATE sales SET status = 'canceled', note = ?, updated_at = ? WHERE id = ?").run(note, timestamp, saleId);

      recordAudit(tx, {
        entity: "sale",
        entityId: saleId,
        action: "cancel",
        actorId: actor.id,
        before: { status: sale.status },
        after: { status: "canceled", reason: note },
      });
    });

    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "لغو فروش انجام نشد." };
  }
}

export function financeReport(actor: CrmUser): FinanceReport | null {
  if (!can(actor.role, "finance.view.all") && !can(actor.role, "finance.view.own")) return null;

  const sales = listSales(actor).filter((sale) => sale.status === "open");
  const report: FinanceReport = {
    sales: sales.length,
    totalAmount: 0,
    paid: 0,
    debt: 0,
    agentCommission: 0,
    managerCommission: 0,
    byMethod: methods.map((method) => ({ method, amount: 0 })),
    agents: [],
    managers: [],
  };

  const agents = new Map<string, CommissionPerson>();
  const managers = new Map<string, CommissionPerson>();
  const managerOfBranch = new Map(
    (getDb().prepare("SELECT id, manager_id FROM branches").all() as { id: string; manager_id: string | null }[]).map((row) => [
      row.id,
      row.manager_id,
    ]),
  );
  const names = new Map(
    (getDb().prepare("SELECT id, name FROM users").all() as { id: string; name: string }[]).map((row) => [row.id, row.name]),
  );

  for (const sale of sales) {
    report.totalAmount += sale.totalAmount;
    report.paid += sale.paid;
    report.debt += sale.debt;
    report.agentCommission += sale.commission?.agentAmount ?? 0;
    report.managerCommission += sale.commission?.managerAmount ?? 0;

    if (sale.agentId) {
      const row = agents.get(sale.agentId) ?? {
        userId: sale.agentId,
        name: sale.agentName,
        role: "sales_agent" as const,
        sales: 0,
        totalAmount: 0,
        paid: 0,
        commission: 0,
      };
      row.sales += 1;
      row.totalAmount += sale.totalAmount;
      row.paid += sale.paid;
      row.commission += sale.commission?.agentAmount ?? 0;
      agents.set(sale.agentId, row);
    }

    const managerId = sale.branchId ? (managerOfBranch.get(sale.branchId) ?? null) : null;
    if (managerId) {
      const row = managers.get(managerId) ?? {
        userId: managerId,
        name: names.get(managerId) ?? "",
        role: "sales_manager" as const,
        sales: 0,
        totalAmount: 0,
        paid: 0,
        commission: 0,
      };
      row.sales += 1;
      row.totalAmount += sale.totalAmount;
      row.paid += sale.paid;
      row.commission += sale.commission?.managerAmount ?? 0;
      managers.set(managerId, row);
    }
  }

  const scope = scopeOf(actor);
  const scopeWhere = scope?.where ? `AND ${scope.where}` : "";
  const totals = new Map(
    (
      getDb()
        .prepare(
          `SELECT p.method AS method, SUM(p.amount) AS amount
             FROM sale_payments p JOIN sales s ON s.id = p.sale_id
            WHERE p.status = 'valid' AND s.status = 'open' ${scopeWhere}
         GROUP BY p.method`,
        )
        .all(...(scope?.params ?? [])) as { method: string; amount: number }[]
    ).map((row) => [row.method, Number(row.amount)]),
  );

  report.byMethod = methods.map((method) => ({ method, amount: totals.get(method) ?? 0 }));

  report.agents = [...agents.values()].sort((first, second) => second.paid - first.paid);
  report.managers = [...managers.values()].sort((first, second) => second.paid - first.paid);

  return report;
}
