// farnoudhosseini */ Excel exchange of the library module: a book import with preview and a file fingerprint,
// and read-only exports. A file is identified by its bytes, so the same file cannot land twice.
import { createHash } from "node:crypto";
import { getDb, newId } from "./db";
import { normalizeText, parseAmount } from "./normalize";
import { getSettings, listBooks, listOrders, saveBook } from "./service";
import { listCustomers } from "./customers";
import { formatJalaliDate } from "./format";
import { isZipFile, readCsv, readSheet, writeSheet, type SheetTable } from "./xlsx";
import type { ActionResult } from "./types";
import type { BookImportRow, ExportKind, ImportPreview, ImportResult } from "./exchange-types";

const BOOK_ALIASES = {
  name: ["نام کتاب", "نام", "کتاب", "title", "name", "book"],
  purchasePrice: ["قیمت خرید", "قیمت", "خرید", "price", "purchase", "purchase price"],
  stock: ["موجودی", "تعداد", "شمارش اولیه", "stock", "quantity", "count"],
  active: ["فعال", "وضعیت", "active", "status"],
};

const NO_VALUES = new Set(["خیر", "نه", "false", "0", "no", "غیرفعال"]);

function findColumn(headers: string[], aliases: string[]): number {
  const normalized = headers.map((header) => normalizeText(header));

  for (const alias of aliases) {
    const index = normalized.indexOf(normalizeText(alias));
    if (index >= 0) return index;
  }

  return -1;
}

function cell(row: string[], index: number): string {
  if (index < 0) return "";
  return (row[index] ?? "").trim();
}

// farnoudhosseini */ Every row is checked here, so the preview and the write use the same rules.
function buildImportRows(table: SheetTable): ActionResult<BookImportRow[]> {
  const columns = {
    name: findColumn(table.headers, BOOK_ALIASES.name),
    purchasePrice: findColumn(table.headers, BOOK_ALIASES.purchasePrice),
    stock: findColumn(table.headers, BOOK_ALIASES.stock),
    active: findColumn(table.headers, BOOK_ALIASES.active),
  };

  if (columns.name < 0) return { ok: false, error: "ستون «نام کتاب» در فایل پیدا نشد." };
  if (!table.rows.length) return { ok: false, error: "فایل هیچ سطری برای وارد کردن ندارد." };

  const known = new Set(listBooks({ includeInactive: true }).map((book) => normalizeText(book.name)));
  const seen = new Set<string>();
  const rows: BookImportRow[] = [];

  table.rows.forEach((row, index) => {
    const name = cell(row, columns.name);
    const purchasePrice = cell(row, columns.purchasePrice);
    const stock = cell(row, columns.stock);
    const activeValue = cell(row, columns.active).toLowerCase();
    const active = !NO_VALUES.has(activeValue);
    const line = index + 2;

    if (!name && !purchasePrice && !stock) return;

    const price = parseAmount(purchasePrice);
    const quantity = parseAmount(stock);

    if (!name) {
      rows.push({ line, name, purchasePrice, stock, active, state: "error", message: "نام کتاب خالی است." });
      return;
    }

    if (purchasePrice && (price === null || price < 0)) {
      rows.push({ line, name, purchasePrice, stock, active, state: "error", message: "قیمت خرید عدد نیست." });
      return;
    }

    if (stock && (quantity === null || quantity < 0)) {
      rows.push({ line, name, purchasePrice, stock, active, state: "error", message: "موجودی عدد نامنفی نیست." });
      return;
    }

    const key = normalizeText(name);
    if (known.has(key)) {
      rows.push({ line, name, purchasePrice, stock, active, state: "existing", message: "این کتاب قبلاً ثبت شده است." });
      return;
    }

    if (seen.has(key)) {
      rows.push({ line, name, purchasePrice, stock, active, state: "error", message: "این نام در همین فایل تکرار شده است." });
      return;
    }

    seen.add(key);
    rows.push({ line, name, purchasePrice, stock, active, state: "new", message: "آمادهٔ ثبت" });
  });

  return { ok: true, data: rows };
}

function summarize(rows: BookImportRow[]): ImportPreview["summary"] {
  return {
    total: rows.length,
    ready: rows.filter((row) => row.state === "new").length,
    existing: rows.filter((row) => row.state === "existing").length,
    error: rows.filter((row) => row.state === "error").length,
  };
}

function readTable(file: { name: string; data: Buffer }): SheetTable {
  const looksExcel = isZipFile(file.data) || /\.xlsx?$/i.test(file.name);
  return looksExcel ? readSheet(file.data) : readCsv(file.data.toString("utf8"));
}

export function previewBookImport(file: { name: string; data: Buffer }): ActionResult<ImportPreview> {
  try {
    const table = readTable(file);
    const fingerprint = createHash("sha256").update(file.data).digest("hex");
    const db = getDb();
    const timestamp = new Date().toISOString();

    db.prepare(
      "INSERT OR IGNORE INTO import_batches (id, kind, fingerprint, file_name, rows_json, created_at) VALUES (?, 'books', ?, ?, ?, ?)",
    ).run(newId("batch"), fingerprint, file.name, JSON.stringify(table), timestamp);

    const batch = db
      .prepare("SELECT id, file_name, rows_json, applied_at FROM import_batches WHERE kind = 'books' AND fingerprint = ?")
      .get(fingerprint) as { id: string; file_name: string; rows_json: string; applied_at: string | null } | undefined;

    if (!batch) return { ok: false, error: "ذخیرهٔ فایل ورودی انجام نشد." };

    const parsed = buildImportRows(JSON.parse(batch.rows_json) as SheetTable);
    if (!parsed.ok) return parsed;

    return {
      ok: true,
      data: {
        batchId: batch.id,
        fileName: batch.file_name,
        fingerprint,
        rows: parsed.data,
        summary: summarize(parsed.data),
        appliedAt: batch.applied_at,
      },
    };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "خواندن فایل انجام نشد." };
  }
}

