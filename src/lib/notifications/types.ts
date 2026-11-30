// farnoudhosseini */ Notification domain types. These shapes are the contract between the UI and
// whichever repository (local preview adapter or real API client) is bound at the app boundary.

export type NotificationKind = "success" | "info" | "warning" | "error";

export type NotificationItem = {
  id: string;
  title: string;
  description: string;
  kind: NotificationKind;
  // farnoudhosseini */ ISO-8601 timestamps keep the payload transport-agnostic; formatting happens in the view.
  createdAt: string;
  readAt: string | null;
  // farnoudhosseini */ Optional deep link the notification points at inside the panel.
  href?: string;
};

export type NotificationSeverity = "loading" | "ready" | "error";

// farnoudhosseini */ Derived counts live in one place so the badge, the panel header and future
// summaries always read the same numbers.
export type NotificationSummary = {
  total: number;
  unread: number;
};

export function summarizeNotifications(items: NotificationItem[]): NotificationSummary {
  let unread = 0;

  for (const item of items) {
    if (!item.readAt) unread += 1;
  }

  return { total: items.length, unread };
}
