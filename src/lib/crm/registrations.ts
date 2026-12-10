// farnoudhosseini */ Registrations of the student section, on the CRM server. The match runs in one order: mobile
// of the student or a parent, then the full name, then the family name plus the father name. Only a single match
// sets the protected stage «ثبت‌نام کرده»; a doubt goes to a person, and nothing is deleted.
import { getDb, withTransaction } from "./db";
import { recordAudit } from "./audit";
import { can } from "./permissions";
import { getLead, listLeads } from "./leads";
import { protectedStage } from "./lead-stages";
import { normalizePhone, normalizeText } from "@/lib/maz/normalize";
import type {
  ActionResult,
  CrmRegistration,
  CrmUser,
  RegistrationCandidate,
  RegistrationMatchKind,
  RegistrationStatus,
  RegistrationSyncItem,
  RegistrationSyncOutcome,
} from "./types";

type RegSql = {
  id: string;
  student_number: string;
  full_name: string;
  phone: string;
  guardian_phone: string;
  referrer: string;
  created_at: string;
  status: string;
  match_kind: string;
  lead_id: string | null;
  candidates_json: string;
  previous_stage: string | null;
  note: string;
  lead_code: string | null;
  lead_name: string | null;
};

type Slim = { id: string; code: string; full_name: string; phone: string; phone_norm: string; guardian_name: string; stage: string };

const statuses: RegistrationStatus[] = ["pending", "matched", "ambiguous", "manual", "canceled"];
const kinds: RegistrationMatchKind[] = ["phone", "name", "details", "none"];

function isStatus(value: string): value is RegistrationStatus {
  return (statuses as string[]).includes(value);
}

function isKind(value: string): value is RegistrationMatchKind {
  return (kinds as string[]).includes(value);
}

function slimLeads(): Slim[] {
  return getDb()
    .prepare("SELECT id, code, full_name, phone, phone_norm, guardian_name, stage FROM leads WHERE archived = 0")
    .all() as Slim[];
}

function candidateOf(lead: Slim): RegistrationCandidate {
  return { id: lead.id, code: lead.code, fullName: lead.full_name, phone: lead.phone };
}

function matchRegistration(item: RegistrationSyncItem, leads: Slim[]): {
  kind: RegistrationMatchKind;
  lead: Slim | null;
  candidates: RegistrationCandidate[];
} {
  const decide = (rows: Slim[], kind: RegistrationMatchKind) => {
    if (rows.length === 1) return { kind, lead: rows[0] ?? null, candidates: [] };
    return { kind, lead: null, candidates: rows.slice(0, 8).map(candidateOf) };
  };

  const phones = [item.studentPhone, item.fatherPhone, item.motherPhone].map(normalizePhone).filter(Boolean);
  if (phones.length) {
    const byPhone = leads.filter((lead) => phones.includes(lead.phone_norm));
    if (byPhone.length) return decide(byPhone, "phone");
  }

  const fullName = normalizeText(`${item.firstName} ${item.lastName}`);
  if (fullName) {
    const byName = leads.filter((lead) => normalizeText(lead.full_name) === fullName);
    if (byName.length) return decide(byName, "name");
  }

  const lastName = normalizeText(item.lastName);
  const fatherName = normalizeText(item.fatherName);
  if (lastName && fatherName) {
    const byDetails = leads.filter(
      (lead) => normalizeText(lead.full_name).split(" ").at(-1) === lastName && normalizeText(lead.guardian_name) === fatherName,
    );
    if (byDetails.length) return decide(byDetails, "details");
  }

  return { kind: "none", lead: null, candidates: [] };
}

function mapRegistration(row: RegSql): CrmRegistration {
  let candidates: RegistrationCandidate[] = [];
  try {
    candidates = JSON.parse(row.candidates_json) as RegistrationCandidate[];
  } catch {
    candidates = [];
  }

  return {
    id: row.id,
    studentNumber: row.student_number,
    fullName: row.full_name,
    phone: row.phone,
    guardianPhone: row.guardian_phone,
    referrer: row.referrer,
    createdAt: row.created_at,
    status: isStatus(row.status) ? row.status : "pending",
    matchKind: isKind(row.match_kind) ? row.match_kind : "none",
    leadId: row.lead_id,
    leadCode: row.lead_code ?? "",
    leadName: row.lead_name ?? "",
    previousStage: row.previous_stage,
    candidates,
    note: row.note,
  };
}

