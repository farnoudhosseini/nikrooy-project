// farnoudhosseini */ Customer file of the library module: one row per person with money and delivery totals
// of live orders, duplicate detection, and a merge that keeps every order and never deletes a row.
import { getDb, withTransaction } from "./db";
import { normalizePhone, normalizeText, storedPhone } from "./normalize";
import { getSettings, ordersOfCustomer } from "./service";
import type { ActionResult } from "./types";
import type { CustomerProfile, CustomerRow, DuplicateGroup } from "./customer-types";

type CustomerStatsSql = {
  id: string;
  name: string;
  grade: string;
  field: string;
  city: string;
  phone: string;
  order_count: number;
  total: number;
  paid: number;
  delivered: number;
  last_at: string | null;
};

// farnoudhosseini */ Cancelled and deleted orders never count in a customer total. Each ? is one rule.
const SELECT_CUSTOMERS = `
  SELECT c.id, c.name, c.grade, c.field, c.city, c.phone,
         (SELECT COUNT(*) FROM orders o
           WHERE o.customer_id = c.id AND o.deleted_at IS NULL AND o.status <> ?) AS order_count,
         (SELECT COALESCE(SUM(i.sale_price), 0)
            FROM order_items i JOIN orders o ON o.id = i.order_id
           WHERE o.customer_id = c.id AND o.deleted_at IS NULL AND o.status <> ?) AS total,
         (SELECT COALESCE(SUM(o.paid), 0) FROM orders o
           WHERE o.customer_id = c.id AND o.deleted_at IS NULL AND o.status <> ?) AS paid,
         (SELECT COUNT(*)
            FROM order_items i JOIN orders o ON o.id = i.order_id
           WHERE o.customer_id = c.id AND o.deleted_at IS NULL AND o.status <> ? AND i.delivery_status = ?) AS delivered,
         (SELECT MAX(o.created_at) FROM orders o
           WHERE o.customer_id = c.id AND o.deleted_at IS NULL) AS last_at
    FROM customers c
   WHERE c.merged_into IS NULL
   ORDER BY c.name`;

function loadCustomerRows(): CustomerRow[] {
  const settings = getSettings();
  const rows = getDb()
    .prepare(SELECT_CUSTOMERS)
    .all(
      settings.cancelStatus,
      settings.cancelStatus,
      settings.cancelStatus,
      settings.cancelStatus,
      settings.deliveredStatus,
    ) as CustomerStatsSql[];

  return rows.map((row) => {
    const total = Number(row.total);
    const paid = Number(row.paid);

    return {
      id: row.id,
      name: row.name,
      grade: row.grade,
      field: row.field,
      city: row.city,
      phone: row.phone,
      orders: Number(row.order_count),
      delivered: Number(row.delivered),
      total,
      paid,
      balance: total - paid,
      lastOrderAt: row.last_at,
    } satisfies CustomerRow;
  });
}

export function listCustomers(input: { search?: string; onlyDebt?: boolean; onlyPhoneless?: boolean } = {}): CustomerRow[] {
  const search = normalizeText(input.search);
  const phoneSearch = normalizePhone(input.search);

  return loadCustomerRows()
    .filter((customer) => (input.onlyDebt ? customer.balance > 0 : true))
    .filter((customer) => (input.onlyPhoneless ? !customer.phone.trim() : true))
    .filter((customer) => {
      if (!search) return true;
      if (phoneSearch && normalizePhone(customer.phone) === phoneSearch) return true;

      return normalizeText([customer.name, customer.city, customer.grade, customer.field, customer.phone].join(" "))
        .includes(search);
    });
}

export function customerProfile(id: string): CustomerProfile | null {
  const customer = loadCustomerRows().find((row) => row.id === id);
  if (!customer) return null;

  return { customer, orders: ordersOfCustomer(id) };
}

