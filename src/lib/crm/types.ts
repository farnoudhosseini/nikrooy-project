// farnoudhosseini */ Shared shapes of the CRM. Screens get these from server actions, never from SQL rows.
import type { CrmRole } from "./permissions";
import type { LeadStage } from "./lead-stages";

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export type CrmUser = {
  id: string;
  name: string;
  username: string;
  phone: string;
  role: CrmRole;
  branchId: string | null;
  branchName: string;
  active: boolean;
  mustChangePassword: boolean;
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
  assistantEnabled: boolean;
};

// farnoudhosseini */ One line of the assistant brief: a label the person may hear and its value.
export type AssistantLine = { label: string; value: string };

export type AssistantBrief = { scope: string; role: CrmRole; lines: AssistantLine[] };

export type AssistantMessage = {
  id: string;
  question: string;
  body: string;
  source: "model" | "local";
  at: string;
};

export type Lead = {
  id: string;
  code: string;
  fullName: string;
  phone: string;
  grade: string;
  city: string;
  source: string;
  intent: string;
  stage: LeadStage;
  branchId: string | null;
  branchName: string;
  ownerId: string | null;
  ownerName: string;
  guardianName: string;
  guardianPhone: string;
  note: string;
  archived: boolean;
  mergedInto: string | null;
  createdAt: string;
  updatedAt: string;
};

// farnoudhosseini */ A file row that repeats another lead: the manager sees it before he merges.
export type MergeCandidate = {
  id: string;
  code: string;
  fullName: string;
  phone: string;
  ownerName: string;
  reasons: string[];
};

export type LeadImportState = "new" | "existing" | "error";

export type LeadImportRow = {
  line: number;
  fullName: string;
  phone: string;
  city: string;
  source: string;
  guardianPhone: string;
  branchName: string;
  state: LeadImportState;
  message: string;
};

export type LeadImportPreview = {
  batchId: string;
  fileName: string;
  fingerprint: string;
  rows: LeadImportRow[];
  summary: { total: number; ready: number; existing: number; error: number };
  appliedAt: string | null;
};

export type LeadImportResult = { created: number; skipped: number; failures: number };

export type ImportFailure = {
  id: string;
  line: number;
  reason: string;
  raw: string;
  fileName: string;
  at: string;
};

export type ContactChannel = "call" | "whatsapp" | "sms" | "visit";

export type LeadContact = {
  id: string;
  channel: ContactChannel;
  result: string;
  note: string;
  actorName: string;
  at: string;
};

export type FollowupPriority = "low" | "normal" | "high";

export type FollowupStatus = "open" | "done";

export type Followup = {
  id: string;
  leadId: string;
  leadCode: string;
  leadName: string;
  ownerName: string;
  priority: FollowupPriority;
  status: FollowupStatus;
  dueAt: string | null;
  note: string;
  result: string;
  createdAt: string;
};

export type AssignmentOutcome = {
  assigned: number;
  skipped: number;
  perAgent: { name: string; count: number }[];
};

// farnoudhosseini */ One file of the registration section, as it reaches the CRM. Only the first sync decides the
// match; a later sync refreshes the names and the phones.
export type RegistrationSyncItem = {
  id: string;
  studentNumber: string;
  firstName: string;
  lastName: string;
  fatherName: string;
  studentPhone: string;
  fatherPhone: string;
  motherPhone: string;
  referrer: string;
  productId: string;
  registered: boolean;
  createdAt: string;
};

export type RegistrationStatus = "pending" | "matched" | "ambiguous" | "manual" | "canceled";

export type RegistrationMatchKind = "phone" | "name" | "details" | "none";

export type RegistrationCandidate = { id: string; code: string; fullName: string; phone: string };

export type CrmRegistration = {
  id: string;
  studentNumber: string;
  fullName: string;
  phone: string;
  guardianPhone: string;
  referrer: string;
  createdAt: string;
  status: RegistrationStatus;
  matchKind: RegistrationMatchKind;
  leadId: string | null;
  leadCode: string;
  leadName: string;
  previousStage: string | null;
  candidates: RegistrationCandidate[];
  note: string;
};

export type CommissionBasis = "sales" | "commission";

// farnoudhosseini */ One version of the commission rules. The sale uses the version that was valid on its own date.
export type CommissionRule = {
  id: string;
  effectiveFrom: string;
  agentRate: number;
  managerBasis: CommissionBasis;
  managerRate: number;
  note: string;
  createdBy: string;
  createdAt: string;
};

// farnoudhosseini */ One month of commission. A closed month keeps the numbers it had on the closing day.
export type CommissionPeriodStatus = "open" | "closed";

export type PeriodLine = {
  userId: string;
  name: string;
  role: CrmRole;
  branchId: string | null;
  branchName: string;
  sales: number;
  paid: number;
  commission: number;
};

