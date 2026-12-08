// farnoudhosseini */ The Excel export: a catalog of the columns the panel can print, the default set and
// the CSV writer. The chosen columns live in the registration settings so they are customised, not fixed.
import { formatJalali, jalaliValue } from "@/lib/jalali";
import { enabledPaymentColumns } from "./columns";
import type { RegistrationRow } from "./filter";
import { paymentMethodLabels } from "./format";
import type {
  ExcelColumn,
  ExcelColumnKey,
  PaymentColumnKey,
  PaymentDocument,
  RegistrationSettings,
  StudentRegistration,
} from "./types";

export const excelColumnCatalog: { key: ExcelColumnKey; label: string }[] = [
  { key: "studentNumber", label: "کد دانش‌آموزی" },
  { key: "firstName", label: "نام" },
  { key: "lastName", label: "نام خانوادگی" },
  { key: "nationalCode", label: "کد ملی" },
  { key: "studentPhone", label: "شماره همراه دانش‌آموز" },
  { key: "product", label: "محصول" },
  { key: "price", label: "قیمت" },
  { key: "paid", label: "پرداخت‌شده" },
  { key: "remaining", label: "مانده" },
  { key: "status", label: "وضعیت ثبت‌نام" },
  { key: "fatherName", label: "نام پدر" },
  { key: "birthDate", label: "تاریخ تولد" },
  { key: "school", label: "مدرسه" },
  { key: "fatherPhone", label: "شماره همراه پدر" },
  { key: "motherPhone", label: "شماره همراه مادر" },
  { key: "referrer", label: "نام معرف" },
  { key: "registrar", label: "مسئول ثبت‌نام" },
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
    case "studentPhone":
      return registration.studentPhone;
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
    case "registrar":
      return registration.registrar;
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
function writeCsv(table: ExportTable, fileName: string): string | null {
  if (table.headers.length === 0) return null;

  const csv = [table.headers, ...table.body].map((line) => line.map(escapeCell).join(",")).join("\r\n");
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  return fileName;
}

export function downloadExcel(rows: RegistrationRow[], settings: RegistrationSettings | null): string | null {
  return writeCsv(buildExportTable(rows, settings), `students-${jalaliValue().replace(/\//g, "-")}.csv`);
}

// farnoudhosseini */ The financial documents have their own export, driven by the same personalization as
// the list: one row per cheque, receipt or card payment instead of one row per student.
function paymentExportValue(
  key: PaymentColumnKey,
  payment: PaymentDocument,
  registration: StudentRegistration,
  settings: RegistrationSettings | null,
): string {
  const account =
    key === "account" || key === "branch"
      ? (settings?.accounts.find((item) => item.id === payment.accountId) ?? null)
      : null;

  switch (key) {
    case "method":
      return paymentMethodLabels[payment.method];
    case "amount":
      return String(payment.amount);
    case "checkNumber":
      return payment.checkNumber;
    case "trackingNumber":
      return payment.trackingNumber;
    case "dueDate":
      return payment.dueDate ? formatJalali(payment.dueDate) : "";
    case "sourceBank":
      return payment.sourceBank;
    case "branch":
      return payment.branch || account?.branch || "";
    case "account":
      return account ? account.bank : "";
    case "terminalName":
      return payment.terminalName;
    case "receiptName":
      return payment.receiptName;
    case "collected":
      return payment.collected ? "وصول‌شده" : "وصول‌نشده";
    default:
      return registration.studentNumber;
  }
}

export function buildPaymentExportTable(
  rows: RegistrationRow[],
  settings: RegistrationSettings | null,
): ExportTable {
  const columns = enabledPaymentColumns(settings).filter((column) => column.key !== "receiptImage");

  return {
    headers: ["دانش‌آموز", "کد دانش‌آموزی", "مسئول ثبت‌نام", ...columns.map((column) => column.label)],
    body: rows.flatMap(({ registration, matchedPayments }) =>
      (matchedPayments.length > 0 ? matchedPayments : registration.payments).map((payment) => [
        `${registration.firstName} ${registration.lastName}`.trim(),
        registration.studentNumber,
        registration.registrar,
        ...columns.map((column) => paymentExportValue(column.key, payment, registration, settings)),
      ]),
    ),
  };
}

export function downloadPaymentsExcel(
  rows: RegistrationRow[],
  settings: RegistrationSettings | null,
): string | null {
  return writeCsv(
    buildPaymentExportTable(rows, settings),
    `financial-documents-${jalaliValue().replace(/\//g, "-")}.csv`,
  );
}
