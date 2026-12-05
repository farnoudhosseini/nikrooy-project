// farnoudhosseini */ Formats dates with the built-in Persian calendar; no extra date dependency.
const dateFormatter = new Intl.DateTimeFormat("fa-IR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const shortDateFormatter = new Intl.DateTimeFormat("fa-IR", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

function partOf(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes) {
  return parts.find((part) => part.type === type)?.value ?? "";
}

// farnoudhosseini */ "دوشنبه، ۹ آذر ۱۴۰۵"
export function formatPersianDate(date: Date = new Date()): string {
  const parts = dateFormatter.formatToParts(date);
  return `${partOf(parts, "weekday")}، ${partOf(parts, "day")} ${partOf(parts, "month")} ${partOf(parts, "year")}`;
}

// farnoudhosseini */ "دوشنبه ۹ آذر"
export function formatPersianShortDate(date: Date = new Date()): string {
  const parts = shortDateFormatter.formatToParts(date);
  return `${partOf(parts, "weekday")} ${partOf(parts, "day")} ${partOf(parts, "month")}`;
}

export type DayPeriod = "morning" | "noon" | "evening" | "night";

// farnoudhosseini */ Night starts at 17:00 and runs until 05:00, matching the hero sky theme.
export function getDayPeriod(date: Date = new Date()): DayPeriod {
  const hour = date.getHours();

  if (hour >= 5 && hour < 11) return "morning";
  if (hour >= 11 && hour < 15) return "noon";
  if (hour >= 15 && hour < 17) return "evening";

  return "night";
}

// farnoudhosseini */ Minutes since midnight; drives the hero's sun orbit.
export function getDayMinutes(date: Date = new Date()): number {
  return date.getHours() * 60 + date.getMinutes();
}

// farnoudhosseini */ Greeting that matches the current part of the day.
export const greetingByPeriod: Record<DayPeriod, string> = {
  morning: "صبح بخیر",
  noon: "وقت بخیر",
  evening: "عصر بخیر",
  night: "شب بخیر",
};

export function formatCount(value: number): string {
  return value.toLocaleString("fa-IR");
}

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

// farnoudhosseini */ Renders inline Latin strings (e.g. time inputs) with Persian digits.
export function toPersianDigits(value: string): string {
  return value.replace(/\d/g, (digit) => FA_DIGITS[Number(digit)] ?? digit);
}
