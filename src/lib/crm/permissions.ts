// farnoudhosseini */ Roles and permissions of Sayareh. The screen hides what a user cannot do, and the server
// checks the same table before every write, so a changed request cannot pass.
export type CrmRole = "admin" | "sales_manager" | "sales_agent" | "accountant" | "observer";

export const crmRoles: CrmRole[] = ["admin", "sales_manager", "sales_agent", "accountant", "observer"];

export const roleLabels: Record<CrmRole, string> = {
  admin: "مدیر کل",
  sales_manager: "مدیر فروش",
  sales_agent: "کارشناس فروش",
  accountant: "حسابدار",
  observer: "ناظر",
};

export const roleNotes: Record<CrmRole, string> = {
  admin: "همهٔ شعب، تنظیمات، نرخ پورسانت و گزارش‌های سازمانی",
  sales_manager: "شعبه و کارشناسان خودش؛ بدون اطلاعات مالی کارشناسان",
  sales_agent: "سرنخ‌های خودش، تماس و پیگیری؛ بدون ویرایش اطلاعات پایه",
  accountant: "اطلاعات مالی و پرداخت؛ بدون تغییر انتساب کارشناس",
  observer: "فقط مشاهدهٔ گزارش‌های مجاز",
};

export type Capability =
  | "branch.view"
  | "branch.manage"
  | "user.view"
  | "user.manage"
  | "settings.manage"
  | "audit.view"
  | "lead.view.all"
  | "lead.view.branch"
  | "lead.view.own"
  | "lead.create"
  | "lead.edit.base"
  | "lead.edit.notes"
  | "lead.archive"
  | "lead.request_archive"
  | "lead.merge"
  | "lead.assign"
  | "lead.transfer_branch"
  | "lead.import"
  | "contact.log"
  | "contact.view.all"
  | "contact.view.own"
  | "followup.create"
  | "followup.view.all"
  | "followup.view.own"
  | "registration.view"
  | "registration.match"
  | "commission.manage"
  | "sale.record"
  | "sale.cancel"
  | "payment.record"
  | "payment.correct"
  | "finance.view.all"
  | "finance.view.own"
  | "report.view.all"
  | "report.view.branch"
  | "report.view.own"
  | "report.view.finance"
  | "failure.view"
  | "message.send"
  | "ai.use";

// farnoudhosseini */ Source of truth for access. Add a capability here first, then use it in the service.
const MATRIX: Record<Capability, CrmRole[]> = {
  "branch.view": ["admin", "sales_manager"],
  "branch.manage": ["admin"],
  "user.view": ["admin", "sales_manager"],
  "user.manage": ["admin"],
  "settings.manage": ["admin"],
  "audit.view": ["admin", "sales_manager", "accountant", "observer"],
  "lead.view.all": ["admin", "observer"],
  "lead.view.branch": ["sales_manager"],
  "lead.view.own": ["sales_agent"],
  "lead.create": ["admin", "sales_manager"],
  "lead.edit.base": ["admin", "sales_manager"],
  "lead.edit.notes": ["admin", "sales_manager", "sales_agent"],
  "lead.archive": ["admin", "sales_manager"],
  "lead.request_archive": ["sales_agent"],
  "lead.merge": ["admin", "sales_manager"],
  "lead.assign": ["admin", "sales_manager"],
  "lead.transfer_branch": ["admin", "sales_manager"],
  "lead.import": ["admin", "sales_manager"],
  "contact.log": ["admin", "sales_manager", "sales_agent"],
  "contact.view.all": ["admin", "sales_manager", "observer"],
  "contact.view.own": ["sales_agent"],
  "followup.create": ["admin", "sales_manager", "sales_agent"],
  "followup.view.all": ["admin", "sales_manager"],
  "followup.view.own": ["sales_agent"],
  "registration.view": ["admin", "sales_manager", "accountant", "observer"],
  "registration.match": ["admin", "sales_manager"],
  "commission.manage": ["admin"],
  "sale.record": ["admin", "sales_manager", "accountant"],
  "sale.cancel": ["admin", "accountant"],
  "payment.record": ["admin", "accountant"],
  "payment.correct": ["admin", "accountant"],
  "finance.view.all": ["admin", "accountant"],
  "finance.view.own": ["sales_manager", "sales_agent"],
  "report.view.all": ["admin", "observer"],
  "report.view.branch": ["sales_manager"],
  "report.view.own": ["sales_agent"],
  "report.view.finance": ["accountant"],
  "failure.view": ["admin", "sales_manager", "accountant", "observer"],
  "message.send": ["admin", "sales_manager", "sales_agent", "accountant", "observer"],
  "ai.use": ["admin", "sales_manager", "sales_agent", "accountant", "observer"],
};

export function can(role: CrmRole, capability: Capability): boolean {
  return MATRIX[capability].includes(role);
}

export function capabilitiesOf(role: CrmRole): Capability[] {
  return (Object.keys(MATRIX) as Capability[]).filter((capability) => can(role, capability));
}