export function syncRegistrations(items: RegistrationSyncItem[], actor: CrmUser): ActionResult<RegistrationSyncOutcome> {
  if (!can(actor.role, "registration.match")) return { ok: false, error: "همگام‌سازی ثبت‌نام را ندارید." };
  if (!Array.isArray(items) || items.length === 0) return { ok: false, error: "هیچ ثبت‌نامی برای همگام‌سازی نیامده است." };

  try {
    return withTransaction((tx) => {
      const existing = new Set((tx.prepare("SELECT id FROM registrations").all() as { id: string }[]).map((row) => row.id));
      const leads = slimLeads();
      const timestamp = new Date().toISOString();
      const outcome: RegistrationSyncOutcome = { total: items.length, matched: 0, ambiguous: 0, pending: 0, updated: 0 };

      for (const item of items) {
        const id = String(item.id ?? "").trim();
        if (!id) continue;

        const fullName = [item.firstName, item.lastName].filter(Boolean).join(" ").trim() || "بدون نام";
        const guardianPhone = [item.fatherPhone, item.motherPhone].filter(Boolean).join(" / ");

        if (existing.has(id)) {
          tx.prepare(
            `UPDATE registrations SET student_number = ?, full_name = ?, phone = ?, guardian_phone = ?, referrer = ?,
                    product_id = ?, registered = ?, synced_at = ? WHERE id = ?`,
          ).run(
            item.studentNumber ?? "",
            fullName,
            item.studentPhone ?? "",
            guardianPhone,
            item.referrer ?? "",
            item.productId ?? "",
            item.registered ? 1 : 0,
            timestamp,
            id,
          );
          outcome.updated += 1;
          continue;
        }

        const match = matchRegistration(item, leads);
        const status: RegistrationStatus = match.lead ? "matched" : match.candidates.length ? "ambiguous" : "pending";
        const previousStage = match.lead && match.lead.stage !== protectedStage ? match.lead.stage : null;

        tx.prepare(
          `INSERT INTO registrations (id, student_number, full_name, phone, guardian_phone, referrer, product_id, registered,
                                      created_at, synced_at, status, match_kind, lead_id, candidates_json, previous_stage, note, actor_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)`,
        ).run(
          id,
          item.studentNumber ?? "",
          fullName,
          item.studentPhone ?? "",
          guardianPhone,
          item.referrer ?? "",
          item.productId ?? "",
          item.registered ? 1 : 0,
          item.createdAt || timestamp,
          timestamp,
          status,
          match.kind,
          match.lead?.id ?? null,
          JSON.stringify(match.candidates),
          previousStage,
          actor.id,
        );

        if (status === "matched") outcome.matched += 1;
        else if (status === "ambiguous") outcome.ambiguous += 1;
        else outcome.pending += 1;

        if (match.lead) {
          const leadId = match.lead.id;
          tx.prepare("UPDATE leads SET stage = ?, updated_at = ? WHERE id = ?").run(protectedStage, timestamp, leadId);
          match.lead.stage = protectedStage;

          recordAudit(tx, {
            entity: "lead",
            entityId: leadId,
            action: "registration_match",
            actorId: actor.id,
            before: { stage: previousStage },
            after: { stage: protectedStage, registrationId: id, matchKind: match.kind },
          });
        }

        recordAudit(tx, {
          entity: "registration",
          entityId: id,
          action: "registration_sync",
          actorId: actor.id,
          after: { status, matchKind: match.kind, leadId: match.lead?.id ?? null },
        });
      }

      return { ok: true as const, data: outcome };
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "همگام‌سازی ثبت‌نام انجام نشد." };
  }
}

// farnoudhosseini */ A person decides a doubt: the chosen lead takes the protected stage, and a previous lead of
// this registration gets its own stage back.
export function resolveRegistration(registrationId: string, leadId: string, actor: CrmUser): ActionResult {
  if (!can(actor.role, "registration.match")) return { ok: false, error: "انتساب ثبت‌نام را ندارید." };

  const row = getDb()
    .prepare("SELECT id, lead_id, status, previous_stage FROM registrations WHERE id = ?")
    .get(registrationId) as { id: string; lead_id: string | null; status: string; previous_stage: string | null } | undefined;

  if (!row) return { ok: false, error: "این ثبت‌نام پیدا نشد." };
  if (row.status === "canceled") return { ok: false, error: "ثبت‌نام لغو‌شده را اول از بخش ثبت‌نام درست کنید." };

  const lead = getLead(actor, leadId);
  if (!lead) return { ok: false, error: "این سرنخ پیدا نشد." };
  if (lead.archived) return { ok: false, error: "سرنخ آرشیوشده را اول بازگردانید." };

  try {
    withTransaction((tx) => {
      const timestamp = new Date().toISOString();
      const previousStage = lead.stage !== protectedStage ? lead.stage : row.previous_stage;

      if (row.lead_id && row.lead_id !== leadId && row.previous_stage) {
        tx.prepare("UPDATE leads SET stage = ?, updated_at = ? WHERE id = ? AND stage = ?").run(
          row.previous_stage,
          timestamp,
          row.lead_id,
          protectedStage,
        );

        recordAudit(tx, {
          entity: "lead",
          entityId: row.lead_id,
          action: "registration_unmatch",
          actorId: actor.id,
          before: { stage: protectedStage },
          after: { stage: row.previous_stage, registrationId },
        });
      }

      tx.prepare("UPDATE leads SET stage = ?, updated_at = ? WHERE id = ?").run(protectedStage, timestamp, leadId);
      tx.prepare("UPDATE registrations SET lead_id = ?, status = 'manual', previous_stage = ? WHERE id = ?").run(
        leadId,
        previousStage,
        registrationId,
      );

      recordAudit(tx, {
        entity: "lead",
        entityId: leadId,
        action: "registration_match",
        actorId: actor.id,
        before: { stage: lead.stage },
        after: { stage: protectedStage, registrationId, manual: true },
      });

      recordAudit(tx, {
        entity: "registration",
        entityId: registrationId,
        action: "registration_resolve",
        actorId: actor.id,
        after: { leadId },
      });
    });

    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "انتساب انجام نشد." };
  }
}

