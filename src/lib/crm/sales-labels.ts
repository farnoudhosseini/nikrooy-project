// farnoudhosseini */ Texts of the sales operations. They stay apart from the database layer, so a screen can show
// them without loading server-only code.
import type { ContactChannel, FollowupPriority } from "./types";

export const contactChannels: ContactChannel[] = ["call", "whatsapp", "sms", "visit"];

export const channelLabels: Record<ContactChannel, string> = {
  call: "تماس تلفنی",
  whatsapp: "واتساپ",
  sms: "پیامک",
  visit: "بازدید حضوری",
};

// farnoudhosseini */ Common results of one contact. A person can also write his own result.
export const contactResults = [
  "پاسخ داد و علاقه‌مند است",
  "پاسخ داد و فعلاً منصرف است",
  "پاسخ نداد",
  "مشغول بود",
  "شماره اشتباه بود",
  "درخواست بازدید کرد",
];

export const followupPriorities: FollowupPriority[] = ["high", "normal", "low"];

export const priorityLabels: Record<FollowupPriority, string> = {
  high: "بالا",
  normal: "معمولی",
  low: "کم",
};

export const priorityTones: Record<FollowupPriority, string> = {
  high: "bg-error/10 text-error",
  normal: "bg-primary-5 text-primary-50",
  low: "bg-neutral-10 text-neutral-60",
};
