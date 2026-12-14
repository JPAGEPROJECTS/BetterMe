import { Suspense } from "react";
import { PageSkeleton } from "@/components/Skeleton";
import { createClient } from "@/lib/supabase/server";
import { createHabit } from "@/actions/habits";
import { HabitForm } from "@/components/habits/HabitForm";

export const metadata = { title: "Nuevo hábito · BetterMe" };

async function NewHabitContent() {
  const supabase = await createClient();
  const { data: today } = await supabase.rpc("user_today");
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold">Nuevo hábito</h1>
      <HabitForm action={createHabit} today={today ?? new Date().toISOString().slice(0, 10)} />
    </div>
  );
}

export default function NewHabitPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewHabitContent />
    </Suspense>
  );
}
