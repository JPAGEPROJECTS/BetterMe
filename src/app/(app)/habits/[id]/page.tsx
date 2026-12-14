import { Suspense } from "react";
import { PageSkeleton } from "@/components/Skeleton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { addDays, describeFrequency, formatDay } from "@/lib/habits";
import { CheckButton } from "@/components/habits/CheckButton";
import { HabitActions } from "@/components/habits/HabitActions";
import { RelapseForm } from "@/components/habits/RelapseForm";

const RECENT_DAYS = 14;
const EDITABLE_DAYS = 7;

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
  const days = Array.from({ length: RECENT_DAYS }, (_, i) => addDays(today, -i));

  const { data: checks } = habit.tipo === "build"
    ? await supabase.from("habit_checks").select("fecha").eq("habit_id", id).gte("fecha", days.at(-1)!)
    : { data: [] };
  const { data: relapses } = habit.tipo === "quit"
    ? await supabase.from("relapses").select("id, ocurrido_en, nota").eq("habit_id", id).order("ocurrido_en", { ascending: false }).limit(20)
    : { data: [] };
  const checked = new Set((checks ?? []).map((c) => c.fecha));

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
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs text-slate-500">{habit.tipo === "build" ? "Racha actual" : "Días sin recaer"}</p>
          <p className="text-3xl font-bold tabular-nums">{current}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs text-slate-500">Mejor racha</p>
          <p className="text-3xl font-bold tabular-nums">{best}</p>
        </div>
      </section>

      {habit.tipo === "build" ? (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-slate-500">Últimos {RECENT_DAYS} días</h2>
          <ul className="grid grid-cols-7 gap-2">
            {[...days].reverse().map((d, i) => {
              const editable = RECENT_DAYS - 1 - i <= EDITABLE_DAYS && !habit.archivado;
              return (
                <li key={d} className="flex flex-col items-center gap-1 text-[11px] text-slate-500">
                  {editable ? (
                    <CheckButton habitId={habit.id} fecha={d} checked={checked.has(d)} color={habit.color} label={`Marcar ${d}`} />
                  ) : (
                    <span
                      className="size-11 rounded-full border-2"
                      style={checked.has(d) ? { backgroundColor: habit.color, borderColor: habit.color } : { borderColor: "#e2e8f0" }}
                    />
                  )}
                  {d === today ? "hoy" : formatDay(d)}
                </li>
              );
            })}
          </ul>
        </section>
      ) : (
        <section className="flex flex-col gap-3">
          {!habit.archivado && <RelapseForm habitId={habit.id} currentStreak={current} />}
          {relapses && relapses.length > 0 && (
            <div>
              <h2 className="mb-2 text-sm font-semibold text-slate-500">Recaídas recientes</h2>
              <ul className="flex flex-col gap-1 text-sm">
                {relapses.map((r) => (
                  <li key={r.id} className="rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200">
                    <time dateTime={r.ocurrido_en}>{new Date(r.ocurrido_en).toLocaleString("es")}</time>
                    {r.nota && <p className="text-slate-500">{r.nota}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <HabitActions habitId={habit.id} archivado={habit.archivado} />
    </div>
  );
}

export default function HabitDetailPage({ params }: PageProps<"/habits/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <HabitDetail params={params} />
    </Suspense>
  );
}
