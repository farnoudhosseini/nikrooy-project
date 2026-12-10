// farnoudhosseini */ Rules of the library module on a throwaway database: stock, delivery of each book, cancel,
// bulk delivery and the soft delete. The tests never touch the real archive.
import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const folder = mkdtempSync(join(tmpdir(), "maz-rules-"));
process.env.MAZ_DB_PATH = join(folder, "rules.sqlite");

const service = await import("./service");
const settings = service.getSettings();

function createBook(name: string, stock: number): string {
  const result = service.saveBook({ name, purchasePrice: "100000", active: true, initialStock: String(stock) });
  if (!result.ok) throw new Error(result.error);

  return result.data.id;
}

function stockOf(id: string): number {
  return service.listBooks({ includeInactive: true }).find((book) => book.id === id)?.stock ?? -1;
}

function createOrder(items: { id: string; name: string }[]): string {
  const result = service.saveOrder({
    customerName: "دانش‌آموز آزمون",
    grade: "دهم",
    field: "ریاضی",
    city: "تهران",
    phone: "09120000000",
    status: settings.orderStatuses[0] ?? "ثبت‌شده",
    paid: "",
    preorder: false,
    items: items.map((item) => ({ bookId: item.id, bookName: item.name, salePrice: "150000", deliveryStatus: settings.deliveryStatuses[0] ?? "تحویل داده نشده" })),
  });

  if (!result.ok) throw new Error(result.error);

  return result.data.id;
}

afterAll(() => {
  try {
    rmSync(folder, { recursive: true, force: true });
  } catch {
    // farnoudhosseini */ Windows can keep the file open for a moment; the temp folder is cleaned by the system.
  }
});

test("موجودی اولیه ثبت می‌شود و نام تکراری با فاصله یا «ي» رد می‌شود", () => {
  const id = createBook("ریاضی دهم آزمون", 5);
  expect(stockOf(id)).toBe(5);

  const duplicate = service.saveBook({ name: "ریاضی  دهم آزمون", purchasePrice: "", active: true });
  expect(duplicate.ok).toBe(false);
});

test("ثبت سفارش موجودی را کم می‌کند و تحویل هر کتاب موجودی را تغییر نمی‌دهد", () => {
  const first = createBook("فیزیک یازدهم آزمون", 3);
  const second = createBook("شیمی دوازدهم آزمون", 2);
  const orderId = createOrder([
    { id: first, name: "فیزیک یازدهم آزمون" },
    { id: second, name: "شیمی دوازدهم آزمون" },
  ]);

  expect(stockOf(first)).toBe(2);
  expect(stockOf(second)).toBe(1);

  const order = service.getOrder(orderId);
  const item = order?.items[0];
  if (!item) throw new Error("سفارش بدون قلم ساخته شد.");

  expect(service.setItemDelivery(orderId, item.id, settings.deliveredStatus).ok).toBe(true);
  expect(stockOf(first)).toBe(2);

  const after = service.getOrder(orderId);
  expect(after?.deliverySummary).toBe("partial");
  expect(after?.deliveredCount).toBe(1);
});

test("لغو سفارش فقط موجودی کتاب تحویل‌نشده را برمی‌گرداند", () => {
  const delivered = createBook("کتاب تحویل‌شده آزمون", 4);
  const pending = createBook("کتاب در انتظار آزمون", 4);
  const orderId = createOrder([
    { id: delivered, name: "کتاب تحویل‌شده آزمون" },
    { id: pending, name: "کتاب در انتظار آزمون" },
  ]);

  const order = service.getOrder(orderId);
  const firstItem = order?.items[0];
  if (!firstItem) throw new Error("سفارش بدون قلم ساخته شد.");

  service.setItemDelivery(orderId, firstItem.id, settings.deliveredStatus);

  const current = service.getOrder(orderId);
  if (!current) throw new Error("سفارش پیدا نشد.");

  expect(service.setOrderStatus(orderId, settings.cancelStatus, current.version).ok).toBe(true);
  expect(stockOf(delivered)).toBe(3);
  expect(stockOf(pending)).toBe(4);

  const cancelled = service.getOrder(orderId);
  if (!cancelled) throw new Error("سفارش پیدا نشد.");

  expect(service.setOrderStatus(orderId, settings.orderStatuses[0] ?? "ثبت‌شده", cancelled.version).ok).toBe(true);
  expect(stockOf(pending)).toBe(3);
});

test("تحویل همهٔ کتاب‌های سفارش با یک کلیک انجام می‌شود", () => {
  const first = createBook("کتاب گروهی یک آزمون", 2);
  const second = createBook("کتاب گروهی دو آزمون", 2);
  const orderId = createOrder([
    { id: first, name: "کتاب گروهی یک آزمون" },
    { id: second, name: "کتاب گروهی دو آزمون" },
  ]);

  const order = service.getOrder(orderId);
  if (!order) throw new Error("سفارش پیدا نشد.");

  const result = service.deliverAllItems(orderId, order.version);
  expect(result.ok).toBe(true);
  if (result.ok) expect(result.data.changed).toBe(2);

  const after = service.getOrder(orderId);
  expect(after?.deliverySummary).toBe("all");
  expect(stockOf(first)).toBe(1);
});

test("حذف سفارش موجودی را برمی‌گرداند و بازگردانی دوباره کم می‌کند", () => {
  const book = createBook("کتاب حذف آزمون", 3);
  const orderId = createOrder([{ id: book, name: "کتاب حذف آزمون" }]);
  expect(stockOf(book)).toBe(2);

  expect(service.deleteOrder(orderId).ok).toBe(true);
  expect(stockOf(book)).toBe(3);

  expect(service.restoreOrder(orderId).ok).toBe(true);
  expect(stockOf(book)).toBe(2);
});
