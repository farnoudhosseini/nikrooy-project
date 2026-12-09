// farnoudhosseini */ Text, phone and number rules shared by the server and the screens. They never
// change the stored text; they only build the normalised form used for search and duplicate checks.
const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

export function toLatinDigits(value: string): string {
  return String(value)
    .replace(/[۰-۹]/g, (digit) => String(FA_DIGITS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(AR_DIGITS.indexOf(digit)));
}

export function toPersianDigits(value: string): string {
  return String(value).replace(/\d/g, (digit) => FA_DIGITS[Number(digit)] ?? digit);
}

// farnoudhosseini */ "ي/ك" fix, zero-width fix, collapsed spaces and lower case for comparisons only.
export function normalizeText(value: string | null | undefined): string {
  return String(value ?? "")
    .replace(/[يﯼﻯ]/g, "ی")
    .replace(/[كﮐﻙ]/g, "ک")
    .replace(/\u200c/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

// farnoudhosseini */ 09123456789: Latin digits, no separators, 98/0098 prefix fixed, missing leading zero added.
export function normalizePhone(value: string | null | undefined): string {
  const raw = normalizeText(value);
  if (!raw) return "";

  let digits = toLatinDigits(raw).replace(/[^\d+]/g, "");

  if (digits.startsWith("+98")) digits = `0${digits.slice(3)}`;
  else if (digits.startsWith("0098")) digits = `0${digits.slice(4)}`;
  else if (digits.startsWith("98") && digits.length === 12) digits = `0${digits.slice(2)}`;
  else if (/^9\d{9}$/.test(digits)) digits = `0${digits}`;

  return /^0\d{10}$/.test(digits) ? digits : "";
}

// farnoudhosseini */ A phone that is not a clean mobile number stays as written, so no data is lost.
export function storedPhone(value: string | null | undefined): string {
  const raw = String(value ?? "").trim();
  return normalizePhone(raw) || raw;
}

// farnoudhosseini */ Persian/Arabic digits and separators to a whole number of tomans; null for junk.
export function parseAmount(value: string | number | null | undefined): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? Math.round(value) : null;

  const text = toLatinDigits(String(value ?? ""))
    .replace(/[,\u066c\u060c\s]/g, "")
    .replace(/[^\d-]/g, "");

  if (!text || text === "-") return null;
  const parsed = Number(text);
  return Number.isFinite(parsed) ? Math.round(parsed) : null;
}
