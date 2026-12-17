import { redirect } from "next/navigation";
import { getContext } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { loadPermissions } from "@/lib/permissions";
import { getSiteUrl } from "@/lib/supabase/env";
import { inviteMember, revokeInvitation } from "./actions";
import { ui } from "@/lib/ui";

type MemberRow = { id: string; user_id: string; role: string; status: string; designation: string | null };
type ProfileRow = { id: string; full_name: string | null; email: string | null };
type InviteRow = { id: string; email: string; role: string; designation: string | null; token: string; expires_at: string };

export default async function TeamPage({ searchParams }: { searchParams: Promise<{ error?: string; message?: string }> }) {
  const ctx = await getContext();
  if (!ctx.membership) redirect("/dashboard");
  const supabase = await createClient();
  const orgId = ctx.membership.organization.id;
  const perms = await loadPermissions(supabase, orgId);
  if (perms["members.view_all"] !== "all" && perms["members.manage"] !== "all") redirect("/dashboard");
  const canManage = perms["members.manage"] === "all";
  const { error, message } = await searchParams;

  const { data: memberData } = await supabase
    .from("organization_members")
    .select("id, user_id, role, status, designation")
    .eq("organization_id", orgId)
    .order("created_at");
  const members = (memberData ?? []) as MemberRow[];
  const { data: profileData } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .in("id", members.map((m) => m.user_id));
  const profiles = new Map(((profileData ?? []) as ProfileRow[]).map((p) => [p.id, p]));

  let invites: InviteRow[] = [];
  if (canManage) {
    const { data } = await supabase
      .from("organization_invitations")
      .select("id, email, role, designation, token, expires_at")
      .eq("organization_id", orgId)
      .is("accepted_at", null)
      .order("created_at", { ascending: false });
    invites = (data ?? []) as InviteRow[];
  }

  return (
    <div className="max-w-4xl space-y-6">
      <h1 className={ui.h1}>Team</h1>
      {error && <p className={ui.error}>{error}</p>}
      {message && <p className={ui.notice}>{message}</p>}

      <section className={ui.card}>
        <h2 className={ui.h2}>Members</h2>
        <table className="mt-3 w-full">
          <thead><tr><th className={ui.th}>Name</th><th className={ui.th}>Email</th><th className={ui.th}>Role</th><th className={ui.th}>Designation</th><th className={ui.th}>Status</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {members.map((m) => (
              <tr key={m.id}>
                <td className={ui.td}>{profiles.get(m.user_id)?.full_name ?? "—"}</td>
                <td className={ui.td}>{profiles.get(m.user_id)?.email ?? "—"}</td>
                <td className={ui.td}>{m.role}</td>
                <td className={ui.td}>{m.designation ?? "—"}</td>
                <td className={ui.td}>{m.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {canManage && (
        <>
          <section className={ui.card}>
            <h2 className={ui.h2}>Invite an employee</h2>
            <form action={inviteMember} className="mt-4 grid gap-4 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <label className={ui.label} htmlFor="email">Email</label>
                <input className={ui.input} id="email" name="email" type="email" required />
              </div>
              <div>
                <label className={ui.label} htmlFor="role">Role</label>
                <select className={ui.input} id="role" name="role" defaultValue="counselor">
                  <option value="counselor">Counselor</option>
                  <option value="manager">Manager</option>
                </select>
              </div>
              <div>
                <label className={ui.label} htmlFor="designation">Designation</label>
                <input className={ui.input} id="designation" name="designation" placeholder="Senior counselor" />
              </div>
              <div className="sm:col-span-4"><button className={ui.button} type="submit">Create invitation</button></div>
            </form>
          </section>

          <section className={ui.card}>
            <h2 className={ui.h2}>Pending invitations</h2>
            {invites.length === 0 ? (
              <p className={`${ui.muted} mt-2`}>No pending invitations.</p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100">
                {invites.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-800">{i.email} · {i.role}</div>
                      <input readOnly className={`${ui.input} mt-1 w-[28rem] max-w-full font-mono text-xs`} value={`${getSiteUrl()}/invite/${i.token}`} />
                    </div>
                    <form action={revokeInvitation}>
                      <input type="hidden" name="id" value={i.id} />
                      <button className={ui.buttonGhost} type="submit">Revoke</button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}