"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Loader2, RotateCcw, Save, Trash2, Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { IconTile } from "@/components/ui/icon-tile";
import { cn } from "@/lib/cn";
import {
  defaultExamBrand,
  loadExamBrand,
  normalizeExamBrand,
  saveExamBrand,
  type ExamBrand,
} from "@/lib/tools/brand";
import { controlClass } from "@/components/students/fields";

// farnoudhosseini */ The tool is a separate page, so its look, name, logo, fonts and card defaults are
// kept in local storage and the tool reads them on load.
type FieldKey = Exclude<keyof ExamBrand, "logo">;

const textFields: { key: FieldKey; label: string; hint?: string; wide?: boolean }[] = [
  { key: "orgName", label: "نام مجموعه یا عنوان ابزار", hint: "بالای صفحه‌ی ابزار و در عنوان تب مرورگر", wide: true },
  { key: "examName", label: "نام پیش‌فرض آزمون", hint: "در نوار بالا و پاورقی همه‌ی فایل‌های Word" },
  { key: "defaultDate", label: "تاریخ پیش‌فرض حوزه‌ها", hint: "متن آزاد، مثل «۱ آبان»؛ هر حوزه باز هم قابل ویرایش است" },
];

const fontFields: { key: FieldKey; label: string; hint: string }[] = [
  { key: "fontText", label: "فونت متن", hint: "پیش‌فرض B Nazanin؛ باید روی این کامپیوتر نصب باشد" },
  { key: "fontTitle", label: "فونت عنوان", hint: "پیش‌فرض B Titr" },
];

const cardFields: { key: FieldKey; label: string; hint?: string; wide?: boolean }[] = [
  { key: "cardTitle", label: "عنوان کارت صندلی", hint: "خالی بگذارید تا فقط نام داوطلب دیده شود" },
  { key: "cardNote", label: "یادداشت پایین کارت", wide: true },
  { key: "cardWatermark", label: "یادداشت کم‌رنگ پس‌زمینه", hint: "نوشته‌ی محو پشت کارت صندلی", wide: true },
  { key: "credit", label: "متن پایین-چپ صفحه", wide: true },
];

// farnoudhosseini */ Logos go to local storage as a data URL, so the upload is shrunk to keep it small.
async function readLogo(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("خواندن فایل ناموفق بود."));
    reader.readAsDataURL(file);
  });

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error("این فایل تصویر معتبر نیست."));
    element.src = dataUrl;
  });

  const scale = Math.min(1, 512 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");

  if (!context) return dataUrl;

  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}

