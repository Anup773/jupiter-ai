"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ui } from "@/lib/ui";

export type FlyerDataset = { id: string; name: string; kind: "master" | "consultancy" };
export type FlyerUniversity = { id: string; name: string; scope: "own" | "master"; datasetId: string };

export default function FlyerUploadForm({
  datasets,
  universities,
}: {
  datasets: FlyerDataset[];
  universities: FlyerUniversity[];
}) {
  const router = useRouter();
  const [datasetId, setDatasetId] = useState(datasets.find((d) => d.kind === "consultancy")?.id ?? datasets[0]?.id ?? "");
  const [universityId, setUniversityId] = useState("");
  const [intake, setIntake] = useState("");
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const dataset = datasets.find((d) => d.id === datasetId);
  const options = universities.filter((u) =>
    dataset?.kind === "master" ? u.scope === "master" : u.scope === "master" || u.datasetId === datasetId
  );

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) return setError("Choose a flyer first.");
    setBusy(true);
    setError(null);
    setDone(false);
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("dataset_id", datasetId);
      body.append("dataset_university_id", universityId);
      body.append("intake", intake.trim());
      body.append("source_note", note.trim());
      const res = await fetch("/api/university-flyers", { method: "POST", body });
      const json = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
      if (!res.ok || !json.id) throw new Error(json.error ?? "Upload failed.");
      setFile(null);
      setNote("");
      setDone(true);
      (e.target as HTMLFormElement).reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {datasets.length > 1 && (
        <div>
          <label className={ui.label} htmlFor="flyer-dataset">Add to</label>
          <select
            className={ui.input}
            id="flyer-dataset"
            value={datasetId}
            onChange={(e) => { setDatasetId(e.target.value); setUniversityId(""); }}
          >
            {datasets.map((d) => (
              <option key={d.id} value={d.id}>{d.kind === "master" ? `Master list (platform admin): ${d.name}` : d.name}</option>
            ))}
          </select>
        </div>
      )}
      <div>
        <label className={ui.label} htmlFor="flyer-university">University</label>
        <select className={ui.input} id="flyer-university" value={universityId} onChange={(e) => setUniversityId(e.target.value)}>
          <option value="">Not sure, detect it from the flyer</option>
          {options.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </div>
      <div>
        <label className={ui.label} htmlFor="flyer-intake">Intake this flyer is for (year-month, e.g. 2027-09)</label>
        <input
          className={ui.input}
          id="flyer-intake"
          value={intake}
          onChange={(e) => setIntake(e.target.value)}
          placeholder="2027-09"
          pattern="[0-9]{4}-(0[1-9]|1[0-2])"
          title="Use year-month, for example 2027-09"
          required
        />
      </div>
      <div>
        <label className={ui.label} htmlFor="flyer-note">Where did it come from? (optional)</label>
        <input className={ui.input} id="flyer-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="e.g. sent by an agent, university open day" />
      </div>
      <div>
        <label className={ui.label} htmlFor="flyer-file">Flyer or brochure (PDF, JPG, PNG or WEBP, up to 10 MB)</label>
        <input
          className={ui.input}
          id="flyer-file"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.webp"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </div>
      {error && <p className={ui.error}>{error}</p>}
      {done && <p className={ui.notice}>Flyer uploaded. It appears in the list below.</p>}
      <button className={ui.button} type="submit" disabled={busy || !file || !intake}>
        {busy ? "Uploading…" : "Upload flyer"}
      </button>
    </form>
  );
}