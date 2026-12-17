import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import Flag from "@/components/flags";

type Destination = {
  code: string;
  name: string;
  currency: string;
  status: "active" | "coming_soon";
  sort_order: number;
};

// The boxes a student (or a counselor starting a new student) chooses a study destination from.
// Which destinations are open is controlled by destinations.status in the database.
export default async function DestinationGrid() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("destinations")
    .select("code, name, currency, status, sort_order")
    .order("sort_order");
  const destinations = (data ?? []) as Destination[];

  if (destinations.length === 0) {
    return <p className="text-sm text-slate-500">No destinations are set up yet.</p>;
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
      {destinations.map((d) => {
        const open = d.status === "active";
        const body = (
          <>
            <div className="relative aspect-[2/1] w-full overflow-hidden rounded-xl shadow-md ring-1 ring-black/10">
              <Flag code={d.code} className={`h-full w-full ${open ? "" : "opacity-70 saturate-50"}`} />
              {!open && <div className="absolute inset-0 bg-white/30" />}
            </div>
            <div className="mt-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">{d.name}</h2>
                <p className="text-sm text-slate-500">
                  {open ? `Fees in ${d.currency}` : "We are preparing this destination"}
                </p>
              </div>
              {open ? (
                <span className="shrink-0 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                  Available now
                </span>
              ) : (
                <span className="shrink-0 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                  Coming soon
                </span>
              )}
            </div>
            {open && (
              <p className="mt-4 text-sm font-medium text-indigo-600 transition group-hover:translate-x-1">
                Start here →
              </p>
            )}
          </>
        );

        return open ? (
          <Link
            key={d.code}
            href={`/destinations/${d.code}`}
            aria-label={`Choose ${d.name}`}
            className="group rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-indigo-300 hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {body}
          </Link>
        ) : (
          <div
            key={d.code}
            aria-disabled="true"
            className="cursor-not-allowed rounded-2xl border border-slate-200 bg-slate-50 p-5"
          >
            {body}
          </div>
        );
      })}
    </div>
  );
}