// farnoudhosseini */ Business rules of the library module. Every write goes through this file, on the
// server: validation, stock ledger, per-book delivery events and version checks live here only.
import { newId, withTransaction, getDb } from "./db";
import { normalizePhone, normalizeText, parseAmount, storedPhone } from "./normalize";
import type {
  ActionResult,
  BookRow,
  DeliveryEvent,
  DeliverySummary,
  OrderFilters,
  OrderInput,
  OrderItem,
  OrderRow,
  OrdersResult,
  Settings,
  StockMove,
  StockMoveKind,
} from "./types";

const DEFAULT_ORDER_STATUSES = ["ثبت‌شده", "در حال آماده‌سازی", "تکمیل‌شده", "لغو شد"];
const DEFAULT_DELIVERY_STATUSES = ["تحویل داده نشده", "تحویل داده شد", "مشکل در تحویل"];
const DEFAULT_DELIVERED = "تحویل داده شد";
const DEFAULT_PROBLEM = "مشکل در تحویل";
const DEFAULT_CANCEL = "لغو شد";
const FALLBACK_DELIVERY = "تحویل داده نشده";
const FALLBACK_ORDER = "ثبت‌شده";

const now = () => new Date().toISOString();

type OrderRowSql = {
  id: string;
  customer_id: string | null;
  customer_name: string;
  grade: string;
  field: string;
  city: string;
  phone: string;
  paid: number | null;
  paid_raw: string;
  preorder: number;
  preorder_raw: string;
  status: string;
  version: number;
  created_at: string;
  deleted_at: string | null;
  imported: number;
};

type ItemRowSql = {
  id: string;
  order_id: string;
  book_id: string | null;
  book_name: string;
  sale_price: number | null;
  sale_price_raw: string;
  purchase_price: number | null;
  delivery_status: string;
  delivered_at: string | null;
  stock_applied: number;
};

/* ------------------------------- settings ------------------------------- */

function readSetting(key: string): string | null {
  const row = getDb().prepare("SELECT value FROM settings WHERE key = ?").get(key) as { value: string } | undefined;
  return row?.value ?? null;
}

function writeSetting(key: string, value: string) {
  getDb()
    .prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
    .run(key, value);
}

export function getSettings(): Settings {
  const orderStatuses = JSON.parse(readSetting("order_statuses") ?? "null") ?? DEFAULT_ORDER_STATUSES;
  const deliveryStatuses = JSON.parse(readSetting("delivery_statuses") ?? "null") ?? DEFAULT_DELIVERY_STATUSES;
  const threshold = Number(readSetting("low_stock") ?? 3);

  return {
    orderStatuses,
    deliveryStatuses,
    cancelStatus: orderStatuses.includes(DEFAULT_CANCEL) ? DEFAULT_CANCEL : (orderStatuses.at(-1) ?? DEFAULT_CANCEL),
    deliveredStatus: deliveryStatuses.includes(DEFAULT_DELIVERED) ? DEFAULT_DELIVERED : deliveryStatuses[1],
    problemStatus: deliveryStatuses.includes(DEFAULT_PROBLEM) ? DEFAULT_PROBLEM : deliveryStatuses.at(-1),
    lowStockThreshold: Number.isFinite(threshold) ? threshold : 3,
  };
}

export function saveSettings(input: {
  orderStatuses: string[];
  deliveryStatuses: string[];
  lowStockThreshold: number;
}): ActionResult<Settings> {
  const orderStatuses = [...new Set(input.orderStatuses.map((item) => item.trim()).filter(Boolean))];
  const deliveryStatuses = [...new Set(input.deliveryStatuses.map((item) => item.trim()).filter(Boolean))];

  if (orderStatuses.length < 2) return { ok: false, error: "حداقل دو وضعیت سفارش لازم است." };
  if (!orderStatuses.includes(DEFAULT_CANCEL))
    return { ok: false, error: "وضعیت «لغو شد» باید در لیست باشد، چون موجودی را برمی‌گرداند." };
  if (deliveryStatuses.length < 2) return { ok: false, error: "حداقل دو وضعیت تحویل لازم است." };
  if (!deliveryStatuses.includes(DEFAULT_DELIVERED) || !deliveryStatuses.includes(DEFAULT_PROBLEM))
    return { ok: false, error: "وضعیت‌های «تحویل داده شد» و «مشکل در تحویل» باید در لیست باشند." };
  if (!Number.isInteger(input.lowStockThreshold) || input.lowStockThreshold < 0)
    return { ok: false, error: "آستانه‌ی کم‌موجودی باید عدد صحیح و نامنفی باشد." };

  writeSetting("order_statuses", JSON.stringify(orderStatuses));
  writeSetting("delivery_statuses", JSON.stringify(deliveryStatuses));
  writeSetting("low_stock", String(input.lowStockThreshold));

  return { ok: true, data: getSettings() };
}

/* --------------------------------- books --------------------------------- */

type BookSql = {
  id: string;
  name: string;
  purchase_price: number | null;
  active: number;
  version: number;
};

