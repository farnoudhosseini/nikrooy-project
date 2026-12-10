// farnoudhosseini */ Shared types of the library module. The server service is the only writer; screens
// read these shapes from server actions.
export type BookStatus = "available" | "low" | "out";

export type BookRow = {
  id: string;
  name: string;
  purchasePrice: number | null;
  active: boolean;
  version: number;
  stock: number;
  sold: number;
  status: BookStatus;
};

export type StockMoveKind = "initial" | "in" | "adjust" | "sale" | "return";

export type StockMove = {
  id: string;
  bookId: string;
  kind: StockMoveKind;
  qty: number;
  note: string;
  at: string;
};

export type DeliveryEvent = {
  id: string;
  itemId: string;
  fromStatus: string;
  toStatus: string;
  at: string;
};

export type OrderItem = {
  id: string;
  bookId: string | null;
  bookName: string;
  salePrice: number | null;
  salePriceRaw: string;
  purchasePrice: number | null;
  deliveryStatus: string;
  deliveredAt: string | null;
  stockApplied: boolean;
  events: DeliveryEvent[];
};

export type DeliverySummary = "none" | "partial" | "all" | "problem" | "empty";

export type OrderRow = {
  id: string;
  customerId: string | null;
  customerName: string;
  grade: string;
  field: string;
  city: string;
  phone: string;
  paid: number | null;
  paidRaw: string;
  preorder: boolean;
  preorderRaw: string;
  status: string;
  version: number;
  total: number;
  balance: number | null;
  createdAt: string;
  deletedAt: string | null;
  imported: boolean;
  deliverySummary: DeliverySummary;
  deliveredCount: number;
  itemCount: number;
  warnings: string[];
  items: OrderItem[];
};

export type OrderFilters = {
  search?: string;
  grade?: string;
  field?: string;
  city?: string;
  status?: string;
  bookId?: string;
  deliveryStatus?: string;
  deliveryView?: "" | "open" | "partial" | "all" | "problem";
  preorder?: "" | "yes" | "no";
  needsReview?: boolean;
  hasBalance?: boolean;
  deleted?: boolean;
  sort?: "date" | "total" | "balance" | "name";
  dir?: "asc" | "desc";
  page?: number;
};

export type OrdersResult = {
  rows: OrderRow[];
  page: number;
  pages: number;
  total: number;
  summary: {
    count: number;
    sales: number;
    paid: number;
    balance: number;
    preorder: number;
    cancelled: number;
    needsReview: number;
  };
  options: {
    grades: string[];
    fields: string[];
    cities: string[];
    statuses: string[];
    deliveryStatuses: string[];
    books: { id: string; name: string }[];
  };
};

export type Settings = {
  orderStatuses: string[];
  deliveryStatuses: string[];
  cancelStatus: string;
  deliveredStatus: string;
  problemStatus: string;
  lowStockThreshold: number;
};

export type OrderInput = {
  customerName: string;
  grade: string;
  field: string;
  city: string;
  phone: string;
  status: string;
  paid: string;
  preorder: boolean;
  items: {
    bookId: string;
    bookName: string;
    salePrice: string;
    deliveryStatus: string;
  }[];
};

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; code?: "conflict" | "validation" };

