import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { acceptInvitation } from "./actions";
import { ui } from "@/lib/ui";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Info = { organization_name: string; role: string; email: string; designation: string | null; expired: boolean; accepted: boolean };

export default async function InvitePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const { error } = await searchParams;

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect(`/login?next=${encodeURIComponent(`/invite/${token}`)}`);

  const { data } = UUID.test(token)
    ? await supabase.rpc("invitation_info", { p_token: token }).maybeSingle()
    : { data: null };
  const info = data as Info | null;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <div className={ui.card}>
        {!info ? (
          <>
            <h1 className={ui.h1}>Invitation not found</h1>
            <p className={`${ui.muted} mt-2`}>This link is invalid. Ask your consultancy owner to send a new one.</p>
          </>
        ) : info.accepted || info.expired ? (
          <>
            <h1 className={ui.h1}>Invitation unavailable</h1>
            <p className={`${ui.muted} mt-2`}>This invitation has {info.accepted ? "already been used" : "expired"}.</p>
          </>
        ) : (
          <>
            <h1 className={ui.h1}>Join {info.organization_name}</h1>
            <p className={`${ui.muted} mt-2`}>
              You were invited as <strong>{info.role}</strong>
              {info.designation ? ` (${info.designation})` : ""} using {info.email}. You are signed in as {userData.user.email}.
            </p>
            {error && <p className={`${ui.error} mt-4`}>{error}</p>}
            <form action={acceptInvitation} className="mt-6">
              <input type="hidden" name="token" value={token} />
              <button className={`${ui.button} w-full`} type="submit">Accept invitation</button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}