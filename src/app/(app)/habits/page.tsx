import { Suspense } from "react";
import { PageSkeleton } from "@/components/Skeleton";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { HabitCard } from "@/components/habits/HabitCard";
import type { HabitStreak } from "@/lib/habits";

export const metadata = { title: "Hábitos · BetterMe" };

async function HabitsContent() {
  const supabase = await createClient();
  const [{ data: habits, error }, { data: streaks }] = await Promise.all([
    supabase.from("habits").select("*").order("created_at"),
    supabase.from("habit_streaks").select("*"),
  ]);
  if (error) throw new Error("No se pudieron cargar los hábitos");

  const byId = new Map<string, HabitStreak>((streaks ?? []).map((s) => [s.habit_id!, s]));
  const active = (habits ?? []).filter((h) => !h.archivado);
  const archived = (habits ?? []).filter((h) => h.archivado);
  const sections = [
    { title: "💪 Construir", items: active.filter((h) => h.tipo === "build") },
    { title: "🚫 Dejar", items: active.filter((h) => h.tipo === "quit") },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Tus hábitos</h1>
        <Link href="/habits/new" className="inline-flex min-h-11 items-center rounded-xl bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700">
          + Nuevo
        </Link>
      </div>

      {active.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center text-slate-500">
          <p className="text-3xl">🌱</p>
          <p className="mt-2">Aún no tienes hábitos. Crea el primero.</p>
        </div>
      )}

      {sections.map(({ title, items }) =>
        items.length ? (
          <section key={title} className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-slate-500">{title}</h2>
            <ul className="flex flex-col gap-2">
              {items.map((h) => <HabitCard key={h.id} habit={h} streak={byId.get(h.id)} />)}
            </ul>
          </section>
        ) : null,
      )}

      {archived.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer text-sm font-semibold text-slate-500">Archivados ({archived.length})</summary>
          <ul className="mt-2 flex flex-col gap-2 opacity-70">
            {archived.map((h) => <HabitCard key={h.id} habit={h} streak={byId.get(h.id)} />)}
          </ul>
        </details>
      )}
    </div>
  );
}

export default function HabitsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <HabitsContent />
    </Suspense>
  );
}
