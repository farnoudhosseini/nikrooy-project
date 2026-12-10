// farnoudhosseini */ Branches and users of Sayareh. Only the admin changes them; a sales manager sees his own
// branch. Every write is checked here and logged with the actor.
import { getDb, newId, withTransaction } from "./db";
import { listAudit, recordAudit } from "./audit";
import { can, crmRoles, type CrmRole } from "./permissions";
import { normalizeText } from "@/lib/maz/normalize";
import type { ActionResult, Branch, CrmDashboard, CrmUser } from "./types";

type BranchSql = {
  id: string;
  code: string;
  name: string;
  manager_id: string | null;
  phone: string;
  address: string;
  active: number;
  created_at: string;
  users: number;
  manager_name: string;
};

type UserSql = {
  id: string;
  name: string;
  phone: string;
  role: string;
  branch_id: string | null;
  active: number;
  created_at: string;
  branch_name: string | null;
};

function toRole(value: string): CrmRole {
  return crmRoles.find((role) => role === value) ?? "observer";
}

function mapUser(row: UserSql): CrmUser {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    role: toRole(row.role),
    branchId: row.branch_id,
    branchName: row.branch_name ?? "",
    active: row.active === 1,
    createdAt: row.created_at,
  };
}

export function listUsers(actor: CrmUser): CrmUser[] {
  if (!can(actor.role, "user.view")) return [];

  const rows = getDb()
    .prepare(
      `SELECT u.id, u.name, u.phone, u.role, u.branch_id, u.active, u.created_at, b.name AS branch_name
         FROM users u LEFT JOIN branches b ON b.id = u.branch_id
        ${actor.role === "sales_manager" ? "WHERE u.branch_id = ?" : ""}
     ORDER BY u.active DESC, u.name`,
    )
    .all(...(actor.role === "sales_manager" ? [actor.branchId ?? ""] : [])) as UserSql[];

  return rows.map(mapUser);
}

export function getUser(id: string): CrmUser | null {
  const row = getDb()
    .prepare(
      `SELECT u.id, u.name, u.phone, u.role, u.branch_id, u.active, u.created_at, b.name AS branch_name
         FROM users u LEFT JOIN branches b ON b.id = u.branch_id WHERE u.id = ?`,
    )
    .get(id) as UserSql | undefined;

  return row ? mapUser(row) : null;
}

export function firstActiveAdmin(): CrmUser | null {
  const row = getDb()
    .prepare(
      `SELECT u.id, u.name, u.phone, u.role, u.branch_id, u.active, u.created_at, b.name AS branch_name
         FROM users u LEFT JOIN branches b ON b.id = u.branch_id
        WHERE u.active = 1 AND u.role = 'admin' ORDER BY u.created_at LIMIT 1`,
    )
    .get() as UserSql | undefined;

  return row ? mapUser(row) : null;
}

// farnoudhosseini */ The development switcher lists active accounts only; a disabled account cannot act.
export function activeUsers(): CrmUser[] {
  const rows = getDb()
    .prepare(
      `SELECT u.id, u.name, u.phone, u.role, u.branch_id, u.active, u.created_at, b.name AS branch_name
         FROM users u LEFT JOIN branches b ON b.id = u.branch_id
        WHERE u.active = 1 ORDER BY u.role, u.name`,
    )
    .all() as UserSql[];

  return rows.map(mapUser);
}

export function listBranches(actor: CrmUser): Branch[] {
  if (!can(actor.role, "branch.view")) return [];

  const rows = getDb()
    .prepare(
      `SELECT b.id, b.code, b.name, b.manager_id, b.phone, b.address, b.active, b.created_at,
              COALESCE(m.name, '') AS manager_name,
              (SELECT COUNT(*) FROM users u WHERE u.branch_id = b.id AND u.active = 1) AS users
         FROM branches b LEFT JOIN users m ON m.id = b.manager_id
        ORDER BY b.active DESC, b.name`,
    )
    .all() as BranchSql[];

  return rows.map((row) => ({
    id: row.id,
    code: row.code,
    name: row.name,
    managerId: row.manager_id,
    managerName: row.manager_name,
    phone: row.phone,
    address: row.address,
    active: row.active === 1,
    users: Number(row.users),
    createdAt: row.created_at,
  }));
}

