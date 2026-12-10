// farnoudhosseini */ Lead import from a spreadsheet: a preview before any write, a fingerprint of the file so the
// same file cannot land twice, and a list of rows that failed for the failure center.
import { createHash } from "node:crypto";
import { getDb, newId, withTransaction } from "./db";
import { recordAudit } from "./audit";
import { can } from "./permissions";
import { listBranches } from "./directory";
import { listLeads, saveLead } from "./leads";
import { normalizePhone, normalizeText } from "@/lib/maz/normalize";
import { isZipFile, readCsv, readSheet, type SheetTable } from "@/lib/maz/xlsx";
import type {
  ActionResult,
  CrmUser,
  ImportBatch,
  ImportFailure,
  LeadImportPreview,
  LeadImportResult,
  LeadImportRow,
} from "./types";

const ALIASES = {
  fullName: ["نام و نام خانوادگی", "نام کامل", "نام", "full name", "name"],
  phone: ["شماره همراه", "همراه", "موبایل", "تلفن", "phone", "mobile"],
  grade: ["پایه", "مقطع", "grade"],
  city: ["شهر", "city"],
  source: ["منبع آشنایی", "منبع", "source"],
  intent: ["علاقه مندی", "علاقه‌مندی", "رشته", "intent"],
  guardianName: ["نام ولی", "ولی", "guardian"],
  guardianPhone: ["همراه ولی", "تلفن ولی", "guardian phone"],
  note: ["توضیح", "یادداشت", "note"],
  branch: ["شعبه", "branch"],
};

type BuiltRow = LeadImportRow & { grade: string; intent: string; guardianName: string; note: string; branchId: string };

function findColumn(headers: string[], aliases: string[]): number {
  const normalized = headers.map((header) => normalizeText(header));

  for (const alias of aliases) {
    const index = normalized.indexOf(normalizeText(alias));
    if (index >= 0) return index;
  }

  return -1;
}

function cell(row: string[], index: number): string {
  return index < 0 ? "" : (row[index] ?? "").trim();
}

function readTable(file: { name: string; data: Buffer }): SheetTable {
  const looksExcel = isZipFile(file.data) || /\.xlsx?$/i.test(file.name);
  return looksExcel ? readSheet(file.data) : readCsv(file.data.toString("utf8"));
}

