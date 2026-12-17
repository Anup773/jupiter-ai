import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ui } from "@/lib/ui";
import { APP_NAME } from "@/lib/brand";

export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) redirect("/dashboard");

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-4">
      <h1 className="text-4xl font-bold tracking-tight text-slate-900">{APP_NAME}</h1>
      <p className="mt-3 text-lg text-slate-600">
        Find the right UK university, check eligibility, and track every admission step, for students and consultancies in Nepal.
      </p>
      <div className="mt-8 flex gap-3">
        <Link className={ui.button} href="/register">Create account</Link>
        <Link className={ui.buttonGhost} href="/login">Sign in</Link>
      </div>
    </main>
  );
}