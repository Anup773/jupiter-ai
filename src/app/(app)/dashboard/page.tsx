import Link from "next/link";
import { redirect } from "next/navigation";
import { getContext } from "@/lib/session";
import { getAccess } from "@/lib/access";
import { PERMISSIONS, type PermissionKey } from "@/lib/permissions";
import { ui } from "@/lib/ui";

export default async function DashboardPage() {
  const ctx = await getContext();

  // Independent students start on the destination boxes.
  if (!ctx.membership && !ctx.isPlatformAdmin) redirect("/destinations");

  if (!ctx.membership) {
    return (
      <div className="max-w-2xl space-y-4">
        <h1 className={ui.h1}>Welcome, {ctx.profile?.full_name ?? "admin"}</h1>
        <div className={ui.card}>
          <p className="text-slate-700">
            You are signed in as platform admin. Manage the master university list under <strong>University data</strong> and{" "}
            <strong>Flyers</strong>.
          </p>
          <div className="mt-4 flex gap-3">
            <Link className={ui.button} href="/universities/imports">University data</Link>
            <Link className={ui.buttonGhost} href="/universities/flyers">Flyers</Link>
            <Link className={ui.buttonGhost} href="/destinations">Preview destinations</Link>
          </div>
        </div>
      </div>
    );
  }

  const access = await getAccess(ctx);
  const perms = access.perms;
  const scopeLabel = { all: "Yes", assigned: "Assigned students only", none: "No" } as const;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className={ui.h1}>{ctx.membership.organization.name}</h1>
        <p className={ui.muted}>
          Signed in as {ctx.profile?.full_name ?? ctx.user.email} · {ctx.membership.role}
          {ctx.membership.designation ? ` · ${ctx.membership.designation}` : ""}
        </p>
      </div>

      {access.canCreateStudents && (
        <section className="flex items-center justify-between gap-4 rounded-xl border border-indigo-100 bg-indigo-50 p-6">
          <div>
            <h2 className={ui.h2}>Start a new student</h2>
            <p className={ui.muted}>Choose the study destination, then enter the student&apos;s details.</p>
          </div>
          <Link className={ui.button} href="/destinations">New student</Link>
        </section>
      )}

      <section className={ui.card}>
        <h2 className={ui.h2}>What you can do in this workspace</h2>
        <table className="mt-3 w-full">
          <tbody className="divide-y divide-slate-100">
            {(Object.keys(PERMISSIONS) as PermissionKey[]).map((key) => (
              <tr key={key}>
                <td className={ui.td}>{PERMISSIONS[key]}</td>
                <td className={`${ui.td} text-right font-medium`}>
                  {key === "students.view" || key === "students.edit" || key === "reports.view"
                    ? scopeLabel[perms?.[key] ?? "none"]
                    : perms?.[key] === "all" ? "Yes" : "No"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={`${ui.muted} mt-3`}>The owner controls these permissions for each role and for individual employees.</p>
      </section>
    </div>
  );
}