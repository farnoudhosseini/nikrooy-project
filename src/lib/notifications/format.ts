import { formatPersianShortDate } from "@/lib/persian-date";

const faNumber = (value: number) => value.toLocaleString("fa-IR");

// farnoudhosseini */ Persian relative label ("۲ دقیقه پیش") with a date fallback for older entries.
export function formatNotificationTime(iso: string, now: Date = new Date()): string {
  const created = new Date(iso);
  const elapsedMs = now.getTime() - created.getTime();

  if (Number.isNaN(elapsedMs)) return "";

  const minutes = Math.floor(elapsedMs / 60_000);

  if (minutes < 1) return "همین حالا";
  if (minutes < 60) return `${faNumber(minutes)} دقیقه پیش`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${faNumber(hours)} ساعت پیش`;

  const days = Math.floor(hours / 24);

  if (days < 7) return `${faNumber(days)} روز پیش`;

  return formatPersianShortDate(created);
}