export function listBooks(input: { search?: string; status?: string; includeInactive?: boolean } = {}): BookRow[] {
  const db = getDb();
  const settings = getSettings();
  const books = db.prepare("SELECT id, name, purchase_price, active, version FROM books ORDER BY name").all() as BookSql[];

  const stockRows = db
    .prepare("SELECT book_id, SUM(qty) AS stock FROM stock_ledger GROUP BY book_id")
    .all() as { book_id: string; stock: number }[];
  const stock = new Map(stockRows.map((row) => [row.book_id, Number(row.stock)]));

  const soldRows = db
    .prepare(
      `SELECT i.book_id AS book_id, COUNT(*) AS sold
         FROM order_items i
         JOIN orders o ON o.id = i.order_id
        WHERE o.deleted_at IS NULL AND o.status <> ? AND i.book_id IS NOT NULL
        GROUP BY i.book_id`,
    )
    .all(settings.cancelStatus) as { book_id: string; sold: number }[];
  const sold = new Map(soldRows.map((row) => [row.book_id, Number(row.sold)]));

  const search = normalizeText(input.search);
  const status = input.status ?? "";

  return books
    .filter((book) => (input.includeInactive ? true : book.active === 1))
    .map((book) => {
      const quantity = stock.get(book.id) ?? 0;
      const bookStatus = quantity <= 0 ? "out" : quantity <= settings.lowStockThreshold ? "low" : "available";

      return {
        id: book.id,
        name: book.name,
        purchasePrice: book.purchase_price,
        active: book.active === 1,
        version: book.version,
        stock: quantity,
        sold: sold.get(book.id) ?? 0,
        status: bookStatus,
      } satisfies BookRow;
    })
    .filter((book) => (search ? normalizeText(book.name).includes(search) : true))
    .filter((book) => (status ? book.status === status : true))
    .sort((a, b) => a.name.localeCompare(b.name, "fa"));
}

