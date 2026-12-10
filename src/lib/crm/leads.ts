// farnoudhosseini */ Leads of Sayareh: code, duplicate check, allowed edits, stage changes, assignment, notes and
// archive. Every rule is checked here again; the screen is only a view of these functions.
import type { DatabaseSync } from "node:sqlite";
import { getDb, newId, withTransaction } from "./db";
import { recordAudit } from "./audit";
import { can } from "./permissions";
import { isLeadStage, leadStages, protectedStage, type LeadStage } from "./lead-stages";
import { normalizePhone, normalizeText, storedPhone } from "@/lib/maz/normalize";
import type { ActionResult, CrmUser, Lead, LeadFilter, LeadInput, LeadNote, LeadSummary, MergeCandidate } from "./types";

type LeadSql = {
  id: string;
  code: string;
  full_name: string;
  phone: string;
  phone_norm: string;
  grade: string;
  city: string;
  source: string;
  intent: string;
  stage: string;
  branch_id: string | null;
  branch_name: string | null;
  owner_id: string | null;
  owner_name: string | null;
  guardian_name: string;
  guardian_phone: string;
  note: string;
  archived: number;
  merged_into: string | null;
  created_at: string;
  updated_at: string;
};

const SELECT_LEAD = `
  SELECT l.id, l.code, l.full_name, l.phone, l.phone_norm, l.grade, l.city, l.source, l.intent, l.stage,
         l.branch_id, b.name AS branch_name, l.owner_id, u.name AS owner_name, l.guardian_name, l.guardian_phone,
         l.note, l.archived, l.merged_into, l.created_at, l.updated_at
    FROM leads l
    LEFT JOIN branches b ON b.id = l.branch_id
    LEFT JOIN users u ON u.id = l.owner_id
`;

