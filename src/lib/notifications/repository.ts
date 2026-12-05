import type { NotificationItem } from "./types";

// farnoudhosseini */ Transport contract for notifications. Swapping the local adapter for an HTTP
// client (fetch + credentials) is the only change needed to connect a real service.
export type NotificationsRepository = {
  list(): Promise<NotificationItem[]>;
  markRead(id: string): Promise<void>;
  markAllRead(): Promise<void>;
  dismiss(id: string): Promise<void>;
};

// farnoudhosseini */ Preview seed. Timestamps are relative to load so the relative-time labels stay honest.
export function createSeedNotifications(now: Date = new Date()): NotificationItem[] {
  const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();

  return [
    {
      id: "ntf-1",
      title: "تسویه‌حساب تأیید شد",
      description: "فاکتور ۱۴۰۵/۰۹/۰۸ با موفقیت پرداخت و تسویه شد.",
      kind: "success",
      createdAt: minutesAgo(2),
      readAt: null,
    },
    {
      id: "ntf-2",
      title: "گزارش تحلیل داده آماده است",
      description: "گزارش عملکرد آذر در بخش تحلیل داده و نمودارها قابل مشاهده است.",
      kind: "info",
      createdAt: minutesAgo(24),
      readAt: null,
      href: "/panel/analytics",
    },
    {
      id: "ntf-3",
      title: "مهلت آزمون نزدیک است",
      description: "۲ آزمون تا پایان امروز منقضی می‌شوند؛ برای شرکت زمان‌بندی کنید.",
      kind: "warning",
      createdAt: minutesAgo(70),
      readAt: null,
    },
    {
      id: "ntf-4",
      title: "پاسخ تیکت پشتیبانی",
      description: "تیکت ۴۷۰۸ توسط تیم پشتیبانی پاسخ داده شد.",
      kind: "info",
      createdAt: minutesAgo(60 * 26),
      readAt: minutesAgo(60 * 25),
      href: "/panel/support",
    },
  ];
}

// farnoudhosseini */ In-memory adapter used until the notification service is available. It keeps
// data in module scope per instance so the UI behaves like a real backend (async, ordered, mutable).
export function createLocalNotificationsRepository(
  seed: NotificationItem[] = createSeedNotifications(),
): NotificationsRepository {
  let items = seed.map((item) => ({ ...item }));

  const snapshot = () => items.map((item) => ({ ...item }));

  return {
    async list() {
      return snapshot();
    },

    async markRead(id) {
      const readAt = new Date().toISOString();
      items = items.map((item) => (item.id === id && !item.readAt ? { ...item, readAt } : item));
    },

    async markAllRead() {
      const readAt = new Date().toISOString();
      items = items.map((item) => (item.readAt ? item : { ...item, readAt }));
    },

    async dismiss(id) {
      items = items.filter((item) => item.id !== id);
    },
  };
}

// farnoudhosseini */ Demo feed for the "+ جدید" action until a push or realtime channel exists.
const simulatedTemplates: Omit<NotificationItem, "id" | "createdAt" | "readAt">[] = [
  { title: "پیام جدید از پشتیبانی", description: "تیکت ۴۸۲۱ پاسخ داده شد و در انتظار تأیید شماست.", kind: "info" },
  { title: "نشست کلاس ثبت شد", description: "جلسه «مدیریت منابع انسانی» با موفقیت ثبت و بارگذاری شد.", kind: "success" },
  { title: "اعتبار حساب کم است", description: "۸۵٪ اعتبار ماهانه استفاده شده است؛ نسبت به تمدید اقدام کنید.", kind: "warning" },
];

export function createSimulatedNotification(index: number, now: Date = new Date()): NotificationItem {
  const createdAt = now.toISOString();
  // farnoudhosseini */ UUID ids: two quick taps inside the same millisecond must never collide.
  const id = `ntf-${crypto.randomUUID()}`;
  const template = simulatedTemplates[index % simulatedTemplates.length];

  if (!template) {
    return { id, title: "اعلان جدید", description: "اعلان تازه‌ای ثبت شد.", kind: "info", createdAt, readAt: null };
  }

  return { ...template, id, createdAt, readAt: null };
}
