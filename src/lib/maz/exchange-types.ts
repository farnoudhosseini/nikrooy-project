// farnoudhosseini */ Types of the Excel exchange only: one import preview and one export request.
export type BookImportRow = {
  line: number;
  name: string;
  purchasePrice: string;
  stock: string;
  active: boolean;
  state: "new" | "existing" | "error";
  message: string;
};

export type ImportPreview = {
  batchId: string;
  fileName: string;
  fingerprint: string;
  rows: BookImportRow[];
  summary: { total: number; ready: number; existing: number; error: number };
  appliedAt: string | null;
};

export type ImportResult = { created: number; skipped: number; failures: string[] };

export type ExportKind = "books" | "orders" | "customers" | "pending";