export function saveBook(input: {
  id?: string;
  name: string;
  purchasePrice: string;
  active: boolean;
  initialStock?: string;
}): ActionResult<{ id: string }> {
  const name = input.name.trim();
  if (!name) return { ok: false, error: "نام کتاب الزامی است." };

  const price = parseAmount(input.purchasePrice);
  if (input.purchasePrice.trim() && (price === null || price < 0))
    return { ok: false, error: "قیمت خرید باید عدد و نامنفی باشد." };

  const nameNorm = normalizeText(name);
  const db = getDb();
  const duplicate = db.prepare("SELECT id FROM books WHERE name_norm = ? AND id <> ?").get(nameNorm, input.id ?? "") as
    | { id: string }
    | undefined;
  if (duplicate) return { ok: false, error: "کتابی با این نام قبلاً ثبت شده است." };

  const timestamp = now();

  try {
    return withTransaction((tx) => {
      if (input.id) {
        const current = tx.prepare("SELECT id FROM books WHERE id = ?").get(input.id) as { id: string } | undefined;
        if (!current) return { ok: false as const, error: "این کتاب پیدا نشد." };

        tx.prepare(
          "UPDATE books SET name = ?, name_norm = ?, purchase_price = ?, active = ?, version = version + 1, updated_at = ? WHERE id = ?",
        ).run(name, nameNorm, price, input.active ? 1 : 0, timestamp, input.id);

        // farnoudhosseini */ A renamed book keeps old order rows consistent with the new name.
        tx.prepare("UPDATE order_items SET book_name = ?, updated_at = ? WHERE book_id = ?").run(name, timestamp, input.id);

        return { ok: true as const, data: { id: input.id } };
      }

      const id = newId("book");
      tx.prepare(
        "INSERT INTO books (id, name, name_norm, purchase_price, active, version, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)",
      ).run(id, name, nameNorm, price, input.active ? 1 : 0, timestamp, timestamp);

      const initial = parseAmount(input.initialStock ?? "");
      if (initial !== null && initial > 0) {
        tx.prepare(
          "INSERT INTO stock_ledger (id, book_id, kind, qty, order_id, item_id, note, at) VALUES (?, ?, 'initial', ?, NULL, NULL, ?, ?)",
        ).run(newId("move"), id, initial, "موجودی اولیه", timestamp);
      }

      return { ok: true as const, data: { id } };
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ذخیره‌ی کتاب انجام نشد." };
  }
}

export function addStock(input: {
  bookId: string;
  kind: StockMoveKind;
  qty: string;
  reason: string;
  newPurchasePrice?: string;
}): ActionResult {
  const db = getDb();
  const book = db.prepare("SELECT id, active FROM books WHERE id = ?").get(input.bookId) as
    | { id: string; active: number }
    | undefined;
  if (!book) return { ok: false, error: "این کتاب پیدا نشد." };

  const qty = parseAmount(input.qty);
  const kind = input.kind;

  if (kind !== "initial" && kind !== "in" && kind !== "adjust" && kind !== "return")
    return { ok: false, error: "نوع عملیات معتبر نیست." };

  if (qty === null || qty === 0) return { ok: false, error: "مقدار باید عدد و بزرگ‌تر از صفر باشد." };
  if ((kind === "initial" || kind === "in") && qty < 0)
    return { ok: false, error: "مقدار ورود کالا و شمارش اولیه نمی‌تواند منفی باشد." };
  if (kind === "initial" && db.prepare("SELECT 1 FROM stock_ledger WHERE book_id = ? AND kind = 'initial'").get(input.bookId))
    return { ok: false, error: "موجودی اولیه قبلاً ثبت شده است. برای تصحیح از «اصلاح دستی» استفاده کنید." };
  if (kind === "adjust" && !input.reason.trim())
    return { ok: false, error: "برای اصلاح دستی، دلیل را بنویسید." };

  const price = parseAmount(input.newPurchasePrice ?? "");
  if (input.newPurchasePrice?.trim() && (price === null || price < 0))
    return { ok: false, error: "قیمت خرید جدید باید عدد و نامنفی باشد." };

  try {
    withTransaction((tx) => {
      const timestamp = now();
      tx.prepare(
        "INSERT INTO stock_ledger (id, book_id, kind, qty, order_id, item_id, note, at) VALUES (?, ?, ?, ?, NULL, NULL, ?, ?)",
      ).run(newId("move"), input.bookId, kind, qty, input.reason.trim() || "ورود کالا", timestamp);

      if (kind === "in" && price !== null) {
        tx.prepare("UPDATE books SET purchase_price = ?, version = version + 1, updated_at = ? WHERE id = ?").run(
          price,
          timestamp,
          input.bookId,
        );
      }
    });

    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ثبت موجودی انجام نشد." };
  }
}

export function bookMoves(bookId: string): StockMove[] {
  const rows = getDb()
    .prepare("SELECT id, book_id, kind, qty, note, at FROM stock_ledger WHERE book_id = ? ORDER BY at DESC LIMIT 100")
    .all(bookId) as { id: string; book_id: string; kind: StockMoveKind; qty: number; note: string; at: string }[];

  return rows.map((row) => ({
    id: row.id,
    bookId: row.book_id,
    kind: row.kind,
    qty: Number(row.qty),
    note: row.note,
    at: row.at,
  }));
}

/* -------------------------------- orders -------------------------------- */

function deliverySummary(items: OrderItem[], settings: Settings): { summary: DeliverySummary; delivered: number } {
  if (!items.length) return { summary: "empty", delivered: 0 };

  const delivered = items.filter((item) => item.deliveryStatus === settings.deliveredStatus).length;
  if (items.some((item) => item.deliveryStatus === settings.problemStatus)) return { summary: "problem", delivered };
  if (delivered === items.length) return { summary: "all", delivered };
  if (delivered > 0) return { summary: "partial", delivered };

  return { summary: "none", delivered };
}

function orderWarnings(order: {
  customerName: string;
  status: string;
  paid: number | null;
  paidRaw: string;
  preorderRaw: string;
  total: number;
  items: OrderItem[];
}, settings: Settings): string[] {
  const warnings: string[] = [];

  if (!order.customerName.trim()) warnings.push("بدون نام");
  if (order.items.some((item) => !item.bookName.trim())) warnings.push("بدون نام کتاب");
  if (order.items.some((item) => item.salePrice === null)) warnings.push("قیمت غیرعددی یا خالی");
  if (order.paid === null && order.paidRaw) warnings.push("پرداختی غیرعددی");
  if (order.preorderRaw) warnings.push("مقدار مبهم «سفارش از قبل»");
  if (order.paid !== null && order.paid > order.total && order.status !== settings.cancelStatus)
    warnings.push("پرداختی بیشتر از قیمت");
  if (order.status === settings.cancelStatus && order.paid !== null && order.paid > 0)
    warnings.push("لغوشده با پرداختی؛ بازپرداخت را بررسی کنید");
  if (order.status === settings.cancelStatus && order.items.some((item) => item.deliveryStatus === settings.deliveredStatus))
    warnings.push("سفارش لغوشده کتاب تحویلشده دارد");
  if (order.status !== settings.cancelStatus) {
    const completed = settings.orderStatuses.at(-2);
    if (completed && order.status === completed && order.items.some((item) => item.deliveryStatus !== settings.deliveredStatus))
      warnings.push("سفارش تکمیل‌شده است ولی کتاب تحویل‌نشده دارد");
  }

  return warnings;
}

function loadOrders(includeDeleted: boolean): OrderRow[] {
  const db = getDb();
  const settings = getSettings();

  const orders = db
    .prepare(
      `SELECT id, customer_id, customer_name, grade, field, city, phone, paid, paid_raw, preorder, preorder_raw,
              status, version, created_at, deleted_at, imported
         FROM orders ${includeDeleted ? "" : "WHERE deleted_at IS NULL"}
        ORDER BY created_at DESC`,
    )
    .all() as OrderRowSql[];

  if (!orders.length) return [];

  const items = db
    .prepare(
      `SELECT id, order_id, book_id, book_name, sale_price, sale_price_raw, purchase_price, delivery_status,
              delivered_at, stock_applied
         FROM order_items ORDER BY position, created_at`,
    )
    .all() as ItemRowSql[];

  const events = db
    .prepare("SELECT id, item_id, from_status, to_status, at FROM delivery_events ORDER BY at")
    .all() as { id: string; item_id: string; from_status: string; to_status: string; at: string }[];

  const eventsByItem = new Map<string, DeliveryEvent[]>();
  for (const event of events) {
    const list = eventsByItem.get(event.item_id) ?? [];
    list.push({
      id: event.id,
      itemId: event.item_id,
      fromStatus: event.from_status,
      toStatus: event.to_status,
      at: event.at,
    });
    eventsByItem.set(event.item_id, list);
  }

  const itemsByOrder = new Map<string, OrderItem[]>();
  for (const item of items) {
    const list = itemsByOrder.get(item.order_id) ?? [];
    list.push({
      id: item.id,
      bookId: item.book_id,
      bookName: item.book_name,
      salePrice: item.sale_price,
      salePriceRaw: item.sale_price_raw,
      purchasePrice: item.purchase_price,
      deliveryStatus: item.delivery_status,
      deliveredAt: item.delivered_at,
      stockApplied: item.stock_applied === 1,
      events: eventsByItem.get(item.id) ?? [],
    });
    itemsByOrder.set(item.order_id, list);
  }

  return orders.map((order) => {
    const orderItems = itemsByOrder.get(order.id) ?? [];
    const total = orderItems.reduce((sum, item) => sum + (item.salePrice ?? 0), 0);
    const delivery = deliverySummary(orderItems, settings);
    const balance = order.paid === null ? null : total - order.paid;

    return {
      id: order.id,
      customerId: order.customer_id,
      customerName: order.customer_name,
      grade: order.grade,
      field: order.field,
      city: order.city,
      phone: order.phone,
      paid: order.paid,
      paidRaw: order.paid_raw,
      preorder: order.preorder === 1,
      preorderRaw: order.preorder_raw,
      status: order.status,
      version: order.version,
      total,
      balance,
      createdAt: order.created_at,
      deletedAt: order.deleted_at,
      imported: order.imported === 1,
      deliverySummary: delivery.summary,
      deliveredCount: delivery.delivered,
      itemCount: orderItems.length,
      warnings: orderWarnings(
        {
          customerName: order.customer_name,
          status: order.status,
          paid: order.paid,
          paidRaw: order.paid_raw,
          preorderRaw: order.preorder_raw,
          total,
          items: orderItems,
        },
        settings,
      ),
      items: orderItems,
    } satisfies OrderRow;
  });
}

export function listOrders(filters: OrderFilters = {}): OrdersResult {
  const settings = getSettings();
  const all = loadOrders(Boolean(filters.deleted));
  const search = normalizeText(filters.search);

  const rows = all.filter((order) => {
    if (filters.grade && order.grade !== filters.grade) return false;
    if (filters.field && order.field !== filters.field) return false;
    if (filters.city && order.city !== filters.city) return false;
    if (filters.status && order.status !== filters.status) return false;
    if (filters.bookId && !order.items.some((item) => item.bookId === filters.bookId)) return false;
    if (filters.deliveryStatus && !order.items.some((item) => item.deliveryStatus === filters.deliveryStatus)) return false;
    if (filters.preorder === "yes" && !order.preorder) return false;
    if (filters.preorder === "no" && order.preorder) return false;
    if (filters.needsReview && !order.warnings.length) return false;
    if (filters.hasBalance && !(order.balance && order.balance > 0)) return false;

    if (filters.deliveryView === "open" && !order.items.some((item) => item.deliveryStatus !== settings.deliveredStatus))
      return false;
    if (filters.deliveryView === "partial" && order.deliverySummary !== "partial") return false;
    if (filters.deliveryView === "all" && order.deliverySummary !== "all") return false;
    if (filters.deliveryView === "problem" && order.deliverySummary !== "problem") return false;

    if (search) {
      const haystack = normalizeText(
        [
          order.customerName,
          order.city,
          order.field,
          order.grade,
          order.phone,
          order.status,
          ...order.items.map((item) => item.bookName),
        ].join(" "),
      );
      if (!haystack.includes(search)) return false;
    }

    return true;
  });

  // farnoudhosseini */ The list is sorted here, so every screen sees the same order for the same request.
  const sortKey = filters.sort ?? "date";
  const direction = filters.dir === "asc" ? 1 : -1;
  const value = (order: OrderRow) => {
    if (sortKey === "total") return order.total;
    if (sortKey === "balance") return order.balance ?? 0;
    if (sortKey === "name") return order.customerName;
    return order.createdAt;
  };

  rows.sort((first, second) => {
    const left = value(first);
    const right = value(second);

    if (typeof left === "string" || typeof right === "string") {
      return String(left).localeCompare(String(right), "fa") * direction;
    }

    return (left - right) * direction;
  });

  const live = rows.filter((order) => order.status !== settings.cancelStatus);
  const summary = {
    count: rows.length,
    sales: live.reduce((sum, order) => sum + order.total, 0),
    paid: live.reduce((sum, order) => sum + (order.paid ?? 0), 0),
    balance: live.reduce((sum, order) => sum + Math.max(0, order.balance ?? 0), 0),
    preorder: rows.filter((order) => order.preorder).length,
    cancelled: rows.filter((order) => order.status === settings.cancelStatus).length,
    needsReview: rows.filter((order) => order.warnings.length).length,
  };

  const pageSize = 50;
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(Math.max(1, filters.page ?? 1), pages);

  // farnoudhosseini */ SQLite rows have a null prototype; map them to plain objects before they cross to a client.
  const bookRows = getDb().prepare("SELECT id, name FROM books ORDER BY name").all() as { id: string; name: string }[];
  const books = bookRows.map((row) => ({ id: row.id, name: row.name }));

  const unique = (values: string[]) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, "fa"));

  return {
    rows: rows.slice((page - 1) * pageSize, page * pageSize),
    page,
    pages,
    total: rows.length,
    summary,
    options: {
      grades: unique(all.map((order) => order.grade)),
      fields: unique(all.map((order) => order.field)),
      cities: unique(all.map((order) => order.city)),
      statuses: settings.orderStatuses,
      deliveryStatuses: settings.deliveryStatuses,
      books,
    },
  };
}

