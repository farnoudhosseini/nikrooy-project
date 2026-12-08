"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowLeftRight,
  BadgeCheck,
  Banknote,
  Check,
  CreditCard,
  FileCheck2,
  Loader2,
  Plus,
  ScrollText,
  Trash2,
  User,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { IconTile } from "@/components/ui/icon-tile";
import { cn } from "@/lib/cn";
import { formatJalali, todayJalali } from "@/lib/jalali";
import { toPersianDigits } from "@/lib/persian-date";
import { emptyPayment } from "@/lib/students/defaults";
import {
  digitsOnly,
  formatToman,
  mobileError,
  nationalCodeError,
  paymentMethodLabels,
  paymentMethods,
} from "@/lib/students/format";
import {
  createRegistration,
  getRegistrationSettings,
  nextStudentNumber,
  todayValue,
  updateRegistration,
} from "@/lib/students/store";
import type {
  DestinationAccount,
  PaymentDocument,
  PaymentMethod,
  RegistrationDraft,
  RegistrationSettings,
  StudentRegistration,
} from "@/lib/students/types";
import { JalaliDateField, SelectField, TextField } from "./fields";
import { ReceiptField } from "./receipt-field";
import { SignaturePad } from "./signature-pad";

type FormState = {
  firstName: string;
  lastName: string;
  fatherName: string;
  birthDate: string;
  school: string;
  nationalCode: string;
  studentPhone: string;
  fatherPhone: string;
  motherPhone: string;
  referrer: string;
  registrar: string;
  productId: string;
};

const methodIcons: Record<PaymentMethod, LucideIcon> = {
  cash: Banknote,
  pos: CreditCard,
  check: ScrollText,
  transfer: ArrowLeftRight,
};

const steps: { id: string; label: string; icon: LucideIcon }[] = [
  { id: "info", label: "اطلاعات دانش‌آموز", icon: User },
  { id: "terms", label: "قوانین و امضا", icon: FileCheck2 },
  { id: "payments", label: "اطلاعات مالی", icon: Wallet },
  { id: "review", label: "بازبینی و ثبت", icon: BadgeCheck },
];

const primaryButton =
  "flex h-9 items-center gap-1.5 rounded-xl bg-primary-50 px-4 text-xs font-medium text-white shadow-sm transition hover:bg-primary-60 disabled:cursor-not-allowed disabled:opacity-50";

const ghostButton =
  "flex h-9 items-center gap-1.5 rounded-xl border border-neutral-10 bg-white px-3.5 text-xs font-medium text-neutral-60 transition hover:border-primary-20 hover:text-primary-50 disabled:cursor-not-allowed disabled:opacity-40";

function initialForm(): FormState {
  return {
    firstName: "",
    lastName: "",
    fatherName: "",
    birthDate: todayValue(),
    school: "",
    nationalCode: "",
    studentPhone: "",
    fatherPhone: "",
    motherPhone: "",
    referrer: "",
    registrar: "",
    productId: "",
  };
}

// farnoudhosseini */ The same four steps serve a new registration and an existing file; only the initial
// values differ, so a saved file can always be opened and corrected.
function formFromRegistration(registration: StudentRegistration): FormState {
  return {
    firstName: registration.firstName,
    lastName: registration.lastName,
    fatherName: registration.fatherName,
    birthDate: registration.birthDate,
    school: registration.school,
    nationalCode: registration.nationalCode,
    studentPhone: registration.studentPhone,
    fatherPhone: registration.fatherPhone,
    motherPhone: registration.motherPhone,
    referrer: registration.referrer,
    registrar: registration.registrar,
    productId: registration.productId,
  };
}

