import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { writeAudit } from "@/lib/audit";

export const runtime = "nodejs";

const MAX_BYTES = 10 * 1024 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const INTAKE = /^\d{4}-(0[1-9]|1[0-2])$/;
const CONTENT_TYPES = { pdf: "application/pdf", jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;
type FlyerType = keyof typeof CONTENT_TYPES;

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

const ascii = (bytes: Uint8Array, from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));

// Trust the file's own first bytes, not its name or what the browser claims.
function detectType(bytes: Uint8Array): FlyerType | null {
  if (ascii(bytes, 0, Math.min(bytes.length, 1024)).includes("%PDF")) return "pdf";
  if (bytes.length >= 8 && bytes[0] === 0x89 && ascii(bytes, 1, 4) === "PNG") return "png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP") return "webp";
  return null;
}

// Flyer upload: stores the original privately and records it for the extraction + review step.
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return fail(401, "Please sign in again.");

  const form = await request.formData();
  const file = form.get("file");
  const datasetId = String(form.get("dataset_id") ?? "");
  const universityId = String(form.get("dataset_university_id") ?? "").trim();
  const intake = String(form.get("intake") ?? "").trim();
  const sourceNote = String(form.get("source_note") ?? "").trim();

  if (!(file instanceof File) || file.size === 0) return fail(400, "Choose a flyer (PDF, JPG, PNG or WEBP).");
  if (file.size > MAX_BYTES) return fail(413, "The flyer is larger than 10 MB.");
  if (!UUID.test(datasetId)) return fail(400, "Choose where this flyer belongs.");
  if (universityId !== "" && !UUID.test(universityId)) return fail(400, "That university is not valid.");
  if (!INTAKE.test(intake)) return fail(400, "Enter the intake this flyer is for, like 2027-09 (year-month).");
  if (sourceNote.length > 300) return fail(400, "The note is too long (300 characters at most).");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const fileType = detectType(bytes);
  if (!fileType) return fail(400, "That does not look like a PDF, JPG, PNG or WEBP file.");

  const { data: dataset } = await supabase
    .from("university_datasets")
    .select("id, kind, organization_id")
    .eq("id", datasetId)
    .maybeSingle();
  if (!dataset) return fail(403, "You do not have access to that list.");

  const flyerId = crypto.randomUUID();
  const safeName = file.name.replace(/[^A-Za-z0-9._-]+/g, "_").slice(-120);
  const folder = dataset.kind === "master" ? "master" : dataset.organization_id;
  const storagePath = `${folder}/${flyerId}/${safeName}`;

  const { error: insertError } = await supabase.from("university_flyers").insert({
    id: flyerId,
    dataset_id: dataset.id,
    dataset_university_id: universityId === "" ? null : universityId,
    uploaded_by: user.id,
    original_filename: file.name,
    storage_path: storagePath,
    file_type: fileType,
    file_size_bytes: file.size,
    intake,
    source_note: sourceNote === "" ? null : sourceNote,
  });
  if (insertError) return fail(403, "You do not have permission to upload flyers to that list, or the university is not valid for it.");

  const { error: storageError } = await supabase.storage
    .from("university-flyers")
    .upload(storagePath, bytes, { contentType: CONTENT_TYPES[fileType], upsert: false });
  if (storageError) {
    await supabase
      .from("university_flyers")
      .update({ status: "failed", error_message: `Could not store the file: ${storageError.message}` })
      .eq("id", flyerId);
    return fail(500, `Could not store the file: ${storageError.message}`);
  }

  if (dataset.organization_id) {
    await writeAudit(supabase, {
      orgId: dataset.organization_id,
      actorId: user.id,
      action: "university_flyer.uploaded",
      entityType: "university_flyer",
      entityId: flyerId,
      metadata: { filename: file.name, intake },
    });
  }
  return NextResponse.json({ id: flyerId });
}