// farnoudhosseini */ Two people with one phone, or two people with one name and no phone, are likely one file.
export function duplicateCustomers(): DuplicateGroup[] {
  const customers = loadCustomerRows();
  const groups: DuplicateGroup[] = [];

  const byPhone = new Map<string, CustomerRow[]>();
  for (const customer of customers) {
    const phone = normalizePhone(customer.phone);
    if (!phone) continue;
    const list = byPhone.get(phone) ?? [];
    list.push(customer);
    byPhone.set(phone, list);
  }

  for (const [phone, list] of byPhone) {
    if (list.length > 1) groups.push({ key: `phone:${phone}`, reason: "phone", customers: list });
  }

  const byName = new Map<string, CustomerRow[]>();
  for (const customer of customers) {
    if (normalizePhone(customer.phone)) continue;
    const name = normalizeText(customer.name);
    if (!name) continue;
    const list = byName.get(name) ?? [];
    list.push(customer);
    byName.set(name, list);
  }

  for (const [name, list] of byName) {
    if (list.length > 1) groups.push({ key: `name:${name}`, reason: "name", customers: list });
  }

  return groups;
}

export function saveCustomer(input: {
  id: string;
  name: string;
  grade: string;
  field: string;
  city: string;
  phone: string;
}): ActionResult {
  const name = input.name.trim();
  if (!name) return { ok: false, error: "نام مشتری الزامی است." };

  const phone = storedPhone(input.phone);
  const timestamp = new Date().toISOString();
  const db = getDb();

  const current = db.prepare("SELECT id, merged_into FROM customers WHERE id = ? AND merged_into IS NULL").get(input.id) as
    | { id: string; merged_into: string | null }
    | undefined;
  if (!current) return { ok: false, error: "این مشتری پیدا نشد." };

  db.prepare(
    `UPDATE customers SET name = ?, name_norm = ?, grade = ?, field = ?, city = ?, phone = ?, phone_norm = ?,
       updated_at = ? WHERE id = ?`,
  ).run(
    name,
    normalizeText(name),
    input.grade.trim(),
    input.field.trim(),
    input.city.trim(),
    phone,
    normalizePhone(phone),
    timestamp,
    input.id,
  );

  return { ok: true, data: undefined };
}

// farnoudhosseini */ Merge moves the orders to the target file and hides the source rows. Nothing is deleted,
// so an order still shows the name it had when it was written.
export function mergeCustomers(targetId: string, sourceIds: string[]): ActionResult<{ moved: number }> {
  const sources = [...new Set(sourceIds.filter((id) => id && id !== targetId))];
  if (!sources.length) return { ok: false, error: "حداقل یک پروندهٔ دیگر برای ادغام لازم است." };

  try {
    return withTransaction((tx) => {
      const target = tx.prepare("SELECT id, name, grade, field, city, phone FROM customers WHERE id = ? AND merged_into IS NULL").get(targetId) as
        | { id: string; name: string; grade: string; field: string; city: string; phone: string }
        | undefined;
      if (!target) return { ok: false as const, error: "پروندهٔ مقصد پیدا نشد." };

      const timestamp = new Date().toISOString();
      const fill = { grade: target.grade, field: target.field, city: target.city, phone: target.phone };
      let moved = 0;

      for (const sourceId of sources) {
        const source = tx.prepare("SELECT id, grade, field, city, phone FROM customers WHERE id = ? AND merged_into IS NULL").get(sourceId) as
          | { id: string; grade: string; field: string; city: string; phone: string }
          | undefined;
        if (!source) continue;

        if (!fill.grade) fill.grade = source.grade;
        if (!fill.field) fill.field = source.field;
        if (!fill.city) fill.city = source.city;
        if (!fill.phone) fill.phone = source.phone;

        moved += Number(
          (
            tx.prepare("UPDATE orders SET customer_id = ?, updated_at = ? WHERE customer_id = ?").run(targetId, timestamp, sourceId) as {
              changes: number;
            }
          ).changes ?? 0,
        );

        tx.prepare("UPDATE customers SET merged_into = ?, updated_at = ? WHERE id = ?").run(targetId, timestamp, sourceId);
      }

      tx.prepare(
        "UPDATE customers SET grade = ?, field = ?, city = ?, phone = ?, phone_norm = ?, updated_at = ? WHERE id = ?",
      ).run(fill.grade, fill.field, fill.city, fill.phone, normalizePhone(fill.phone), timestamp, targetId);

      return { ok: true as const, data: { moved } };
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ادغام انجام نشد." };
  }
}