// farnoudhosseini */ Every row is checked here once; the preview and the write read the same result.
function buildRows(table: SheetTable, actor: CrmUser): ActionResult<BuiltRow[]> {
  const columns = {
    fullName: findColumn(table.headers, ALIASES.fullName),
    phone: findColumn(table.headers, ALIASES.phone),
    grade: findColumn(table.headers, ALIASES.grade),
    city: findColumn(table.headers, ALIASES.city),
    source: findColumn(table.headers, ALIASES.source),
    intent: findColumn(table.headers, ALIASES.intent),
    guardianName: findColumn(table.headers, ALIASES.guardianName),
    guardianPhone: findColumn(table.headers, ALIASES.guardianPhone),
    note: findColumn(table.headers, ALIASES.note),
    branch: findColumn(table.headers, ALIASES.branch),
  };

  if (columns.fullName < 0) return { ok: false, error: "ستون «نام و نام خانوادگی» در فایل پیدا نشد." };
  if (columns.phone < 0) return { ok: false, error: "ستون «شماره همراه» در فایل پیدا نشد." };
  if (!table.rows.length) return { ok: false, error: "فایل هیچ سطری برای وارد کردن ندارد." };

  const branches = listBranches(actor);
  const branchByName = new Map(branches.map((branch) => [normalizeText(branch.name), branch]));
  const branchByCode = new Map(branches.map((branch) => [normalizeText(branch.code), branch]));
  const knownPhones = new Set(listLeads(actor).map((lead) => normalizePhone(lead.phone)));
  const seen = new Set<string>();
  const rows: BuiltRow[] = [];

  table.rows.forEach((row, index) => {
    const fullName = cell(row, columns.fullName);
    const phone = cell(row, columns.phone);
    const branchName = cell(row, columns.branch);
    const base = {
      line: index + 2,
      fullName,
      phone,
      city: cell(row, columns.city),
      source: cell(row, columns.source),
      guardianPhone: cell(row, columns.guardianPhone),
      grade: cell(row, columns.grade),
      intent: cell(row, columns.intent),
      guardianName: cell(row, columns.guardianName),
      note: cell(row, columns.note),
      branchName: branchName || (branches.find((branch) => branch.id === actor.branchId)?.name ?? ""),
      branchId: actor.branchId ?? branches[0]?.id ?? "",
    };

    if (!fullName && !phone) return;

    if (fullName.length < 3) {
      rows.push({ ...base, state: "error", message: "نام و نام خانوادگی کامل نیست." });
      return;
    }

    const phoneNorm = normalizePhone(phone);
    if (!phoneNorm) {
      rows.push({ ...base, state: "error", message: "شمارهٔ همراه معتبر نیست." });
      return;
    }

    if (branchName) {
      const branch = branchByName.get(normalizeText(branchName)) ?? branchByCode.get(normalizeText(branchName));
      if (!branch) {
        rows.push({ ...base, state: "error", message: `شعبهٔ «${branchName}» پیدا نشد.` });
        return;
      }

      base.branchId = branch.id;
      base.branchName = branch.name;
    }

    if (knownPhones.has(phoneNorm)) {
      rows.push({ ...base, state: "existing", message: "این شماره در سرنخ‌های موجود ثبت شده است." });
      return;
    }

    if (seen.has(phoneNorm)) {
      rows.push({ ...base, state: "error", message: "این شماره در همین فایل تکرار شده است." });
      return;
    }

    seen.add(phoneNorm);
    rows.push({ ...base, state: "new", message: "آمادهٔ ثبت" });
  });

  return { ok: true, data: rows };
}

function publicRow(row: BuiltRow): LeadImportRow {
  return {
    line: row.line,
    fullName: row.fullName,
    phone: row.phone,
    city: row.city,
    source: row.source,
    guardianPhone: row.guardianPhone,
    branchName: row.branchName,
    state: row.state,
    message: row.message,
  };
}

function summarize(rows: LeadImportRow[]): LeadImportPreview["summary"] {
  return {
    total: rows.length,
    ready: rows.filter((row) => row.state === "new").length,
    existing: rows.filter((row) => row.state === "existing").length,
    error: rows.filter((row) => row.state === "error").length,
  };
}

export function previewLeadImport(file: { name: string; data: Buffer }, actor: CrmUser): ActionResult<LeadImportPreview> {
  if (!can(actor.role, "lead.import")) return { ok: false, error: "ورود سرنخ از اکسل را ندارید." };

  try {
    const table = readTable(file);
    const fingerprint = createHash("sha256").update(file.data).digest("hex");
    const db = getDb();

    db.prepare(
      "INSERT OR IGNORE INTO import_batches (id, kind, fingerprint, file_name, rows_json, created_by, created_at) VALUES (?, 'leads', ?, ?, ?, ?, ?)",
    ).run(newId("batch"), fingerprint, file.name, JSON.stringify(table), actor.id, new Date().toISOString());

    const batch = db
      .prepare("SELECT id, file_name, rows_json, applied_at FROM import_batches WHERE kind = 'leads' AND fingerprint = ?")
      .get(fingerprint) as { id: string; file_name: string; rows_json: string; applied_at: string | null } | undefined;

    if (!batch) return { ok: false, error: "ذخیرهٔ فایل ورودی انجام نشد." };

    const built = buildRows(JSON.parse(batch.rows_json) as SheetTable, actor);
    if (!built.ok) return built;

    const rows = built.data.map(publicRow);

    return {
      ok: true,
      data: {
        batchId: batch.id,
        fileName: batch.file_name,
        fingerprint,
        rows,
        summary: summarize(rows),
        appliedAt: batch.applied_at,
      },
    };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "خواندن فایل انجام نشد." };
  }
}

