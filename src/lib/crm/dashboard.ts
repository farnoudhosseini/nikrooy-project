// farnoudhosseini */ Home numbers of each role. Only what that role may see, taken from the same services the
// screens use, so the dashboard never shows a number that a page would refuse.
import { getDb } from "./db";
import { listAudit } from "./audit";
import { can } from "./permissions";
import { listBranches, listUsers } from "./directory";
import { canSeeLeads, listLeads } from "./leads";
import { leadStages } from "./lead-stages";
import { listFollowups } from "./sales-ops";
import { financeReport } from "./finance";
import { agentIndices, canSeeAgentIndices, leadConversion } from "./reports";
import type { CrmUser, RoleDashboard } from "./types";

export function roleDashboard(actor: CrmUser): RoleDashboard {
  let leads: RoleDashboard["leads"] = null;
  if (canSeeLeads(actor)) {
    const rows = listLeads(actor);
    const { registered, conversion } = leadConversion(actor);

    leads = {
      total: rows.length,
      registered,
      conversion,
      byStage: leadStages.map((stage) => ({ stage, count: rows.filter((lead) => lead.stage === stage).length })),
    };
  }

  let followups: RoleDashboard["followups"] = null;
  if (can(actor.role, "followup.view.all") || can(actor.role, "followup.view.own")) {
    const open = listFollowups(actor, { onlyOpen: true });
    const now = Date.now();

    followups = {
      open: open.length,
      overdue: open.filter((item) => item.dueAt && Date.parse(item.dueAt) < now).length,
    };
  }

  let registrations: RoleDashboard["registrations"] = null;
  if (can(actor.role, "registration.view")) {
    const row = getDb()
      .prepare(
        `SELECT SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
                SUM(CASE WHEN status = 'ambiguous' THEN 1 ELSE 0 END) AS ambiguous
           FROM registrations`,
      )
      .get() as { pending: number | null; ambiguous: number | null };

    registrations = { pending: Number(row.pending ?? 0), ambiguous: Number(row.ambiguous ?? 0) };
  }

  let branches: RoleDashboard["branches"] = null;
  if (can(actor.role, "branch.view")) {
    const rows = listBranches(actor);
    branches = { total: rows.length, active: rows.filter((branch) => branch.active).length };
  }

  let users: RoleDashboard["users"] = null;
  if (can(actor.role, "user.view")) {
    const rows = listUsers(actor);
    users = { total: rows.length, active: rows.filter((user) => user.active).length };
  }

  return {
    leads,
    followups,
    registrations,
    finance: financeReport(actor),
    agents: canSeeAgentIndices(actor) ? agentIndices(actor) : null,
    branches,
    users,
    lastAudit: can(actor.role, "audit.view") ? (listAudit({ limit: 1 })[0] ?? null) : null,
  };
}