// farnoudhosseini */ A canceled registration gives the lead its old stage back, but the row and the reason stay.
export function cancelRegistration(registrationId: string, reason: string, actor: CrmUser): ActionResult {
  if (!can(actor.role, "registration.match")) return { ok: false, error: "لغو انتساب ثبت‌نام را ندارید." };

  const row = getDb()
    .prepare("SELECT id, lead_id, status, previous_stage FROM registrations WHERE id = ?")
    .get(registrationId) as { id: string; lead_id: string | null; status: string; previous_stage: string | null } | undefined;

  if (!row) return { ok: false, error: "این ثبت‌نام پیدا نشد." };
  if (row.status === "canceled") return { ok: false, error: "این ثبت‌نام قبلاً لغو شده است." };

  try {
    withTransaction((tx) => {
      const timestamp = new Date().toISOString();

      if (row.lead_id && row.previous_stage) {
        const changed = tx
          .prepare("UPDATE leads SET stage = ?, updated_at = ? WHERE id = ? AND stage = ?")
          .run(row.previous_stage, timestamp, row.lead_id, protectedStage);

        if (Number(changed.changes) > 0) {
          recordAudit(tx, {
            entity: "lead",
            entityId: row.lead_id,
            action: "registration_unmatch",
            actorId: actor.id,
            before: { stage: protectedStage },
            after: { stage: row.previous_stage, registrationId, reason: reason.trim() },
          });
        }
      }

      tx.prepare("UPDATE registrations SET status = 'canceled', note = ? WHERE id = ?").run(reason.trim(), registrationId);

      recordAudit(tx, {
        entity: "registration",
        entityId: registrationId,
        action: "registration_cancel",
        actorId: actor.id,
        after: { reason: reason.trim() },
      });
    });

    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "لغو ثبت‌نام انجام نشد." };
  }
}

export function listRegistrations(actor: CrmUser, limit = 200): CrmRegistration[] {
  if (!can(actor.role, "registration.view")) return [];

  const rows = getDb()
    .prepare(
      `SELECT r.id, r.student_number, r.full_name, r.phone, r.guardian_phone, r.referrer, r.created_at, r.status,
              r.match_kind, r.lead_id, r.candidates_json, r.previous_stage, r.note,
              l.code AS lead_code, l.full_name AS lead_name
         FROM registrations r LEFT JOIN leads l ON l.id = r.lead_id
     ORDER BY r.synced_at DESC LIMIT ?`,
    )
    .all(limit) as RegSql[];

  return rows.map(mapRegistration);
}

export function searchLeadsForMatch(query: string, actor: CrmUser): RegistrationCandidate[] {
  if (!can(actor.role, "registration.match")) return [];

  return listLeads(actor, { search: query })
    .slice(0, 10)
    .map((lead) => ({ id: lead.id, code: lead.code, fullName: lead.fullName, phone: lead.phone }));
}
