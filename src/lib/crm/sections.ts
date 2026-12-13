// farnoudhosseini */ Parts of the panel that a message can be addressed to. A section holds its own people, and
// each section groups them by role, so a sender can pick "CRM" then "مدیران فروش" and then all of them or one.
export type CrmSection = "crm" | "market" | "students" | "tools" | "accounting" | "planner" | "study";

export const crmSections: CrmSection[] = ["crm", "market", "students", "tools", "accounting", "planner", "study"];

export const sectionLabels: Record<CrmSection, string> = {
  crm: "CRM",
  market: "کتابداری",
  students: "ثبت‌نام دانش‌آموزان",
  tools: "ابزار آزمون",
  accounting: "حسابداری",
  planner: "برنامه‌نگار",
  study: "برنامه‌ریزی تحصیلی",
};

export function toSection(value: string): CrmSection {
  return crmSections.find((section) => section === value) ?? "crm";
}