function mapLead(row: LeadSql): Lead {
  return {
    id: row.id,
    code: row.code,
    fullName: row.full_name,
    phone: row.phone,
    grade: row.grade,
    city: row.city,
    source: row.source,
    intent: row.intent,
    stage: isLeadStage(row.stage) ? row.stage : "new",
    branchId: row.branch_id,
    branchName: row.branch_name ?? "",
    ownerId: row.owner_id,
    ownerName: row.owner_name ?? "",
    guardianName: row.guardian_name,
    guardianPhone: row.guardian_phone,
    note: row.note,
    archived: row.archived === 1,
    mergedInto: row.merged_into,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// farnoudhosseini */ Which rows this person may see: the whole organization, his branch, or only his own leads.
function scopeOf(actor: CrmUser): { where: string; params: string[] } {
  if (can(actor.role, "lead.view.all")) return { where: "", params: [] };
  if (can(actor.role, "lead.view.branch")) return { where: "l.branch_id = ?", params: [actor.branchId ?? ""] };
  return { where: "l.owner_id = ?", params: [actor.id] };
}

export function canSeeLeads(actor: CrmUser): boolean {
  return can(actor.role, "lead.view.all") || can(actor.role, "lead.view.branch") || can(actor.role, "lead.view.own");
}

export function listLeads(actor: CrmUser, filter: LeadFilter = {}): Lead[] {
  if (!canSeeLeads(actor)) return [];

  const scope = scopeOf(actor);
  const filters: string[] = [`l.archived = ?`];
  const params: (string | number)[] = [filter.archived ? 1 : 0];

  if (scope.where) {
    filters.push(scope.where);
    params.push(...scope.params);
  }

  if (filter.stage && filter.stage !== "all") {
    filters.push("l.stage = ?");
    params.push(filter.stage);
  }

  if (filter.ownerId) {
    filters.push("l.owner_id = ?");
    params.push(filter.ownerId);
  }

  const search = normalizeText(filter.search);
  if (search) {
    filters.push("(LOWER(l.code) LIKE ? OR LOWER(l.full_name) LIKE ? OR l.phone_norm LIKE ? OR LOWER(l.city) LIKE ? OR LOWER(l.source) LIKE ?)");
    const pattern = `%${search}%`;
    params.push(pattern, pattern, pattern, pattern, pattern);
  }

  const rows = getDb()
    .prepare(`${SELECT_LEAD} WHERE ${filters.join(" AND ")} ORDER BY l.updated_at DESC LIMIT 300`)
    .all(...params) as LeadSql[];

  return rows.map(mapLead);
}

export function getLead(actor: CrmUser, leadId: string): Lead | null {
  if (!canSeeLeads(actor)) return null;

  const scope = scopeOf(actor);
  const conditions = ["l.id = ?", ...(scope.where ? [scope.where] : [])];
  const row = getDb()
    .prepare(`${SELECT_LEAD} WHERE ${conditions.join(" AND ")}`)
    .get(leadId, ...scope.params) as LeadSql | undefined;

  return row ? mapLead(row) : null;
}

export function leadOwners(actor: CrmUser): { id: string; name: string; branchId: string | null; branchName: string }[] {
  if (!canSeeLeads(actor)) return [];

  const conditions = ["u.active = 1", "u.role IN ('sales_agent', 'sales_manager')"];
  const params: string[] = [];

  if (!can(actor.role, "lead.view.all")) {
    conditions.push("u.branch_id = ?");
    params.push(actor.branchId ?? "");
  }

  const rows = getDb()
    .prepare(
      `SELECT u.id, u.name, u.branch_id, COALESCE(b.name, '') AS branch_name
         FROM users u LEFT JOIN branches b ON b.id = u.branch_id
        WHERE ${conditions.join(" AND ")}
     ORDER BY u.name`,
    )
    .all(...params) as { id: string; name: string; branch_id: string | null; branch_name: string }[];

  return rows.map((row) => ({ id: row.id, name: row.name, branchId: row.branch_id, branchName: row.branch_name }));
}

export function leadSummary(actor: CrmUser): LeadSummary {
  const active = listLeads(actor);
  const archived = listLeads(actor, { archived: true });

  return {
    total: active.length + archived.length,
    active: active.length,
    archived: archived.length,
    byStage: leadStages.map((stage) => ({ stage, count: active.filter((lead) => lead.stage === stage).length })),
  };
}

function nextLeadCode(tx: DatabaseSync): string {
  const row = tx.prepare("SELECT value FROM counters WHERE name = 'lead'").get() as { value: number } | undefined;
  const next = Number(row?.value ?? 0) + 1;

  tx.prepare("INSERT INTO counters (name, value) VALUES ('lead', ?) ON CONFLICT(name) DO UPDATE SET value = excluded.value").run(next);

  return `CRM-${String(next).padStart(6, "0")}`;
}

function notify(tx: DatabaseSync, userId: string, kind: string, title: string, body: string, entityId: string) {
  tx.prepare(
    "INSERT INTO notifications (id, user_id, kind, title, body, entity, entity_id, read_at, created_at) VALUES (?, ?, ?, ?, ?, 'lead', ?, NULL, ?)",
  ).run(newId("notif"), userId, kind, title, body, entityId, new Date().toISOString());
}

function branchManagers(tx: DatabaseSync, branchId: string | null): string[] {
  if (!branchId) return [];

  const rows = tx
    .prepare("SELECT id FROM users WHERE active = 1 AND role = 'sales_manager' AND branch_id = ?")
    .all(branchId) as { id: string }[];

  return rows.map((row) => row.id);
}

function leadSnapshot(lead: Lead): Record<string, unknown> {
  return {
    code: lead.code,
    fullName: lead.fullName,
    phone: lead.phone,
    grade: lead.grade,
    city: lead.city,
    source: lead.source,
    intent: lead.intent,
    stage: lead.stage,
    ownerId: lead.ownerId,
    branchId: lead.branchId,
    guardianName: lead.guardianName,
    guardianPhone: lead.guardianPhone,
    note: lead.note,
  };
}

function resolveBranch(actor: CrmUser, requested: string): string | null {
  if (!can(actor.role, "lead.view.all")) return actor.branchId;
  return requested.trim() || actor.branchId;
}

export function saveLead(input: LeadInput, actor: CrmUser): ActionResult<{ id: string; code: string }> {
  if (!can(actor.role, "lead.create") && !input.id) return { ok: false, error: "اجازهٔ ایجاد سرنخ را ندارید." };

  const fullName = input.fullName.trim();
  if (fullName.length < 3) return { ok: false, error: "نام و نام خانوادگی را کامل بنویسید." };

  const phoneNorm = normalizePhone(input.phone);
  if (!phoneNorm) return { ok: false, error: "شمارهٔ همراه معتبر نیست؛ نمونه: ۰۹۱۲۱۲۳۴۵۶۷." };

  const db = getDb();

  if (input.id) {
    const before = getLead(actor, input.id);
    if (!before) return { ok: false, error: "این سرنخ پیدا نشد." };
    if (before.mergedInto) return { ok: false, error: "این پرونده در پروندهٔ دیگری ادغام شده است." };
    if (!can(actor.role, "lead.edit.base")) return { ok: false, error: "ویرایش اطلاعات پایهٔ سرنخ را ندارید." };

    const duplicate = db
      .prepare("SELECT code FROM leads WHERE phone_norm = ? AND archived = 0 AND id <> ?")
      .get(phoneNorm, input.id) as { code: string } | undefined;
    if (duplicate) return { ok: false, error: `این شماره در پروندهٔ ${duplicate.code} ثبت شده است.` };

    try {
      withTransaction((tx) => {
        tx.prepare(
          `UPDATE leads SET full_name = ?, phone = ?, phone_norm = ?, grade = ?, city = ?, source = ?, intent = ?,
                  branch_id = ?, guardian_name = ?, guardian_phone = ?, note = ?, updated_at = ?
            WHERE id = ?`,
        ).run(
          fullName,
          storedPhone(input.phone),
          phoneNorm,
          input.grade.trim(),
          input.city.trim(),
          input.source.trim(),
          input.intent.trim(),
          resolveBranch(actor, input.branchId),
          input.guardianName.trim(),
          input.guardianPhone.trim(),
          input.note.trim(),
          new Date().toISOString(),
          input.id as string,
        );

        recordAudit(tx, {
          entity: "lead",
          entityId: input.id as string,
          action: "update",
          actorId: actor.id,
          before: leadSnapshot(before),
          after: {
            ...leadSnapshot(before),
            fullName,
            phone: storedPhone(input.phone),
            grade: input.grade.trim(),
            city: input.city.trim(),
            source: input.source.trim(),
            intent: input.intent.trim(),
            branchId: resolveBranch(actor, input.branchId),
            guardianName: input.guardianName.trim(),
            guardianPhone: input.guardianPhone.trim(),
            note: input.note.trim(),
          },
        });
      });

      return { ok: true, data: { id: before.id, code: before.code } };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : "ذخیرهٔ سرنخ انجام نشد." };
    }
  }

  const duplicate = db.prepare("SELECT code FROM leads WHERE phone_norm = ? AND archived = 0").get(phoneNorm) as
    | { code: string }
    | undefined;
  if (duplicate) return { ok: false, error: `این شماره قبلاً در پروندهٔ ${duplicate.code} ثبت شده است.` };

  try {
    return withTransaction((tx) => {
      const id = newId("lead");
      const code = nextLeadCode(tx);
      const timestamp = new Date().toISOString();

      tx.prepare(
        `INSERT INTO leads (id, code, full_name, phone, phone_norm, grade, city, source, intent, stage, branch_id, owner_id,
                            guardian_name, guardian_phone, note, archived, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, NULL, ?, ?, ?, 0, ?, ?, ?)`,
      ).run(
        id,
        code,
        fullName,
        storedPhone(input.phone),
        phoneNorm,
        input.grade.trim(),
        input.city.trim(),
        input.source.trim(),
        input.intent.trim(),
        resolveBranch(actor, input.branchId),
        input.guardianName.trim(),
        input.guardianPhone.trim(),
        input.note.trim(),
        actor.id,
        timestamp,
        timestamp,
      );

      recordAudit(tx, {
        entity: "lead",
        entityId: id,
        action: "create",
        actorId: actor.id,
        after: { code, fullName, phone: storedPhone(input.phone), city: input.city.trim(), source: input.source.trim(), stage: "new" },
      });

      return { ok: true as const, data: { id, code } };
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ذخیرهٔ سرنخ انجام نشد." };
  }
}

export function setLeadStage(leadId: string, stage: LeadStage, actor: CrmUser): ActionResult {
  const lead = getLead(actor, leadId);
  if (!lead) return { ok: false, error: "این سرنخ پیدا نشد." };

  if (lead.stage === protectedStage) return { ok: false, error: "وضعیت «ثبت‌نام کرده» فقط از بخش ثبت‌نام تغییر می‌کند." };
  if (stage === protectedStage) return { ok: false, error: "وضعیت «ثبت‌نام کرده» را بخش ثبت‌نام تعیین می‌کند." };
  if (!isLeadStage(stage)) return { ok: false, error: "وضعیت انتخاب‌شده معتبر نیست." };
  if (lead.stage === stage) return { ok: true, data: undefined };

  const allowed = can(actor.role, "lead.edit.base") || (lead.ownerId === actor.id && can(actor.role, "contact.log"));
  if (!allowed) return { ok: false, error: "تغییر وضعیت این سرنخ را ندارید." };

  try {
    withTransaction((tx) => {
      tx.prepare("UPDATE leads SET stage = ?, updated_at = ? WHERE id = ?").run(stage, new Date().toISOString(), leadId);
      recordAudit(tx, {
        entity: "lead",
        entityId: leadId,
        action: "stage",
        actorId: actor.id,
        before: { stage: lead.stage },
        after: { stage },
      });
    });

    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "تغییر وضعیت انجام نشد." };
  }
}

export function assignLead(leadId: string, ownerId: string, actor: CrmUser): ActionResult {
  if (!can(actor.role, "lead.assign")) return { ok: false, error: "ارجاع سرنخ را ندارید." };

  const lead = getLead(actor, leadId);
  if (!lead) return { ok: false, error: "این سرنخ پیدا نشد." };
  if (lead.archived) return { ok: false, error: "سرنخ آرشیوشده را اول بازگردانید." };

  const owner = leadOwners(actor).find((item) => item.id === ownerId);
  if (!owner) return { ok: false, error: "کارشناس انتخاب‌شده در دسترس نیست." };
  if (owner.branchId !== lead.branchId) return { ok: false, error: "کارشناس باید از همان شعبهٔ سرنخ باشد." };

  try {
    withTransaction((tx) => {
      tx.prepare("UPDATE leads SET owner_id = ?, updated_at = ? WHERE id = ?").run(ownerId, new Date().toISOString(), leadId);

      recordAudit(tx, {
        entity: "lead",
        entityId: leadId,
        action: "assign",
        actorId: actor.id,
        before: { ownerId: lead.ownerId },
        after: { ownerId },
      });

      if (ownerId !== actor.id) {
        notify(tx, ownerId, "lead_assigned", `سرنخ ${lead.code} به شما ارجاع شد`, `${lead.fullName} — ${lead.phone}`, leadId);
      }
    });

    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ارجاع انجام نشد." };
  }
}

export function archiveLead(leadId: string, actor: CrmUser): ActionResult {
  if (!can(actor.role, "lead.archive")) return { ok: false, error: "آرشیو سرنخ را ندارید." };

  const lead = getLead(actor, leadId);
  if (!lead) return { ok: false, error: "این سرنخ پیدا نشد." };
  if (lead.archived) return { ok: true, data: undefined };

  try {
    withTransaction((tx) => {
      tx.prepare("UPDATE leads SET archived = 1, updated_at = ? WHERE id = ?").run(new Date().toISOString(), leadId);
      recordAudit(tx, { entity: "lead", entityId: leadId, action: "archive", actorId: actor.id, before: { archived: false }, after: { archived: true } });
    });

    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "آرشیو انجام نشد." };
  }
}

export function restoreLead(leadId: string, actor: CrmUser): ActionResult {
  if (!can(actor.role, "lead.archive")) return { ok: false, error: "بازگردانی سرنخ را ندارید." };

  const lead = getLead(actor, leadId);
  if (!lead) return { ok: false, error: "این سرنخ پیدا نشد." };
  if (!lead.archived) return { ok: true, data: undefined };

  try {
    withTransaction((tx) => {
      tx.prepare("UPDATE leads SET archived = 0, updated_at = ? WHERE id = ?").run(new Date().toISOString(), leadId);
      recordAudit(tx, { entity: "lead", entityId: leadId, action: "restore", actorId: actor.id, before: { archived: true }, after: { archived: false } });
    });

    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "بازگردانی انجام نشد." };
  }
}

