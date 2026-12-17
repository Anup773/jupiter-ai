import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getContext } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { ui } from "@/lib/ui";

type Job = {
  id: string; original_filename: string; status: string; file_type: string; file_size_bytes: number;
  error_message: string | null; created_at: string; intake: string | null;
  sheet_summary: { name: string; rowCount: number; headers: string[] }[];
};
type Row = { row_number: number; raw_data: Record<string, unknown> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ImportDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ sheet?: string }>;
}) {
  const ctx = await getContext();
  if (!ctx.membership && !ctx.isPlatformAdmin) redirect("/dashboard");
  const { id } = await params;
  const { sheet } = await searchParams;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const { data } = await supabase
    .from("university_import_jobs")
    .select("id, original_filename, status, file_type, file_size_bytes, error_message, created_at, intake, sheet_summary")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const job = data as Job;

  const active = job.sheet_summary.find((s) => s.name === sheet) ?? job.sheet_summary[0];
  let rows: Row[] = [];
  if (active) {
    const { data: rowData } = await supabase
      .from("university_import_rows")
      .select("row_number, raw_data")
      .eq("job_id", id)
      .eq("sheet_name", active.name)
      .order("row_number")
      .limit(15);
    rows = (rowData ?? []) as Row[];
  }

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <Link className="text-sm text-indigo-600" href="/universities/imports">← All uploads</Link>
        <h1 className={`${ui.h1} mt-1`}>{job.original_filename}</h1>
        <p className={ui.muted}>
          {job.file_type.toUpperCase()} · {(job.file_size_bytes / 1024).toFixed(1)} KB · intake: {job.intake ?? "not set"} · status: <strong>{job.status}</strong>
        </p>
      </div>
      {job.error_message && <p className={ui.error}>{job.error_message}</p>}

      <section className={ui.card}>
        <h2 className={ui.h2}>Sheets found</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {job.sheet_summary.map((s) => (
            <Link
              key={s.name}
              href={`/universities/imports/${job.id}?sheet=${encodeURIComponent(s.name)}`}
              className={`${ui.buttonGhost} ${s.name === active?.name ? "border-indigo-500 text-indigo-700" : ""}`}
            >
              {s.name} ({s.rowCount} rows)
            </Link>
          ))}
        </div>
      </section>

      {active && (
        <section className={ui.card}>
          <h2 className={ui.h2}>Preview: first {rows.length} rows of “{active.name}”</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr>
                  <th className={ui.th}>#</th>
                  {active.headers.map((h) => <th key={h} className={`${ui.th} whitespace-nowrap`}>{h}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.row_number}>
                    <td className={ui.td}>{r.row_number}</td>
                    {active.headers.map((h) => <td key={h} className={`${ui.td} whitespace-nowrap`}>{String(r.raw_data[h] ?? "")}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={`${ui.muted} mt-3`}>
            Next milestone: map these columns to university fields (eligibility, IELTS/PTE, fees, courses), validate, detect duplicates,
            then import after your confirmation.
          </p>
        </section>
      )}
    </div>
  );
}