export function ExamToolSettings() {
  const [brand, setBrand] = useState<ExamBrand | null>(null);
  const [saved, setSaved] = useState<ExamBrand | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const loaded = loadExamBrand();
    setBrand(loaded);
    setSaved(loaded);
  }, []);

  const changed = useMemo(() => {
    if (!brand || !saved) return false;
    return JSON.stringify(brand) !== JSON.stringify(saved);
  }, [brand, saved]);

  if (!brand) {
    return (
      <Card className="flex min-h-40 items-center justify-center gap-2 p-6 text-xs text-neutral-50">
        <Loader2 className="size-4 animate-spin" strokeWidth={1.8} aria-hidden="true" />
        در حال بارگذاری تنظیمات…
      </Card>
    );
  }

  const update = (key: keyof ExamBrand, value: string) => {
    setNotice("");
    setError("");
    setBrand((previous) => (previous ? { ...previous, [key]: value } : previous));
  };

  const pickLogo = async (file: File | undefined) => {
    if (!file) return;

    setError("");
    try {
      update("logo", await readLogo(file));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "بارگذاری لوگو ناموفق بود.");
    }
  };

  const save = () => {
    const normalized = normalizeExamBrand(brand);
    saveExamBrand(normalized);
    setBrand(normalized);
    setSaved(normalized);
    setNotice("ذخیره شد. ابزار آزمون را باز کنید یا نوسازی کنید تا تغییرها را ببینید.");
  };

  const reset = () => {
    setBrand({ ...defaultExamBrand });
    setError("");
    setNotice("تنظیمات به حالت پیش‌فرض برگشت. برای ثبت، دکمه‌ی ذخیره را بزنید.");
  };

  const renderField = (field: { key: FieldKey; label: string; hint?: string; wide?: boolean }) => (
    <label key={field.key} className={cn("flex min-w-0 flex-col gap-1.5", field.wide && "sm:col-span-2")}>
      <span className="text-[11px] font-medium text-neutral-70">{field.label}</span>
      <input
        value={brand[field.key]}
        onChange={(event) => update(field.key, event.target.value)}
        className={controlClass}
      />
      {field.hint ? <span className="text-[10px] text-neutral-40">{field.hint}</span> : null}
    </label>
  );

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-4 md:p-5">
        <div className="mb-4 flex items-center gap-3">
          <IconTile tone="primary">
            <ImagePlus strokeWidth={1.7} aria-hidden="true" />
          </IconTile>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-neutral-90">لوگو و نام مجموعه</p>
            <p className="mt-0.5 text-[11px] text-neutral-50">
              همین لوگو در بالای صفحه و در هدر همه‌ی فایل‌های Word چاپ می‌شود.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-neutral-10 bg-neutral-4">
            {brand.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={brand.logo} alt="لوگوی انتخاب‌شده" className="size-full object-contain" />
            ) : (
              <span className="px-2 text-center text-[10px] text-neutral-40">لوگو انتخاب نشده</span>
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-primary-30 px-3 text-[11px] font-medium text-primary-50 transition hover:bg-primary-4"
              >
                <ImagePlus className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
                انتخاب تصویر لوگو
              </button>
              {brand.logo ? (
                <button
                  type="button"
                  onClick={() => update("logo", "")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-10 px-3 text-[11px] font-medium text-neutral-60 transition hover:border-error/40 hover:text-error"
                >
                  <Trash2 className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
                  حذف لوگو
                </button>
              ) : null}
            </div>
            <input
              ref={fileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(event) => {
                void pickLogo(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
            <p className="text-[10px] text-neutral-40">PNG یا JPG؛ تصویر برای ذخیره‌ی سبک تا ۵۱۲ پیکسل کوچک می‌شود.</p>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">{textFields.map(renderField)}</div>
      </Card>

      <Card className="p-4 md:p-5">
        <p className="text-sm font-semibold text-neutral-90">فونت‌ها</p>
        <p className="mt-0.5 mb-3 text-[11px] text-neutral-50">
          فونت‌ها باید روی کامپیوتری که فایل‌ها را باز می‌کند نصب باشند؛ وگرنه Word فونت جانشین می‌گذارد.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">{fontFields.map(renderField)}</div>
      </Card>

      <Card className="p-4 md:p-5">
        <p className="text-sm font-semibold text-neutral-90">پیش‌فرض‌های کارت صندلی</p>
        <p className="mt-0.5 mb-3 text-[11px] text-neutral-50">
          این متن‌ها وقتی کارت تازه ساخته می‌شود پر می‌شوند؛ داخل خود ابزار هم قابل تغییرند.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">{cardFields.map(renderField)}</div>
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={save}
          disabled={!changed}
          className={cn(
            "inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary-50 px-4 text-xs font-semibold text-white transition hover:bg-primary-60",
            !changed && "cursor-not-allowed opacity-50",
          )}
        >
          <Save className="size-4" strokeWidth={1.9} aria-hidden="true" />
          ذخیره تنظیمات
        </button>
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-neutral-10 px-4 text-xs font-medium text-neutral-70 transition hover:border-neutral-20"
        >
          <RotateCcw className="size-4" strokeWidth={1.9} aria-hidden="true" />
          بازگشت به پیش‌فرض
        </button>
        {notice ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-success">
            <Check className="size-3.5" strokeWidth={2} aria-hidden="true" />
            {notice}
          </span>
        ) : null}
        {error ? <span className="text-[11px] font-medium text-error">{error}</span> : null}
      </div>

      <p className="text-[10px] leading-5 text-neutral-40">
        داده‌ی کاری ابزار (اکسل، حوزه‌ها، زمان‌بندی و الگوها) جدا و داخل خود ابزار ذخیره می‌شود؛ این صفحه فقط
        ظاهر و متن‌های ثابت را عوض می‌کند.
      </p>
    </div>
  );
}
