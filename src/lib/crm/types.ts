// farnoudhosseini */ Shared shapes of the CRM. Screens get these from server actions, never from SQL rows.
import type { CrmRole } from "./permissions";

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export type CrmUser = {
  id: string;
  name: string;
  phone: string;
  role: CrmRole;
  branchId: string | null;
  branchName: string;
  active: boolean;
  createdAt: string;
};

export type Branch = {
  id: string;
  code: string;
  name: string;
  managerId: string | null;
  managerName: string;
  phone: string;
  address: string;
  active: boolean;
  users: number;
  createdAt: string;
};

export type AuditEntry = {
  id: string;
  entity: string;
  entityId: string;
  action: string;
  actorId: string | null;
  actorName: string;
  reason: string;
  at: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
};

export type ManagerBasis = "sales" | "commission";

export type CrmSettings = {
  assignmentWindowDays: number;
  defaultCommissionRate: number;
  managerCommissionBasis: ManagerBasis;
  managerCommissionRate: number;
  commissionNote: string;
};

export type CrmDashboard = {
  branches: number;
  activeBranches: number;
  users: number;
  activeUsers: number;
  byRole: { role: CrmRole; count: number }[];
  lastAudit: AuditEntry | null;
};
