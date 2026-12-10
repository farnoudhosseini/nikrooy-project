// farnoudhosseini */ Manual backup, for a cron job or a Task Scheduler entry. It writes the file of today and keeps
// the last two weeks, the same way the server does.
import { BACKUP_FOLDER, listBackups, runBackup } from "../src/lib/crm/backup";
import { crmDatabasePath } from "../src/lib/crm/db";

const file = runBackup();

console.log(`پشتیبان ساخته شد: ${file.path} (${Math.round(file.bytes / 1024)} کیلوبایت)`);
console.log(`پایگاه‌دادهٔ اصلی: ${crmDatabasePath}`);
console.log(`پوشهٔ پشتیبان: ${BACKUP_FOLDER} — ${listBackups().length} فایل نگه داشته می‌شود.`);
