// farnoudhosseini */ Backup and restore of the library database. A backup is one file. A restore checks the
// file first, keeps a safety copy, then copies its rows into the live archive. No file is deleted, because the
// server can hold the database open.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { databasePath, getDb } from "./db";
import type { ActionResult } from "./types";

const TABLES = [
  "customers",
  "books",
  "orders",
  "order_items",
  "delivery_events",
  "stock_ledger",
  "settings",
  "import_batches",
];

function stamp(): string {
  return new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
}

function tempDir(): string {
  return mkdtempSync(join(tmpdir(), "maz-backup-"));
}

function dataFolder(): string {
  const index = Math.max(databasePath.lastIndexOf("/"), databasePath.lastIndexOf("\\"));
  return index > 0 ? databasePath.slice(0, index) : ".";
}

// farnoudhosseini */ VACUUM INTO writes a clean copy without the write-ahead log.
export function createBackup(): { fileName: string; buffer: Buffer; bytes: number } {
  const dir = tempDir();
  const file = join(dir, "maz.sqlite");

  try {
    getDb().exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
    const buffer = readFileSync(file);

    return { fileName: `maz-backup-${stamp()}.sqlite`, buffer, bytes: buffer.length };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export function restoreBackup(buffer: Buffer): ActionResult<{ bytes: number; tables: number }> {
  if (buffer.length < 100 || buffer.subarray(0, 15).toString("utf8") !== "SQLite format 3") {
    return { ok: false, error: "این فایل، فایل پشتیبان کتاب‌داری نیست." };
  }

  const dir = tempDir();
  const file = join(dir, "incoming.sqlite");
  writeFileSync(file, buffer);

  try {
    // farnoudhosseini */ Open the file once alone: a wrong or broken file never reaches the live archive.
    const check = new DatabaseSync(file);
    let present: string[] = [];

    try {
      const integrity = check.prepare("PRAGMA integrity_check").get() as { integrity_check?: string } | undefined;
      if ((integrity?.integrity_check ?? "") !== "ok") return { ok: false, error: "فایل پشتیبان سالم نیست." };

      const tables = check.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[];
      present = TABLES.filter((table) => tables.some((row) => row.name === table));

      if (!present.includes("orders") || !present.includes("books") || !present.includes("order_items")) {
        return { ok: false, error: "این فایل جدول‌های کتاب‌داری را ندارد." };
      }
    } finally {
      check.close();
    }

    try {
      const safety = createBackup();
      const safetyPath = join(dataFolder(), `maz-before-restore-${stamp()}.sqlite`);
      if (!existsSync(safetyPath)) writeFileSync(safetyPath, safety.buffer);
    } catch {
      // farnoudhosseini */ No live archive yet means nothing to keep.
    }

    const db = getDb();
    db.exec("PRAGMA foreign_keys = OFF");
    db.prepare("ATTACH DATABASE ? AS incoming").run(file);

    try {
      db.exec("BEGIN IMMEDIATE");

      for (const table of present) db.exec(`DELETE FROM main.${table}`);
      for (const table of present) {
        db.exec(`INSERT INTO main.${table} SELECT * FROM incoming.${table}`);
      }

      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    } finally {
      db.exec("DETACH DATABASE incoming");
      db.exec("PRAGMA foreign_keys = ON");
    }

    return { ok: true, data: { bytes: buffer.length, tables: present.length } };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "بازیابی انجام نشد." };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
