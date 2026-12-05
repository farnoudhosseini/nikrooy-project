// farnoudhosseini */ Jalali dates without a new dependency: the panel only needs today's date,
// a formatted label and the number of days in a month for the date selects.
import { toPersianDigits } from "./persian-date";

export const JALALI_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
] as const;

export type JalaliDate = {
  year: number;
  month: number;
  day: number;
};

const jalaliFormatter = new Intl.DateTimeFormat("fa-IR-u-nu-latn", {
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

const pad = (value: number) => String(value).padStart(2, "0");

// farnoudhosseini */ Reads the browser's Persian calendar, so the panel never drifts on leap years.
export function todayJalali(date: Date = new Date()): JalaliDate {
  const parts = jalaliFormatter.formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);

  return { year: pick("year"), month: pick("month"), day: pick("day") };
}

// farnoudhosseini */ Stored shape: "1405/09/14".
export function jalaliValue(date: Date = new Date()): string {
  const { year, month, day } = todayJalali(date);
  return `${year}/${pad(month)}/${pad(day)}`;
}

export function parseJalali(value: string): JalaliDate | null {
  const match = /^(\d{4})\/(\d{2})\/(\d{2})$/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > daysInJalaliMonth(year, month)) return null;

  return { year, month, day };
}

// farnoudhosseini */ Months 1-6 have 31 days, 7-11 have 30; Esfand has 29 unless the year is a
// leap year in the 33-year cycle, which is the rule the Persian calendar follows.
export function daysInJalaliMonth(year: number, month: number): number {
  if (month <= 6) return 31;
  if (month <= 11) return 30;

  return isJalaliLeapYear(year) ? 30 : 29;
}

export function isJalaliLeapYear(year: number): boolean {
  return [1, 5, 9, 13, 17, 22, 26, 30].includes(year % 33);
}

// farnoudhosseini */ "۱۴ مرداد ۱۳۹۰" for cards and tables; falls back to the raw value.
export function formatJalali(value: string): string {
  const parsed = parseJalali(value);
  if (!parsed) return value || "—";

  return `${toPersianDigits(String(parsed.day))} ${JALALI_MONTHS[parsed.month - 1]} ${toPersianDigits(String(parsed.year))}`;
}
