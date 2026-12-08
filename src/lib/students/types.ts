// farnoudhosseini */ Registration data model. Everything here is plain data, so replacing the local
// storage adapter with HTTP calls later never touches the screens.

export type PaymentMethod = "cash" | "pos" | "check" | "transfer";

export type Product = {
  id: string;
  title: string;
  price: number;
  active: boolean;
};

export type DestinationAccount = {
  id: string;
  bank: string;
  accountNumber: string;
  iban: string;
  branch: string;
};

export type RegistrationRules = {
  text: string;
  version: number;
  // farnoudhosseini */ Jalali date of the last edit, e.g. "1405/09/14".
  updatedAt: string;
};

// farnoudhosseini */ The fields the Excel export can print, one catalog key per column.
export type ExcelColumnKey =
  | "studentNumber"
  | "firstName"
  | "lastName"
  | "nationalCode"
  | "studentPhone"
  | "product"
  | "price"
  | "paid"
  | "remaining"
  | "status"
  | "fatherName"
  | "birthDate"
  | "school"
  | "fatherPhone"
  | "motherPhone"
  | "referrer"
  | "registrar"
  | "createdAt"
  | "rulesVersion"
  | "checkNumbers"
  | "paymentMethods"
  | "accountSummary"
  | "receiptNames";

// farnoudhosseini */ A column of the export: its data key, the header label and whether it is printed.
export type ExcelColumn = {
  key: ExcelColumnKey;
  label: string;
  enabled: boolean;
};

// farnoudhosseini */ What the student list may show in its table. "student" is the name plus avatar and
// student number, "payment" is the paid/remaining pair; the rest map one-to-one to a file field.
export type StudentColumnKey =
  | "student"
  | "studentNumber"
  | "nationalCode"
  | "studentPhone"
  | "product"
  | "price"
  | "payment"
  | "paymentPercent"
  | "documentsCount"
  | "collectionStatus"
  | "status"
  | "fatherPhone"
  | "motherPhone"
  | "school"
  | "fatherName"
  | "birthDate"
  | "referrer"
  | "registrar"
  | "createdAt";

// farnoudhosseini */ What each matched financial document may show in the documents search. The receipt
// image and the collection mark are columns of their own, so both can be switched off.
export type PaymentColumnKey =
  | "method"
  | "amount"
  | "checkNumber"
  | "trackingNumber"
  | "dueDate"
  | "sourceBank"
  | "branch"
  | "account"
  | "terminalName"
  | "receiptName"
  | "receiptImage"
  | "collected";

export type DisplayColumn<K extends string> = {
  key: K;
  label: string;
  enabled: boolean;
};

export type RegistrationSettings = {
  products: Product[];
  rules: RegistrationRules;
  accounts: DestinationAccount[];
  excelColumns: ExcelColumn[];
  // farnoudhosseini */ Who is registering right now. New files start with this name and may correct it.
  staffName: string;
  studentColumns: DisplayColumn<StudentColumnKey>[];
  paymentColumns: DisplayColumn<PaymentColumnKey>[];
};

// farnoudhosseini */ One financial document. Fields that do not belong to the chosen method stay
// empty strings instead of being optional, so the form and the review never need null checks.
export type PaymentDocument = {
  id: string;
  method: PaymentMethod;
  amount: number;
  terminalName: string;
  trackingNumber: string;
  dueDate: string;
  sourceBank: string;
  accountId: string;
  branch: string;
  checkNumber: string;
  receiptDataUrl: string;
  receiptName: string;
  // farnoudhosseini */ A confirmation mark only: it never changes the paid amount or the remaining one.
  collected: boolean;
};

export type StudentRegistration = {
  id: string;
  studentNumber: string;
  firstName: string;
  lastName: string;
  fatherName: string;
  birthDate: string;
  school: string;
  nationalCode: string;
  // farnoudhosseini */ The student's own mobile; a record can keep it empty.
  studentPhone: string;
  fatherPhone: string;
  motherPhone: string;
  referrer: string;
  // farnoudhosseini */ The account holder who took this registration, stored per file and editable.
  registrar: string;
  productId: string;
  rulesVersion: number;
  rulesAcceptedAt: string;
  studentSignature: string;
  guardianSignature: string;
  payments: PaymentDocument[];
  // farnoudhosseini */ The final checkbox: checked means the registration is complete.
  registered: boolean;
  createdAt: string;
};

export type RegistrationDraft = Omit<StudentRegistration, "id" | "studentNumber" | "createdAt">;
