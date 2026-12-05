import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { JALALI_MONTHS, daysInJalaliMonth, parseJalali } from "@/lib/jalali";
import { toPersianDigits } from "@/lib/persian-date";

export const controlClass =
  "h-10 w-full rounded-lg border border-neutral-10 bg-white px-3 text-xs text-neutral-90 outline-none transition placeholder:text-neutral-30 focus:border-primary-30 focus:ring-2 focus:ring-primary-10 disabled:bg-neutral-4 disabled:text-neutral-50";

type BaseProps = {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
};

// farnoudhosseini */ Wrapping the control in its label keeps the markup valid in a server component and
// gives every field the same spacing, hint and error slot.
function FieldShell({ label, required, hint, error, className, children }: BaseProps & { children: ReactNode }) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <span className="flex items-center gap-1 text-[11px] font-medium text-neutral-70">
        {label}
        {required ? <span className="text-error">*</span> : null}
      </span>
      {children}
      {error ? (
        <span className="text-[10px] font-medium text-error">{error}</span>
      ) : hint ? (
        <span className="text-[10px] text-neutral-40">{hint}</span>
      ) : null}
    </label>
  );
}

type TextFieldProps = BaseProps &
  Omit<ComponentProps<"input">, "className"> & {
    inputClassName?: string;
  };

export function TextField({ label, required, hint, error, className, inputClassName, ...props }: TextFieldProps) {
  return (
    <FieldShell label={label} required={required} hint={hint} error={error} className={className}>
      <input
        className={cn(controlClass, error && "border-error/60 focus:border-error focus:ring-error/10", inputClassName)}
        {...props}
      />
    </FieldShell>
  );
}

type Option = { value: string; label: string };

type SelectFieldProps = BaseProps & {
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  placeholder?: string;
  disabled?: boolean;
};

export function SelectField({
  label,
  required,
  hint,
  error,
  className,
  value,
  onChange,
  options,
  placeholder = "انتخاب کنید",
  disabled,
}: SelectFieldProps) {
  return (
    <FieldShell label={label} required={required} hint={hint} error={error} className={className}>
      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className={cn(controlClass, "appearance-none pe-8", error && "border-error/60")}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

type JalaliDateFieldProps = BaseProps & {
  value: string;
  onChange: (value: string) => void;
  fromYear: number;
  toYear: number;
};

// farnoudhosseini */ Three selects instead of a text box: no extra calendar package, and the value is
// always a complete "yyyy/mm/dd" that the data layer can store as-is.
export function JalaliDateField({
  label,
  required,
  hint,
  error,
  className,
  value,
  onChange,
  fromYear,
  toYear,
}: JalaliDateFieldProps) {
  const parsed = parseJalali(value);
  const year = parsed?.year ?? fromYear;
  const month = parsed?.month ?? 1;
  const days = daysInJalaliMonth(year, month);
  const day = Math.min(parsed?.day ?? 1, days);

  const years: number[] = [];
  for (let current = toYear; current >= fromYear; current -= 1) years.push(current);

  const update = (nextYear: number, nextMonth: number, nextDay: number) => {
    const maxDay = daysInJalaliMonth(nextYear, nextMonth);
    onChange(`${nextYear}/${String(nextMonth).padStart(2, "0")}/${String(Math.min(nextDay, maxDay)).padStart(2, "0")}`);
  };

  return (
    <FieldShell label={label} required={required} hint={hint} error={error} className={className}>
      <div className="grid grid-cols-3 gap-1.5">
        <select
          aria-label="روز"
          value={day}
          onChange={(event) => update(year, month, Number(event.target.value))}
          className={cn(controlClass, "appearance-none px-2 text-center")}
        >
          {Array.from({ length: days }, (_, index) => index + 1).map((option) => (
            <option key={option} value={option}>
              {toPersianDigits(String(option))}
            </option>
          ))}
        </select>

        <select
          aria-label="ماه"
          value={month}
          onChange={(event) => update(year, Number(event.target.value), day)}
          className={cn(controlClass, "appearance-none px-2 text-center")}
        >
          {JALALI_MONTHS.map((name, index) => (
            <option key={name} value={index + 1}>
              {name}
            </option>
          ))}
        </select>

        <select
          aria-label="سال"
          value={year}
          onChange={(event) => update(Number(event.target.value), month, day)}
          className={cn(controlClass, "appearance-none px-2 text-center")}
        >
          {years.map((option) => (
            <option key={option} value={option}>
              {toPersianDigits(String(option))}
            </option>
          ))}
        </select>
      </div>
    </FieldShell>
  );
}