// farnoudhosseini */ A sales agent cannot archive; he asks, and the manager of his branch gets a notification.
export function requestLeadArchive(leadId: string, reason: string, actor: CrmUser): ActionResult {
  if (!can(actor.role, "lead.request_archive")) return { ok: false, error: "این درخواست برای نقش شما نیست." };

  const lead = getLead(actor, leadId);
  if (!lead) return { ok: false, error: "این سرنخ پیدا نشد." };
  if (lead.ownerId !== actor.id) return { ok: false, error: "فقط سرنخ‌های خودتان را می‌توانید درخواست کنید." };

  try {
    withTransaction((tx) => {
      recordAudit(tx, {
        entity: "lead",
        entityId: leadId,
        action: "request_archive",
        actorId: actor.id,
        after: { reason: reason.trim() },
      });

      const managers = branchManagers(tx, lead.branchId);
      for (const managerId of managers) {
        notify(tx, managerId, "lead_archive_request", `درخواست آرشیو ${lead.code}`, `${actor.name}: ${reason.trim() || "بدون توضیح"}`, leadId);
      }
    });

    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ثبت درخواست انجام نشد." };
  }
}

export function addLeadNote(leadId: string, body: string, actor: CrmUser): ActionResult {
  if (!can(actor.role, "lead.edit.notes")) return { ok: false, error: "ثبت یادداشت روی سرنخ را ندارید." };

  const lead = getLead(actor, leadId);
  if (!lead) return { ok: false, error: "این سرنخ پیدا نشد." };

  const text = body.trim();
  if (text.length < 2) return { ok: false, error: "متن یادداشت را بنویسید." };

  try {
    withTransaction((tx) => {
      tx.prepare("INSERT INTO lead_notes (id, lead_id, body, actor_id, at) VALUES (?, ?, ?, ?, ?)").run(
        newId("note"),
        leadId,
        text,
        actor.id,
        new Date().toISOString(),
      );

      tx.prepare("UPDATE leads SET updated_at = ? WHERE id = ?").run(new Date().toISOString(), leadId);
      recordAudit(tx, { entity: "lead", entityId: leadId, action: "note", actorId: actor.id, after: { body: text } });
    });

    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ثبت یادداشت انجام نشد." };
  }
}

