"use client";

// farnoudhosseini */ Login screen of Sayareh. The form sends the username and the password to the server; the
// cookie is set there and the browser only follows the answer.
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Compass, Loader2, LogIn } from "lucide-react";
import { Card } from "@/components/ui/card";
import { controlClass } from "@/components/students/fields";
import { loginAction } from "@/lib/crm/auth-actions";

export function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");

    const result = await loginAction({ username, password });
    setBusy(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    router.replace("/panel/crm");
    router.refresh();
  };

  return (
    <Card className="w-full max-w-sm p-5">
      <div className="mb-4 flex items-center gap-2">
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary-50 text-white">
          <Compass className="size-4.5" strokeWidth={1.9} aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-semibold text-neutral-90">سیاره</p>
          <p className="text-[10px] text-neutral-50">ورود به سامانهٔ CRM</p>
        </div>
      </div>

      <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] text-neutral-60">نام کاربری</span>
          <input
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            dir="ltr"
            required
            className={controlClass}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[11px] text-neutral-60">گذرواژه</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            dir="ltr"
            required
            className={controlClass}
          />
        </label>

        {error ? <p className="text-[11px] font-medium text-error">{error}</p> : null}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-primary-50 px-4 text-[11px] font-semibold text-white transition hover:bg-primary-60 disabled:opacity-50"
        >
          {busy ? <Loader2 className="size-4 animate-spin" strokeWidth={2} aria-hidden="true" /> : <LogIn className="size-4" strokeWidth={2} aria-hidden="true" />}
          ورود
        </button>
      </form>

      <p className="mt-3 text-[10px] leading-5 text-neutral-40">
        نام کاربری و گذرواژه را مدیر کل می‌سازد. اگر گذرواژه‌تان را فراموش کردید، از او بخواهید گذرواژهٔ تازه بدهد.
      </p>
    </Card>
  );
}
