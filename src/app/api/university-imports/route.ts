import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { parseUpload, type ParsedSheet } from "@/lib/excel/parse";
import { writeAudit } from "@/lib/audit";

export const runtime = "nodejs";

const MAX_BYTES = 20 * 1024 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const INTAKE = /^\d{4}-(0[1-9]|1[0-2])$/;
const CONTENT_TYPES = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv",
} as const;

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

// Upload container: stores the original file privately, parses every sheet and keeps each raw row.
// Column mapping, validation, duplicate detection and the final import come in the next milestone.
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return fail(401, "Please sign in again.");

  const form = await request.formData();
  const file = form.get("file");
  const datasetId = String(form.get("dataset_id") ?? "");
  const intakeRaw = String(form.get("intake") ?? "").trim();
  const intake = intakeRaw === "" ? null : intakeRaw;
  if (!(file instanceof File) || file.size === 0) return fail(400, "Choose an .xlsx or .csv file.");
  if (!UUID.test(datasetId)) return fail(400, "Choose where this file should be imported.");
  if (file.size > MAX_BYTES) return fail(413, "The file is larger than 20 MB.");
  if (intake && !INTAKE.test(intake)) return fail(400, "Intake must look like 2027-09 (year-month).");

  const lower = file.name.toLowerCase();
  const fileType = lower.endsWith(".xlsx") ? "xlsx" : lower.endsWith(".csv") ? "csv" : null;
  if (!fileType) return fail(400, "Only .xlsx and .csv files are supported. Save older .xls files as .xlsx first.");

  const { data: dataset } = await supabase
    .from("university_datasets")
    .select("id, kind, organization_id")
    .eq("id", datasetId)
    .maybeSingle();
  if (!dataset) return fail(403, "You do not have access to that dataset.");

  const bytes = new Uint8Array(await file.arrayBuffer());
  let sheets: ParsedSheet[];
  try {
    sheets = await parseUpload(bytes, fileType);
  } catch (e) {
    return fail(422, e instanceof Error ? e.message : "The file could not be read. Is it a valid spreadsheet?");
  }

  const jobId = crypto.randomUUID();
  const safeName = file.name.replace(/[^A-Za-z0-9._-]+/g, "_").slice(-120);
  const folder = dataset.kind === "master" ? "master" : dataset.organization_id;
  const storagePath = `${folder}/${jobId}/${safeName}`;

  const { error: jobError } = await supabase.from("university_import_jobs").insert({
    id: jobId,
    dataset_id: dataset.id,
    uploaded_by: user.id,
    original_filename: file.name,
    storage_path: storagePath,
    file_type: fileType,
    file_size_bytes: file.size,
    intake,
  });
  if (jobError) return fail(403, "You do not have permission to upload university data.");

  const failJob = async (message: string) => {
    await supabase.from("university_import_jobs").update({ status: "failed", error_message: message }).eq("id", jobId);
    return fail(500, message);
  };

  const { error: storageError } = await supabase.storage
    .from("university-imports")
    .upload(storagePath, bytes, { contentType: CONTENT_TYPES[fileType], upsert: false });
  if (storageError) return failJob(`Could not store the original file: ${storageError.message}`);

  for (const sheet of sheets) {
    for (let i = 0; i < sheet.rows.length; i += 500) {
      const chunk = sheet.rows.slice(i, i + 500).map((r) => ({
        job_id: jobId,
        dataset_id: dataset.id,
        sheet_name: sheet.name,
        row_number: r.rowNumber,
        raw_data: r.data,
      }));
      const { error } = await supabase.from("university_import_rows").insert(chunk);
      if (error) return failJob(`Could not save rows from sheet "${sheet.name}": ${error.message}`);
    }
  }

  await supabase
    .from("university_import_jobs")
    .update({
      status: "parsed",
      parsed_at: new Date().toISOString(),
      sheet_summary: sheets.map((s) => ({ name: s.name, rowCount: s.rows.length, headers: s.headers })),
    })
    .eq("id", jobId);

  if (dataset.organization_id) {
    await writeAudit(supabase, {
      orgId: dataset.organization_id,
      actorId: user.id,
      action: "university_import.uploaded",
      entityType: "university_import_job",
      entityId: jobId,
      metadata: { filename: file.name, intake, sheets: sheets.length, rows: sheets.reduce((n, s) => n + s.rows.length, 0) },
    });
  }
  return NextResponse.json({ id: jobId });
}