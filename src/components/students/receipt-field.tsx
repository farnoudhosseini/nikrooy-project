"use client";

import { useRef, useState } from "react";
import { Camera, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { compressImage } from "@/lib/students/image";

type ReceiptFieldProps = {
  value: string;
  fileName: string;
  onChange: (dataUrl: string, fileName: string) => void;
  error?: string;
};

// farnoudhosseini */ Receipt upload with both entry points the phone offers: the gallery and the camera.
// Files are compressed before they are stored, so a full page of receipts still fits the quota.
export function ReceiptField({ value, fileName, onChange, error }: ReceiptFieldProps) {
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;

    setBusy(true);
    try {
      const dataUrl = await compressImage(file);
      onChange(dataUrl, file.name);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-[11px] font-medium text-neutral-70">تصویر رسید یا سند</span>

      <div
        className={cn(
          "flex flex-wrap items-center gap-3 rounded-xl border border-dashed p-3",
          error ? "border-error/60 bg-error/4" : "border-neutral-20 bg-white/60",
        )}
      >
        {value ? (
          <span className="relative overflow-hidden rounded-lg border border-neutral-10">
            {/* farnoudhosseini */} {/* Data URLs are local previews, so the plain image element is enough. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt={fileName || "تصویر رسید"} className="h-16 w-24 object-cover" />
          </span>
        ) : (
          <span className="grid size-14 place-items-center rounded-lg bg-neutral-4 text-neutral-30">
            {busy ? (
              <Loader2 className="size-5 animate-spin" strokeWidth={1.8} aria-hidden="true" />
            ) : (
              <ImagePlus className="size-5" strokeWidth={1.7} aria-hidden="true" />
            )}
          </span>
        )}

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => galleryRef.current?.click()}
              disabled={busy}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-neutral-10 bg-white px-2.5 text-[11px] font-medium text-neutral-70 transition hover:border-primary-20 hover:text-primary-50 disabled:opacity-50"
            >
              <ImagePlus className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
              انتخاب از گالری
            </button>

            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              disabled={busy}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-neutral-10 bg-white px-2.5 text-[11px] font-medium text-neutral-70 transition hover:border-primary-20 hover:text-primary-50 disabled:opacity-50"
            >
              <Camera className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
              عکس‌برداری
            </button>

            {value ? (
              <button
                type="button"
                onClick={() => onChange("", "")}
                className="flex h-8 items-center gap-1 rounded-lg px-1.5 text-[10px] font-medium text-neutral-50 transition hover:bg-neutral-4 hover:text-error"
              >
                <Trash2 className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
                حذف
              </button>
            ) : null}
          </div>

          <span className="truncate text-[10px] text-neutral-40">
            {fileName || "JPG یا PNG؛ روی موبایل دوربین هم باز می‌شود."}
          </span>
        </div>
      </div>

      {error ? <span className="text-[10px] font-medium text-error">{error}</span> : null}

      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          void handleFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(event) => {
          void handleFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
    </div>
  );
}