// farnoudhosseini */ Four-step registration form. Step one carries the student, step two the rules and
// the two signatures, step three the financial documents and step four the review and the final check.
// Passing a registration turns the same form into the edit screen of that file.
export function RegistrationForm({ registration }: { registration?: StudentRegistration }) {
  const router = useRouter();
  const editing = Boolean(registration);
  const [settings, setSettings] = useState<RegistrationSettings | null>(null);
  const [studentNumber, setStudentNumber] = useState(registration?.studentNumber ?? "");
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(() =>
    registration ? formFromRegistration(registration) : initialForm(),
  );
  const [payments, setPayments] = useState<PaymentDocument[]>(() =>
    registration && registration.payments.length > 0 ? registration.payments : [emptyPayment()],
  );
  const [accepted, setAccepted] = useState(Boolean(registration));
  const [studentSignature, setStudentSignature] = useState(registration?.studentSignature ?? "");
  const [guardianSignature, setGuardianSignature] = useState(registration?.guardianSignature ?? "");
  const [registered, setRegistered] = useState(registration?.registered ?? false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const yearsNow = todayJalali().year;

  useEffect(() => {
    let active = true;

    async function load() {
      const loaded = await getRegistrationSettings();
      if (!active) return;

      setSettings(loaded);
      if (registration) return;

      const number = await nextStudentNumber();
      if (!active) return;

      setStudentNumber(number);
      setForm((previous) => ({
        ...previous,
        // farnoudhosseini */ Whoever is signed in starts as the registrar; the field stays editable.
        registrar: previous.registrar || loaded.staffName,
        productId: previous.productId || (loaded.products.find((product) => product.active)?.id ?? ""),
      }));
    }

    load();

    return () => {
      active = false;
    };
  }, [registration]);

  const update = (key: keyof FormState, value: string) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => {
      if (!(key in previous)) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  };

  const updatePayment = (id: string, patch: Partial<PaymentDocument>) => {
    setPayments((previous) => previous.map((payment) => (payment.id === id ? { ...payment, ...patch } : payment)));
    setErrors((previous) => {
      const next = { ...previous };
      for (const key of Object.keys(next)) {
        if (key.endsWith(`-${id}`)) delete next[key];
      }
      return next;
    });
  };

  const addPayment = () => setPayments((previous) => [...previous, emptyPayment()]);
  const removePayment = (id: string) => setPayments((previous) => previous.filter((payment) => payment.id !== id));

  const product = settings?.products.find((item) => item.id === form.productId) ?? null;
  const price = product?.price ?? 0;
  const paid = payments.reduce((total, payment) => total + (Number.isFinite(payment.amount) ? payment.amount : 0), 0);
  const remaining = Math.max(price - paid, 0);

  const validateInfo = () => {
    const next: Record<string, string> = {};

    if (form.firstName.trim().length < 2) next.firstName = "نام را وارد کنید.";
    if (form.lastName.trim().length < 2) next.lastName = "نام خانوادگی را وارد کنید.";
    if (form.fatherName.trim().length < 2) next.fatherName = "نام پدر را وارد کنید.";
    if (!form.school.trim()) next.school = "نام مدرسه را وارد کنید.";

    const codeError = nationalCodeError(form.nationalCode);
    if (codeError) next.nationalCode = codeError;

    if (form.studentPhone) {
      const studentError = mobileError(form.studentPhone);
      if (studentError) next.studentPhone = studentError;
    }

    const fatherError = mobileError(form.fatherPhone);
    if (fatherError) next.fatherPhone = fatherError;

    if (form.motherPhone) {
      const motherError = mobileError(form.motherPhone);
      if (motherError) next.motherPhone = motherError;
    }

    if (!form.productId) next.productId = "محصول مورد تأیید را انتخاب کنید.";

    return next;
  };

  const validateTerms = () => {
    const next: Record<string, string> = {};

    if (!accepted) next.accepted = "برای ادامه، پذیرش قوانین لازم است.";
    if (!studentSignature) next.studentSignature = "امضای دانش‌آموز لازم است.";
    if (!guardianSignature) next.guardianSignature = "امضای ولی لازم است.";

    return next;
  };

  const validatePayments = () => {
    const next: Record<string, string> = {};

    payments.forEach((payment) => {
      if (!Number.isFinite(payment.amount) || payment.amount <= 0) next[`amount-${payment.id}`] = "مبلغ را وارد کنید.";
      if (payment.method === "pos") {
        if (!payment.terminalName.trim()) next[`terminal-${payment.id}`] = "نام کارتخوان را وارد کنید.";
        if (!payment.trackingNumber.trim()) next[`tracking-${payment.id}`] = "شماره پیگیری را وارد کنید.";
      }
      if (payment.method === "check") {
        if (!payment.dueDate) next[`due-${payment.id}`] = "تاریخ سررسید را انتخاب کنید.";
        if (!payment.checkNumber.trim()) next[`check-${payment.id}`] = "شماره چک را وارد کنید.";
      }
      if (payment.method === "transfer" && !payment.accountId) {
        next[`account-${payment.id}`] = "کارت مقصد را انتخاب کنید.";
      }
      if (payment.method !== "cash" && !payment.receiptDataUrl) {
        next[`receipt-${payment.id}`] = "تصویر رسید یا سند لازم است.";
      }
    });

    return next;
  };

  const goNext = () => {
    const stepErrors = step === 0 ? validateInfo() : step === 1 ? validateTerms() : validatePayments();
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length > 0) return;

    setStep((current) => Math.min(current + 1, 3));
  };

  const goBack = () => setStep((current) => Math.max(current - 1, 0));

  const submit = async () => {
    if (!settings) return;

    const infoErrors = validateInfo();
    const termsErrors = validateTerms();
    const paymentErrors = validatePayments();
    const allErrors = { ...infoErrors, ...termsErrors, ...paymentErrors };

    setErrors(allErrors);
    if (Object.keys(allErrors).length > 0) {
      setStep(Object.keys(infoErrors).length > 0 ? 0 : Object.keys(termsErrors).length > 0 ? 1 : 2);
      return;
    }

    setSaving(true);
    setSaveError("");

    try {
      const draft: RegistrationDraft = {
        ...form,
        // farnoudhosseini */ An edited file keeps the rules version it was actually accepted with.
        rulesVersion: registration?.rulesVersion ?? settings.rules.version,
        rulesAcceptedAt: registration?.rulesAcceptedAt ?? todayValue(),
        studentSignature,
        guardianSignature,
        payments,
        registered,
      };

      const saved = registration
        ? await updateRegistration(registration.id, draft)
        : await createRegistration(draft);

      router.push(saved ? `/panel/students/${saved.id}` : "/panel/students");
    } catch {
      setSaveError("ثبت پرونده انجام نشد؛ دوباره تلاش کنید.");
      setSaving(false);
    }
  };

  if (!settings) {
    return (
      <Card className="flex min-h-60 items-center justify-center gap-2 p-6 text-xs text-neutral-50">
        <Loader2 className="size-4 animate-spin" strokeWidth={1.8} aria-hidden="true" />
        در حال آماده‌سازی فرم…
      </Card>
    );
  }

  // farnoudhosseini */ The product already on the file stays selectable even after it was deactivated or
  // removed from the customization screen, so editing never silently drops the student's product.
  const activeProductOptions = settings.products
    .filter((item) => item.active || item.id === form.productId)
    .map((item) => ({
      value: item.id,
      label: `${item.title} — ${formatToman(item.price)}${item.active ? "" : " (غیرفعال)"}`,
    }));

  if (form.productId && !settings.products.some((item) => item.id === form.productId)) {
    activeProductOptions.unshift({
      value: form.productId,
      label: "محصول حذف‌شده — یک محصول تازه انتخاب کنید",
    });
  }

  const StepIcon = steps[step]?.icon ?? User;

  // farnoudhosseini */ A step that still holds an error is marked red in the step bar, so jumping straight
  // to a later step never hides the field that must be fixed.
  const stepHasError = (index: number) => {
    const keys = Object.keys(errors);
    if (keys.length === 0) return false;

    if (index === 0) {
      return keys.some((key) =>
        ["firstName", "lastName", "fatherName", "school", "nationalCode", "fatherPhone", "motherPhone", "productId"].includes(key),
      );
    }
    if (index === 1) return keys.some((key) => ["accepted", "studentSignature", "guardianSignature"].includes(key));
    if (index === 2) return keys.some((key) => key.includes("-"));

    return false;
  };

  return (
    <div className="flex flex-col gap-4">
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="مراحل ثبت‌نام">
        {steps.map((item, index) => {
          const state = index === step ? "current" : index < step ? "done" : "todo";
          const Icon = item.icon;

          return (
            <li key={item.id}>
              {/* farnoudhosseini — the steps are the navigation: one click jumps straight to that step. */}
              <button
                type="button"
                onClick={() => setStep(index)}
                aria-current={state === "current" ? "step" : undefined}
                className={cn(
                  "flex w-full min-w-0 items-center gap-2 rounded-xl border p-2.5 text-start transition hover:border-primary-20",
                  state === "current" && "border-primary-30 bg-primary-2/70",
                  state === "done" && "border-success/30 bg-success/6",
                  state === "todo" && "border-neutral-10 bg-white/60",
                  stepHasError(index) && state !== "current" && "border-error/50 bg-error/4",
                )}
              >
              <span
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-lg",
                  state === "current" && "bg-primary-50 text-white",
                  state === "done" && "bg-success/12 text-success-ink",
                  state === "todo" && "bg-neutral-6 text-neutral-40",
                )}
              >
                {state === "done" ? (
                  <Check className="size-4" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Icon className="size-4" strokeWidth={1.7} aria-hidden="true" />
                )}
              </span>
              <span className="min-w-0">
                <span className="block text-[9px] text-neutral-40">گام {toPersianDigits(String(index + 1))}</span>
                <span
                  className={cn(
                    "block truncate text-[11px] font-medium",
                    state === "current" ? "text-primary-60" : "text-neutral-70",
                  )}
                >
                  {item.label}
                </span>
              </span>
              </button>
            </li>
          );
        })}
      </ol>

      <Card className="p-4 md:p-5">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <IconTile tone="primary" size="sm">
              <StepIcon strokeWidth={1.7} aria-hidden="true" />
            </IconTile>
            <h2 className="text-sm font-bold text-neutral-90">{steps[step]?.label}</h2>
          </div>
          <span className="text-[10px] text-neutral-40">
            گام {toPersianDigits(String(step + 1))} از {toPersianDigits("4")}
          </span>
        </header>

        <div className="mt-4">
          {step === 0 ? (
            <div className="flex flex-col gap-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <TextField
                  label="نام"
                  required
                  value={form.firstName}
                  onChange={(event) => update("firstName", event.target.value)}
                  error={errors.firstName}
                  autoComplete="off"
                />
                <TextField
                  label="نام خانوادگی"
                  required
                  value={form.lastName}
                  onChange={(event) => update("lastName", event.target.value)}
                  error={errors.lastName}
                  autoComplete="off"
                />
                <TextField
                  label="نام پدر"
                  required
                  value={form.fatherName}
                  onChange={(event) => update("fatherName", event.target.value)}
                  error={errors.fatherName}
                  autoComplete="off"
                />
                <JalaliDateField
                  label="تاریخ تولد"
                  required
                  value={form.birthDate}
                  onChange={(value) => update("birthDate", value)}
                  fromYear={yearsNow - 25}
                  toYear={yearsNow - 3}
                />
                <TextField
                  label="نام مدرسه"
                  required
                  value={form.school}
                  onChange={(event) => update("school", event.target.value)}
                  error={errors.school}
                  autoComplete="off"
                />
                <TextField
                  label="کد ملی"
                  required
                  value={form.nationalCode}
                  onChange={(event) => update("nationalCode", digitsOnly(event.target.value).slice(0, 10))}
                  error={errors.nationalCode}
                  hint="۱۰ رقم، بدون خط تیره"
                  inputMode="numeric"
                  dir="ltr"
                  inputClassName="text-left tabular-nums"
                />
                <TextField
                  label="کد دانش‌آموزی"
                  value={toPersianDigits(studentNumber)}
                  readOnly
                  disabled
                  hint="خودکار و بر اساس سال جاری ساخته می‌شود؛ نیازی به وارد کردن نیست"
                />
                <TextField
                  label="شماره همراه دانش‌آموز"
                  value={form.studentPhone}
                  onChange={(event) => update("studentPhone", digitsOnly(event.target.value).slice(0, 11))}
                  error={errors.studentPhone}
                  hint="اختیاری — ۱۱ رقم"
                  inputMode="tel"
                  dir="ltr"
                  inputClassName="text-left tabular-nums"
                />
                <TextField
                  label="شماره همراه پدر"
                  required
                  value={form.fatherPhone}
                  onChange={(event) => update("fatherPhone", digitsOnly(event.target.value).slice(0, 11))}
                  error={errors.fatherPhone}
                  hint="مثال: ۰۹۱۲۱۲۳۴۵۶۷"
                  inputMode="tel"
                  dir="ltr"
                  inputClassName="text-left tabular-nums"
                />
                <TextField
                  label="شماره همراه مادر"
                  value={form.motherPhone}
                  onChange={(event) => update("motherPhone", digitsOnly(event.target.value).slice(0, 11))}
                  error={errors.motherPhone}
                  hint="اختیاری"
                  inputMode="tel"
                  dir="ltr"
                  inputClassName="text-left tabular-nums"
                />
                <SelectField
                  label="محصول مورد تأیید"
                  required
                  value={form.productId}
                  onChange={(value) => update("productId", value)}
                  options={activeProductOptions}
                  error={errors.productId}
                  hint="فقط محصولات فعال در شخصی‌سازی نمایش داده می‌شوند"
                  className="lg:col-span-2"
                />
                <TextField
                  label="نام معرف"
                  value={form.referrer}
                  onChange={(event) => update("referrer", event.target.value)}
                  hint="اختیاری"
                  autoComplete="off"
                />
                <TextField
                  label="مسئول ثبت‌نام"
                  value={form.registrar}
                  onChange={(event) => update("registrar", event.target.value)}
                  hint="از اکانت فعلی پر شده؛ قابل ویرایش است"
                  autoComplete="off"
                />
              </div>

              {product ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary-10 bg-primary-2/50 p-3">
                  <div>
                    <p className="text-[10px] text-neutral-50">محصول انتخاب‌شده</p>
                    <p className="text-xs font-semibold text-neutral-90">{product.title}</p>
                  </div>
                  <p className="text-sm font-bold tabular-nums text-primary-60">{formatToman(product.price)}</p>
                </div>
              ) : null}
            </div>
          ) : null}

          {step === 1 ? (
            <div className="flex flex-col gap-4">
              <div className="overflow-hidden rounded-xl border border-neutral-10">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-8/70 bg-neutral-2/70 px-3 py-2">
                  <span className="text-[11px] font-medium text-neutral-70">قوانین و تعهدات ثبت‌نام</span>
                  <span className="text-[10px] text-neutral-40">
                    نسخهٔ {toPersianDigits(String(settings.rules.version))} — {formatJalali(settings.rules.updatedAt)}
                  </span>
                </div>
                <div className="max-h-64 overflow-y-auto whitespace-pre-line bg-white/70 px-3 py-3 text-[11px] leading-6 text-neutral-60">
                  {settings.rules.text || "هنوز متنی در شخصی‌سازی ثبت‌نام نوشته نشده است."}
                </div>
              </div>

              <label
                className={cn(
                  "flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition",
                  accepted ? "border-success/35 bg-success/6" : errors.accepted ? "border-error/50 bg-error/4" : "border-neutral-10 bg-white/70",
                )}
              >
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(event) => {
                    setAccepted(event.target.checked);
                    setErrors((previous) => {
                      const next = { ...previous };
                      delete next.accepted;
                      return next;
                    });
                  }}
                  className="mt-0.5 size-4 shrink-0 accent-primary-50"
                />
                <span className="min-w-0">
                  <span className="block text-xs font-medium text-neutral-80">قوانین و تعهدات را خوانده‌ام و می‌پذیرم.</span>
                  <span className="mt-0.5 block text-[10px] text-neutral-40">
                    پذیرش نسخهٔ {toPersianDigits(String(settings.rules.version))} همراه با پرونده ذخیره می‌شود.
                  </span>
                  {errors.accepted ? <span className="mt-1 block text-[10px] font-medium text-error">{errors.accepted}</span> : null}
                </span>
              </label>

              <div className="grid gap-4 md:grid-cols-2">
                <SignaturePad
                  label="امضای دانش‌آموز"
                  value={studentSignature}
                  onChange={(value) => {
                    setStudentSignature(value);
                    setErrors((previous) => {
                      const next = { ...previous };
                      delete next.studentSignature;
                      return next;
                    });
                  }}
                  error={errors.studentSignature}
                />
                <SignaturePad
                  label="امضای ولی"
                  value={guardianSignature}
                  onChange={(value) => {
                    setGuardianSignature(value);
                    setErrors((previous) => {
                      const next = { ...previous };
                      delete next.guardianSignature;
                      return next;
                    });
                  }}
                  error={errors.guardianSignature}
                />
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-10 bg-neutral-2/60 p-3">
                <div>
                  <p className="text-[10px] text-neutral-50">محصول</p>
                  <p className="text-xs font-semibold text-neutral-90">{product?.title ?? "انتخاب نشده"}</p>
                </div>
                <div className="text-end">
                  <p className="text-[10px] text-neutral-50">قیمت محصول</p>
                  <p className="text-sm font-bold tabular-nums text-neutral-90">{formatToman(price)}</p>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                {payments.map((payment, index) => (
                  <PaymentCard
                    key={payment.id}
                    payment={payment}
                    index={index}
                    removable={payments.length > 1}
                    accounts={settings.accounts}
                    yearsNow={yearsNow}
                    errors={errors}
                    onChange={(patch) => updatePayment(payment.id, patch)}
                    onRemove={() => removePayment(payment.id)}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={addPayment}
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-dashed border-primary-20 bg-primary-2/40 text-[11px] font-medium text-primary-50 transition hover:bg-primary-2"
              >
                <Plus className="size-4" strokeWidth={1.9} aria-hidden="true" />
                افزودن سند مالی
              </button>

              <div className="grid gap-2 sm:grid-cols-3">
                <SummaryBox label="قیمت محصول" value={formatToman(price)} />
                <SummaryBox label="جمع پرداخت‌ها" value={formatToman(paid)} tone="success" />
                <SummaryBox label="مانده" value={formatToman(remaining)} tone={remaining > 0 ? "error" : "neutral"} />
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="flex flex-col gap-4">
              <div className="grid gap-3 md:grid-cols-2">
                <ReviewGroup title="اطلاعات دانش‌آموز">
                  <ReviewRow label="نام و نام خانوادگی" value={`${form.firstName} ${form.lastName}`.trim()} />
                  <ReviewRow label="نام پدر" value={form.fatherName} />
                  <ReviewRow label="تاریخ تولد" value={formatJalali(form.birthDate)} />
                  <ReviewRow label="مدرسه" value={form.school} />
                  <ReviewRow label="کد ملی" value={toPersianDigits(form.nationalCode)} />
                  <ReviewRow label="کد دانش‌آموزی" value={toPersianDigits(studentNumber)} />
                  <ReviewRow
                    label="شماره همراه دانش‌آموز"
                    value={form.studentPhone ? toPersianDigits(form.studentPhone) : ""}
                  />
                  <ReviewRow label="شماره همراه پدر" value={toPersianDigits(form.fatherPhone)} />
                  <ReviewRow
                    label="شماره همراه مادر"
                    value={form.motherPhone ? toPersianDigits(form.motherPhone) : ""}
                  />
                  <ReviewRow label="نام معرف" value={form.referrer} />
                </ReviewGroup>

                <ReviewGroup title="محصول و قوانین">
                  <ReviewRow label="محصول" value={product?.title ?? ""} />
                  <ReviewRow label="قیمت" value={product ? formatToman(product.price) : ""} />
                  <ReviewRow
                    label="قوانین"
                    value={`نسخهٔ ${toPersianDigits(String(settings.rules.version))} — ${formatJalali(settings.rules.updatedAt)}`}
                  />
                  <ReviewRow label="پذیرش قوانین" value={accepted ? "پذیرفته شده" : "پذیرفته نشده"} />
                  <ReviewRow label="امضای دانش‌آموز" value={studentSignature ? "ثبت شده" : "ثبت نشده"} />
                  <ReviewRow label="امضای ولی" value={guardianSignature ? "ثبت شده" : "ثبت نشده"} />
                </ReviewGroup>
              </div>

              {studentSignature || guardianSignature ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    { label: "امضای دانش‌آموز", value: studentSignature },
                    { label: "امضای ولی", value: guardianSignature },
                  ].map((signature) => (
                    <div key={signature.label} className="rounded-xl border border-neutral-10 bg-white/70 p-2">
                      <p className="mb-1 text-[10px] text-neutral-50">{signature.label}</p>
                      {signature.value ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={signature.value} alt={signature.label} className="h-20 w-full object-contain" />
                      ) : (
                        <p className="py-6 text-center text-[10px] text-neutral-30">ثبت نشده</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="rounded-xl border border-neutral-10">
                <div className="flex items-center justify-between border-b border-neutral-8/70 bg-neutral-2/70 px-3 py-2">
                  <span className="text-[11px] font-medium text-neutral-70">اسناد مالی</span>
                  <span className="text-[10px] text-neutral-40">{toPersianDigits(String(payments.length))} سند</span>
                </div>
                <ul className="divide-y divide-neutral-8/60">
                  {payments.map((payment, index) => (
                    <li key={payment.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                      <span className="text-[11px] text-neutral-60">
                        <span className="me-1 text-neutral-40">{toPersianDigits(String(index + 1))}.</span>
                        {paymentMethodLabels[payment.method]}
                        {payment.method === "check" && payment.checkNumber
                          ? ` — چک ${toPersianDigits(payment.checkNumber)}`
                          : ""}
                      </span>
                      <span className="text-[11px] font-semibold tabular-nums text-neutral-80">{formatToman(payment.amount)}</span>
                    </li>
                  ))}
                </ul>
                <div className="grid grid-cols-3 gap-2 border-t border-neutral-8/70 bg-neutral-2/50 px-3 py-2 text-[11px]">
                  <span className="text-neutral-50">
                    محصول: <strong className="font-semibold text-neutral-80">{formatToman(price)}</strong>
                  </span>
                  <span className="text-neutral-50">
                    پرداخت: <strong className="font-semibold text-success-ink">{formatToman(paid)}</strong>
                  </span>
                  <span className="text-neutral-50">
                    مانده: <strong className={cn("font-semibold", remaining > 0 ? "text-error" : "text-neutral-80")}>{formatToman(remaining)}</strong>
                  </span>
                </div>
              </div>

              <label
                className={cn(
                  "flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition",
                  registered ? "border-success/40 bg-success/6" : "border-accent-gold/40 bg-accent-gold/8",
                )}
              >
                <input
                  type="checkbox"
                  checked={registered}
                  onChange={(event) => setRegistered(event.target.checked)}
                  className="mt-0.5 size-4 shrink-0 accent-primary-50"
                />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-neutral-80">دانش‌آموز ثبت‌نام شد</span>
                  <span className="mt-0.5 block text-[10px] text-neutral-50">
                    {registered
                      ? "پرونده به‌عنوان ثبت‌نام کامل ذخیره می‌شود."
                      : "بدون این تیک، پرونده ناقص ذخیره می‌شود و در فهرست برای پیگیری می‌ماند."}
                  </span>
                </span>
              </label>
            </div>
          ) : null}
        </div>

        {saveError ? <p className="mt-3 rounded-lg bg-error/8 px-3 py-2 text-[11px] text-error">{saveError}</p> : null}

        <footer className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-8/70 pt-4">
          <button type="button" onClick={goBack} disabled={step === 0 || saving} className={ghostButton}>
            مرحلهٔ قبل
          </button>

          {step < 3 ? (
            <button type="button" onClick={goNext} className={primaryButton}>
              مرحلهٔ بعد
              <ArrowLeft className="size-4" strokeWidth={2} aria-hidden="true" />
            </button>
          ) : (
            <button type="button" onClick={submit} disabled={saving} className={primaryButton}>
              {saving ? (
                <Loader2 className="size-4 animate-spin" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Check className="size-4" strokeWidth={2} aria-hidden="true" />
              )}
              {editing ? "ذخیرهٔ تغییرات" : "ثبت پرونده"}
            </button>
          )}
        </footer>
      </Card>
    </div>
  );
}

type PaymentCardProps = {
  payment: PaymentDocument;
  index: number;
  removable: boolean;
  accounts: DestinationAccount[];
  yearsNow: number;
  errors: Record<string, string>;
  onChange: (patch: Partial<PaymentDocument>) => void;
  onRemove: () => void;
};

function PaymentCard({ payment, index, removable, accounts, yearsNow, errors, onChange, onRemove }: PaymentCardProps) {
  // farnoudhosseini */ A cheque starts on the first day of the current month, so the field is never empty
  // while the validation still expects a real date.
  const defaultDueDate = `${yearsNow}/${String(todayJalali().month).padStart(2, "0")}/01`;
  const accountOptions = accounts.map((account) => ({
    value: account.id,
    label: `${account.bank} — ${account.accountNumber}`,
  }));

  return (
    <div className="rounded-xl border border-neutral-10 bg-white/70 p-3">
      <header className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-neutral-80">سند مالی {toPersianDigits(String(index + 1))}</p>
        {removable ? (
          <button
            type="button"
            onClick={onRemove}
            className="flex items-center gap-1 rounded-lg px-1.5 py-1 text-[10px] font-medium text-neutral-50 transition hover:bg-neutral-4 hover:text-error"
          >
            <Trash2 className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
            حذف سند
          </button>
        ) : null}
      </header>

      <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {paymentMethods.map((method) => {
          const Icon = methodIcons[method.id];
          const active = payment.method === method.id;

          return (
            <button
              key={method.id}
              type="button"
              onClick={() =>
                onChange({
                  method: method.id,
                  ...(method.id === "check" && !payment.dueDate ? { dueDate: defaultDueDate } : {}),
                })
              }
              aria-pressed={active}
              className={cn(
                "flex flex-col items-start gap-0.5 rounded-lg border p-2 text-start transition",
                active
                  ? "border-primary-30 bg-primary-2/80 text-primary-60"
                  : "border-neutral-10 bg-white text-neutral-60 hover:border-primary-20",
              )}
            >
              <span className="flex items-center gap-1 text-[11px] font-medium">
                <Icon className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
                {method.label}
              </span>
              <span className="text-[9px] leading-4 text-neutral-40">{method.hint}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {payment.method === "pos" ? (
          <>
            <TextField
              label="نام کارتخوان"
              required
              value={payment.terminalName}
              onChange={(event) => onChange({ terminalName: event.target.value })}
              error={errors[`terminal-${payment.id}`]}
              autoComplete="off"
            />
            <TextField
              label="شماره پیگیری"
              required
              value={payment.trackingNumber}
              onChange={(event) => onChange({ trackingNumber: digitsOnly(event.target.value) })}
              error={errors[`tracking-${payment.id}`]}
              inputMode="numeric"
              dir="ltr"
              inputClassName="text-left tabular-nums"
            />
          </>
        ) : null}

        {payment.method === "check" ? (
          <>
            <JalaliDateField
              label="تاریخ سررسید"
              required
              value={payment.dueDate || defaultDueDate}
              onChange={(value) => onChange({ dueDate: value })}
              fromYear={yearsNow - 1}
              toYear={yearsNow + 4}
              error={errors[`due-${payment.id}`]}
            />
            <TextField
              label="بانک مبدأ"
              value={payment.sourceBank}
              onChange={(event) => onChange({ sourceBank: event.target.value })}
              hint="اختیاری"
              autoComplete="off"
            />
            <SelectField
              label="بانک مقصد / حساب"
              required
              value={payment.accountId}
              onChange={(value) => onChange({ accountId: value })}
              options={accountOptions}
              error={errors[`account-${payment.id}`]}
            />
            <TextField
              label="شعبه"
              value={payment.branch}
              onChange={(event) => onChange({ branch: event.target.value })}
              hint="اختیاری"
              autoComplete="off"
            />
            <TextField
              label="شماره چک"
              required
              value={payment.checkNumber}
              onChange={(event) => onChange({ checkNumber: digitsOnly(event.target.value) })}
              error={errors[`check-${payment.id}`]}
              inputMode="numeric"
              dir="ltr"
              inputClassName="text-left tabular-nums"
            />
          </>
        ) : null}

        {payment.method === "transfer" ? (
          <SelectField
            label="کارت مقصد"
            required
            value={payment.accountId}
            onChange={(value) => onChange({ accountId: value })}
            options={accountOptions}
            error={errors[`account-${payment.id}`]}
            className="sm:col-span-2"
          />
        ) : null}

        <TextField
          label="مبلغ (تومان)"
          required
          value={payment.amount > 0 ? String(payment.amount) : ""}
          onChange={(event) => {
            const digits = digitsOnly(event.target.value).slice(0, 12);
            onChange({ amount: digits ? Number(digits) : 0 });
          }}
          error={errors[`amount-${payment.id}`]}
          hint={payment.amount > 0 ? formatToman(payment.amount) : "فقط رقم، بدون جداکننده"}
          inputMode="numeric"
          dir="ltr"
          inputClassName="text-left tabular-nums"
        />
      </div>

      <div className="mt-3">
        <ReceiptField
          value={payment.receiptDataUrl}
          fileName={payment.receiptName}
          onChange={(dataUrl, fileName) => onChange({ receiptDataUrl: dataUrl, receiptName: fileName })}
          error={errors[`receipt-${payment.id}`]}
        />
      </div>
    </div>
  );
}

function SummaryBox({ label, value, tone = "neutral" }: { label: string; value: string; tone?: "neutral" | "success" | "error" }) {
  return (
    <div className="rounded-xl border border-neutral-10 bg-white/70 px-3 py-2">
      <p className="text-[10px] text-neutral-50">{label}</p>
      <p
        className={cn(
          "mt-0.5 text-sm font-bold tabular-nums",
          tone === "success" && "text-success-ink",
          tone === "error" && "text-error",
          tone === "neutral" && "text-neutral-90",
        )}
      >
        {value}
      </p>
    </div>
  );
}

function ReviewGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-neutral-10 bg-white/70 p-3">
      <p className="mb-1 text-[11px] font-semibold text-neutral-80">{title}</p>
      <div className="flex flex-col">{children}</div>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-2 border-b border-neutral-8/60 py-1.5 last:border-0">
      <span className="text-[10px] text-neutral-50">{label}</span>
      <span className="text-[11px] font-medium text-neutral-80">{value || "—"}</span>
    </div>
  );
}