export type CommissionPeriod = {
  month: string;
  status: CommissionPeriodStatus;
  closedAt: string | null;
  paid: number;
  commission: number;
};

export type PeriodSummary = {
  month: string;
  status: CommissionPeriodStatus;
  closedAt: string | null;
  closedBy: string;
  payments: number;
  paid: number;
  agentCommission: number;
  managerCommission: number;
  agents: PeriodLine[];
  managers: PeriodLine[];
};

// farnoudhosseini */ The rate of one person, valid from a date. Each sale uses the version of its own day.
export type AgentRateRow = {
  userId: string;
  name: string;
  role: CrmRole;
  rate: number;
  effectiveFrom: string;
  own: boolean;
};

export type PaymentMethod = "cash" | "card" | "transfer" | "cheque";

// farnoudhosseini */ A receipt of one sale. A correction keeps the old row and adds the new amount.
export type SalePayment = {
  id: string;
  amount: number;
  method: PaymentMethod;
  paidAt: string;
  receiptNo: string;
  note: string;
  reversed: boolean;
  replacesId: string | null;
  actorName: string;
  createdAt: string;
};

export type SaleStatus = "open" | "canceled";

export type SaleCommission = {
  effectiveFrom: string;
  agentRate: number;
  managerBasis: CommissionBasis;
  managerRate: number;
  agentAmount: number;
  managerAmount: number;
};

export type Sale = {
  id: string;
  code: string;
  leadId: string;
  leadCode: string;
  leadName: string;
  agentId: string | null;
  agentName: string;
  branchId: string | null;
  branchName: string;
  managerName: string;
  totalAmount: number;
  soldAt: string;
  status: SaleStatus;
  note: string;
  paid: number;
  debt: number;
  commission: SaleCommission | null;
  payments: SalePayment[];
  createdAt: string;
};

export type CommissionPerson = {
  userId: string;
  name: string;
  role: CrmRole;
  sales: number;
  totalAmount: number;
  paid: number;
  commission: number;
};

export type FinanceReport = {
  sales: number;
  totalAmount: number;
  paid: number;
  debt: number;
  agentCommission: number;
  managerCommission: number;
  byMethod: { method: PaymentMethod; amount: number }[];
  agents: CommissionPerson[];
  managers: CommissionPerson[];
};

// farnoudhosseini */ Two independent indices of one agent: how many of his leads became a registration, and how
// fast his first contact happened. Neither number is built from the other.
export type AgentIndex = {
  userId: string;
  name: string;
  role: CrmRole;
  leads: number;
  registered: number;
  conversion: number;
  contacted: number;
  firstContactHours: number | null;
};

export type ReportKind = "leads" | "agents" | "sales" | "followups";

export type RoleDashboard = {
  leads: { total: number; registered: number; conversion: number; byStage: { stage: LeadStage; count: number }[] } | null;
  followups: { open: number; overdue: number } | null;
  registrations: { pending: number; ambiguous: number } | null;
  finance: FinanceReport | null;
  agents: AgentIndex[] | null;
  branches: { total: number; active: number } | null;
  users: { total: number; active: number } | null;
  lastAudit: AuditEntry | null;
};

export type RegistrationSyncOutcome = {
  total: number;
  matched: number;
  ambiguous: number;
  pending: number;
  updated: number;
  rematched: number;
};

// farnoudhosseini */ One internal message between two accounts of the CRM.
export type CrmMessage = {
  id: string;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  body: string;
  read: boolean;
  at: string;
};

export type MessageContact = { id: string; name: string; role: string; branchName: string };

export type NotificationItem = {
  id: string;
  kind: string;
  title: string;
  body: string;
  entityId: string;
  read: boolean;
  at: string;
};

export type ImportBatch = {
  id: string;
  fileName: string;
  at: string;
  appliedAt: string | null;
  rows: number;
};

export type LeadInput = {
  id?: string;
  fullName: string;
  phone: string;
  grade: string;
  city: string;
  source: string;
  intent: string;
  branchId: string;
  guardianName: string;
  guardianPhone: string;
  note: string;
};

export type LeadNote = {
  id: string;
  body: string;
  actorName: string;
  at: string;
};

export type LeadSummary = {
  total: number;
  active: number;
  archived: number;
  byStage: { stage: LeadStage; count: number }[];
};

export type LeadFilter = {
  search?: string;
  stage?: LeadStage | "all";
  ownerId?: string;
  archived?: boolean;
};

export type CrmDashboard = {
  branches: number;
  activeBranches: number;
  users: number;
  activeUsers: number;
  byRole: { role: CrmRole; count: number }[];
  lastAudit: AuditEntry | null;
};
