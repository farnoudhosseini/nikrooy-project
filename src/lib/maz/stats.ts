// farnoudhosseini */ Sales statistics of the library module. Months are grouped in the Persian calendar, so
// the chart matches the invoices people write. Nothing here writes to the database.
import { getDb } from "./db";
import { listBooks, getSettings } from "./service";
import type { StatsMonth, StatsRange, StatsSnapshot } from "./stats-types";

const DAY = 86_400_000;

function rangeStart(range: StatsRange): string | null {
  if (range === "all") return null;
  const days = Number(range);
  return new Date(Date.now() - days * DAY).toISOString();
}

// farnoudhosseini */ "آذر ۱۴۰۵" with the Persian calendar, built once per run.
const monthFormat = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  year: "numeric",
  month: "long",
  calendar: "persian",
});

const keyFormat = new Intl.DateTimeFormat("fa-IR-u-nu-latn", {
  timeZone: "Asia/Tehran",
  year: "numeric",
  month: "2-digit",
  calendar: "persian",
});

function monthKey(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const parts = keyFormat.formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  return `${year}/${month}`;
}

function monthLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const parts = monthFormat.formatToParts(date);
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  const year = parts.find((part) => part.type === "year")?.value ?? "";

  return `${month} ${year}`.trim();
}

export function salesStats(range: StatsRange = "30"): StatsSnapshot {
  const db = getDb();
  const settings = getSettings();
  const from = rangeStart(range);

  const orderRows = (
    from
      ? db
          .prepare(
            "SELECT id, customer_name, paid, created_at FROM orders WHERE deleted_at IS NULL AND status <> ? AND created_at >= ?",
          )
          .all(settings.cancelStatus, from)
      : db
          .prepare("SELECT id, customer_name, paid, created_at FROM orders WHERE deleted_at IS NULL AND status <> ?")
          .all(settings.cancelStatus)
  ) as { id: string; customer_name: string; paid: number | null; created_at: string }[];

  const itemRows = (
    from
      ? db
          .prepare(
            `SELECT i.id, i.order_id, i.book_id, i.book_name, i.sale_price, i.purchase_price, i.delivery_status, o.created_at
               FROM order_items i JOIN orders o ON o.id = i.order_id
              WHERE o.deleted_at IS NULL AND o.status <> ? AND o.created_at >= ?`,
          )
          .all(settings.cancelStatus, from)
      : db
          .prepare(
            `SELECT i.id, i.order_id, i.book_id, i.book_name, i.sale_price, i.purchase_price, i.delivery_status, o.created_at
               FROM order_items i JOIN orders o ON o.id = i.order_id
              WHERE o.deleted_at IS NULL AND o.status <> ?`,
          )
          .all(settings.cancelStatus)
  ) as {
    id: string;
    order_id: string;
    book_id: string | null;
    book_name: string;
    sale_price: number | null;
    purchase_price: number | null;
    delivery_status: string;
    created_at: string;
  }[];

  const orderName = new Map(orderRows.map((row) => [row.id, row.customer_name]));
  const paid = orderRows.reduce((sum, row) => sum + (row.paid ?? 0), 0);

  let sales = 0;
  let profit = 0;
  let delivered = 0;
  let problem = 0;

  const months = new Map<string, StatsMonth>();
  const books = new Map<string, { id: string; name: string; count: number; sales: number; profit: number }>();
  const pending: StatsSnapshot["pending"] = [];

  for (const item of itemRows) {
    const price = item.sale_price ?? 0;
    const itemProfit = price - (item.purchase_price ?? 0);

    sales += price;
    profit += itemProfit;

    if (item.delivery_status === settings.deliveredStatus) delivered += 1;
    if (item.delivery_status === settings.problemStatus) problem += 1;

    const key = monthKey(item.created_at);
    if (key) {
      const month = months.get(key) ?? { key, label: monthLabel(item.created_at), orders: 0, sales: 0, profit: 0 };
      month.sales += price;
      month.profit += itemProfit;
      months.set(key, month);
    }

    const bookKey = item.book_id ?? `name:${item.book_name}`;
    const book = books.get(bookKey) ?? { id: item.book_id ?? "", name: item.book_name || "بدون نام", count: 0, sales: 0, profit: 0 };
    book.count += 1;
    book.sales += price;
    book.profit += itemProfit;
    books.set(bookKey, book);

    if (item.delivery_status !== settings.deliveredStatus) {
      pending.push({
        orderId: item.order_id,
        customerName: orderName.get(item.order_id) ?? "",
        bookName: item.book_name,
        status: item.delivery_status,
        at: item.created_at,
      });
    }
  }

  // farnoudhosseini */ Orders per month come from the order rows, so an order with two books counts once.
  for (const row of orderRows) {
    const key = monthKey(row.created_at);
    if (!key) continue;
    const month = months.get(key) ?? { key, label: monthLabel(row.created_at), orders: 0, sales: 0, profit: 0 };
    month.orders += 1;
    months.set(key, month);
  }

  const monthly = [...months.values()].sort((a, b) => a.key.localeCompare(b.key)).slice(-12);

  return {
    range,
    from,
    totals: {
      orders: orderRows.length,
      items: itemRows.length,
      sales,
      paid,
      balance: sales - paid,
      profit,
      delivered,
      undelivered: itemRows.length - delivered,
      problem,
    },
    monthly,
    topBooks: [...books.values()].sort((a, b) => b.sales - a.sales).slice(0, 8),
    pending: pending.sort((a, b) => a.at.localeCompare(b.at)).slice(0, 20),
    lowStock: listBooks()
      .filter((book) => book.status !== "available")
      .map((book) => ({ id: book.id, name: book.name, stock: book.stock }))
      .slice(0, 20),
  };
}
