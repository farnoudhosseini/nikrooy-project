// farnoudhosseini */ Server-side data layer of the library module. SQLite keeps the archive in one file
// on this computer, with real foreign keys, transactions and migrations.
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const DB_PATH = process.env.MAZ_DB_PATH ?? join(process.cwd(), "data", "maz.sqlite");

let connection: DatabaseSync | null = null;

// farnoudhosseini */ Every migration bumps user_version, so an old file upgrades without losing data.
const MIGRATIONS: { version: number; sql: string }[] = [
  {
    version: 1,
    sql: `
      CREATE TABLE IF NOT EXISTS books (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        name_norm TEXT NOT NULL,
        purchase_price INTEGER,
        active INTEGER NOT NULL DEFAULT 1,
        version INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS customers (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL DEFAULT '',
        name_norm TEXT NOT NULL DEFAULT '',
        grade TEXT NOT NULL DEFAULT '',
        field TEXT NOT NULL DEFAULT '',
        city TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '',
        phone_norm TEXT NOT NULL DEFAULT '',
        merged_into TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        customer_id TEXT REFERENCES customers(id) ON DELETE SET NULL,
        customer_name TEXT NOT NULL DEFAULT '',
        grade TEXT NOT NULL DEFAULT '',
        field TEXT NOT NULL DEFAULT '',
        city TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '',
        phone_norm TEXT NOT NULL DEFAULT '',
        paid INTEGER,
        paid_raw TEXT NOT NULL DEFAULT '',
        preorder INTEGER NOT NULL DEFAULT 0,
        preorder_raw TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL,
        version INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        imported INTEGER NOT NULL DEFAULT 0,
        source_row INTEGER,
        import_batch TEXT,
        raw TEXT
      );

      CREATE TABLE IF NOT EXISTS order_items (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        book_id TEXT REFERENCES books(id) ON DELETE SET NULL,
        book_name TEXT NOT NULL DEFAULT '',
        sale_price INTEGER,
        sale_price_raw TEXT NOT NULL DEFAULT '',
        purchase_price INTEGER,
        delivery_status TEXT NOT NULL,
        delivered_at TEXT,
        stock_applied INTEGER NOT NULL DEFAULT 0,
        position INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS delivery_events (
        id TEXT PRIMARY KEY,
        item_id TEXT NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
        from_status TEXT NOT NULL DEFAULT '',
        to_status TEXT NOT NULL,
        at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS stock_ledger (
        id TEXT PRIMARY KEY,
        book_id TEXT NOT NULL REFERENCES books(id) ON DELETE RESTRICT,
        kind TEXT NOT NULL,
        qty INTEGER NOT NULL,
        order_id TEXT REFERENCES orders(id) ON DELETE SET NULL,
        item_id TEXT REFERENCES order_items(id) ON DELETE SET NULL,
        note TEXT NOT NULL DEFAULT '',
        at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
      CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
      CREATE INDEX IF NOT EXISTS idx_orders_deleted ON orders(deleted_at);
      CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
      CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id);
      CREATE INDEX IF NOT EXISTS idx_items_book ON order_items(book_id);
      CREATE INDEX IF NOT EXISTS idx_items_delivery ON order_items(delivery_status);
      CREATE INDEX IF NOT EXISTS idx_ledger_book ON stock_ledger(book_id, at);
      CREATE INDEX IF NOT EXISTS idx_events_item ON delivery_events(item_id, at);
      CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone_norm);
      CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name_norm);
    `,
  },
  {
    version: 2,
    sql: `
      CREATE TABLE IF NOT EXISTS import_batches (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        fingerprint TEXT NOT NULL,
        file_name TEXT NOT NULL,
        rows_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        applied_at TEXT,
        result_json TEXT
      );

      CREATE UNIQUE INDEX IF NOT EXISTS idx_batches_fingerprint ON import_batches(kind, fingerprint);
    `,
  },
];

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

// farnoudhosseini */ Multi-step writes (order + items + ledger + events) run in one transaction.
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

// farnoudhosseini */ A backup restore swaps the file, so the open connection must close first.
export function resetDb() {
  if (!connection) return;

  connection.close();
  connection = null;
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export const databasePath = DB_PATH;
