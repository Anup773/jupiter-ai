import Link from "next/link";
import { login } from "../actions";
import { ui } from "@/lib/ui";
import { APP_NAME } from "@/lib/brand";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string; next?: string }>;
}) {
  const { error, message, next } = await searchParams;
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <div className={ui.card}>
        <h1 className={ui.h1}>Sign in to {APP_NAME}</h1>
        <p className={`${ui.muted} mt-1`}>Consultancy owners, counselors and students.</p>
        {error && <p className={`${ui.error} mt-4`}>{error}</p>}
        {message && <p className={`${ui.notice} mt-4`}>{message}</p>}
        <form action={login} className="mt-6 space-y-4">
          <input type="hidden" name="next" value={next ?? "/dashboard"} />
          <div>
            <label className={ui.label} htmlFor="email">Email</label>
            <input className={ui.input} id="email" name="email" type="email" autoComplete="email" required />
          </div>
          <div>
            <label className={ui.label} htmlFor="password">Password</label>
            <input className={ui.input} id="password" name="password" type="password" autoComplete="current-password" required />
          </div>
          <button className={`${ui.button} w-full`} type="submit">Sign in</button>
        </form>
        <p className={`${ui.muted} mt-4`}>
          New here?{" "}
          <Link className="font-medium text-indigo-600" href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`}>
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}