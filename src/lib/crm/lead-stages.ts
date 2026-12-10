// farnoudhosseini */ Stages of a lead live in one small file, so the list, the detail page, the reports and the
// server rules always read the same names. "registered" belongs to the registration section, not to a person.
export type LeadStage = "new" | "contacted" | "no_answer" | "interested" | "visit" | "registered" | "lost";

export const leadStages: LeadStage[] = ["new", "contacted", "no_answer", "interested", "visit", "registered", "lost"];

export const leadStageLabels: Record<LeadStage, string> = {
  new: "جدید",
  contacted: "تماس گرفته شد",
  no_answer: "پاسخ نداد",
  interested: "علاقه‌مند",
  visit: "مشاوره/بازدید",
  registered: "ثبت‌نام کرده",
  lost: "از دست رفته",
};

export const leadStageTones: Record<LeadStage, string> = {
  new: "bg-primary-5 text-primary-50",
  contacted: "bg-neutral-10 text-neutral-70",
  no_answer: "bg-warning/10 text-warning",
  interested: "bg-success/10 text-success",
  visit: "bg-success/10 text-success",
  registered: "bg-primary-50 text-white",
  lost: "bg-error/10 text-error",
};

// farnoudhosseini */ The registration section sets this stage and its owner; nobody changes it by hand.
export const protectedStage: LeadStage = "registered";

export function isLeadStage(value: string): value is LeadStage {
  return (leadStages as string[]).includes(value);
}
