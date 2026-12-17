import Link from "next/link";
import { redirect } from "next/navigation";
import { getContext } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { loadPermissions } from "@/lib/permissions";
import UploadForm from "./upload-form";
import { ui } from "@/lib/ui";

type Dataset = { id: string; name: string; kind: "master" | "consultancy" };
type Job = {
  id: string; original_filename: string; status: string; file_size_bytes: number; created_at: string; intake: string | null;
  sheet_summary: { name: string; rowCount: number }[]; dataset: { name: string } | { name: string }[] | null;
};

export default async function ImportsPage() {
  const ctx = await getContext();
  const supabase = await createClient();
  let canUpload = ctx.isPlatformAdmin;
  if (ctx.membership) {
    const perms = await loadPermissions(supabase, ctx.membership.organization.id);
    canUpload = canUpload || perms["universities.upload"] === "all";
  }
  if (!canUpload) redirect("/dashboard");

  const { data: datasetData } = await supabase.from("university_datasets").select("id, name, kind").order("kind", { ascending: false });
  const datasets = (datasetData ?? []) as Dataset[];
  const { data: jobData } = await supabase
    .from("university_import_jobs")
    .select("id, original_filename, status, file_size_bytes, created_at, intake, sheet_summary, dataset:university_datasets(name)")
    .order("created_at", { ascending: false })
    .limit(20);
  const jobs = (jobData ?? []) as unknown as Job[];

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className={ui.h1}>University data</h1>
        <p className={ui.muted}>
          Upload your university Excel/CSV files here and say which intake each sheet is for. The original file is stored privately
          and every row is read and kept. Column mapping, validation and import into the university list come next, once the real
          sheets are available. For a new intake, upload the new sheet; the older intake&apos;s data is archived, not deleted.
        </p>
      </div>
      <section className={ui.card}>
        <h2 className={`${ui.h2} mb-4`}>Upload a file</h2>
        <UploadForm datasets={datasets} />
      </section>
      <section className={ui.card}>
        <h2 className={ui.h2}>Recent uploads</h2>
        {jobs.length === 0 ? (
          <p className={`${ui.muted} mt-2`}>Nothing uploaded yet.</p>
        ) : (
          <table className="mt-3 w-full">
            <thead><tr><th className={ui.th}>File</th><th className={ui.th}>Intake</th><th className={ui.th}>Sheets / rows</th><th className={ui.th}>Status</th><th className={ui.th}>Uploaded</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {jobs.map((j) => (
                <tr key={j.id}>
                  <td className={ui.td}><Link className="font-medium text-indigo-600" href={`/universities/imports/${j.id}`}>{j.original_filename}</Link></td>
                  <td className={ui.td}>{j.intake ?? "—"}</td>
                  <td className={ui.td}>{j.sheet_summary.length} / {j.sheet_summary.reduce((n, s) => n + s.rowCount, 0)}</td>
                  <td className={ui.td}>{j.status}</td>
                  <td className={ui.td}>{new Date(j.created_at).toLocaleString("en-GB")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}