// farnoudhosseini */ Types of the customer file only. Money and delivery totals come from live orders.
import type { OrderRow } from "./types";

export type CustomerRow = {
  id: string;
  name: string;
  grade: string;
  field: string;
  city: string;
  phone: string;
  orders: number;
  delivered: number;
  total: number;
  paid: number;
  balance: number;
  lastOrderAt: string | null;
};

export type CustomerProfile = {
  customer: CustomerRow;
  orders: OrderRow[];
};

export type DuplicateGroup = {
  key: string;
  reason: "phone" | "name";
  customers: CustomerRow[];
};
