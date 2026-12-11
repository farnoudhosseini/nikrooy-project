// farnoudhosseini */ Names of the optional lead columns. This file has no database code, so the browser bundle can
// read it without pulling the server layer.
export const leadColumnOptions = [
  { key: "gradeCity", label: "پایه و شهر" },
  { key: "source", label: "منبع" },
  { key: "intent", label: "هدف" },
  { key: "guardianName", label: "نام ولی" },
  { key: "guardianPhone", label: "همراه ولی" },
  { key: "note", label: "یادداشت" },
  { key: "createdAt", label: "تاریخ ایجاد" },
] as const;

export type LeadColumnKey = (typeof leadColumnOptions)[number]["key"];

export const leadColumnKeys = leadColumnOptions.map((option) => option.key);

export function isLeadColumnKey(value: string): value is LeadColumnKey {
  return (leadColumnKeys as string[]).includes(value);
}