export function applyLeadImport(batchId: string, actor: CrmUser): ActionResult<LeadImportResult> {
  if (!can(actor.role, "lead.import")) return { ok: false, error: "ورود سرنخ از اکسل را ندارید." };

  const db = getDb();
  const batch = db.prepare("SELECT id, rows_json, applied_at FROM import_batches WHERE kind = 'leads' AND id = ?").get(batchId) as
    | { id: string; rows_json: string; applied_at: string | null }
    | undefined;

  if (!batch) return { ok: false, error: "این فایل ورودی پیدا نشد. فایل را دوباره انتخاب کنید." };
  if (batch.applied_at) return { ok: false, error: "این فایل قبلاً وارد شده است." };

  const built = buildRows(JSON.parse(batch.rows_json) as SheetTable, actor);
  if (!built.ok) return { ok: false, error: built.error };

  let created = 0;
  let skipped = 0;
  const failures: { line: number; reason: string; raw: string }[] = [];

  for (const row of built.data) {
    const raw = `${row.fullName} — ${row.phone}`;

    if (row.state !== "new") {
      skipped += 1;
      failures.push({ line: row.line, reason: row.message, raw });
      continue;
    }

    const result = saveLead(
      {
        fullName: row.fullName,
        phone: row.phone,
        grade: row.grade,
        city: row.city,
        source: row.source,
        intent: row.intent,
        branchId: row.branchId,
        guardianName: row.guardianName,
        guardianPhone: row.guardianPhone,
        note: row.note,
      },
      actor,
    );

    if (result.ok) created += 1;
    else failures.push({ line: row.line, reason: result.error, raw });
  }

  const timestamp = new Date().toISOString();

  try {
    withTransaction((tx) => {
      const insert = tx.prepare("INSERT INTO import_failures (id, batch_id, line, raw, reason, at) VALUES (?, ?, ?, ?, ?, ?)");
      for (const failure of failures) insert.run(newId("fail"), batchId, failure.line, failure.raw, failure.reason, timestamp);

      tx.prepare("UPDATE import_batches SET applied_at = ?, result_json = ? WHERE id = ?").run(
        timestamp,
        JSON.stringify({ created, skipped, failures: failures.length }),
        batchId,
      );

      recordAudit(tx, {
        entity: "import_batch",
        entityId: batchId,
        action: "import",
        actorId: actor.id,
        after: { created, skipped, failures: failures.length },
      });
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ثبت نتیجهٔ ورود انجام نشد." };
  }

  return { ok: true, data: { created, skipped, failures: failures.length } };
}

export function importBatches(actor: CrmUser, limit = 10): ImportBatch[] {
  if (!can(actor.role, "lead.import")) return [];

  const rows = getDb()
    .prepare("SELECT id, file_name, created_at, applied_at, rows_json FROM import_batches WHERE kind = 'leads' ORDER BY created_at DESC LIMIT ?")
    .all(limit) as { id: string; file_name: string; created_at: string; applied_at: string | null; rows_json: string }[];

  return rows.map((row) => ({
    id: row.id,
    fileName: row.file_name,
    at: row.created_at,
    appliedAt: row.applied_at,
    rows: (JSON.parse(row.rows_json) as SheetTable).rows.length,
  }));
}

export function listImportFailures(actor: CrmUser, limit = 100): ImportFailure[] {
  if (!can(actor.role, "failure.view")) return [];

  const rows = getDb()
    .prepare(
      `SELECT f.id, f.line, f.reason, f.raw, f.at, b.file_name
         FROM import_failures f JOIN import_batches b ON b.id = f.batch_id
        WHERE b.kind = 'leads'
     ORDER BY f.at DESC LIMIT ?`,
    )
    .all(limit) as { id: string; line: number; reason: string; raw: string; at: string; file_name: string }[];

  return rows.map((row) => ({
    id: row.id,
    line: Number(row.line),
    reason: row.reason,
    raw: row.raw,
    fileName: row.file_name,
    at: row.at,
  }));
}
