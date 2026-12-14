import { Suspense } from "react";
import { PageSkeleton } from "@/components/Skeleton";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateHabit } from "@/actions/habits";
import { HabitForm } from "@/components/habits/HabitForm";

export const metadata = { title: "Editar hábito · BetterMe" };

async function EditHabitContent({ params }: { params: PageProps<"/habits/[id]/edit">["params"] }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: habit }, { data: today }] = await Promise.all([
    supabase.from("habits").select("*").eq("id", id).maybeSingle(),
    supabase.rpc("user_today"),
  ]);
  if (!habit) notFound();

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold">Editar hábito</h1>
      <HabitForm action={updateHabit.bind(null, habit.id)} habit={habit} today={today ?? habit.start_date} />
    </div>
  );
}

export default function EditHabitPage({ params }: PageProps<"/habits/[id]/edit">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditHabitContent params={params} />
    </Suspense>
  );
}
