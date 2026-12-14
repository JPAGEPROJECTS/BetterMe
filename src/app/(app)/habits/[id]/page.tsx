import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { addDays, describeFrequency, formatDay } from "@/lib/habits";
import { buildHeatmap } from "@/lib/heatmap";
import { PageSkeleton } from "@/components/Skeleton";
import { CheckButton } from "@/components/habits/CheckButton";
import { HabitActions } from "@/components/habits/HabitActions";
import { Heatmap } from "@/components/habits/Heatmap";
import { RelapseForm } from "@/components/habits/RelapseForm";
import { DeleteRelapseButton } from "@/components/habits/DeleteRelapseButton";

const EDITABLE_DAYS = 7;
const HEATMAP_WEEKS = 26;

export default function HabitDetailPage({ params }: PageProps<"/habits/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <HabitDetail params={params} />
    </Suspense>
  );
}

async function HabitDetail({ params }: { params: PageProps<"/habits/[id]">["params"] }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: habit }, { data: streak }] = await Promise.all([
    supabase.from("habits").select("*").eq("id", id).maybeSingle(),
    supabase.from("habit_streaks").select("*").eq("habit_id", id).maybeSingle(),
  ]);
  if (!habit) notFound();

  const today = streak?.hoy ?? habit.start_date;
  const current = streak?.current_streak ?? 0;
  const best = streak?.best_streak ?? 0;
  const since = addDays(today, -HEATMAP_WEEKS * 7);

  const [{ data: checks }, { data: relapses }] = await Promise.all([
    habit.tipo === "build"
      ? supabase.from("habit_checks").select("fecha").eq("habit_id", id).gte("fecha", since)
      : Promise.resolve({ data: [] as { fecha: string }[] }),
    habit.tipo === "quit"
      ? supabase
          .from("relapses_local")
          .select("id, ocurrido_en, nota, fecha_local")
          .eq("habit_id", id)
          .order("ocurrido_en", { ascending: false })
          .limit(500)
      : Promise.resolve({ data: [] as { id: string | null; ocurrido_en: string | null; nota: string | null; fecha_local: string | null }[] }),
  ]);

  const checked = new Set((checks ?? []).map((c) => c.fecha));
  const grid = buildHeatmap({
    today,
    weeks: HEATMAP_WEEKS,
    tipo: habit.tipo,
    startDate: habit.start_date,
    frecuencia: habit.frecuencia,
    diasSemana: habit.dias_semana,
    checked,
    relapses: new Set((relapses ?? []).flatMap((r) => (r.fecha_local ? [r.fecha_local] : []))),
  });
  const recentDays = Array.from({ length: EDITABLE_DAYS + 1 }, (_, i) => addDays(today, i - EDITABLE_DAYS));

  return (
    <div className="flex flex-col gap-6">
      <Link href="/habits" className="text-sm text-slate-500">← Hábitos</Link>

      <header className="flex items-center gap-3">
        <span className="flex size-14 items-center justify-center rounded-2xl text-3xl" style={{ backgroundColor: `${habit.color}22` }} aria-hidden>
          {habit.icono}
        </span>
        <div>
          <h1 className="text-2xl font-bold">{habit.nombre}</h1>
          <p className="text-sm text-slate-500">
            {describeFrequency(habit)} · desde {habit.start_date}
            {habit.archivado && " · archivado"}
          </p>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs text-slate-500">{habit.tipo === "build" ? "Racha actual" : "Días sin recaer"}</p>
          <p className="text-3xl font-bold tabular-nums">{current}</p>
        </div>
        <div className="rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs text-slate-500">Mejor racha</p>
          <p className="text-3xl font-bold tabular-nums">{best}</p>
        </div>
      </section>

      {habit.tipo === "build" ? (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-slate-500">Última semana</h2>
          <ul className="grid grid-cols-8 gap-1">
            {recentDays.map((d) => (
              <li key={d} className="flex flex-col items-center gap-1 text-[11px] text-slate-500">
                {habit.archivado ? (
                  <span
                    className="size-9 rounded-full border-2 border-slate-200"
                    style={checked.has(d) ? { backgroundColor: habit.color, borderColor: habit.color } : undefined}
                  />
                ) : (
                  <CheckButton habitId={habit.id} fecha={d} checked={checked.has(d)} color={habit.color} label={`Marcar ${d}`} />
                )}
                {d === today ? "hoy" : formatDay(d)}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        !habit.archivado && <RelapseForm habitId={habit.id} currentStreak={current} />
      )}

      <section className="flex flex-col gap-2 rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-slate-200">
        <h2 className="text-sm font-semibold text-slate-500">Últimos 6 meses</h2>
        <Heatmap grid={grid} color={habit.color} />
      </section>

      {habit.tipo === "quit" && relapses && relapses.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold text-slate-500">Recaídas recientes</h2>
          <ul className="flex flex-col gap-1 text-sm">
            {relapses.slice(0, 20).map((r) => (
              <li key={r.id} className="flex items-start gap-2 rounded-xl bg-surface px-3 py-2 ring-1 ring-slate-200">
                <div className="flex-1">
                  <p>{r.fecha_local}</p>
                  {r.nota && <p className="text-slate-500">{r.nota}</p>}
                </div>
                {r.id && <DeleteRelapseButton relapseId={r.id} habitId={habit.id} />}
              </li>
            ))}
          </ul>
        </section>
      )}

      <HabitActions habitId={habit.id} archivado={habit.archivado} />
    </div>
  );
}
