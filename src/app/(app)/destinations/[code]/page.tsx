import Link from "next/link";
import { notFound } from "next/navigation";
import { getContext } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import Flag from "@/components/flags";
import { ui } from "@/lib/ui";

type Destination = { code: string; name: string; currency: string; status: "active" | "coming_soon" };

export default async function DestinationPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[A-Za-z]{2}$/.test(code)) notFound();

  const ctx = await getContext();
  const supabase = await createClient();
  const { data } = await supabase
    .from("destinations")
    .select("code, name, currency, status")
    .eq("code", code.toUpperCase())
    .maybeSingle();
  if (!data) notFound();
  const destination = data as Destination;
  const isStaff = Boolean(ctx.membership);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link className="text-sm text-indigo-600" href="/destinations">← All destinations</Link>
      <div className="flex items-center gap-4">
        <div className="w-24 overflow-hidden rounded-lg shadow ring-1 ring-black/10">
          <Flag code={destination.code} className="block h-auto w-full" />
        </div>
        <h1 className={ui.h1}>{destination.name}</h1>
      </div>

      {destination.status === "active" ? (
        <section className={ui.card}>
          <h2 className={ui.h2}>{isStaff ? "New student" : "Your profile"}</h2>
          <p className="mt-2 text-slate-700">
            The next screen is the {isStaff ? "student" : "profile"} form: level of education (diploma, bachelor, master and so on),
            academic details, IELTS/PTE score, desired subject, intake and budget. That form is the next thing we build, so this
            step is a placeholder for now.
          </p>
        </section>
      ) : (
        <section className={ui.card}>
          <h2 className={ui.h2}>Coming soon</h2>
          <p className="mt-2 text-slate-700">
            We are preparing {destination.name}. For now only the United Kingdom is open.
          </p>
        </section>
      )}
    </div>
  );
}