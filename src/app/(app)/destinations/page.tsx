import { getContext } from "@/lib/session";
import DestinationGrid from "@/components/destination-grid";

export default async function DestinationsPage() {
  const ctx = await getContext();
  const isStaff = Boolean(ctx.membership);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-600 p-8 text-white shadow-lg">
        <h1 className="text-3xl font-bold tracking-tight">
          {isStaff ? "Choose the study destination" : "Where do you want to study?"}
        </h1>
        <p className="mt-2 max-w-2xl text-indigo-100">
          {isStaff
            ? "Pick the destination for this student. Next you will enter their level of education, academic details and IELTS/PTE score."
            : "Pick a destination. Next we will ask about your education and English test score, then show the most affordable universities you can apply to."}
        </p>
      </div>
      <DestinationGrid />
    </div>
  );
}