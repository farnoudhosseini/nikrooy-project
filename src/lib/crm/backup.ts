// farnoudhosseini */ Daily backup of the CRM database. VACUUM INTO writes one consistent file even while the panel is
// open; the server keeps the last two weeks and drops the older files. One file per day: a second run replaces the
// file of the same day.
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { crmDatabasePath, getDb } from "./db";

export const BACKUP_FOLDER = process.env.CRM_BACKUP_DIR ?? join(process.cwd(), "backups");
// farnoudhosseini */ An optional second folder outside this machine or outside this disk, for example a mapped
// network drive or a synced folder. When it is empty the backup stays in one place only.
export const BACKUP_COPY_FOLDER = process.env.CRM_BACKUP_COPY_DIR ?? "";
const KEEP_DAYS = Number(process.env.CRM_BACKUP_KEEP ?? 14);
const RUN_HOUR = 3;

export type BackupFile = { name: string; path: string; at: string; bytes: number; copied: string | null };

export function listBackups(): BackupFile[] {
  if (!existsSync(BACKUP_FOLDER)) return [];

  return readdirSync(BACKUP_FOLDER)
    .filter((name) => name.startsWith("crm-") && name.endsWith(".sqlite"))
    .map((name) => {
      const path = join(BACKUP_FOLDER, name);
      const info = statSync(path);

      return { name, path, at: info.mtime.toISOString(), bytes: info.size, copied: null };
    })
    .sort((first, second) => second.name.localeCompare(first.name));
}

function prune() {
  for (const file of listBackups().slice(Math.max(1, KEEP_DAYS))) unlinkSync(file.path);
}

export function runBackup(now = new Date()): BackupFile {
  mkdirSync(BACKUP_FOLDER, { recursive: true });

  const name = `crm-${now.toISOString().slice(0, 10)}.sqlite`;
  const target = join(BACKUP_FOLDER, name);

  if (existsSync(target)) unlinkSync(target);

  getDb().exec(`VACUUM INTO '${target.replace(/'/g, "''")}'`);
  prune();

  // farnoudhosseini */ The outer copy never stops the daily backup: a missing drive is reported and the local file
  // stays valid.
  let copied: string | null = null;
  if (BACKUP_COPY_FOLDER) {
    try {
      mkdirSync(BACKUP_COPY_FOLDER, { recursive: true });
      const copyTarget = join(BACKUP_COPY_FOLDER, name);
      copyFileSync(target, copyTarget);
      copied = copyTarget;
    } catch (error) {
      console.error(`[crm] کپی بیرونی پشتیبان انجام نشد (${BACKUP_COPY_FOLDER}):`, error);
    }
  }

  const info = statSync(target);

  return { name, path: target, at: info.mtime.toISOString(), bytes: info.size, copied };
}

// farnoudhosseini */ The timer runs at 03:00 local time and then every day. It does not hold the process open, and
// the server makes one backup right away when today has none. The timer lives on globalThis, so a hot reload of the
// module does not start a second one.
const state = globalThis as { __crmBackupTimer?: NodeJS.Timeout };

function schedule(run: () => void) {
  const now = new Date();
  const next = new Date(now);
  next.setHours(RUN_HOUR, 0, 0, 0);
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);

  state.__crmBackupTimer = setTimeout(() => {
    run();
    schedule(run);
  }, next.getTime() - now.getTime());

  state.__crmBackupTimer.unref?.();
}

export function startAutoBackup(): boolean {
  if (state.__crmBackupTimer) return false;
  if (process.env.CRM_AUTO_BACKUP === "0") return false;

  const run = () => {
    try {
      const file = runBackup();
      console.log(`[crm] پشتیبان روزانه ساخته شد: ${file.name} (${crmDatabasePath})`);
    } catch (error) {
      console.error("[crm] پشتیبان روزانه ساخته نشد:", error);
    }
  };

  const latest = listBackups()[0];
  if (!latest || latest.name !== `crm-${new Date().toISOString().slice(0, 10)}.sqlite`) run();

  schedule(run);

  return true;
}

export function stopAutoBackup() {
  if (state.__crmBackupTimer) clearTimeout(state.__crmBackupTimer);
  state.__crmBackupTimer = undefined;
}
