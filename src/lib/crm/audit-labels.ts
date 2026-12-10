// farnoudhosseini */ Texts of the audit history. They live apart from the database layer, so a screen can show
// them without loading the server-only code.
export const entityLabels: Record<string, string> = {
  branch: "شعبه",
  user: "کاربر",
  settings: "تنظیمات",
  lead: "سرنخ",
  import_batch: "فایل ورودی",
  registration: "ثبت‌نام",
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
  merge: "ادغام پرونده",
  merged: "ادغام‌شده در پروندهٔ دیگر",
  import: "ورود از اکسل",
  contact: "ثبت تماس",
  followup: "پیگیری",
  followup_done: "بستن پیگیری",
  transfer_branch: "انتقال بین شعب",
  registration_sync: "همگام‌سازی ثبت‌نام",
  registration_match: "تطبیق ثبت‌نام",
  registration_unmatch: "برداشتن تطبیق ثبت‌نام",
  registration_resolve: "انتساب دستی ثبت‌نام",
  registration_cancel: "لغو ثبت‌نام",
};
