// farnoudhosseini */ The catalogs behind the two personalization screens: every field the student list
// and the financial documents list can show, plus which ones are on by default.
import type {
  DisplayColumn,
  PaymentColumnKey,
  RegistrationSettings,
  StudentColumnKey,
} from "./types";

export const studentColumnCatalog: { key: StudentColumnKey; label: string }[] = [
  { key: "student", label: "دانش‌آموز" },
  { key: "referrer", label: "معرف" },
  { key: "registrar", label: "مسئول ثبت‌نام" },
  { key: "studentNumber", label: "کد دانش‌آموزی" },
  { key: "nationalCode", label: "کد ملی" },
  { key: "studentPhone", label: "شماره همراه دانش‌آموز" },
  { key: "product", label: "محصول" },
  { key: "price", label: "قیمت محصول" },
  { key: "payment", label: "پرداخت / مانده" },
  { key: "paymentPercent", label: "درصد پرداخت" },
  { key: "documentsCount", label: "تعداد اسناد" },
  { key: "collectionStatus", label: "وضعیت وصول" },
  { key: "status", label: "وضعیت" },
  { key: "fatherPhone", label: "شماره همراه پدر" },
  { key: "motherPhone", label: "شماره همراه مادر" },
  { key: "school", label: "مدرسه" },
  { key: "fatherName", label: "نام پدر" },
  { key: "birthDate", label: "تاریخ تولد" },
  { key: "createdAt", label: "تاریخ ثبت" },
];

// farnoudhosseini */ The default list: student, referrer, registrar, product, father phone,
// paid/remaining, status and the registration date.
const defaultStudentKeys: StudentColumnKey[] = [
  "student",
  "referrer",
  "registrar",
  "product",
  "fatherPhone",
  "payment",
  "status",
  "createdAt",
];

export const paymentColumnCatalog: { key: PaymentColumnKey; label: string }[] = [
  { key: "method", label: "نوع سند" },
  { key: "amount", label: "مبلغ" },
  { key: "checkNumber", label: "شماره چک" },
  { key: "trackingNumber", label: "شماره پیگیری" },
  { key: "dueDate", label: "سررسید" },
  { key: "sourceBank", label: "بانک مبدأ" },
  { key: "branch", label: "شعبه" },
  { key: "account", label: "حساب مقصد" },
  { key: "terminalName", label: "کارتخوان" },
  { key: "receiptName", label: "نام رسید" },
  { key: "receiptImage", label: "تصویر سند" },
  { key: "collected", label: "وصول" },
];

const defaultPaymentKeys: PaymentColumnKey[] = [
  "method",
  "amount",
  "checkNumber",
  "receiptImage",
  "collected",
];

export function defaultStudentColumns(): DisplayColumn<StudentColumnKey>[] {
  return studentColumnCatalog.map((column) => ({
    ...column,
    enabled: defaultStudentKeys.includes(column.key),
  }));
}

export function defaultPaymentColumns(): DisplayColumn<PaymentColumnKey>[] {
  return paymentColumnCatalog.map((column) => ({
    ...column,
    enabled: defaultPaymentKeys.includes(column.key),
  }));
}

// farnoudhosseini */ A stored list may be missing a key that the catalog gained later, so the catalog is
// the source of truth: known keys keep their saved order and label, new keys are appended switched off.
export function mergeColumns<K extends string>(
  catalog: { key: K; label: string }[],
  stored: DisplayColumn<K>[] | undefined,
  fallback: DisplayColumn<K>[],
): DisplayColumn<K>[] {
  if (!stored || stored.length === 0) return fallback;

  const known = stored.filter((column) => catalog.some((item) => item.key === column.key));
  const missing = catalog
    .filter((item) => !known.some((column) => column.key === item.key))
    .map((item) => ({ ...item, enabled: false }));

  return [...known, ...missing];
}

export function enabledStudentColumns(settings: RegistrationSettings | null): DisplayColumn<StudentColumnKey>[] {
  const columns = settings?.studentColumns?.length ? settings.studentColumns : defaultStudentColumns();

  return columns.filter((column) => column.enabled);
}

export function enabledPaymentColumns(settings: RegistrationSettings | null): DisplayColumn<PaymentColumnKey>[] {
  const columns = settings?.paymentColumns?.length ? settings.paymentColumns : defaultPaymentColumns();

  return columns.filter((column) => column.enabled);
}
