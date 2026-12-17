import Link from "next/link";
import { register } from "../actions";
import { ui } from "@/lib/ui";
import { APP_NAME } from "@/lib/brand";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;
  const invited = Boolean(next?.startsWith("/invite/"));
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <div className={ui.card}>
        <h1 className={ui.h1}>Create your {APP_NAME} account</h1>
        {invited && (
          <p className={`${ui.notice} mt-4`}>
            You were invited to a consultancy. Register with the same email address the invitation was sent to.
          </p>
        )}
        {error && <p className={`${ui.error} mt-4`}>{error}</p>}
        <form action={register} className="mt-6 space-y-4">
          <input type="hidden" name="next" value={next ?? "/dashboard"} />
          <fieldset className="space-y-2">
            <legend className={ui.label}>I am a</legend>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="radio" name="account_type" value="independent_student" defaultChecked={!invited} /> Student applying on my own
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="radio" name="account_type" value="consultancy_staff" defaultChecked={invited} /> Consultancy owner or counselor
            </label>
          </fieldset>
          <div>
            <label className={ui.label} htmlFor="full_name">Full name</label>
            <input className={ui.input} id="full_name" name="full_name" autoComplete="name" required />
          </div>
          <div>
            <label className={ui.label} htmlFor="email">Email</label>
            <input className={ui.input} id="email" name="email" type="email" autoComplete="email" required />
          </div>
          <div>
            <label className={ui.label} htmlFor="phone">Mobile number</label>
            <input className={ui.input} id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+977 98XXXXXXXX" />
          </div>
          <div>
            <label className={ui.label} htmlFor="password">Password (min. 8 characters)</label>
            <input className={ui.input} id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
          </div>
          <button className={`${ui.button} w-full`} type="submit">Create account</button>
        </form>
        <p className={`${ui.muted} mt-4`}>
          Already registered?{" "}
          <Link className="font-medium text-indigo-600" href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Sign in</Link>
        </p>
      </div>
    </main>
  );
}