// farnoudhosseini */ A repeating lead: same mobile, same full name, or same guardian mobile. The manager sees
// these before he merges, and the reasons are spelled out, not guessed.
export function mergeCandidates(actor: CrmUser, leadId: string): MergeCandidate[] {
  if (!can(actor.role, "lead.merge")) return [];

  const lead = getLead(actor, leadId);
  if (!lead) return [];

  const phoneNorm = normalizePhone(lead.phone);
  const nameKey = normalizeText(lead.fullName);
  const guardianNorm = normalizePhone(lead.guardianPhone);

  return listLeads(actor)
    .filter((other) => other.id !== lead.id && !other.mergedInto)
    .map((other) => {
      const reasons: string[] = [];

      if (phoneNorm && normalizePhone(other.phone) === phoneNorm) reasons.push("شمارهٔ همراه یکسان");
      if (nameKey && normalizeText(other.fullName) === nameKey) reasons.push("نام یکسان");
      if (guardianNorm && normalizePhone(other.guardianPhone) === guardianNorm) reasons.push("همراه ولی یکسان");

      return { id: other.id, code: other.code, fullName: other.fullName, phone: other.phone, ownerName: other.ownerName, reasons };
    })
    .filter((candidate) => candidate.reasons.length > 0);
}

function keep(first: string, second: string): string {
  return first.trim() || second.trim();
}

