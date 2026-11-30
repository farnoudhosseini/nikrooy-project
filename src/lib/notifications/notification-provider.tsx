"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  createLocalNotificationsRepository,
  createSimulatedNotification,
  type NotificationsRepository,
} from "./repository";
import { summarizeNotifications, type NotificationItem, type NotificationSeverity } from "./types";

type NotificationContextValue = {
  items: NotificationItem[];
  unreadCount: number;
  totalCount: number;
  status: NotificationSeverity;
  markRead: (id: string) => void;
  markAllRead: () => void;
  dismiss: (id: string) => void;
  // farnoudhosseini */ Preview-only generator; removed once a realtime channel feeds the store.
  simulateIncoming: () => void;
};

const NotificationContext = createContext<NotificationContextValue | null>(null);

type NotificationProviderProps = {
  children: React.ReactNode;
  // farnoudhosseini */ Injection point for the future HTTP/WebSocket adapter; defaults to the local one.
  repository?: NotificationsRepository;
};

// farnoudhosseini */ Single source of truth for notification state. Mutations apply optimistically
// and roll back when the repository rejects, so the badge never lies about persisted data.
export function NotificationProvider({ children, repository }: NotificationProviderProps) {
  const [activeRepository] = useState<NotificationsRepository>(
    () => repository ?? createLocalNotificationsRepository(),
  );
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [status, setStatus] = useState<NotificationSeverity>("loading");
  // farnoudhosseini */ Mirrors the latest list so a rollback never depends on stale closure state.
  const itemsRef = useRef<NotificationItem[]>([]);

  const commit = useCallback((next: NotificationItem[]) => {
    itemsRef.current = next;
    setItems(next);
  }, []);

  useEffect(() => {
    let active = true;

    activeRepository
      .list()
      .then((list) => {
        if (!active) return;
        commit(list);
        setStatus("ready");
      })
      .catch(() => {
        if (active) setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [activeRepository, commit]);

  const runOptimistically = useCallback(
    (next: NotificationItem[], persist: () => Promise<void>) => {
      const previous = itemsRef.current;
      commit(next);

      persist().catch(() => commit(previous));
    },
    [commit],
  );

  const markRead = useCallback(
    (id: string) => {
      const readAt = new Date().toISOString();
      const next = itemsRef.current.map((item) =>
        item.id === id && !item.readAt ? { ...item, readAt } : item,
      );

      runOptimistically(next, () => activeRepository.markRead(id));
    },
    [activeRepository, runOptimistically],
  );

  const markAllRead = useCallback(() => {
    const readAt = new Date().toISOString();
    const next = itemsRef.current.map((item) => (item.readAt ? item : { ...item, readAt }));

    runOptimistically(next, () => activeRepository.markAllRead());
  }, [activeRepository, runOptimistically]);

  const dismiss = useCallback(
    (id: string) => {
      const next = itemsRef.current.filter((item) => item.id !== id);

      runOptimistically(next, () => activeRepository.dismiss(id));
    },
    [activeRepository, runOptimistically],
  );

  const simulateIncoming = useCallback(() => {
    const incoming = createSimulatedNotification(itemsRef.current.length);
    commit([incoming, ...itemsRef.current]);
  }, [commit]);

  const value = useMemo<NotificationContextValue>(() => {
    const summary = summarizeNotifications(items);

    return {
      items,
      unreadCount: summary.unread,
      totalCount: summary.total,
      status,
      markRead,
      markAllRead,
      dismiss,
      simulateIncoming,
    };
  }, [items, status, markRead, markAllRead, dismiss, simulateIncoming]);

  return <NotificationContext value={value}>{children}</NotificationContext>;
}

export function useNotifications(): NotificationContextValue {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error("useNotifications must be used inside <NotificationProvider>");
  }

  return context;
}
