"use client";

// farnoudhosseini */ A person changes his own password. The server checks the old password, the new rule and the
// login state; this screen only shows the answer.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { controlClass } from "@/components/students/fields";
import { changeOwnPasswordAction } from "@/lib/crm/auth-actions";

export function ChangePasswordForm({ forced = false }: { forced?: boolean }) {
  const router = useRouter();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError("");
    setNotice("");

    if (next !== repeat) {
      setError("گذرواژهٔ تازه و تکرار آن یکی نیست.");
      return;
    }

    setBusy(true);
    const result = await changeOwnPasswordAction({ current, next });
    setBusy(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setCurrent("");
    setNext("");
    setRepeat("");
    setNotice("گذرواژه عوض شد.");
    router.refresh();
  };

  return (
    <Card className="w-full max-w-md p-4">
      <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-neutral-90">
        <KeyRound className="size-4 text-primary-50" strokeWidth={1.9} aria-hidden="true" />
        {forced ? "گذرواژهٔ تازه انتخاب کنید" : "تغییر گذرواژه"}
      </p>
      <p className="mb-3 text-[10px] text-neutral-50">
        {forced
          ? "این حساب با گذرواژهٔ شروع ساخته شده است. برای ادامه، گذرواژهٔ خودتان را بگذارید."
          : "دست‌کم ۱۰ نویسه، با حرف لاتین و رقم."}
      </p>

      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] text-neutral-60">گذرواژهٔ فعلی</span>
          <input type="password" value={current} onChange={(event) => setCurrent(event.target.value)} dir="ltr" className={controlClass} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11px] text-neutral-60">گذرواژهٔ تازه</span>
          <input type="password" value={next} onChange={(event) => setNext(event.target.value)} dir="ltr" className={controlClass} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11px] text-neutral-60">تکرار گذرواژهٔ تازه</span>
          <input type="password" value={repeat} onChange={(event) => setRepeat(event.target.value)} dir="ltr" className={controlClass} />
        </label>

        {error ? <p className="text-[11px] font-medium text-error">{error}</p> : null}
        {notice ? <p className="text-[11px] font-medium text-success">{notice}</p> : null}

        <button
          type="button"
          onClick={() => void submit()}
          disabled={busy || !current || !next}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white transition hover:bg-primary-60 disabled:opacity-50"
        >
          {busy ? <Loader2 className="size-4 animate-spin" strokeWidth={2} aria-hidden="true" /> : null}
          ثبت گذرواژه
        </button>
      </div>
    </Card>
  );
}
