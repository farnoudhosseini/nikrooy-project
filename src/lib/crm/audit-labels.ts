// farnoudhosseini */ Texts of the audit history. They live apart from the database layer, so a screen can show
// them without loading the server-only code.
export const entityLabels: Record<string, string> = {
  branch: "شعبه",
  user: "کاربر",
  settings: "تنظیمات",
  lead: "سرنخ",
};

export const actionLabels: Record<string, string> = {
  create: "ایجاد",
  update: "ویرایش",
  activate: "فعال‌سازی",
  deactivate: "غیرفعال‌سازی",
  stage: "تغییر وضعیت",
  assign: "ارجاع",
  archive: "آرشیو",
  restore: "بازگردانی",
  note: "یادداشت",
  request_archive: "درخواست آرشیو",
};
