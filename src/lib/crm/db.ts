// farnoudhosseini */ Data layer of the CRM. One SQLite file on this computer, with a versioned schema and
// transactions for every multi-step write. No screen talks to SQL directly.
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./password";

const DB_PATH = process.env.CRM_DB_PATH ?? join(process.cwd(), "data", "crm.sqlite");

let connection: DatabaseSync | null = null;

const MIGRATIONS: { version: number; sql: string }[] = [
  {
    version: 1,
    sql: `
      CREATE TABLE IF NOT EXISTS branches (
        id TEXT PRIMARY KEY,
        code TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        manager_id TEXT,
        phone TEXT NOT NULL DEFAULT '',
        address TEXT NOT NULL DEFAULT '',
        active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        phone TEXT NOT NULL DEFAULT '',
        role TEXT NOT NULL,
        branch_id TEXT REFERENCES branches(id) ON DELETE SET NULL,
        active INTEGER NOT NULL DEFAULT 1,
        external_id TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS settings_history (
        id TEXT PRIMARY KEY,
        key TEXT NOT NULL,
        before_value TEXT,
        after_value TEXT NOT NULL,
        actor_id TEXT,
        at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS audit_log (
        id TEXT PRIMARY KEY,
        entity TEXT NOT NULL,
        entity_id TEXT NOT NULL,
        action TEXT NOT NULL,
        actor_id TEXT,
        before_json TEXT,
        after_json TEXT,
        reason TEXT NOT NULL DEFAULT '',
        at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        title TEXT NOT NULL,
        body TEXT NOT NULL DEFAULT '',
        entity TEXT NOT NULL DEFAULT '',
        entity_id TEXT NOT NULL DEFAULT '',
        read_at TEXT,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_branches_active ON branches(active);
      CREATE INDEX IF NOT EXISTS idx_users_branch ON users(branch_id);
      CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
      CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_log(entity, entity_id, at);
      CREATE INDEX IF NOT EXISTS idx_audit_at ON audit_log(at);
      CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, read_at);
    `,
  },
  {
    version: 2,
    sql: `
      CREATE TABLE IF NOT EXISTS leads (
        id TEXT PRIMARY KEY,
        code TEXT NOT NULL UNIQUE,
        full_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        phone_norm TEXT NOT NULL,
        grade TEXT NOT NULL DEFAULT '',
        city TEXT NOT NULL DEFAULT '',
        source TEXT NOT NULL DEFAULT '',
        intent TEXT NOT NULL DEFAULT '',
        stage TEXT NOT NULL DEFAULT 'new',
        branch_id TEXT REFERENCES branches(id) ON DELETE SET NULL,
        owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        guardian_name TEXT NOT NULL DEFAULT '',
        guardian_phone TEXT NOT NULL DEFAULT '',
        note TEXT NOT NULL DEFAULT '',
        archived INTEGER NOT NULL DEFAULT 0,
        created_by TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS lead_notes (
        id TEXT PRIMARY KEY,
        lead_id TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
        body TEXT NOT NULL,
        actor_id TEXT,
        at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS counters (
        name TEXT PRIMARY KEY,
        value INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_leads_phone ON leads(phone_norm);
      CREATE INDEX IF NOT EXISTS idx_leads_owner ON leads(owner_id, stage);
      CREATE INDEX IF NOT EXISTS idx_leads_branch ON leads(branch_id, stage);
      CREATE INDEX IF NOT EXISTS idx_leads_archived ON leads(archived, updated_at);
      CREATE INDEX IF NOT EXISTS idx_lead_notes_lead ON lead_notes(lead_id, at);
    `,
  },
  {
    version: 3,
    sql: `
      ALTER TABLE leads ADD COLUMN merged_into TEXT;
      ALTER TABLE leads ADD COLUMN merged_at TEXT;

      CREATE TABLE IF NOT EXISTS import_batches (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        fingerprint TEXT NOT NULL,
        file_name TEXT NOT NULL,
        rows_json TEXT NOT NULL,
        created_by TEXT,
        created_at TEXT NOT NULL,
        applied_at TEXT,
        result_json TEXT,
        UNIQUE (kind, fingerprint)
      );

      CREATE TABLE IF NOT EXISTS import_failures (
        id TEXT PRIMARY KEY,
        batch_id TEXT NOT NULL REFERENCES import_batches(id) ON DELETE CASCADE,
        line INTEGER NOT NULL,
        raw TEXT NOT NULL DEFAULT '',
        reason TEXT NOT NULL,
        at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_leads_merged ON leads(merged_into, merged_at);
      CREATE INDEX IF NOT EXISTS idx_import_failures_batch ON import_failures(batch_id, at);
    `,
  },
  {
    version: 4,
    sql: `
      CREATE TABLE IF NOT EXISTS lead_contacts (
        id TEXT PRIMARY KEY,
        lead_id TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
        channel TEXT NOT NULL,
        result TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        actor_id TEXT,
        at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS followups (
        id TEXT PRIMARY KEY,
        lead_id TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
        owner_id TEXT,
        due_at TEXT,
        priority TEXT NOT NULL DEFAULT 'normal',
        status TEXT NOT NULL DEFAULT 'open',
        note TEXT NOT NULL DEFAULT '',
        result TEXT NOT NULL DEFAULT '',
        created_by TEXT,
        created_at TEXT NOT NULL,
        closed_at TEXT
      );

      CREATE TABLE IF NOT EXISTS lead_branch_history (
        id TEXT PRIMARY KEY,
        lead_id TEXT NOT NULL,
        from_branch_id TEXT,
        to_branch_id TEXT NOT NULL,
        actor_id TEXT,
        reason TEXT NOT NULL DEFAULT '',
        at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_lead_contacts_lead ON lead_contacts(lead_id, at);
      CREATE INDEX IF NOT EXISTS idx_followups_owner ON followups(owner_id, status, priority);
      CREATE INDEX IF NOT EXISTS idx_followups_lead ON followups(lead_id, status);
      CREATE INDEX IF NOT EXISTS idx_branch_history_lead ON lead_branch_history(lead_id, at);
    `,
  },
  {
    version: 5,
    sql: `
      CREATE TABLE IF NOT EXISTS registrations (
        id TEXT PRIMARY KEY,
        student_number TEXT NOT NULL DEFAULT '',
        full_name TEXT NOT NULL,
        phone TEXT NOT NULL DEFAULT '',
        guardian_phone TEXT NOT NULL DEFAULT '',
        referrer TEXT NOT NULL DEFAULT '',
        product_id TEXT NOT NULL DEFAULT '',
        registered INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        synced_at TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        match_kind TEXT NOT NULL DEFAULT 'none',
        lead_id TEXT,
        candidates_json TEXT NOT NULL DEFAULT '[]',
        previous_stage TEXT,
        note TEXT NOT NULL DEFAULT '',
        actor_id TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_registrations_status ON registrations(status, synced_at);
      CREATE INDEX IF NOT EXISTS idx_registrations_lead ON registrations(lead_id);
    `,
  },
  {
    version: 6,
    sql: `
      ALTER TABLE registrations ADD COLUMN source_json TEXT NOT NULL DEFAULT '';
    `,
  },
  {
    version: 7,
    sql: `
      CREATE TABLE IF NOT EXISTS commission_rules (
        id TEXT PRIMARY KEY,
        effective_from TEXT NOT NULL UNIQUE,
        agent_rate REAL NOT NULL,
        manager_basis TEXT NOT NULL DEFAULT 'sales',
        manager_rate REAL NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        created_by TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sales (
        id TEXT PRIMARY KEY,
        code TEXT NOT NULL UNIQUE,
        lead_id TEXT NOT NULL,
        agent_id TEXT,
        branch_id TEXT,
        total_amount INTEGER NOT NULL,
        sold_at TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'open',
        note TEXT NOT NULL DEFAULT '',
        created_by TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sale_payments (
        id TEXT PRIMARY KEY,
        sale_id TEXT NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
        amount INTEGER NOT NULL,
        method TEXT NOT NULL DEFAULT 'cash',
        paid_at TEXT NOT NULL,
        receipt_no TEXT NOT NULL DEFAULT '',
        note TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'valid',
        replaces_id TEXT,
        actor_id TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS payment_corrections (
        id TEXT PRIMARY KEY,
        payment_id TEXT NOT NULL,
        sale_id TEXT NOT NULL,
        before_amount INTEGER NOT NULL,
        after_amount INTEGER NOT NULL,
        reason TEXT NOT NULL,
        actor_id TEXT,
        new_payment_id TEXT,
        at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_sales_lead ON sales(lead_id, status);
      CREATE INDEX IF NOT EXISTS idx_sales_agent ON sales(agent_id, sold_at);
      CREATE INDEX IF NOT EXISTS idx_sales_branch ON sales(branch_id, sold_at);
      CREATE INDEX IF NOT EXISTS idx_sale_payments_sale ON sale_payments(sale_id, status);
      CREATE INDEX IF NOT EXISTS idx_payment_corrections_sale ON payment_corrections(sale_id, at);
    `,
  },
  {
    version: 8,
    sql: `
      ALTER TABLE users ADD COLUMN username TEXT NOT NULL DEFAULT '';
      ALTER TABLE users ADD COLUMN password_hash TEXT NOT NULL DEFAULT '';
      ALTER TABLE users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE users ADD COLUMN password_changed_at TEXT;

      CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(username) WHERE username <> '';

      CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        last_seen_at TEXT NOT NULL,
        user_agent TEXT NOT NULL DEFAULT ''
      );

      CREATE TABLE IF NOT EXISTS login_attempts (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL,
        ip TEXT NOT NULL DEFAULT '',
        ok INTEGER NOT NULL,
        at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id, expires_at);
      CREATE INDEX IF NOT EXISTS idx_login_attempts_name ON login_attempts(username, at);
    `,
  },
  {
    version: 9,
    sql: `
      CREATE TABLE IF NOT EXISTS assistant_messages (
        id TEXT PRIMARY KEY,
        actor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role TEXT NOT NULL,
        body TEXT NOT NULL,
        source TEXT NOT NULL DEFAULT 'local',
        at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_assistant_actor ON assistant_messages(actor_id, at);
    `,
  },
  {
    version: 10,
    sql: `
      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        from_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        to_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        body TEXT NOT NULL,
        read_at TEXT,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_messages_inbox ON messages(to_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_messages_outbox ON messages(from_id, created_at);
    `,
  },
  {
    version: 11,
    sql: `
      CREATE TABLE IF NOT EXISTS agent_rates (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        effective_from TEXT NOT NULL,
        rate REAL NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        created_by TEXT,
        created_at TEXT NOT NULL,
        UNIQUE (user_id, effective_from)
      );

      CREATE INDEX IF NOT EXISTS idx_agent_rates_user ON agent_rates(user_id, effective_from);
    `,
  },
  {
    version: 12,
    sql: `
      ALTER TABLE sale_payments ADD COLUMN period TEXT NOT NULL DEFAULT '';
      UPDATE sale_payments SET period = substr(paid_at, 1, 7) WHERE period = '';

      CREATE INDEX IF NOT EXISTS idx_sale_payments_period ON sale_payments(period, status);

      CREATE TABLE IF NOT EXISTS commission_periods (
        month TEXT PRIMARY KEY,
        status TEXT NOT NULL DEFAULT 'open',
        closed_at TEXT,
        closed_by TEXT,
        note TEXT NOT NULL DEFAULT ''
      );

      CREATE TABLE IF NOT EXISTS commission_period_lines (
        id TEXT PRIMARY KEY,
        month TEXT NOT NULL REFERENCES commission_periods(month) ON DELETE CASCADE,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL DEFAULT '',
        role TEXT NOT NULL,
        branch_id TEXT,
        sales INTEGER NOT NULL DEFAULT 0,
        paid INTEGER NOT NULL DEFAULT 0,
        commission INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_period_lines_month ON commission_period_lines(month, user_id);
    `,
  },
  {
    version: 13,
    sql: `
      CREATE TABLE IF NOT EXISTS lead_view_columns (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        column_key TEXT NOT NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (user_id, column_key)
      );
    `,
  },
];