// farnoudhosseini */ Merge two files: the main one keeps its code and takes every empty field, note and owner of
// the other; the other stays archived with a link to the main one. Nothing is deleted, so history stays whole.
export function mergeLeads(primaryId: string, duplicateId: string, actor: CrmUser): ActionResult<{ code: string }> {
  if (!can(actor.role, "lead.merge")) return { ok: false, error: "ادغام پرونده را ندارید." };
  if (primaryId === duplicateId) return { ok: false, error: "پروندهٔ اصلی و تکراری نمی‌توانند یکی باشند." };

  const primary = getLead(actor, primaryId);
  if (!primary) return { ok: false, error: "پروندهٔ اصلی پیدا نشد." };
  if (primary.archived) return { ok: false, error: "پروندهٔ اصلی آرشیو شده است." };

  const duplicate = getLead(actor, duplicateId);
  if (!duplicate) return { ok: false, error: "پروندهٔ تکراری پیدا نشد." };
  if (duplicate.archived) return { ok: false, error: "پروندهٔ تکراری آرشیو شده است." };
  if (duplicate.mergedInto) return { ok: false, error: "این پرونده قبلاً ادغام شده است." };

  const stage =
    primary.stage === "new" && duplicate.stage !== "new" && duplicate.stage !== protectedStage ? duplicate.stage : primary.stage;

  const merged = {
    grade: keep(primary.grade, duplicate.grade),
    city: keep(primary.city, duplicate.city),
    source: keep(primary.source, duplicate.source),
    intent: keep(primary.intent, duplicate.intent),
    guardianName: keep(primary.guardianName, duplicate.guardianName),
    guardianPhone: keep(primary.guardianPhone, duplicate.guardianPhone),
    note: [primary.note.trim(), duplicate.note.trim()].filter(Boolean).join(" | "),
    ownerId: primary.ownerId ?? duplicate.ownerId,
    stage,
  };

  try {
    withTransaction((tx) => {
      const timestamp = new Date().toISOString();

      tx.prepare(
        `UPDATE leads SET grade = ?, city = ?, source = ?, intent = ?, guardian_name = ?, guardian_phone = ?, note = ?,
                owner_id = ?, stage = ?, updated_at = ? WHERE id = ?`,
      ).run(
        merged.grade,
        merged.city,
        merged.source,
        merged.intent,
        merged.guardianName,
        merged.guardianPhone,
        merged.note,
        merged.ownerId,
        merged.stage,
        timestamp,
        primaryId,
      );

      tx.prepare("UPDATE lead_notes SET lead_id = ? WHERE lead_id = ?").run(primaryId, duplicateId);

      tx.prepare("UPDATE leads SET archived = 1, merged_into = ?, merged_at = ?, updated_at = ? WHERE id = ?").run(
        primaryId,
        timestamp,
        timestamp,
        duplicateId,
      );

      recordAudit(tx, {
        entity: "lead",
        entityId: primaryId,
        action: "merge",
        actorId: actor.id,
        before: leadSnapshot(primary),
        after: { ...merged, mergedFrom: duplicate.code },
      });

      recordAudit(tx, {
        entity: "lead",
        entityId: duplicateId,
        action: "merged",
        actorId: actor.id,
        before: { archived: false },
        after: { archived: true, mergedInto: primary.code },
      });
    });

    return { ok: true, data: { code: primary.code } };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ادغام انجام نشد." };
  }
}

export function listLeadNotes(leadId: string): LeadNote[] {
  const rows = getDb()
    .prepare(
      `SELECT n.id, n.body, n.at, COALESCE(u.name, '') AS actor_name
         FROM lead_notes n LEFT JOIN users u ON u.id = n.actor_id
        WHERE n.lead_id = ? ORDER BY n.at DESC`,
    )
    .all(leadId) as { id: string; body: string; at: string; actor_name: string }[];

  return rows.map((row) => ({ id: row.id, body: row.body, actorName: row.actor_name, at: row.at }));
}
