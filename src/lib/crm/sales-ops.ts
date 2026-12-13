// farnoudhosseini */ Sales operations of Sayareh: contact results, follow-ups that may have no time and no result,
// group assignment that keeps the load of the agents even, and a branch transfer that keeps both the history and
// the ownership of the old branch.
import type { DatabaseSync } from "node:sqlite";
import { getDb, newId, withTransaction } from "./db";
import { recordAudit } from "./audit";
import { can } from "./permissions";
import { getLead, leadOwners, listLeads } from "./leads";
import { isLeadStage, protectedStage } from "./lead-stages";
import { listBranches } from "./directory";
import type {
  ActionResult,
  AssignmentOutcome,
  ContactChannel,
  CrmUser,
  Followup,
  FollowupPriority,
  Lead,
  LeadContact,
} from "./types";

const channels: ContactChannel[] = ["call", "whatsapp", "sms", "visit"];
const priorities: FollowupPriority[] = ["low", "normal", "high"];

// farnoudhosseini */ An agent works on his own leads; a manager on the leads of his branch; an admin on all.
function mayWorkOn(actor: CrmUser, lead: Lead): boolean {
  return can(actor.role, "lead.view.all") || can(actor.role, "lead.view.branch") || lead.ownerId === actor.id;
}

function notifyUser(tx: DatabaseSync, userId: string, kind: string, title: string, body: string, entityId: string) {
  tx.prepare(
    "INSERT INTO notifications (id, user_id, kind, title, body, entity, entity_id, read_at, created_at) VALUES (?, ?, ?, ?, ?, 'lead', ?, NULL, ?)",
  ).run(newId("notif"), userId, kind, title, body, entityId, new Date().toISOString());
}

function isChannel(value: string): value is ContactChannel {
  return (channels as string[]).includes(value);
}

function isPriority(value: string): value is FollowupPriority {
  return (priorities as string[]).includes(value);
}

/* -------------------------------- contacts -------------------------------- */

export function logContact(
  leadId: string,
  input: { channel: string; result: string; note: string; stage?: string },
  actor: CrmUser,
): ActionResult {
  if (!can(actor.role, "contact.log")) return { ok: false, error: "ثبت تماس را ندارید." };

  const lead = getLead(actor, leadId);
  if (!lead) return { ok: false, error: "این سرنخ پیدا نشد." };
  if (lead.archived) return { ok: false, error: "سرنخ آرشیوشده را اول بازگردانید." };
  if (!mayWorkOn(actor, lead)) return { ok: false, error: "این سرنخ در دسترس شما نیست." };

  const channel = isChannel(input.channel) ? input.channel : "call";
  const result = input.result.trim();
  if (result.length < 2) return { ok: false, error: "نتیجهٔ تماس را بنویسید." };

  const wanted = input.stage && isLeadStage(input.stage) ? input.stage : null;
  if (wanted && lead.stage !== protectedStage && wanted !== protectedStage && wanted !== lead.stage && !can(actor.role, "lead.edit.base") && lead.ownerId !== actor.id) {
    return { ok: false, error: "تغییر وضعیت این سرنخ را ندارید." };
  }

  const nextStage = wanted && lead.stage !== protectedStage && wanted !== protectedStage && wanted !== lead.stage ? wanted : null;

  try {
    withTransaction((tx) => {
      const timestamp = new Date().toISOString();
      tx.prepare("INSERT INTO lead_contacts (id, lead_id, channel, result, note, actor_id, at) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
        newId("contact"),
        leadId,
        channel,
        result,
        input.note.trim(),
        actor.id,
        timestamp,
      );

      tx.prepare("UPDATE leads SET updated_at = ? WHERE id = ?").run(timestamp, leadId);
      recordAudit(tx, {
        entity: "lead",
        entityId: leadId,
        action: "contact",
        actorId: actor.id,
        after: { channel, result, note: input.note.trim() },
      });

      if (nextStage) {
        tx.prepare("UPDATE leads SET stage = ? WHERE id = ?").run(nextStage, leadId);
        recordAudit(tx, { entity: "lead", entityId: leadId, action: "stage", actorId: actor.id, before: { stage: lead.stage }, after: { stage: nextStage } });
      }
    });

    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ثبت تماس انجام نشد." };
  }
}