// farnoudhosseini */ The first run gets one central branch, one admin and the default rules, so the panel opens
// with a working structure instead of empty tables.
function seed(db: DatabaseSync) {
  const timestamp = new Date().toISOString();
  const branches = db.prepare("SELECT COUNT(*) AS count FROM branches").get() as { count: number };

  if (Number(branches.count) === 0) {
    db.prepare(
      "INSERT INTO branches (id, code, name, manager_id, phone, address, active, created_at, updated_at) VALUES (?, ?, ?, NULL, '', '', 1, ?, ?)",
    ).run("branch-main", "B-001", "شعبه مرکزی", timestamp, timestamp);
  }

  const users = db.prepare("SELECT COUNT(*) AS count FROM users").get() as { count: number };
  if (Number(users.count) === 0) {
    db.prepare(
      "INSERT INTO users (id, name, phone, role, branch_id, active, external_id, created_at, updated_at) VALUES (?, ?, '', 'admin', ?, 1, NULL, ?, ?)",
    ).run("user-admin", "مدیر کل", "branch-main", timestamp, timestamp);
  }

  // farnoudhosseini */ Every account needs a login. Accounts made before this migration get a username and one
  // starting password; the first login asks the person to choose a password of his own.
  const fresh = db.prepare("SELECT id, role, phone FROM users WHERE username = ''").all() as {
    id: string;
    role: string;
    phone: string;
  }[];
  const used = new Set(
    (db.prepare("SELECT username FROM users WHERE username <> ''").all() as { username: string }[]).map((row) => row.username.toLowerCase()),
  );
  const starter = process.env.CRM_SEED_PASSWORD ?? "Sayareh@12345";
  let counter = 1;

  for (const row of fresh) {
    let candidate = row.role === "admin" ? "admin" : `user${counter}`;
    while (used.has(candidate)) {
      counter += 1;
      candidate = row.role === "admin" && !used.has("admin") ? "admin" : `user${counter}`;
    }

    db.prepare(
      "UPDATE users SET username = ?, password_hash = ?, must_change_password = 1, updated_at = ? WHERE id = ?",
    ).run(candidate, hashPassword(starter), timestamp, row.id);

    used.add(candidate);
    counter += 1;
  }

  const defaults: Record<string, string> = {
    assignment_window_days: "60",
    default_commission_rate: "6",
    manager_commission_basis: "sales",
    manager_commission_rate: "2",
    commission_note: "نرخ هر کارشناس و مدیر را مدیر کل تعیین می‌کند.",
    assistant_enabled: "1",
  };

  const insert = db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)");
  for (const [key, value] of Object.entries(defaults)) insert.run(key, value);

  // farnoudhosseini */ One starting rule from the current settings, so the first sale has a rate of its own time.
  const rules = db.prepare("SELECT COUNT(*) AS count FROM commission_rules").get() as { count: number };
  if (Number(rules.count) === 0) {
    const stored = db
      .prepare("SELECT key, value FROM settings WHERE key IN ('default_commission_rate', 'manager_commission_basis', 'manager_commission_rate')")
      .all() as { key: string; value: string }[];
    const valueOf = (key: string, fallback: string) => stored.find((row) => row.key === key)?.value ?? fallback;

    db.prepare(
      "INSERT INTO commission_rules (id, effective_from, agent_rate, manager_basis, manager_rate, note, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, NULL, ?)",
    ).run(
      "rule-base",
      new Date().toISOString().slice(0, 10),
      Number(valueOf("default_commission_rate", "6")),
      valueOf("manager_commission_basis", "sales") === "commission" ? "commission" : "sales",
      Number(valueOf("manager_commission_rate", "2")),
      "قاعدهٔ شروع؛ مدیر کل می‌تواند نسخهٔ تازه بسازد.",
      timestamp,
    );
  }

  // farnoudhosseini */ Each person gets a starting rate of his own, taken from the global rule and dated with it,
  // so the per-person model starts with the same numbers as before.
  const base = db.prepare("SELECT effective_from, agent_rate FROM commission_rules ORDER BY effective_from LIMIT 1").get() as
    | { effective_from: string; agent_rate: number }
    | undefined;
  if (base) {
    db.prepare(
      `INSERT OR IGNORE INTO agent_rates (id, user_id, effective_from, rate, note, created_by, created_at)
       SELECT 'arate-' || u.id || '-' || ?, u.id, ?, ?, 'نرخ شروع از قاعدهٔ عمومی', NULL, ?
         FROM users u
        WHERE u.role IN ('sales_agent', 'sales_manager')
          AND NOT EXISTS (SELECT 1 FROM agent_rates r WHERE r.user_id = u.id)`,
    ).run(base.effective_from, base.effective_from, Number(base.agent_rate), timestamp);
  }
}

function migrate(db: DatabaseSync) {
  const row = db.prepare("PRAGMA user_version").get() as { user_version: number } | undefined;
  const current = Number(row?.user_version ?? 0);

  for (const migration of MIGRATIONS) {
    if (migration.version <= current) continue;
    db.exec("BEGIN");
    try {
      db.exec(migration.sql);
      db.exec(`PRAGMA user_version = ${migration.version}`);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  seed(db);
}

export function getDb(): DatabaseSync {
  if (connection) return connection;

  mkdirSync(dirname(DB_PATH), { recursive: true });

  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec("PRAGMA busy_timeout = 4000");
  migrate(db);

  connection = db;
  return db;
}

export function withTransaction<T>(run: (db: DatabaseSync) => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");

  try {
    const result = run(db);
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function resetDb() {
  if (!connection) return;

  connection.close();
  connection = null;
}

export const crmDatabasePath = DB_PATH;
