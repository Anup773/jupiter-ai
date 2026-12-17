"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ui } from "@/lib/ui";

type Dataset = { id: string; name: string; kind: "master" | "consultancy" };

export default function UploadForm({ datasets }: { datasets: Dataset[] }) {
  const router = useRouter();
  const [datasetId, setDatasetId] = useState(datasets.find((d) => d.kind === "consultancy")?.id ?? datasets[0]?.id ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [intake, setIntake] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) return setError("Choose a file first.");
    setBusy(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("dataset_id", datasetId);
      body.append("intake", intake.trim());
      const res = await fetch("/api/university-imports", { method: "POST", body });
      const json = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
      if (!res.ok || !json.id) throw new Error(json.error ?? "Upload failed.");
      router.push(`/universities/imports/${json.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {datasets.length > 1 && (
        <div>
          <label className={ui.label} htmlFor="dataset">Import into</label>
          <select className={ui.input} id="dataset" value={datasetId} onChange={(e) => setDatasetId(e.target.value)}>
            {datasets.map((d) => (
              <option key={d.id} value={d.id}>{d.kind === "master" ? `Master database (platform admin): ${d.name}` : d.name}</option>
            ))}
          </select>
        </div>
      )}
      <div>
        <label className={ui.label} htmlFor="intake">Intake this sheet is for (year-month, e.g. 2027-09)</label>
        <input
          className={ui.input}
          id="intake"
          value={intake}
          onChange={(e) => setIntake(e.target.value)}
          placeholder="2027-09"
          pattern="[0-9]{4}-(0[1-9]|1[0-2])"
          title="Use year-month, for example 2027-09"
        />
      </div>
      <div>
        <label className={ui.label} htmlFor="file">Excel (.xlsx) or CSV file, up to 20 MB</label>
        <input
          className={ui.input}
          id="file"
          type="file"
          accept=".xlsx,.csv"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </div>
      {error && <p className={ui.error}>{error}</p>}
      <button className={ui.button} type="submit" disabled={busy || !file}>
        {busy ? "Uploading and reading…" : "Upload and read file"}
      </button>
    </form>
  );
}