"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Loader2, Pencil } from "lucide-react";
import { Card } from "@/components/ui/card";
import { fullName } from "@/lib/students/format";
import { getRegistration } from "@/lib/students/store";
import type { StudentRegistration } from "@/lib/students/types";
import { RegistrationForm } from "./registration-form";

// farnoudhosseini */ Loads one saved file and hands it to the four-step form, so every field of a student
// — registered or not — can be reviewed and corrected later.
export function StudentEdit({ id }: { id: string }) {
  const [registration, setRegistration] = useState<StudentRegistration | null | undefined>(undefined);

  useEffect(() => {
    let active = true;

    getRegistration(id).then((loaded) => {
      if (active) setRegistration(loaded);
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
        <p className="text-sm font-semibold text-neutral-90">این پرونده پیدا نشد</p>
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

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary-10 bg-primary-2/40 px-3 py-2">
        <p className="flex items-center gap-1.5 text-[11px] font-medium text-primary-60">
          <Pencil className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
          ویرایش پروندهٔ {fullName(registration.firstName, registration.lastName)} — کد دانش‌آموزی {registration.studentNumber}
        </p>
        <Link
          href={`/panel/students/${registration.id}`}
          className="text-[10px] font-medium text-neutral-50 transition hover:text-primary-50"
        >
          بازگشت به پرونده
        </Link>
      </div>

      <RegistrationForm registration={registration} />
    </div>
  );
}
