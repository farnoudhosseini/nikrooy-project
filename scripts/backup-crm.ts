// farnoudhosseini */ Online backup of the CRM database. VACUUM INTO writes one consistent file while the panel may
// still be open; a plain file copy can miss the WAL content.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { crmDatabasePath, getDb } from "../src/lib/crm/db";

const folder = join(process.cwd(), "backups");
mkdirSync(folder, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const target = join(folder, `crm-${stamp}.sqlite`);

getDb().exec(`VACUUM INTO '${target.replace(/'/g, "''")}'`);

console.log(`پشتیبان ساخته شد: ${target}`);
console.log(`پایگاه‌دادهٔ اصلی: ${crmDatabasePath}`);
