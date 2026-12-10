"use server";

// farnoudhosseini */ Server actions of the library module. Screens never touch SQL; they call these and get
// plain objects, so the same rules hold when this module moves behind an HTTP API later.
import {
  addStock,
  bookMoves,
  dashboard,
  deleteOrder,
  deliverAllItems,
  getOrder,
  getSettings,
  listBooks,
  listOrders,
  restoreOrder,
  saveBook,
  saveOrder,
  saveSettings,
  setItemDelivery,
  setOrderStatus,
  setPreorder,
} from "./service";
import type { OrderFilters, OrderInput, Settings, StockMoveKind } from "./types";

export async function loadBooksAction(input: { search?: string; status?: string; includeInactive?: boolean }) {
  return listBooks(input);
}

export async function saveBookAction(input: {
  id?: string;
  name: string;
  purchasePrice: string;
  active: boolean;
  initialStock?: string;
}) {
  return saveBook(input);
}

export async function addStockAction(input: {
  bookId: string;
  kind: StockMoveKind;
  qty: string;
  reason: string;
  newPurchasePrice?: string;
}) {
  return addStock(input);
}

export async function bookMovesAction(bookId: string) {
  return bookMoves(bookId);
}

export async function loadOrdersAction(filters: OrderFilters) {
  return listOrders(filters);
}

export async function getOrderAction(id: string) {
  return getOrder(id);
}

export async function saveOrderAction(input: OrderInput, orderId?: string, version?: number) {
  return saveOrder(input, orderId, version);
}

export async function setItemDeliveryAction(orderId: string, itemId: string, status: string) {
  return setItemDelivery(orderId, itemId, status);
}

export async function deliverAllItemsAction(orderId: string, version: number) {
  return deliverAllItems(orderId, version);
}

export async function setPreorderAction(orderId: string, value: boolean, version: number) {
  return setPreorder(orderId, value, version);
}

export async function setOrderStatusAction(
  orderId: string,
  status: string,
  version: number,
  returnDeliveredItemIds: string[] = [],
) {
  return setOrderStatus(orderId, status, version, returnDeliveredItemIds);
}

export async function deleteOrderAction(orderId: string) {
  return deleteOrder(orderId);
}

export async function restoreOrderAction(orderId: string) {
  return restoreOrder(orderId);
}

export async function loadSettingsAction(): Promise<Settings> {
  return getSettings();
}

export async function saveSettingsAction(input: {
  orderStatuses: string[];
  deliveryStatuses: string[];
  lowStockThreshold: number;
}) {
  return saveSettings(input);
}

export async function dashboardAction() {
  return dashboard();
}
