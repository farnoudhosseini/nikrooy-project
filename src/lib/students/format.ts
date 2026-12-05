// farnoudhosseini */ Formatting, labels and validation shared by the registration screens.
import { formatCount } from "@/lib/persian-date";
import type { PaymentMethod } from "./types";

export const paymentMethodLabels: Record<PaymentMethod, string> = {
  cash: "نقد",
  pos: "کارتخوان",
  check: "چک",
  transfer: "کارت به کارت",
};

export const paymentMethods: { id: PaymentMethod; label: string; hint: string }[] = [
  { id: "cash", label: "نقد", hint: "بدون جزئیات اضافه" },
  { id: "pos", label: "کارتخوان", hint: "کارتخوان، مبلغ و شماره پیگیری" },
  { id: "check", label: "چک", hint: "سررسید، بانک مبدأ و مقصد، شماره چک" },
  { id: "transfer", label: "کارت به کارت", hint: "کارت مقصد و مبلغ" },
];

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

// farnoudhosseini */ Typed Persian/Arabic digits become Latin before validation and storage.
export function digitsToLatin(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String(PERSIAN_DIGITS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(ARABIC_DIGITS.indexOf(digit)));
}

export function digitsOnly(value: string): string {
  return digitsToLatin(value).replace(/\D/g, "");
}

export function formatToman(value: number): string {
  return `${formatCount(value)} تومان`;
}

// farnoudhosseini */ Two decimals are never needed, so the percentage stays a whole number.
export function formatPercent(value: number): string {
  return `${formatCount(Math.round(value))}٪`;
}

export function nationalCodeError(value: string): string | null {
  if (!/^\d{10}$/.test(value)) return "کد ملی باید ۱۰ رقم باشد.";
  if (/^(\d)\1{9}$/.test(value)) return "این کد ملی معتبر نیست.";

  const digits = value.split("").map(Number);
  const control = digits[9] ?? 0;
  const sum = digits.slice(0, 9).reduce((total, digit, index) => total + digit * (10 - index), 0);
  const remainder = sum % 11;
  const expected = remainder < 2 ? remainder : 11 - remainder;

  return control === expected ? null : "این کد ملی معتبر نیست.";
}

export function mobileError(value: string): string | null {
  if (!/^09\d{9}$/.test(value)) return "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.";

  return null;
}

export function fullName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`.trim();
}
