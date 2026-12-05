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

export type RegistrationSettings = {
  products: Product[];
  rules: RegistrationRules;
  accounts: DestinationAccount[];
  excelColumns: ExcelColumn[];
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
  fatherPhone: string;
  motherPhone: string;
  referrer: string;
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
