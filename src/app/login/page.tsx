import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { currentUserOrNull } from "@/lib/crm/session";

export const metadata: Metadata = {
  title: "سیاره — ورود",
};

export const dynamic = "force-dynamic";

// farnoudhosseini */ The only public screen of the CRM. A person who already has a session goes straight in.
export default async function LoginPage() {
  const user = await currentUserOrNull();
  if (user) redirect("/panel/crm");

  return (
    <div className="flex min-h-[70vh] items-center justify-center p-4">
      <LoginForm />
    </div>
  );
}
