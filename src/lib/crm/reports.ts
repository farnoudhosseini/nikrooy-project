// farnoudhosseini */ Reports of Sayareh: the conversion rate, two independent indices per agent, and one table
// builder per export file. The rows come from the same services the screens use, so the file and the screen agree.
import { getDb } from "./db";
import { can } from "./permissions";
import { canSeeLeads, listLeads } from "./leads";
import { canSeeFinance, listSales } from "./finance";
import { listFollowups } from "./sales-ops";
import { priorityLabels } from "./sales-labels";
import { isLeadStage, leadStageLabels, protectedStage } from "./lead-stages";
import { formatJalaliDate } from "@/lib/maz/format";
import type { SheetTable } from "@/lib/maz/xlsx";
import type { AgentIndex, CrmUser, ReportKind } from "./types";

type IndexSql = {
  id: string;
  name: string;
  role: string;
  leads: number;
  registered: number;
  contacted: number;
  hours: number | null;
};

// farnoudhosseini */ The agent indices follow the same scope as the reports: all branches for an admin, the branch
// for a manager, and his own row for an agent.
export function canSeeAgentIndices(actor: CrmUser): boolean {
  return can(actor.role, "report.view.all") || can(actor.role, "report.view.branch") || can(actor.role, "report.view.own");
}

export function agentIndices(actor: CrmUser): AgentIndex[] {
  if (!canSeeAgentIndices(actor)) return [];

  const filters = ["u.active = 1", "u.role IN ('sales_agent', 'sales_manager')"];
  const params: string[] = [];

  if (!can(actor.role, "report.view.all")) {
    if (can(actor.role, "report.view.branch")) {
      filters.push("u.branch_id = ?");
      params.push(actor.branchId ?? "");
    } else {
      filters.push("u.id = ?");
      params.push(actor.id);
    }
  }

  const rows = getDb()
    .prepare(
      `SELECT u.id, u.name, u.role, COUNT(l.id) AS leads,
              COALESCE(SUM(CASE WHEN l.stage = ? THEN 1 ELSE 0 END), 0) AS registered,
              COALESCE(SUM(CASE WHEN c.first_at IS NOT NULL THEN 1 ELSE 0 END), 0) AS contacted,
              AVG(CASE WHEN c.first_at IS NOT NULL THEN (julianday(c.first_at) - julianday(l.created_at)) * 24 END) AS hours
         FROM users u
         LEFT JOIN leads l ON l.owner_id = u.id AND l.archived = 0
         LEFT JOIN (SELECT lead_id, MIN(at) AS first_at FROM lead_contacts GROUP BY lead_id) c ON c.lead_id = l.id
        WHERE ${filters.join(" AND ")}
     GROUP BY u.id
     ORDER BY leads DESC, u.name`,
    )
    .all(protectedStage, ...params) as IndexSql[];

  return rows.map((row) => {
    const leads = Number(row.leads);
    const registered = Number(row.registered);

    return {
      userId: row.id,
      name: row.name,
      role: row.role === "sales_manager" ? "sales_manager" : "sales_agent",
      leads,
      registered,
      conversion: leads > 0 ? Math.round((registered / leads) * 1000) / 10 : 0,
      contacted: Number(row.contacted),
      firstContactHours: row.hours === null ? null : Math.round(Number(row.hours) * 10) / 10,
    };
  });
}

export function leadConversion(actor: CrmUser): { total: number; registered: number; conversion: number } {
  const rows = listLeads(actor);
  const registered = rows.filter((lead) => lead.stage === protectedStage).length;

  return {
    total: rows.length,
    registered,
    conversion: rows.length > 0 ? Math.round((registered / rows.length) * 1000) / 10 : 0,
  };
}

export function reportKindAllowed(actor: CrmUser, kind: ReportKind): boolean {
  if (kind === "leads") return canSeeLeads(actor);
  if (kind === "sales") return canSeeFinance(actor);
  if (kind === "followups") return can(actor.role, "followup.view.all") || can(actor.role, "followup.view.own");

  return canSeeAgentIndices(actor);
}

// farnoudhosseini */ One builder for the file, so the columns of the export are defined in a single place.
export function exportTable(actor: CrmUser, kind: ReportKind): SheetTable | null {
  if (kind === "leads") {
    const rows = listLeads(actor);
    if (rows.length === 0) return null;

    return {
      headers: ["کد", "نام", "همراه", "پایه", "شهر", "وضعیت", "کارشناس", "شعبه", "تاریخ ایجاد", "آخرین تغییر"],
      rows: rows.map((lead) => [
        lead.code,
        lead.fullName,
        lead.phone,
        lead.grade,
        lead.city,
        isLeadStage(lead.stage) ? leadStageLabels[lead.stage] : lead.stage,
        lead.ownerName || "بدون کارشناس",
        lead.branchName,
        formatJalaliDate(lead.createdAt),
        formatJalaliDate(lead.updatedAt),
      ]),
    };
  }

  if (kind === "agents") {
    const rows = agentIndices(actor);
    if (rows.length === 0) return null;

    return {
      headers: ["کارشناس", "نقش", "سرنخ", "ثبت‌نام‌شده", "نرخ تبدیل (٪)", "سرنخ با تماس", "میانگین ساعت تا اولین تماس"],
      rows: rows.map((row) => [
        row.name,
        row.role === "sales_manager" ? "مدیر فروش" : "کارشناس فروش",
        String(row.leads),
        String(row.registered),
        String(row.conversion),
        String(row.contacted),
        row.firstContactHours === null ? "—" : String(row.firstContactHours),
      ]),
    };
  }

  // farnoudhosseini */ The follow-up file holds open and closed ones, cut by the same scope as the screen.
  if (kind === "followups") {
    const rows = listFollowups(actor, { onlyOpen: false, limit: 5000 });
    if (rows.length === 0) return null;

    return {
      headers: ["کد سرنخ", "نام", "موضوع", "کارشناس", "اولویت", "زمان", "وضعیت", "نتیجه"],
      rows: rows.map((row) => [
        row.leadCode,
        row.leadName,
        row.note,
        row.ownerName || "بدون کارشناس",
        priorityLabels[row.priority],
        row.dueAt ? formatJalaliDate(row.dueAt) : "بدون زمان",
        row.status === "done" ? "بسته" : "باز",
        row.result,
      ]),
    };
  }

  const sales = listSales(actor);
  if (sales.length === 0) return null;

  return {
    headers: ["کد", "سرنخ", "کارشناس", "شعبه", "مبلغ قرارداد", "وصولی", "بدهی", "پورسانت کارشناس", "پورسانت مدیر", "تاریخ فروش", "وضعیت"],
    rows: sales.map((sale) => [
      sale.code,
      `${sale.leadCode} — ${sale.leadName}`,
      sale.agentName || "بدون کارشناس",
      sale.branchName,
      String(sale.totalAmount),
      String(sale.paid),
      String(sale.debt),
      String(sale.commission?.agentAmount ?? 0),
      String(sale.commission?.managerAmount ?? 0),
      formatJalaliDate(sale.soldAt),
      sale.status === "canceled" ? "لغو‌شده" : "باز",
    ]),
  };
}
