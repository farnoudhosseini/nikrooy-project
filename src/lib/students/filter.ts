// farnoudhosseini */ Searching, filtering and money helpers shared by the registration list and the
// report screen. Everything works on plain arrays, so the same logic keeps working against the API.
import { jalaliValue } from "@/lib/jalali";
import { digitsToLatin, paymentMethodLabels } from "./format";
import type { PaymentDocument, RegistrationSettings, StudentRegistration } from "./types";

export type SearchMode = "info" | "financial";
export type StatusFilter = "all" | "complete" | "incomplete";
export type PaymentFilter = "all" | "paid" | "outstanding";
export type CollectionFilter = "all" | "collected" | "open";
export type DatePreset = "all" | "today" | "week" | "month" | "quarter" | "custom";

export type RegistrationFilter = {
  query: string;
  searchMode: SearchMode;
  status: StatusFilter;
  productId: string;
  payment: PaymentFilter;
  // farnoudhosseini */ The collection mark is only a confirmation, so it filters separately from payment.
  collection: CollectionFilter;
  registrar: string;
  referrer: string;
  datePreset: DatePreset;
  // farnoudhosseini */ Inclusive Jalali range, "yyyy/mm/dd"; both sides zero-padded so a string compare works.
  from: string;
  to: string;
};

export type RegistrationRow = {
  registration: StudentRegistration;
  price: number;
  paid: number;
  remaining: number;
  matchedPayments: PaymentDocument[];
};

export function emptyFilter(): RegistrationFilter {
  return {
    query: "",
    searchMode: "info",
    status: "all",
    productId: "",
    payment: "all",
    collection: "all",
    registrar: "",
    referrer: "",
    datePreset: "all",
    from: "",
    to: "",
  };
}

// farnoudhosseini */ Quick ranges are built by walking back from today in Gregorian days and then
// asking the Persian calendar for the label, so no Jalali arithmetic is needed here.
export function presetRange(preset: DatePreset, current: RegistrationFilter): { from: string; to: string } {
  const daysAgo = (days: number) => jalaliValue(new Date(Date.now() - days * 86_400_000));
  const today = jalaliValue();

  switch (preset) {
    case "today":
      return { from: today, to: today };
    case "week":
      return { from: daysAgo(7), to: today };
    case "month":
      return { from: daysAgo(30), to: today };
    case "quarter":
      return { from: daysAgo(90), to: today };
    case "custom":
      return { from: current.from || today, to: current.to || today };
    default:
      return { from: "", to: "" };
  }
}

export function paidOf(registration: StudentRegistration): number {
  return registration.payments.reduce(
    (total, payment) => total + (Number.isFinite(payment.amount) ? payment.amount : 0),
    0,
  );
}

export function priceOf(registration: StudentRegistration, settings: RegistrationSettings | null): number {
  return settings?.products.find((product) => product.id === registration.productId)?.price ?? 0;
}

// farnoudhosseini */ Persian and Arabic letters that look identical are folded so a search written with
// the other keyboard still finds the record.
function normalize(value: string): string {
  return value
    .replace(/[ي]/g, "ی")
    .replace(/[ك]/g, "ک")
    .replace(/\u200c/g, " ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function compact(value: string): string {
  return value.replace(/[\s\-/_.:،,]/g, "");
}

function matches(haystack: string, needle: string): boolean {
  if (!needle) return true;

  const text = normalize(haystack);
  if (text.includes(needle)) return true;

  const compactNeedle = compact(needle);
  return compactNeedle.length > 0 && compact(text).includes(compactNeedle);
}

function accountText(payment: PaymentDocument, settings: RegistrationSettings | null): string {
  const account = settings?.accounts.find((item) => item.id === payment.accountId);

  return [account?.bank, account?.accountNumber, account?.iban, account?.branch].filter(Boolean).join(" ");
}

function infoHaystack(registration: StudentRegistration, settings: RegistrationSettings | null): string {
  const paymentCodes = registration.payments
    .map((payment) => [payment.trackingNumber, payment.checkNumber, payment.receiptName].join(" "))
    .join(" ");

  return [
    registration.firstName,
    registration.lastName,
    `${registration.firstName} ${registration.lastName}`,
    registration.studentNumber,
    registration.nationalCode,
    registration.studentPhone,
    registration.fatherName,
    registration.school,
    registration.fatherPhone,
    registration.motherPhone,
    registration.referrer,
    registration.registrar,
    jalaliValue(new Date(registration.createdAt)),
    paymentCodes,
  ]
    .join(" ")
    .concat(" ", settings?.products.find((product) => product.id === registration.productId)?.title ?? "");
}

function paymentHaystack(payment: PaymentDocument, settings: RegistrationSettings | null): string {
  return [
    paymentMethodLabels[payment.method],
    String(payment.amount),
    payment.terminalName,
    payment.trackingNumber,
    payment.checkNumber,
    payment.dueDate,
    payment.sourceBank,
    payment.branch,
    payment.receiptName,
    accountText(payment, settings),
  ].join(" ");
}

export function buildRows(
  registrations: StudentRegistration[],
  settings: RegistrationSettings | null,
  filter: RegistrationFilter,
): RegistrationRow[] {
  const needle = normalize(digitsToLatin(filter.query));

  return registrations.flatMap((registration) => {
    const complete = registration.registered;
    if (filter.status === "complete" && !complete) return [];
    if (filter.status === "incomplete" && complete) return [];
    if (filter.productId && registration.productId !== filter.productId) return [];
    if (filter.registrar && registration.registrar !== filter.registrar) return [];
    if (filter.referrer && registration.referrer !== filter.referrer) return [];

    // farnoudhosseini */ The collection filter asks "is there a confirmed document?" and "is any document
    // still open?", so a file with a collected cheque and an open one shows up in both lists.
    const anyCollected = registration.payments.some((payment) => payment.collected);
    const anyOpen = registration.payments.some((payment) => !payment.collected);
    if (filter.collection === "collected" && !anyCollected) return [];
    if (filter.collection === "open" && !anyOpen) return [];

    const price = priceOf(registration, settings);
    const paid = paidOf(registration);
    const remaining = Math.max(price - paid, 0);

    if (filter.payment === "paid" && remaining > 0) return [];
    if (filter.payment === "outstanding" && remaining === 0) return [];

    const created = jalaliValue(new Date(registration.createdAt));
    if (filter.from && created < filter.from) return [];
    if (filter.to && created > filter.to) return [];

    const matchedPayments =
      filter.searchMode === "financial"
        ? registration.payments.filter(
            (payment) =>
              matches(paymentHaystack(payment, settings), needle) &&
              (filter.collection === "all" ||
                (filter.collection === "collected" ? payment.collected : !payment.collected)),
          )
        : [];

    if (needle) {
      const haystack =
        filter.searchMode === "info"
          ? infoHaystack(registration, settings)
          : registration.payments.map((payment) => paymentHaystack(payment, settings)).join(" ");

      if (!matches(haystack, needle)) return [];
    }

    return [{ registration, price, paid, remaining, matchedPayments }];
  });
}
