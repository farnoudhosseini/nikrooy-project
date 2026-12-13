// farnoudhosseini */ The day plan of the panel: the open follow-ups that fall on one day, grouped by the person
// who owns them. "Today" and "tomorrow" follow the Tehran clock (UTC+03:30), where the panel keeps its dates.
import { getUser } from "./directory";
import { listFollowups } from "./sales-ops";
import type { CrmUser, FollowupPriority } from "./types";

export type PlanDay = "today" | "tomorrow";

export type PlanTask = {
  id: string;
  leadId: string;
  leadCode: string;
  leadName: string;
  note: string;
  priority: FollowupPriority;
  dueAt: string;
  ownerId: string | null;
};

// farnoudhosseini */ One person of the day, with every task he owns on that day.
export type PlanGroup = {
  userId: string;
  name: string;
  role: CrmUser["role"] | null;
  branchName: string;
  tasks: PlanTask[];
};

const TEHRAN_OFFSET_MINUTES = 210;
const DAY_MS = 86_400_000;

export function isPlanDay(value: string | undefined): value is PlanDay {
  return value === "today" || value === "tomorrow";
}

// farnoudhosseini */ Iran keeps a fixed +03:30 offset, so the start of a day is exact arithmetic, not a guess.
export function planDayBounds(day: PlanDay, now: Date = new Date()): { from: number; to: number } {
  const shifted = new Date(now.getTime() + TEHRAN_OFFSET_MINUTES * 60_000);
  const midnight = Date.UTC(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth(),
    shifted.getUTCDate() + (day === "tomorrow" ? 1 : 0),
  );
  const from = midnight - TEHRAN_OFFSET_MINUTES * 60_000;

  return { from, to: from + DAY_MS };
}

// farnoudhosseini */ Only the tasks the role may see: the same service that fills the follow-up screen.
function dayTasks(actor: CrmUser, day: PlanDay, now: Date): PlanTask[] {
  const { from, to } = planDayBounds(day, now);

  return listFollowups(actor, { onlyOpen: true, limit: 500 })
    .filter((row) => {
      if (!row.dueAt) return false;
      const at = Date.parse(row.dueAt);
      return at >= from && at < to;
    })
    .sort((first, second) => Date.parse(first.dueAt ?? "") - Date.parse(second.dueAt ?? ""))
    .map((row) => ({
      id: row.id,
      leadId: row.leadId,
      leadCode: row.leadCode,
      leadName: row.leadName,
      note: row.note,
      priority: row.priority,
      dueAt: row.dueAt ?? "",
      ownerId: row.ownerId,
    }));
}

export function planCounts(actor: CrmUser, now: Date = new Date()): { today: number; tomorrow: number } {
  return {
    today: dayTasks(actor, "today", now).length,
    tomorrow: dayTasks(actor, "tomorrow", now).length,
  };
}

export function planGroups(actor: CrmUser, day: PlanDay, now: Date = new Date()): PlanGroup[] {
  const groups = new Map<string, PlanGroup>();

  for (const task of dayTasks(actor, day, now)) {
    const key = task.ownerId ?? "";
    let group = groups.get(key);

    if (!group) {
      const owner = task.ownerId ? getUser(task.ownerId) : null;
      group = {
        userId: key,
        name: owner?.name || "بدون مسئول",
        role: owner?.role ?? null,
        branchName: owner?.branchName ?? "",
        tasks: [],
      };
      groups.set(key, group);
    }

    group.tasks.push(task);
  }

  return [...groups.values()].sort((first, second) => first.name.localeCompare(second.name, "fa"));
}

// farnoudhosseini */ One person of the plan; the person is read even when the day is empty, so the page can say so.
export function personPlan(
  actor: CrmUser,
  userId: string,
  day: PlanDay,
  now: Date = new Date(),
): { person: CrmUser | null; group: PlanGroup | null } {
  const group = planGroups(actor, day, now).find((item) => item.userId === userId) ?? null;

  return { person: getUser(userId), group };
}
