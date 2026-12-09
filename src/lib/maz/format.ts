// farnoudhosseini */ Money and Jalali display for the library module. Amounts are whole tomans and are
// always stored as integers, never as floating point.
import { toPersianDigits } from "@/lib/persian-date";

export function formatToman(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return toPersianDigits(value.toLocaleString("en-US"));
}

export function formatTomanWithUnit(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${formatToman(value)} تومان`;
}

// farnoudhosseini */ Grouped input value while typing, e.g. 1250000 -> "۱,۲۵۰,۰۰۰".
export function groupedDigits(value: string): string {
  const digits = value.replace(/[^\d۰-۹٠-٩]/g, "");
  if (!digits) return "";

  const latin = toPersianDigits(digits).replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)));

  return toPersianDigits(latin.replace(/\B(?=(\d{3})+(?!\d))/g, ","));
}

// farnoudhosseini */ ISO timestamp to "۱۴۰۵/۰۸/۰۴" plus the clock, in the Tehran time zone.
export function formatJalaliDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";

  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";

  const formatter = new Intl.DateTimeFormat("fa-IR-u-nu-latn", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "00";

  return `${toPersianDigits(`${pick("year")}/${pick("month")}/${pick("day")}`)} — ${toPersianDigits(`${pick("hour")}:${pick("minute")}`)}`;
}

export function formatJalaliDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return formatJalaliDateTime(iso).split(" — ")[0] ?? "—";
}

export const TEHRAN_TIME_ZONE = "Asia/Tehran";