export function listContacts(leadId: string, actor: CrmUser): LeadContact[] {
  const lead = getLead(actor, leadId);
  if (!lead) return [];

  const rows = getDb()
    .prepare(
      `SELECT c.id, c.channel, c.result, c.note, c.at, COALESCE(u.name, '') AS actor_name
         FROM lead_contacts c LEFT JOIN users u ON u.id = c.actor_id
        WHERE c.lead_id = ? ORDER BY c.at DESC LIMIT 50`,
    )
    .all(leadId) as { id: string; channel: string; result: string; note: string; at: string; actor_name: string }[];

  return rows.map((row) => ({
    id: row.id,
    channel: isChannel(row.channel) ? row.channel : "call",
    result: row.result,
    note: row.note,
    actorName: row.actor_name,
    at: row.at,
  }));
}

/* -------------------------------- followups ------------------------------- */

export function createFollowup(
  leadId: string,
  input: { priority: string; dueAt: string; note: string },
  actor: CrmUser,
): ActionResult<{ id: string }> {
  if (!can(actor.role, "followup.create")) return { ok: false, error: "ساخت پیگیری را ندارید." };

  const lead = getLead(actor, leadId);
  if (!lead) return { ok: false, error: "این سرنخ پیدا نشد." };
  if (lead.archived) return { ok: false, error: "سرنخ آرشیوشده را اول بازگردانید." };
  if (!mayWorkOn(actor, lead)) return { ok: false, error: "این سرنخ در دسترس شما نیست." };

  const dueAt = input.dueAt.trim();
  if (dueAt && Number.isNaN(Date.parse(dueAt))) return { ok: false, error: "زمان پیگیری معتبر نیست." };

  const priority = isPriority(input.priority) ? input.priority : "normal";
  const owner = lead.ownerId ?? actor.id;

  try {
    return withTransaction((tx) => {
      const id = newId("follow");
      tx.prepare(
        "INSERT INTO followups (id, lead_id, owner_id, due_at, priority, status, note, result, created_by, created_at, closed_at) VALUES (?, ?, ?, ?, ?, 'open', ?, '', ?, ?, NULL)",
      ).run(id, leadId, owner, dueAt || null, priority, input.note.trim(), actor.id, new Date().toISOString());

      recordAudit(tx, {
        entity: "lead",
        entityId: leadId,
        action: "followup",
        actorId: actor.id,
        after: { priority, dueAt: dueAt || null, note: input.note.trim(), ownerId: owner },
      });

      if (owner !== actor.id) {
        notifyUser(tx, owner, "followup_new", `پیگیری برای ${lead.code}`, `${lead.fullName}: ${input.note.trim() || "بدون توضیح"}`, leadId);
      }

      return { ok: true as const, data: { id } };
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ثبت پیگیری انجام نشد." };
  }
}

// farnoudhosseini */ Closing a follow-up: the result is free and may stay empty.
export function closeFollowup(followupId: string, result: string, actor: CrmUser): ActionResult {
  const row = getDb()
    .prepare("SELECT id, lead_id, owner_id, status FROM followups WHERE id = ?")
    .get(followupId) as { id: string; lead_id: string; owner_id: string | null; status: string } | undefined;

  if (!row) return { ok: false, error: "این پیگیری پیدا نشد." };
  if (row.status !== "open") return { ok: false, error: "این پیگیری قبلاً بسته شده است." };
  if (row.owner_id !== actor.id && !can(actor.role, "followup.view.all")) return { ok: false, error: "بستن این پیگیری را ندارید." };

  const lead = getLead(actor, row.lead_id);
  if (!lead) return { ok: false, error: "این سرنخ پیدا نشد." };

  try {
    withTransaction((tx) => {
      tx.prepare("UPDATE followups SET status = 'done', result = ?, closed_at = ? WHERE id = ?").run(
        result.trim(),
        new Date().toISOString(),
        followupId,
      );
      recordAudit(tx, {
        entity: "lead",
        entityId: row.lead_id,
        action: "followup_done",
        actorId: actor.id,
        after: { result: result.trim() },
      });
    });

    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "بستن پیگیری انجام نشد." };
  }
}

export function listFollowups(actor: CrmUser, options: { leadId?: string; onlyOpen?: boolean; limit?: number } = {}): Followup[] {
  const filters: string[] = [];
  const params: string[] = [];

  if (options.leadId) {
    const lead = getLead(actor, options.leadId);
    if (!lead) return [];
    filters.push("f.lead_id = ?");
    params.push(options.leadId);
  } else if (can(actor.role, "followup.view.all")) {
    // No filter: a manager sees the whole branch through the lead scope below.
    if (!can(actor.role, "lead.view.all")) {
      filters.push("l.branch_id = ?");
      params.push(actor.branchId ?? "");
    }
  } else if (can(actor.role, "followup.view.own")) {
    filters.push("f.owner_id = ?");
    params.push(actor.id);
  } else return [];

  if (options.onlyOpen) filters.push("f.status = 'open'");

  const rows = getDb()
    .prepare(
      `SELECT f.id, f.lead_id, f.owner_id, f.priority, f.status, f.due_at, f.note, f.result, f.created_at,
              l.code AS lead_code, l.full_name AS lead_name, COALESCE(u.name, '') AS owner_name
         FROM followups f
         JOIN leads l ON l.id = f.lead_id
         LEFT JOIN users u ON u.id = f.owner_id
        ${filters.length ? `WHERE ${filters.join(" AND ")}` : ""}
     ORDER BY f.status, CASE f.priority WHEN 'high' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END, f.created_at DESC
        LIMIT ${Math.max(1, Math.trunc(options.limit ?? 100))}`,
    )
    .all(...params) as {
    id: string;
    lead_id: string;
    owner_id: string | null;
    priority: string;
    status: string;
    due_at: string | null;
    note: string;
    result: string;
    created_at: string;
    lead_code: string;
    lead_name: string;
    owner_name: string;
  }[];

  return rows.map((row) => ({
    id: row.id,
    leadId: row.lead_id,
    leadCode: row.lead_code,
    leadName: row.lead_name,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    priority: isPriority(row.priority) ? row.priority : "normal",
    status: row.status === "done" ? "done" : "open",
    dueAt: row.due_at,
    note: row.note,
    result: row.result,
    createdAt: row.created_at,
  }));
}

/* ------------------------------- assignment ------------------------------- */

// farnoudhosseini */ Group assignment keeps the work even: each lead goes to the agent of its own branch with the
// fewest open leads, so no two agents differ by more than one lead.
export function assignLeadsEvenly(leadIds: string[], actor: CrmUser): ActionResult<AssignmentOutcome> {
  if (!can(actor.role, "lead.assign")) return { ok: false, error: "ارجاع سرنخ را ندارید." };
  if (leadIds.length === 0) return { ok: false, error: "هیچ سرنخی انتخاب نشده است." };

  const agents = leadOwners(actor);
  const load = new Map<string, number>();

  for (const lead of listLeads(actor)) {
    if (lead.ownerId) load.set(lead.ownerId, (load.get(lead.ownerId) ?? 0) + 1);
  }

  const added = new Map<string, number>();
  let skipped = 0;

  try {
    withTransaction((tx) => {
      for (const leadId of leadIds) {
        const lead = getLead(actor, leadId);
        if (!lead || lead.archived) {
          skipped += 1;
          continue;
        }

        const pool = agents.filter((agent) => agent.branchId === lead.branchId);
        if (pool.length === 0) {
          skipped += 1;
          continue;
        }

        const target = pool
          .map((agent) => ({ agent, count: load.get(agent.id) ?? 0 }))
          .sort((first, second) => first.count - second.count || first.agent.name.localeCompare(second.agent.name))[0];

        if (!target) {
          skipped += 1;
          continue;
        }

        if (target.agent.id === lead.ownerId) {
          skipped += 1;
          continue;
        }

        const timestamp = new Date().toISOString();
        tx.prepare("UPDATE leads SET owner_id = ?, updated_at = ? WHERE id = ?").run(target.agent.id, timestamp, leadId);
        recordAudit(tx, {
          entity: "lead",
          entityId: leadId,
          action: "assign",
          actorId: actor.id,
          before: { ownerId: lead.ownerId },
          after: { ownerId: target.agent.id, even: true },
        });

        if (target.agent.id !== actor.id) {
          notifyUser(tx, target.agent.id, "lead_assigned", `سرنخ ${lead.code} به شما ارجاع شد`, `${lead.fullName} — ${lead.phone}`, leadId);
        }

        load.set(target.agent.id, target.count + 1);
        added.set(target.agent.id, (added.get(target.agent.id) ?? 0) + 1);
      }
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ارجاع گروهی انجام نشد." };
  }

  return {
    ok: true,
    data: {
      assigned: [...added.values()].reduce((sum, count) => sum + count, 0),
      skipped,
      perAgent: [...added.entries()]
        .map(([id, count]) => ({ name: agents.find((agent) => agent.id === id)?.name ?? "", count }))
        .sort((first, second) => second.count - first.count),
    },
  };
}

/* ---------------------------- branch transfer ----------------------------- */

export function transferLeadBranch(leadId: string, toBranchId: string, reason: string, actor: CrmUser): ActionResult {
  if (!can(actor.role, "lead.transfer_branch")) return { ok: false, error: "انتقال سرنخ بین شعب را ندارید." };

  const lead = getLead(actor, leadId);
  if (!lead) return { ok: false, error: "این سرنخ پیدا نشد." };
  if (lead.archived) return { ok: false, error: "سرنخ آرشیوشده را اول بازگردانید." };
  if (lead.branchId === toBranchId) return { ok: false, error: "سرنخ همین حالا در این شعبه است." };

  const branch = listBranches(actor).find((item) => item.id === toBranchId);
  if (!branch) return { ok: false, error: "شعبهٔ انتخاب‌شده پیدا نشد." };
  if (!branch.active) return { ok: false, error: "شعبهٔ انتخاب‌شده غیرفعال است." };

  const ownerRow = lead.ownerId
    ? (getDb().prepare("SELECT branch_id FROM users WHERE id = ?").get(lead.ownerId) as { branch_id: string | null } | undefined)
    : undefined;
  const keepOwner = ownerRow?.branch_id === toBranchId;

  try {
    withTransaction((tx) => {
      const timestamp = new Date().toISOString();

      tx.prepare("UPDATE leads SET branch_id = ?, owner_id = ?, updated_at = ? WHERE id = ?").run(
        toBranchId,
        keepOwner ? lead.ownerId : null,
        timestamp,
        leadId,
      );

      tx.prepare(
        "INSERT INTO lead_branch_history (id, lead_id, from_branch_id, to_branch_id, actor_id, reason, at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      ).run(newId("transfer"), leadId, lead.branchId, toBranchId, actor.id, reason.trim(), timestamp);

      recordAudit(tx, {
        entity: "lead",
        entityId: leadId,
        action: "transfer_branch",
        actorId: actor.id,
        before: { branchId: lead.branchId, ownerId: lead.ownerId },
        after: { branchId: toBranchId, ownerId: keepOwner ? lead.ownerId : null, reason: reason.trim() },
      });

      const managers = tx
        .prepare("SELECT id FROM users WHERE active = 1 AND role = 'sales_manager' AND branch_id = ?")
        .all(toBranchId) as { id: string }[];

      for (const manager of managers) {
        notifyUser(tx, manager.id, "lead_transfer", `سرنخ ${lead.code} به شعبهٔ شما منتقل شد`, `${lead.fullName} — ${reason.trim() || "بدون توضیح"}`, leadId);
      }
    });

    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "انتقال سرنخ انجام نشد." };
  }
}
