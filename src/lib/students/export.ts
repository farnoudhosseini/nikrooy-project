// farnoudhosseini */ The Excel export: a catalog of the columns the panel can print, the default set and
// the CSV writer. The chosen columns live in the registration settings so they are customised, not fixed.
import { jalaliValue } from "@/lib/jalali";
import type { RegistrationRow } from "./filter";
import { paymentMethodLabels } from "./format";
import type { ExcelColumn, ExcelColumnKey, RegistrationSettings } from "./types";

export const excelColumnCatalog: { key: ExcelColumnKey; label: string }[] = [
  { key: "studentNumber", label: "شماره دانش‌آموز" },
  { key: "firstName", label: "نام" },
  { key: "lastName", label: "نام خانوادگی" },
  { key: "nationalCode", label: "کد ملی" },
  { key: "product", label: "محصول" },
  { key: "price", label: "قیمت" },
  { key: "paid", label: "پرداخت‌شده" },
  { key: "remaining", label: "مانده" },
  { key: "status", label: "وضعیت ثبت‌نام" },
  { key: "fatherName", label: "نام پدر" },
  { key: "birthDate", label: "تاریخ تولد" },
  { key: "school", label: "مدرسه" },
  { key: "fatherPhone", label: "شماره پدر" },
  { key: "motherPhone", label: "شماره مادر" },
  { key: "referrer", label: "نام معرف" },
  { key: "createdAt", label: "تاریخ ثبت" },
  { key: "rulesVersion", label: "نسخهٔ قوانین" },
  { key: "checkNumbers", label: "شمارهٔ چک‌ها" },
  { key: "paymentMethods", label: "روش‌های پرداخت" },
  { key: "accountSummary", label: "حساب‌های مقصد" },
  { key: "receiptNames", label: "اسناد و رسیدها" },
];

// farnoudhosseini */ The first export of the request: number, name, last name, national code, product, price.
const defaultEnabledKeys: ExcelColumnKey[] = ["studentNumber", "firstName", "lastName", "nationalCode", "product", "price"];

export function defaultExcelColumns(): ExcelColumn[] {
  return excelColumnCatalog.map((column) => ({
    ...column,
    enabled: defaultEnabledKeys.includes(column.key),
  }));
}

export function enabledColumns(settings: RegistrationSettings | null): ExcelColumn[] {
  const columns = settings?.excelColumns?.length ? settings.excelColumns : defaultExcelColumns();

  return columns.filter((column) => column.enabled);
}

export function exportValue(key: ExcelColumnKey, row: RegistrationRow, settings: RegistrationSettings | null): string {
  const { registration, price, paid, remaining } = row;
  const product = settings?.products.find((item) => item.id === registration.productId);
  const accountBanks = registration.payments
    .map((payment) =>
      payment.accountId
        ? (settings?.accounts.find((account) => account.id === payment.accountId)?.bank ?? "")
        : payment.sourceBank,
    )
    .filter((bank) => bank.length > 0);

  switch (key) {
    case "studentNumber":
      return registration.studentNumber;
    case "firstName":
      return registration.firstName;
    case "lastName":
      return registration.lastName;
    case "nationalCode":
      return registration.nationalCode;
    case "product":
      return product?.title ?? "";
    case "price":
      return String(price);
    case "paid":
      return String(paid);
    case "remaining":
      return String(remaining);
    case "status":
      return registration.registered ? "ثبت‌نام کامل" : "ناقص";
    case "fatherName":
      return registration.fatherName;
    case "birthDate":
      return registration.birthDate;
    case "school":
      return registration.school;
    case "fatherPhone":
      return registration.fatherPhone;
    case "motherPhone":
      return registration.motherPhone;
    case "referrer":
      return registration.referrer;
    case "createdAt":
      return jalaliValue(new Date(registration.createdAt));
    case "rulesVersion":
      return String(registration.rulesVersion);
    case "checkNumbers":
      return registration.payments
        .filter((payment) => payment.method === "check" && payment.checkNumber)
        .map((payment) => payment.checkNumber)
        .join(" / ");
    case "paymentMethods":
      return [...new Set(registration.payments.map((payment) => paymentMethodLabels[payment.method]))].join(" / ");
    case "accountSummary":
      return [...new Set(accountBanks)].join(" / ");
    case "receiptNames":
      return registration.payments
        .map((payment) => payment.receiptName)
        .filter((name) => name.length > 0)
        .join(" / ");
    default:
      return "";
  }
}

export type ExportTable = {
  headers: string[];
  body: string[][];
};

// farnoudhosseini */ One table builder for both the download and the on-screen preview, so what the user
// sees is exactly what the file contains.
export function buildExportTable(rows: RegistrationRow[], settings: RegistrationSettings | null): ExportTable {
  const columns = enabledColumns(settings);

  return {
    headers: columns.map((column) => column.label),
    body: rows.map((row) => columns.map((column) => exportValue(column.key, row, settings))),
  };
}

function escapeCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

// farnoudhosseini */ A UTF-8 BOM in front of the CSV is what makes Excel show Persian text correctly.
// Returns the file name so the caller can tell the user what was downloaded.
export function downloadExcel(rows: RegistrationRow[], settings: RegistrationSettings | null): string | null {
  const table = buildExportTable(rows, settings);
  if (table.headers.length === 0) return null;

  const csv = [table.headers, ...table.body].map((line) => line.map(escapeCell).join(",")).join("\r\n");
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const fileName = `students-${jalaliValue().replace(/\//g, "-")}.csv`;

  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  return fileName;
}
