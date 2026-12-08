"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  FileSearch,
  Loader2,
  Pencil,
  Receipt,
  ScrollText,
  UserRound,
  Wallet,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { formatJalali, jalaliValue } from "@/lib/jalali";
import { toPersianDigits } from "@/lib/persian-date";
import { paidOf, priceOf } from "@/lib/students/filter";
import { formatToman, fullName, paymentMethodLabels } from "@/lib/students/format";
import { getRegistration, getRegistrationSettings } from "@/lib/students/store";
import type { RegistrationSettings, StudentRegistration } from "@/lib/students/types";

// farnoudhosseini */ The whole file of one student, complete or not, with the entry to edit every part of
// it. Opening a registered student must never dead-end: the edit form starts from this same data.
export function StudentDetail({ id }: { id: string }) {
  const [registration, setRegistration] = useState<StudentRegistration | null | undefined>(undefined);
  const [settings, setSettings] = useState<RegistrationSettings | null>(null);

  useEffect(() => {
    let active = true;

    Promise.all([getRegistration(id), getRegistrationSettings()]).then(([loadedRegistration, loadedSettings]) => {
      if (!active) return;

      setRegistration(loadedRegistration);
      setSettings(loadedSettings);
    });

    return () => {
      active = false;
    };
  }, [id]);

  if (registration === undefined) {
    return (
      <Card className="flex min-h-60 items-center justify-center gap-2 p-6 text-xs text-neutral-50">
        <Loader2 className="size-4 animate-spin" strokeWidth={1.8} aria-hidden="true" />
        در حال بارگذاری پرونده…
      </Card>
    );
  }

  if (registration === null) {
    return (
      <Card className="flex min-h-60 flex-col items-center justify-center gap-3 p-6 text-center">
        <span className="grid size-11 place-items-center rounded-xl bg-neutral-6 text-neutral-40">
          <FileSearch className="size-5" strokeWidth={1.7} aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-semibold text-neutral-90">این پرونده پیدا نشد</p>
          <p className="mt-1 text-[11px] text-neutral-50">ممکن است حذف شده باشد یا نشانی اشتباه باشد.</p>
        </div>
        <Link
          href="/panel/students"
          className="flex h-9 items-center gap-1.5 rounded-xl bg-primary-50 px-4 text-xs font-medium text-white transition hover:bg-primary-60"
        >
          <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
          بازگشت به فهرست پرونده‌ها
        </Link>
      </Card>
    );
  }

  const product = settings?.products.find((item) => item.id === registration.productId) ?? null;
  const price = priceOf(registration, settings);
  const paid = paidOf(registration);
  const remaining = Math.max(price - paid, 0);
  const accountOf = (accountId: string) => settings?.accounts.find((account) => account.id === accountId) ?? null;

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4 md:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-4 text-base font-bold text-primary-60">
            {registration.firstName.charAt(0)}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold text-neutral-90">
              {fullName(registration.firstName, registration.lastName)}
            </h2>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-neutral-40">
              <span>کد دانش‌آموزی {toPersianDigits(registration.studentNumber)}</span>
              <span aria-hidden="true">•</span>
              <span>ثبت در {formatJalali(jalaliValue(new Date(registration.createdAt)))}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium",
              registration.registered ? "bg-success/12 text-success-ink" : "bg-accent-gold/18 text-gold-ink",
            )}
          >
            <span
              className={cn("size-1.5 rounded-full", registration.registered ? "bg-success" : "bg-accent-gold")}
              aria-hidden="true"
            />
            {registration.registered ? "ثبت‌نام کامل" : "ناقص — نیازمند پیگیری"}
          </span>

          <Link
            href={`/panel/students/${registration.id}/edit`}
            className="flex h-9 items-center gap-1.5 rounded-xl bg-primary-50 px-4 text-xs font-medium text-white shadow-sm transition hover:bg-primary-60"
          >
            <Pencil className="size-3.5" strokeWidth={2} aria-hidden="true" />
            ویرایش پرونده
          </Link>

          <Link
            href="/panel/students"
            className="flex h-9 items-center gap-1.5 rounded-xl border border-neutral-10 bg-white px-3.5 text-xs font-medium text-neutral-60 transition hover:border-primary-20 hover:text-primary-50"
          >
            <ArrowRight className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
            فهرست پرونده‌ها
          </Link>
        </div>
      </Card>

      <div className="grid gap-2 sm:grid-cols-3">
        <SummaryTile label="قیمت محصول" value={formatToman(price)} icon={Wallet} tone="primary" />
        <SummaryTile label="جمع پرداخت‌ها" value={formatToman(paid)} icon={Receipt} tone="success" />
        <SummaryTile
          label="مانده"
          value={formatToman(remaining)}
          icon={ScrollText}
          tone={remaining > 0 ? "error" : "neutral"}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="اطلاعات دانش‌آموز" icon={UserRound}>
          <DetailRow label="نام" value={registration.firstName} />
          <DetailRow label="نام خانوادگی" value={registration.lastName} />
          <DetailRow label="نام پدر" value={registration.fatherName} />
          <DetailRow label="تاریخ تولد" value={formatJalali(registration.birthDate)} />
          <DetailRow label="مدرسه" value={registration.school} />
          <DetailRow label="کد ملی" value={toPersianDigits(registration.nationalCode)} />
          <DetailRow
            label="شماره همراه دانش‌آموز"
            value={registration.studentPhone ? toPersianDigits(registration.studentPhone) : ""}
          />
          <DetailRow label="شماره همراه پدر" value={toPersianDigits(registration.fatherPhone)} />
          <DetailRow
            label="شماره همراه مادر"
            value={registration.motherPhone ? toPersianDigits(registration.motherPhone) : ""}
          />
          <DetailRow label="نام معرف" value={registration.referrer} />
          <DetailRow label="مسئول ثبت‌نام" value={registration.registrar} />
        </Section>

        <Section title="محصول و قوانین" icon={BadgeCheck}>
          <DetailRow label="محصول" value={product?.title ?? "محصول حذف‌شده"} />
          <DetailRow label="قیمت" value={formatToman(price)} />
          <DetailRow label="نسخهٔ قوانین" value={toPersianDigits(String(registration.rulesVersion))} />
          <DetailRow label="تاریخ پذیرش قوانین" value={formatJalali(registration.rulesAcceptedAt)} />
          <DetailRow label="وضعیت ثبت‌نام" value={registration.registered ? "ثبت‌نام کامل" : "ناقص"} />
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <SignatureBox label="امضای دانش‌آموز" value={registration.studentSignature} />
            <SignatureBox label="امضای ولی" value={registration.guardianSignature} />
          </div>
        </Section>
      </div>

      <Card className="p-4 md:p-5">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-neutral-90">اسناد مالی</h3>
            <p className="mt-0.5 text-[10px] text-neutral-50">چک، کارتخوان، نقد و کارت‌به‌کارت این پرونده</p>
          </div>
          <span className="rounded border border-neutral-8 bg-neutral-4 px-1.5 py-0.5 text-[10px] text-neutral-50">
            {toPersianDigits(String(registration.payments.length))} سند
          </span>
        </header>

        {registration.payments.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-neutral-20 px-3 py-6 text-center text-[11px] text-neutral-40">
            برای این پرونده سندی ثبت نشده است.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {registration.payments.map((payment, index) => {
              const account = accountOf(payment.accountId);

              return (
                <li key={payment.id} className="rounded-xl border border-neutral-10 bg-white/70 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-neutral-80">
                      <span className="me-1 text-neutral-40">{toPersianDigits(String(index + 1))}.</span>
                      {paymentMethodLabels[payment.method]}
                    </span>
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[9px] font-medium",
                          payment.collected ? "bg-success/12 text-success-ink" : "bg-accent-gold/18 text-gold-ink",
                        )}
                      >
                        {payment.collected ? "وصول‌شده" : "وصول‌نشده"}
                      </span>
                      <span className="text-[11px] font-bold tabular-nums text-neutral-90">{formatToman(payment.amount)}</span>
                    </div>
                  </div>

                  <div className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
                    {payment.method === "check" ? (
                      <>
                        <DetailRow label="شماره چک" value={toPersianDigits(payment.checkNumber)} compact />
                        <DetailRow label="سررسید" value={formatJalali(payment.dueDate)} compact />
                        <DetailRow label="بانک مبدأ" value={payment.sourceBank} compact />
                        <DetailRow label="شعبه" value={payment.branch || account?.branch || ""} compact />
                        <DetailRow
                          label="حساب مقصد"
                          value={account ? `${account.bank} — ${toPersianDigits(account.accountNumber)}` : ""}
                          compact
                        />
                      </>
                    ) : null}

                    {payment.method === "pos" ? (
                      <>
                        <DetailRow label="کارتخوان" value={payment.terminalName} compact />
                        <DetailRow label="شماره پیگیری" value={toPersianDigits(payment.trackingNumber)} compact />
                      </>
                    ) : null}

                    {payment.method === "transfer" ? (
                      <DetailRow
                        label="کارت مقصد"
                        value={
                          account
                            ? `${account.bank} — ${toPersianDigits(account.accountNumber)}${account.iban ? ` — ${account.iban}` : ""}`
                            : ""
                        }
                        compact
                      />
                    ) : null}

                    <DetailRow label="رسید / سند" value={payment.receiptName} compact />
                  </div>

                  {payment.receiptDataUrl ? (
                    <a
                      href={payment.receiptDataUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 flex items-center gap-2 rounded-lg bg-primary-2/70 p-1.5 pe-2 text-[10px] font-medium text-primary-60 transition hover:bg-primary-2"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={payment.receiptDataUrl}
                        alt={payment.receiptName || "تصویر رسید"}
                        className="size-9 shrink-0 rounded-md border border-white object-cover"
                      />
                      <span className="inline-flex items-center gap-1">
                        <Receipt className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
                        دیدن تصویر رسید
                      </span>
                    </a>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof UserRound;
  children: React.ReactNode;
}) {
  return (
    <Card className="p-4 md:p-5">
      <header className="flex items-center gap-2">
        <span className="grid size-7 place-items-center rounded-lg bg-primary-4/80 text-primary-50">
          <Icon className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
        </span>
        <h3 className="text-sm font-bold text-neutral-90">{title}</h3>
      </header>
      <div className="mt-2 flex flex-col">{children}</div>
    </Card>
  );
}

function DetailRow({ label, value, compact = false }: { label: string; value: string; compact?: boolean }) {
  if (compact) {
    return (
      <div className="flex items-center justify-between gap-2 border-b border-neutral-8/50 py-1 last:border-0">
        <span className="text-[10px] text-neutral-40">{label}</span>
        <span className="text-[11px] text-neutral-70">{value || "—"}</span>
      </div>
    );
  }

  return (
    <div className="flex items-start justify-between gap-2 border-b border-neutral-8/60 py-1.5 last:border-0">
      <span className="text-[10px] text-neutral-50">{label}</span>
      <span className="text-[11px] font-medium text-neutral-80">{value || "—"}</span>
    </div>
  );
}

function SignatureBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-neutral-10 bg-white/70 p-2">
      <p className="mb-1 text-[10px] text-neutral-50">{label}</p>
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt={label} className="h-20 w-full object-contain" />
      ) : (
        <p className="py-6 text-center text-[10px] text-neutral-30">ثبت نشده</p>
      )}
    </div>
  );
}

function SummaryTile({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  icon: typeof Wallet;
  tone: "primary" | "success" | "error" | "neutral";
}) {
  const tones = {
    primary: "bg-primary-4/80 text-primary-50",
    success: "bg-success/12 text-success-ink",
    error: "bg-error/8 text-error",
    neutral: "bg-neutral-6 text-neutral-60",
  } as const;

  return (
    <div className="glass-surface rise-in flex items-center justify-between gap-2 rounded-2xl p-3">
      <div className="min-w-0">
        <p className="text-[10px] text-neutral-50">{label}</p>
        <p className="mt-0.5 truncate text-sm font-bold tabular-nums text-neutral-90">{value}</p>
      </div>
      <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", tones[tone])}>
        <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
      </span>
    </div>
  );
}