function branchSnapshot(branch: Branch): Record<string, unknown> {
  return {
    code: branch.code,
    name: branch.name,
    managerId: branch.managerId,
    phone: branch.phone,
    address: branch.address,
    active: branch.active,
  };
}

export function saveBranch(
  input: { id?: string; code: string; name: string; managerId: string; phone: string; address: string },
  actor: CrmUser,
): ActionResult<{ id: string }> {
  if (!can(actor.role, "branch.manage")) return { ok: false, error: "فقط مدیر کل اجازهٔ ایجاد یا تغییر شعبه را دارد." };

  const code = input.code.trim();
  const name = input.name.trim();
  if (!code) return { ok: false, error: "کد شعبه الزامی است." };
  if (!name) return { ok: false, error: "نام شعبه الزامی است." };

  const managerId = input.managerId.trim();
  if (managerId) {
    const manager = getUser(managerId);
    if (!manager || !manager.active) return { ok: false, error: "مدیر فروش انتخاب‌شده فعال نیست." };
    if (manager.role !== "sales_manager") return { ok: false, error: "مدیر شعبه باید نقش مدیر فروش داشته باشد." };
  }

  const db = getDb();
  const duplicate = db
    .prepare("SELECT id FROM branches WHERE (LOWER(code) = LOWER(?) OR name = ?) AND id <> ?")
    .get(code, name, input.id ?? "") as { id: string } | undefined;
  if (duplicate) return { ok: false, error: "شعبه‌ای با این کد یا نام قبلاً ثبت شده است." };

  try {
    return withTransaction((tx) => {
      const timestamp = new Date().toISOString();

      if (input.id) {
        const before = listBranches(actor).find((branch) => branch.id === input.id);
        if (!before) return { ok: false as const, error: "این شعبه پیدا نشد." };

        tx.prepare("UPDATE branches SET code = ?, name = ?, manager_id = ?, phone = ?, address = ?, updated_at = ? WHERE id = ?").run(
          code,
          name,
          managerId || null,
          input.phone.trim(),
          input.address.trim(),
          timestamp,
          input.id,
        );

        recordAudit(tx, {
          entity: "branch",
          entityId: input.id,
          action: "update",
          actorId: actor.id,
          before: branchSnapshot(before),
          after: { code, name, managerId: managerId || null, phone: input.phone.trim(), address: input.address.trim(), active: before.active },
        });

        return { ok: true as const, data: { id: input.id } };
      }

      const id = newId("branch");
      tx.prepare(
        "INSERT INTO branches (id, code, name, manager_id, phone, address, active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)",
      ).run(id, code, name, managerId || null, input.phone.trim(), input.address.trim(), timestamp, timestamp);

      recordAudit(tx, {
        entity: "branch",
        entityId: id,
        action: "create",
        actorId: actor.id,
        after: { code, name, managerId: managerId || null, phone: input.phone.trim(), address: input.address.trim(), active: true },
      });

      return { ok: true as const, data: { id } };
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ذخیرهٔ شعبه انجام نشد." };
  }
}

export function setBranchActive(branchId: string, active: boolean, actor: CrmUser): ActionResult {
  if (!can(actor.role, "branch.manage")) return { ok: false, error: "فقط مدیر کل اجازهٔ تغییر وضعیت شعبه را دارد." };

  const before = listBranches(actor).find((branch) => branch.id === branchId);
  if (!before) return { ok: false, error: "این شعبه پیدا نشد." };

  try {
    withTransaction((tx) => {
      tx.prepare("UPDATE branches SET active = ?, updated_at = ? WHERE id = ?").run(active ? 1 : 0, new Date().toISOString(), branchId);

      recordAudit(tx, {
        entity: "branch",
        entityId: branchId,
        action: active ? "activate" : "deactivate",
        actorId: actor.id,
        before: { active: before.active },
        after: { active },
      });
    });

    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "تغییر وضعیت شعبه انجام نشد." };
  }
}

function userSnapshot(user: CrmUser): Record<string, unknown> {
  return { name: user.name, phone: user.phone, role: user.role, branchId: user.branchId, active: user.active };
}

export function saveUser(
  input: { id?: string; name: string; phone: string; role: CrmRole; branchId: string; active: boolean },
  actor: CrmUser,
): ActionResult<{ id: string }> {
  if (!can(actor.role, "user.manage")) return { ok: false, error: "فقط مدیر کل اجازهٔ مدیریت کاربران را دارد." };

  const name = input.name.trim();
  if (!name) return { ok: false, error: "نام کاربر الزامی است." };
  if (!crmRoles.includes(input.role)) return { ok: false, error: "نقش انتخاب‌شده معتبر نیست." };

  const branchId = input.branchId.trim();
  if (branchId) {
    const branch = listBranches(actor).find((item) => item.id === branchId);
    if (!branch) return { ok: false, error: "شعبهٔ انتخاب‌شده پیدا نشد." };
  }

  try {
    return withTransaction((tx) => {
      const timestamp = new Date().toISOString();

      if (input.id) {
        const before = getUser(input.id);
        if (!before) return { ok: false as const, error: "این کاربر پیدا نشد." };
        if (before.id === actor.id && (!input.active || input.role !== "admin"))
          return { ok: false as const, error: "نمی‌توانید نقش یا وضعیت حساب خودتان را تغییر دهید." };

        tx.prepare("UPDATE users SET name = ?, phone = ?, role = ?, branch_id = ?, active = ?, updated_at = ? WHERE id = ?").run(
          name,
          input.phone.trim(),
          input.role,
          branchId || null,
          input.active ? 1 : 0,
          timestamp,
          input.id,
        );

        recordAudit(tx, {
          entity: "user",
          entityId: input.id,
          action: "update",
          actorId: actor.id,
          before: userSnapshot(before),
          after: { name, phone: input.phone.trim(), role: input.role, branchId: branchId || null, active: input.active },
        });

        return { ok: true as const, data: { id: input.id } };
      }

      const id = newId("user");
      tx.prepare(
        "INSERT INTO users (id, name, phone, role, branch_id, active, external_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?)",
      ).run(id, name, input.phone.trim(), input.role, branchId || null, input.active ? 1 : 0, timestamp, timestamp);

      recordAudit(tx, {
        entity: "user",
        entityId: id,
        action: "create",
        actorId: actor.id,
        after: { name, phone: input.phone.trim(), role: input.role, branchId: branchId || null, active: input.active },
      });

      return { ok: true as const, data: { id } };
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "ذخیرهٔ کاربر انجام نشد." };
  }
}

export function setUserActive(userId: string, active: boolean, actor: CrmUser): ActionResult {
  if (!can(actor.role, "user.manage")) return { ok: false, error: "فقط مدیر کل اجازهٔ تغییر وضعیت کاربر را دارد." };
  if (userId === actor.id) return { ok: false, error: "نمی‌توانید حساب خودتان را غیرفعال کنید." };

  const before = getUser(userId);
  if (!before) return { ok: false, error: "این کاربر پیدا نشد." };

  try {
    withTransaction((tx) => {
      tx.prepare("UPDATE users SET active = ?, updated_at = ? WHERE id = ?").run(active ? 1 : 0, new Date().toISOString(), userId);

      recordAudit(tx, {
        entity: "user",
        entityId: userId,
        action: active ? "activate" : "deactivate",
        actorId: actor.id,
        before: { active: before.active },
        after: { active },
      });
    });

    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "تغییر وضعیت کاربر انجام نشد." };
  }
}

export function crmDashboard(actor: CrmUser): CrmDashboard {
  const branches = listBranches(actor);
  const users = listUsers(actor);
  const byRole = crmRoles.map((role) => ({ role, count: users.filter((user) => user.role === role).length }));

  return {
    branches: branches.length,
    activeBranches: branches.filter((branch) => branch.active).length,
    users: users.length,
    activeUsers: users.filter((user) => user.active).length,
    byRole,
    lastAudit: can(actor.role, "audit.view") ? (listAudit({ limit: 1 })[0] ?? null) : null,
  };
}
