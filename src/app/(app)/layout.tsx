import Link from "next/link";
import { redirect } from "next/navigation";
import { getContext } from "@/lib/session";
import { getAccess } from "@/lib/access";
import { logout } from "../(auth)/actions";
import { ui } from "@/lib/ui";
import { APP_NAME } from "@/lib/brand";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getContext();
  if (ctx.profile?.account_type === "consultancy_staff" && !ctx.membership) redirect("/onboarding");
  const access = await getAccess(ctx);

  const link = "block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100";
  return (
    <div className="flex min-h-screen">
      <aside className="w-60 shrink-0 border-r border-slate-200 bg-white p-4">
        <div className="mb-6">
          <div className="text-lg font-bold text-slate-900">{APP_NAME}</div>
          <div className={ui.muted}>{ctx.membership?.organization.name ?? (ctx.isPlatformAdmin ? "Platform admin" : "Student portal")}</div>
        </div>
        <nav className="space-y-1">
          <Link className={link} href="/dashboard">Dashboard</Link>
          {!ctx.membership && <Link className={link} href="/destinations">Study destinations</Link>}
          {access.canCreateStudents && <Link className={link} href="/destinations">New student</Link>}
          {ctx.membership && (
            <span className={`${link} cursor-not-allowed text-slate-400 hover:bg-transparent`}>Students (next milestone)</span>
          )}
          {access.canImport && <Link className={link} href="/universities/imports">University data</Link>}
          {access.canFlyers && <Link className={link} href="/universities/flyers">Flyers</Link>}
          {access.canSeeTeam && <Link className={link} href="/team">Team</Link>}
        </nav>
        <form action={logout} className="mt-8">
          <div className={`${ui.muted} mb-2 truncate`}>{ctx.profile?.full_name ?? ctx.user.email}</div>
          <button className={ui.buttonGhost} type="submit">Sign out</button>
        </form>
      </aside>
      <main className="min-w-0 flex-1 p-8">{children}</main>
    </div>
  );
}