export function applyBookImport(batchId: string): ActionResult<ImportResult> {
  const db = getDb();
  const batch = db.prepare("SELECT id, rows_json, applied_at FROM import_batches WHERE id = ?").get(batchId) as
    | { id: string; rows_json: string; applied_at: string | null }
    | undefined;

  if (!batch) return { ok: false, error: "این فایل ورودی پیدا نشد. فایل را دوباره انتخاب کنید." };
  if (batch.applied_at) return { ok: false, error: "این فایل قبلاً وارد شده است." };

  const parsed = buildImportRows(JSON.parse(batch.rows_json) as SheetTable);
  if (!parsed.ok) return { ok: false, error: parsed.error };

  const failures: string[] = [];
  let created = 0;
  let skipped = 0;

  for (const row of parsed.data) {
    if (row.state !== "new") {
      skipped += 1;
      continue;
    }

    const result = saveBook({
      name: row.name,
      purchasePrice: row.purchasePrice,
      active: row.active,
      initialStock: row.stock,
    });

    if (result.ok) created += 1;
    else failures.push(`سطر ${row.line}: ${result.error}`);
  }

  db.prepare("UPDATE import_batches SET applied_at = ?, result_json = ? WHERE id = ?").run(
    new Date().toISOString(),
    JSON.stringify({ created, skipped, failures }),
    batchId,
  );

  return { ok: true, data: { created, skipped, failures } };
}

export function importHistory(): { id: string; fileName: string; at: string; appliedAt: string | null; rows: number }[] {
  const rows = getDb()
    .prepare("SELECT id, file_name, created_at, applied_at, rows_json FROM import_batches ORDER BY created_at DESC LIMIT 10")
    .all() as { id: string; file_name: string; created_at: string; applied_at: string | null; rows_json: string }[];

  return rows.map((row) => ({
    id: row.id,
    fileName: row.file_name,
    at: row.created_at,
    appliedAt: row.applied_at,
    rows: (JSON.parse(row.rows_json) as SheetTable).rows.length,
  }));
}

/* -------------------------------- exports -------------------------------- */

function allOrders() {
  const first = listOrders({ page: 1 });
  const rows = [...first.rows];

  for (let page = 2; page <= first.pages; page += 1) rows.push(...listOrders({ page }).rows);

  return rows;
}

function buildExportTable(kind: ExportKind): SheetTable {
  if (kind === "books") {
    return {
      headers: ["نام کتاب", "قیمت خرید", "موجودی", "فروخته‌شده", "وضعیت", "فعال"],
      rows: listBooks({ includeInactive: true }).map((book) => [
        book.name,
        book.purchasePrice === null ? "" : String(book.purchasePrice),
        String(book.stock),
        String(book.sold),
        book.status === "out" ? "تمام شده" : book.status === "low" ? "کم‌موجودی" : "موجود",
        book.active ? "بله" : "خیر",
      ]),
    };
  }

  if (kind === "customers") {
    return {
      headers: ["مشتری", "همراه", "پایه", "رشته", "شهر", "تعداد سفارش", "جمع خرید", "پرداختی", "مانده", "آخرین سفارش"],
      rows: listCustomers().map((customer) => [
        customer.name,
        customer.phone,
        customer.grade,
        customer.field,
        customer.city,
        String(customer.orders),
        String(customer.total),
        String(customer.paid),
        String(customer.balance),
        formatJalaliDate(customer.lastOrderAt),
      ]),
    };
  }

  const settings = getSettings();

  if (kind === "pending") {
    const table: SheetTable = {
      headers: ["مشتری", "همراه", "کتاب", "وضعیت تحویل", "تاریخ سفارش", "وضعیت سفارش"],
      rows: [],
    };

    for (const order of allOrders()) {
      for (const item of order.items) {
        if (item.deliveryStatus === settings.deliveredStatus) continue;
        table.rows.push([
          order.customerName,
          order.phone,
          item.bookName,
          item.deliveryStatus,
          formatJalaliDate(order.createdAt),
          order.status,
        ]);
      }
    }

    return table;
  }

  const table: SheetTable = {
    headers: ["تاریخ", "مشتری", "همراه", "پایه", "رشته", "شهر", "وضعیت سفارش", "کتاب", "قیمت فروش", "وضعیت تحویل", "پرداختی", "مانده"],
    rows: [],
  };

  for (const order of allOrders()) {
    for (const item of order.items) {
      table.rows.push([
        formatJalaliDate(order.createdAt),
        order.customerName,
        order.phone,
        order.grade,
        order.field,
        order.city,
        order.status,
        item.bookName,
        item.salePrice === null ? "" : String(item.salePrice),
        item.deliveryStatus,
        order.paid === null ? "" : String(order.paid),
        order.balance === null ? "" : String(order.balance),
      ]);
    }
  }

  return table;
}

const EXPORT_NAMES: Record<ExportKind, string> = {
  books: "کتاب‌ها",
  orders: "سفارش‌ها",
  customers: "مشتریان",
  pending: "کتاب‌های-در-انتظار-تحویل",
};

export function exportSheet(kind: ExportKind): { fileName: string; buffer: Buffer; rows: number } {
  const table = buildExportTable(kind);
  const stamp = new Date().toISOString().slice(0, 10);

  return { fileName: `${EXPORT_NAMES[kind]}-${stamp}.xlsx`, buffer: writeSheet(table), rows: table.rows.length };
}
