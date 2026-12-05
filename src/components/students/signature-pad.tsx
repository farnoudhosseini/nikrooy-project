"use client";

import { useEffect, useRef } from "react";
import { Eraser, PenLine } from "lucide-react";
import { cn } from "@/lib/cn";

type SignaturePadProps = {
  label: string;
  value: string;
  onChange: (dataUrl: string) => void;
  error?: string;
};

// farnoudhosseini */ A plain canvas signature: pointer strokes are stored as a PNG data URL, which is
// exactly what the data layer keeps for a student or guardian signature.
export function SignaturePad({ label, value, onChange, error }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const setup = () => {
      const box = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      if (box.width === 0) return;

      canvas.width = Math.round(box.width * ratio);
      canvas.height = Math.round(box.height * ratio);

      const context = canvas.getContext("2d");
      if (!context) return;

      context.scale(ratio, ratio);
      context.lineWidth = 2;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.strokeStyle = "#1c1c1d";

      if (value) {
        const image = new Image();
        image.onload = () => context.drawImage(image, 0, 0, box.width, box.height);
        image.src = value;
      }
    };

    setup();

    const observer = new ResizeObserver(setup);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [value]);

  const pointOf = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  const start = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;

    drawing.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointOf(event);
    context.beginPath();
    context.moveTo(point.x, point.y);
    context.lineTo(point.x + 0.1, point.y + 0.1);
    context.stroke();
  };

  const move = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;

    const context = canvasRef.current?.getContext("2d");
    if (!context) return;

    const point = pointOf(event);
    context.lineTo(point.x, point.y);
    context.stroke();
  };

  const finish = () => {
    if (!drawing.current) return;
    drawing.current = false;

    const canvas = canvasRef.current;
    if (!canvas) return;

    onChange(canvas.toDataURL("image/png"));
  };

  const clear = () => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    context.clearRect(0, 0, canvas.width, canvas.height);
    onChange("");
  };

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-neutral-70">{label}</span>
        {value ? (
          <button
            type="button"
            onClick={clear}
            className="flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[10px] font-medium text-neutral-50 transition hover:bg-neutral-4 hover:text-error"
          >
            <Eraser className="size-3" strokeWidth={1.8} aria-hidden="true" />
            پاک کردن
          </button>
        ) : null}
      </div>

      <div
        className={cn(
          "relative overflow-hidden rounded-xl border border-dashed bg-white/70",
          error ? "border-error/60" : value ? "border-success/50" : "border-neutral-20",
        )}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={finish}
          onPointerCancel={finish}
          onPointerLeave={finish}
          className="h-32 w-full touch-none"
          aria-label={label}
        />

        {value ? null : (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center gap-1.5 text-[10px] text-neutral-30">
            <PenLine className="size-3.5" strokeWidth={1.7} aria-hidden="true" />
            با انگشت یا ماوس امضا کنید
          </span>
        )}
      </div>

      {error ? (
        <span className="text-[10px] font-medium text-error">{error}</span>
      ) : (
        <span className="text-[10px] text-neutral-40">
          {value ? "امضا ثبت شد؛ برای اصلاح پاک کنید و دوباره امضا کنید." : "امضا داخل همین کادر ثبت و ذخیره می‌شود."}
        </span>
      )}
    </div>
  );
}
