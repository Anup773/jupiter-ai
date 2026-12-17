import { redirect } from "next/navigation";
import { createOrganization } from "./actions";
import { getContext } from "@/lib/session";
import { ui } from "@/lib/ui";

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const ctx = await getContext();
  if (ctx.membership) redirect("/dashboard");
  const { error } = await searchParams;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <div className={ui.card}>
        <h1 className={ui.h1}>Set up your consultancy</h1>
        <p className={`${ui.muted} mt-1`}>
          This creates your private workspace. You become the owner and can invite managers and counselors afterwards.
        </p>
        {error && <p className={`${ui.error} mt-4`}>{error}</p>}
        <form action={createOrganization} className="mt-6 space-y-4">
          <div>
            <label className={ui.label} htmlFor="name">Consultancy name</label>
            <input className={ui.input} id="name" name="name" placeholder="ABC Education Consultancy" required minLength={2} />
          </div>
          <div>
            <label className={ui.label} htmlFor="country">Country</label>
            <select className={ui.input} id="country" name="country" defaultValue="NP">
              <option value="NP">Nepal</option>
              <option value="IN">India</option>
              <option value="BD">Bangladesh</option>
              <option value="LK">Sri Lanka</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <button className={`${ui.button} w-full`} type="submit">Create workspace</button>
        </form>
      </div>
    </main>
  );
}