import { redirect } from "next/navigation";
import { getContext } from "@/lib/session";
import { getAccess } from "@/lib/access";
import { createClient } from "@/lib/supabase/server";
import FlyerUploadForm, { type FlyerDataset, type FlyerUniversity } from "./flyer-upload-form";
import { ui } from "@/lib/ui";

type UniversityRow = { id: string; name: string; dataset_id: string };
type FlyerRow = {
  id: string; original_filename: string; intake: string; status: string; source_note: string | null; created_at: string;
  university: { name: string } | { name: string }[] | null;
};

const STATUS_LABEL: Record<string, string> = {
  uploaded: "Uploaded, waiting to be read",
  extracting: "Being read",
  extracted: "Ready to review",
  imported: "Added to the list",
  rejected: "Rejected",
  failed: "Failed",
};

export default async function FlyersPage() {
  const ctx = await getContext();
  const access = await getAccess(ctx);
  if (!access.canFlyers) redirect("/dashboard");

  const supabase = await createClient();
  const { data: datasetData } = await supabase.from("university_datasets").select("id, name, kind").order("kind", { ascending: false });
  const datasets = (datasetData ?? []) as FlyerDataset[];
  const datasetKinds = new Map(datasets.map((d) => [d.id, d.kind]));

  const { data: uniData } = await supabase.from("dataset_universities").select("id, name, dataset_id").order("name").limit(1000);
  // A university whose list you cannot read is a master-list university (master names are visible to everyone).
  const universities: FlyerUniversity[] = ((uniData ?? []) as UniversityRow[]).map((u) => ({
    id: u.id,
    name: u.name,
    datasetId: u.dataset_id,
    scope: datasetKinds.get(u.dataset_id) === "consultancy" ? "own" : "master",
  }));

  const { data: flyerData } = await supabase
    .from("university_flyers")
    .select("id, original_filename, intake, status, source_note, created_at, university:dataset_universities(name)")
    .order("created_at", { ascending: false })
    .limit(30);
  const flyers = (flyerData ?? []) as unknown as FlyerRow[];

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className={ui.h1}>Flyers and brochures</h1>
        <p className={ui.muted}>
          Universities and agents hand out one-page flyers with the academic requirements, courses, fees and scholarships for a
          session. Upload them here. Reading the flyer and adding its details to the university list (after you review them) comes
          with the AI milestone; until then the files are stored safely.
        </p>
      </div>
      <section className={ui.card}>
        <h2 className={`${ui.h2} mb-4`}>Upload a flyer</h2>
        <FlyerUploadForm datasets={datasets} universities={universities} />
      </section>
      <section className={ui.card}>
        <h2 className={ui.h2}>Recent flyers</h2>
        {flyers.length === 0 ? (
          <p className={`${ui.muted} mt-2`}>No flyers yet.</p>
        ) : (
          <table className="mt-3 w-full">
            <thead>
              <tr><th className={ui.th}>File</th><th className={ui.th}>University</th><th className={ui.th}>Intake</th><th className={ui.th}>Status</th><th className={ui.th}>Uploaded</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {flyers.map((f) => {
                const university = Array.isArray(f.university) ? f.university[0] : f.university;
                return (
                  <tr key={f.id}>
                    <td className={ui.td}>
                      {f.original_filename}
                      {f.source_note && <div className={ui.muted}>{f.source_note}</div>}
                    </td>
                    <td className={ui.td}>{university?.name ?? "To be detected"}</td>
                    <td className={ui.td}>{f.intake}</td>
                    <td className={ui.td}>{STATUS_LABEL[f.status] ?? f.status}</td>
                    <td className={ui.td}>{new Date(f.created_at).toLocaleString("en-GB")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}