export function getOrder(id: string): OrderRow | null {
  return loadOrders(true).find((order) => order.id === id) ?? null;
}

// farnoudhosseini */ Customer screens read their orders through this, so the order rules stay in one file.
export function ordersOfCustomer(customerId: string): OrderRow[] {
  return loadOrders(false).filter((order) => order.customerId === customerId);
}

function resolveCustomerId(tx: ReturnType<typeof getDb>, input: OrderInput, timestamp: string): string | null {
  const name = input.customerName.trim();
  const nameNorm = normalizeText(name);
  const phone = storedPhone(input.phone);
  const phoneNorm = normalizePhone(phone);

  if (phoneNorm) {
    const existing = tx
      .prepare(
        "SELECT id FROM customers WHERE phone_norm = ? AND name_norm = ? AND merged_into IS NULL LIMIT 1",
      )
      .get(phoneNorm, nameNorm) as { id: string } | undefined;
    if (existing) return existing.id;
  }

  if (!nameNorm) return null;

  const id = newId("cust");
  tx.prepare(
    `INSERT INTO customers (id, name, name_norm, grade, field, city, phone, phone_norm, merged_into, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
  ).run(id, name, nameNorm, input.grade.trim(), input.field.trim(), input.city.trim(), phone, phoneNorm, timestamp, timestamp);

  return id;
}

type ApplyKind = "sale" | "return";

function applyStock(
  tx: ReturnType<typeof getDb>,
  item: { id: string; bookId: string | null },
  orderId: string,
  kind: ApplyKind,
  note: string,
  timestamp: string,
) {
  if (!item.bookId) return;

  tx.prepare(
    "INSERT INTO stock_ledger (id, book_id, kind, qty, order_id, item_id, note, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(newId("move"), item.bookId, kind, kind === "sale" ? -1 : 1, orderId, item.id, note, timestamp);

  tx.prepare("UPDATE order_items SET stock_applied = ?, updated_at = ? WHERE id = ?").run(
    kind === "sale" ? 1 : 0,
    timestamp,
    item.id,
  );
}

function addDeliveryEvent(
  tx: ReturnType<typeof getDb>,
  itemId: string,
  fromStatus: string,
  toStatus: string,
  timestamp: string,
) {
  tx.prepare(
    "INSERT INTO delivery_events (id, item_id, from_status, to_status, at) VALUES (?, ?, ?, ?, ?)",
  ).run(newId("dev"), itemId, fromStatus, toStatus, timestamp);
}

export function saveOrder(input: OrderInput, orderId?: string, version?: number): ActionResult<{ id: string }> {
  const settings = getSettings();
  const customerName = input.customerName.trim();
  if (!customerName) return { ok: false, error: "نام و نام خانوادگی الزامی است." };
  if (!input.items.length) return { ok: false, error: "حداقل یک کتاب برای سفارش لازم است." };

  const bookIds = input.items.map((item) => item.bookId).filter(Boolean);
  if (new Set(bookIds).size !== bookIds.length) return { ok: false, error: "هر کتاب در یک سفارش فقط یک بار می‌تواند باشد." };

  const items: { bookId: string; bookName: string; salePrice: number; deliveryStatus: string }[] = [];

  for (const item of input.items) {
    const price = parseAmount(item.salePrice);
    if (price === null || price < 0) return { ok: false, error: "قیمت فروش هر کتاب را به‌صورت عدد وارد کنید." };

    const book = getDb().prepare("SELECT id, name, active FROM books WHERE id = ?").get(item.bookId) as
      | { id: string; name: string; active: number }
      | undefined;
    if (!book) return { ok: false, error: "این کتاب پیدا نشد." };
    if (book.active !== 1 && !orderId) return { ok: false, error: "کتاب غیرفعال را نمی‌توان به سفارش جدید اضافه کرد." };

    const deliveryStatus = settings.deliveryStatuses.includes(item.deliveryStatus)
      ? item.deliveryStatus
      : (settings.deliveryStatuses[0] ?? FALLBACK_DELIVERY);

    items.push({ bookId: book.id, bookName: book.name, salePrice: price, deliveryStatus });
  }

  const paid = input.paid.trim() ? parseAmount(input.paid) : null;
  if (input.paid.trim() && (paid === null || paid < 0))
    return { ok: false, error: "پرداختی نمی‌تواند منفی یا غیرعددی باشد." };

  const status = settings.orderStatuses.includes(input.status) ? input.status : (settings.orderStatuses[0] ?? FALLBACK_ORDER);
  if (!settings.orderStatuses.includes(input.status))
    return { ok: false, error: "وضعیت باید از لیست وضعیت‌ها انتخاب شود." };

  const phone = storedPhone(input.phone);
  const timestamp = now();

  try {
    return withTransaction((tx) => {
      if (orderId) {
        const current = tx
          .prepare("SELECT id, version, status, imported, deleted_at FROM orders WHERE id = ?")
          .get(orderId) as { id: string; version: number; status: string; imported: number; deleted_at: string | null } | undefined;

        if (!current) return { ok: false as const, error: "این سفارش پیدا نشد." };
        if (version !== undefined && Number(current.version) !== Number(version))
          return {
            ok: false as const,
            code: "conflict" as const,
            error: "این سفارش هم‌زمان توسط شخص دیگری تغییر کرده است. فهرست تازه‌سازی شد؛ دوباره تلاش کنید.",
          };

        const imported = current.imported === 1;
        const oldItems = tx
          .prepare("SELECT id, book_id, book_name, delivery_status, delivered_at, stock_applied FROM order_items WHERE order_id = ?")
          .all(orderId) as {
          id: string;
          book_id: string | null;
          book_name: string;
          delivery_status: string;
          delivered_at: string | null;
          stock_applied: number;
        }[];

        const byBook = new Map(oldItems.filter((item) => item.book_id).map((item) => [item.book_id as string, item]));
        const keepIds = new Set<string>();

        const previousStatus = current.status;
        const goingToCancel = status === settings.cancelStatus && previousStatus !== settings.cancelStatus;
        const comingFromCancel = previousStatus === settings.cancelStatus && status !== settings.cancelStatus;

        // farnoudhosseini */ Each row of the form replaces the item with the same book, so the delivery log survives.
        for (const [index, item] of items.entries()) {
          const existing = byBook.get(item.bookId);
          let rowId = existing?.id ?? "";

          if (existing) {
            keepIds.add(existing.id);
            const statusChanged = existing.delivery_status !== item.deliveryStatus;
            const deliveredAt =
              item.deliveryStatus === settings.deliveredStatus
                ? existing.delivery_status === settings.deliveredStatus
                  ? (existing.delivered_at as string | null)
                  : timestamp
                : null;

            tx.prepare(
              `UPDATE order_items SET book_name = ?, sale_price = ?, sale_price_raw = ?, delivery_status = ?,
                 delivered_at = ?, updated_at = ? WHERE id = ?`,
            ).run(item.bookName, item.salePrice, String(item.salePrice), item.deliveryStatus, deliveredAt, timestamp, existing.id);

            if (statusChanged) addDeliveryEvent(tx, existing.id, existing.delivery_status, item.deliveryStatus, timestamp);
          } else {
            const id = newId("item");
            rowId = id;
            tx.prepare(
              `INSERT INTO order_items (id, order_id, book_id, book_name, sale_price, sale_price_raw, purchase_price,
                 delivery_status, delivered_at, stock_applied, position, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
            ).run(
              id,
              orderId,
              item.bookId,
              item.bookName,
              item.salePrice,
              String(item.salePrice),
              (getDb().prepare("SELECT purchase_price FROM books WHERE id = ?").get(item.bookId) as { purchase_price: number | null })
                .purchase_price,
              item.deliveryStatus,
              item.deliveryStatus === settings.deliveredStatus ? timestamp : null,
              index,
              timestamp,
              timestamp,
            );

            if (item.deliveryStatus === settings.deliveredStatus)
              addDeliveryEvent(tx, id, (settings.deliveryStatuses[0] ?? FALLBACK_DELIVERY), item.deliveryStatus, timestamp);

            if (!imported && !goingToCancel) applyStock(tx, { id, bookId: item.bookId }, orderId, "sale", "ثبت سفارش", timestamp);
          }

          if (rowId) tx.prepare("UPDATE order_items SET position = ? WHERE id = ?").run(index, rowId);
        }

        for (const old of oldItems) {
          if (keepIds.has(old.id)) continue;
          if (!imported && old.stock_applied === 1) applyStock(tx, { id: old.id, bookId: old.book_id }, orderId, "return", "حذف کتاب از سفارش", timestamp);
          tx.prepare("DELETE FROM order_items WHERE id = ?").run(old.id);
        }

        // farnoudhosseini */ Cancel returns stock once per item; leaving cancel takes it back again.
        if (comingFromCancel && !imported) {
          const rows = tx.prepare("SELECT id, book_id, stock_applied FROM order_items WHERE order_id = ?").all(orderId) as {
            id: string;
            book_id: string | null;
            stock_applied: number;
          }[];
          for (const row of rows) {
            if (row.stock_applied === 0) applyStock(tx, { id: row.id, bookId: row.book_id }, orderId, "sale", "برگشت از لغو", timestamp);
          }
        }

        if (goingToCancel && !imported) {
          const rows = tx
            .prepare("SELECT id, book_id, stock_applied, delivery_status FROM order_items WHERE order_id = ?")
            .all(orderId) as { id: string; book_id: string | null; stock_applied: number; delivery_status: string }[];

          for (const row of rows) {
            if (row.stock_applied === 1 && row.delivery_status !== settings.deliveredStatus)
              applyStock(tx, { id: row.id, bookId: row.book_id }, orderId, "return", "لغو سفارش", timestamp);
          }
        }

        const customerId = resolveCustomerId(tx, input, timestamp);

        tx.prepare(
          `UPDATE orders SET customer_id = ?, customer_name = ?, grade = ?, field = ?, city = ?, phone = ?, phone_norm = ?,
             paid = ?, paid_raw = ?, preorder = ?, preorder_raw = '', status = ?, version = version + 1, updated_at = ?
           WHERE id = ?`,
        ).run(
          customerId,
          customerName,
          input.grade.trim(),
          input.field.trim(),
          input.city.trim(),
          phone,
          normalizePhone(phone),
          paid,
          input.paid.trim(),
          input.preorder ? 1 : 0,
          status,
          timestamp,
          orderId,
        );

        return { ok: true as const, data: { id: orderId } };
      }

      const id = newId("order");
      const customerId = resolveCustomerId(tx, input, timestamp);
      const imported = false;

      tx.prepare(
        `INSERT INTO orders (id, customer_id, customer_name, grade, field, city, phone, phone_norm, paid, paid_raw, preorder,
           preorder_raw, status, version, created_at, updated_at, deleted_at, imported, source_row, import_batch, raw)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, 1, ?, ?, NULL, 0, NULL, NULL, NULL)`,
      ).run(
        id,
        customerId,
        customerName,
        input.grade.trim(),
        input.field.trim(),
        input.city.trim(),
        phone,
        normalizePhone(phone),
        paid,
        input.paid.trim(),
        input.preorder ? 1 : 0,
        status,
        timestamp,
        timestamp,
      );

      for (const [index, item] of items.entries()) {
        const itemId = newId("item");
        const purchasePrice = (
          getDb().prepare("SELECT purchase_price FROM books WHERE id = ?").get(item.bookId) as { purchase_price: number | null }
        ).purchase_price;

        tx.prepare(
          `INSERT INTO order_items (id, order_id, book_id, book_name, sale_price, sale_price_raw, purchase_price,
             delivery_status, delivered_at, stock_applied, position, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
        ).run(
          itemId,
          id,
          item.bookId,
          item.bookName,
          item.salePrice,
          String(item.salePrice),
          purchasePrice,
          item.deliveryStatus,
          item.deliveryStatus === settings.deliveredStatus ? timestamp : null,
          index,
          timestamp,
          timestamp,
        );

        if (item.deliveryStatus === settings.deliveredStatus)
          addDeliveryEvent(tx, itemId, (settings.deliveryStatuses[0] ?? FALLBACK_DELIVERY), item.deliveryStatus, timestamp);

        if (!imported && status !== settings.cancelStatus)
          applyStock(tx, { id: itemId, bookId: item.bookId }, id, "sale", "ثبت سفارش", timestamp);
      }

      return { ok: true as const, data: { id } };
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ذخیره‌ی سفارش انجام نشد." };
  }
}

export function setItemDelivery(orderId: string, itemId: string, nextStatus: string): ActionResult {
  const settings = getSettings();
  if (!settings.deliveryStatuses.includes(nextStatus))
    return { ok: false, error: "وضعیت تحویل باید از لیست وضعیت‌ها انتخاب شود." };

  try {
    return withTransaction((tx) => {
      const item = tx
        .prepare("SELECT id, delivery_status FROM order_items WHERE id = ? AND order_id = ?")
        .get(itemId, orderId) as { id: string; delivery_status: string } | undefined;
      if (!item) return { ok: false as const, error: "این کتاب در سفارش پیدا نشد." };
      if (item.delivery_status === nextStatus) return { ok: true as const, data: undefined };

      const timestamp = now();
      tx.prepare("UPDATE order_items SET delivery_status = ?, delivered_at = ?, updated_at = ? WHERE id = ?").run(
        nextStatus,
        nextStatus === settings.deliveredStatus ? timestamp : null,
        timestamp,
        itemId,
      );
      tx.prepare("UPDATE orders SET updated_at = ?, version = version + 1 WHERE id = ?").run(timestamp, orderId);
      addDeliveryEvent(tx, itemId, item.delivery_status, nextStatus, timestamp);

      return { ok: true as const, data: undefined };
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "تغییر وضعیت تحویل انجام نشد." };
  }
}

// farnoudhosseini */ One click hands every book of an order over. Each book keeps its own delivery event.
export function deliverAllItems(orderId: string, version: number): ActionResult<{ changed: number }> {
  const settings = getSettings();

  try {
    return withTransaction((tx) => {
      const order = tx.prepare("SELECT id, version FROM orders WHERE id = ? AND deleted_at IS NULL").get(orderId) as
        | { id: string; version: number }
        | undefined;
      if (!order) return { ok: false as const, error: "این سفارش پیدا نشد." };
      if (Number(order.version) !== Number(version))
        return {
          ok: false as const,
          code: "conflict" as const,
          error: "این سفارش هم‌زمان توسط شخص دیگری تغییر کرده است. فهرست تازه‌سازی شد؛ دوباره تلاش کنید.",
        };

      const rows = tx
        .prepare("SELECT id, delivery_status FROM order_items WHERE order_id = ? AND delivery_status <> ?")
        .all(orderId, settings.deliveredStatus) as { id: string; delivery_status: string }[];

      if (!rows.length) return { ok: true as const, data: { changed: 0 } };

      const timestamp = now();
      for (const row of rows) {
        tx.prepare("UPDATE order_items SET delivery_status = ?, delivered_at = ?, updated_at = ? WHERE id = ?").run(
          settings.deliveredStatus,
          timestamp,
          timestamp,
          row.id,
        );
        addDeliveryEvent(tx, row.id, row.delivery_status, settings.deliveredStatus, timestamp);
      }

      tx.prepare("UPDATE orders SET updated_at = ?, version = version + 1 WHERE id = ?").run(timestamp, orderId);

      return { ok: true as const, data: { changed: rows.length } };
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "تحویل گروهی انجام نشد." };
  }
}

export function setPreorder(orderId: string, value: boolean, version: number): ActionResult {
  const order = getDb().prepare("SELECT version FROM orders WHERE id = ?").get(orderId) as { version: number } | undefined;
  if (!order) return { ok: false, error: "این سفارش پیدا نشد." };
  if (Number(order.version) !== Number(version))
    return {
      ok: false,
      code: "conflict",
      error: "این سفارش هم‌زمان توسط شخص دیگری تغییر کرده است. فهرست تازه‌سازی شد؛ دوباره تلاش کنید.",
    };

  getDb()
    .prepare("UPDATE orders SET preorder = ?, version = version + 1, updated_at = ? WHERE id = ?")
    .run(value ? 1 : 0, now(), orderId);

  return { ok: true, data: undefined };
}

export function setOrderStatus(
  orderId: string,
  status: string,
  version: number,
  returnDeliveredItemIds: string[] = [],
): ActionResult {
  const settings = getSettings();
  if (!settings.orderStatuses.includes(status)) return { ok: false, error: "وضعیت باید از لیست وضعیت‌ها انتخاب شود." };

  try {
    return withTransaction((tx) => {
      const order = tx.prepare("SELECT id, version, status, imported FROM orders WHERE id = ?").get(orderId) as
        | { id: string; version: number; status: string; imported: number }
        | undefined;
      if (!order) return { ok: false as const, error: "این سفارش پیدا نشد." };
      if (Number(order.version) !== Number(version))
        return {
          ok: false as const,
          code: "conflict" as const,
          error: "این سفارش هم‌زمان توسط شخص دیگری تغییر کرده است. فهرست تازه‌سازی شد؛ دوباره تلاش کنید.",
        };
      if (order.status === status) return { ok: true as const, data: undefined };

      const timestamp = now();
      const imported = order.imported === 1;
      const rows = tx
        .prepare("SELECT id, book_id, stock_applied, delivery_status FROM order_items WHERE order_id = ?")
        .all(orderId) as { id: string; book_id: string | null; stock_applied: number; delivery_status: string }[];

      if (!imported) {
        if (status === settings.cancelStatus) {
          for (const row of rows) {
            if (row.stock_applied !== 1) continue;
            if (row.delivery_status === settings.deliveredStatus && !returnDeliveredItemIds.includes(row.id)) continue;
            applyStock(tx, { id: row.id, bookId: row.book_id }, orderId, "return", "لغو سفارش", timestamp);
          }
        } else if (order.status === settings.cancelStatus) {
          for (const row of rows) {
            if (row.stock_applied === 0) applyStock(tx, { id: row.id, bookId: row.book_id }, orderId, "sale", "برگشت از لغو", timestamp);
          }
        }
      }

      tx.prepare("UPDATE orders SET status = ?, version = version + 1, updated_at = ? WHERE id = ?").run(
        status,
        timestamp,
        orderId,
      );

      return { ok: true as const, data: undefined };
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "تغییر وضعیت سفارش انجام نشد." };
  }
}

export function deleteOrder(orderId: string): ActionResult {
  const settings = getSettings();

  try {
    return withTransaction((tx) => {
      const order = tx.prepare("SELECT id, imported FROM orders WHERE id = ? AND deleted_at IS NULL").get(orderId) as
        | { id: string; imported: number }
        | undefined;
      if (!order) return { ok: false as const, error: "این سفارش پیدا نشد." };

      const timestamp = now();
      if (order.imported !== 1) {
        const rows = tx
          .prepare("SELECT id, book_id, stock_applied, delivery_status FROM order_items WHERE order_id = ?")
          .all(orderId) as { id: string; book_id: string | null; stock_applied: number; delivery_status: string }[];

        for (const row of rows) {
          if (row.stock_applied === 1 && row.delivery_status !== settings.deliveredStatus)
            applyStock(tx, { id: row.id, bookId: row.book_id }, orderId, "return", "حذف سفارش", timestamp);
        }
      }

      tx.prepare("UPDATE orders SET deleted_at = ?, version = version + 1, updated_at = ? WHERE id = ?").run(
        timestamp,
        timestamp,
        orderId,
      );

      return { ok: true as const, data: undefined };
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "حذف سفارش انجام نشد." };
  }
}

export function restoreOrder(orderId: string): ActionResult {
  const settings = getSettings();

  try {
    return withTransaction((tx) => {
      const order = tx.prepare("SELECT id, imported, status FROM orders WHERE id = ?").get(orderId) as
        | { id: string; imported: number; status: string }
        | undefined;
      if (!order) return { ok: false as const, error: "این سفارش پیدا نشد." };

      const timestamp = now();
      if (order.imported !== 1 && order.status !== settings.cancelStatus) {
        const rows = tx.prepare("SELECT id, book_id, stock_applied FROM order_items WHERE order_id = ?").all(orderId) as {
          id: string;
          book_id: string | null;
          stock_applied: number;
        }[];

        for (const row of rows) {
          if (row.stock_applied === 0) applyStock(tx, { id: row.id, bookId: row.book_id }, orderId, "sale", "بازگردانی سفارش", timestamp);
        }
      }

      tx.prepare("UPDATE orders SET deleted_at = NULL, version = version + 1, updated_at = ? WHERE id = ?").run(timestamp, orderId);

      return { ok: true as const, data: undefined };
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "بازگردانی سفارش انجام نشد." };
  }
}

/* ------------------------------- dashboard ------------------------------- */

export function dashboard(): {
  orders: number;
  books: number;
  customers: number;
  trash: number;
  openDeliveries: number;
  partial: number;
  outOfStock: number;
} {
  const settings = getSettings();
  const db = getDb();

  const orders = loadOrders(false);
  const live = orders.filter((order) => order.status !== settings.cancelStatus);

  return {
    orders: live.length,
    books: (db.prepare("SELECT COUNT(*) AS n FROM books WHERE active = 1").get() as { n: number }).n,
    customers: (db.prepare("SELECT COUNT(*) AS n FROM customers WHERE merged_into IS NULL").get() as { n: number }).n,
    trash: (db.prepare("SELECT COUNT(*) AS n FROM orders WHERE deleted_at IS NOT NULL").get() as { n: number }).n,
    openDeliveries: live.reduce(
      (sum, order) => sum + order.items.filter((item) => item.deliveryStatus !== settings.deliveredStatus).length,
      0,
    ),
    partial: live.filter((order) => order.deliverySummary === "partial").length,
    outOfStock: listBooks().filter((book) => book.status === "out").length,
  };
}
