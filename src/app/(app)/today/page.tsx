import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PageSkeleton } from "@/components/Skeleton";
import { TodayRow } from "@/components/today/TodayRow";
import { RelapseForm } from "@/components/habits/RelapseForm";
import { describeFrequency, plural, type Habit, type HabitStreak } from "@/lib/habits";

export const metadata = { title: "Hoy · BetterMe" };

export default function TodayPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TodayContent />
    </Suspense>
  );
}

function subtitleFor(h: Habit, s: HabitStreak) {
  if (h.frecuencia === "times_per_week") return `${s.checks_semana ?? 0} de ${h.veces_por_semana} esta semana`;
  return describeFrequency(h);
}

async function TodayContent() {
  const supabase = await createClient();
  const [{ data: habits, error }, { data: streaks }, { data: profile }] = await Promise.all([
    supabase.from("habits").select("*").eq("archivado", false).order("created_at"),
    supabase.from("habit_streaks").select("*"),
    supabase.from("profiles").select("nombre").maybeSingle(),
  ]);
  if (error) throw new Error("No se pudieron cargar los hábitos");

  const byId = new Map((streaks ?? []).map((s) => [s.habit_id!, s]));
  const rows = (habits ?? []).flatMap((h) => {
    const s = byId.get(h.id);
    return s ? [{ h, s }] : [];
  });
  const hoy = rows[0]?.s.hoy;

  const build = rows.filter(({ h, s }) => h.tipo === "build" && s.programado_hoy);
  const pending = build.filter(({ s }) => s.pendiente_hoy);
  const done = build.filter(({ s }) => s.completado_hoy);
  const notToday = rows.filter(({ h, s }) => h.tipo === "build" && !s.programado_hoy);
  const quit = rows.filter(({ h }) => h.tipo === "quit");
  const total = pending.length + done.length;

  const fecha = hoy
    ? new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${hoy}T00:00:00Z`))
    : "";

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="text-sm text-slate-500 first-letter:uppercase">{fecha}</p>
        <h1 className="text-2xl font-bold">Hola{profile?.nombre ? `, ${profile.nombre}` : ""} 👋</h1>
        {total > 0 && (
          <div className="mt-3">
            <div className="flex justify-between text-sm text-slate-600">
              <span>{pending.length === 0 ? "¡Todo hecho por hoy! 🎉" : `${plural(pending.length, "pendiente", "pendientes")}`}</span>
              <span className="tabular-nums">{done.length}/{total}</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done.length}>
              <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(done.length / total) * 100}%` }} />
            </div>
          </div>
        )}
      </header>

      {rows.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center text-slate-500">
          <p className="text-3xl">🌱</p>
          <p className="mt-2">Empieza creando tu primer hábito.</p>
          <Link href="/habits/new" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-emerald-600 px-4 text-sm font-medium text-white">
            Crear hábito
          </Link>
        </div>
      )}

      {pending.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-slate-500">Por hacer</h2>
          <ul className="flex flex-col gap-2">
            {pending.map(({ h, s }) => (
              <TodayRow key={h.id} habitId={h.id} nombre={h.nombre} icono={h.icono} color={h.color} subtitle={subtitleFor(h, s)} streak={s.current_streak ?? 0} done={false} />
            ))}
          </ul>
        </section>
      )}

      {done.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-slate-500">Hecho hoy</h2>
          <ul className="flex flex-col gap-2">
            {done.map(({ h, s }) => (
              <TodayRow key={h.id} habitId={h.id} nombre={h.nombre} icono={h.icono} color={h.color} subtitle={subtitleFor(h, s)} streak={s.current_streak ?? 0} done />
            ))}
          </ul>
        </section>
      )}

      {quit.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-slate-500">Sin recaer</h2>
          <ul className="flex flex-col gap-2">
            {quit.map(({ h, s }) => (
              <li key={h.id} className="flex flex-col gap-3 rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-slate-200">
                <Link href={`/habits/${h.id}`} className="flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-xl text-xl" style={{ backgroundColor: `${h.color}22` }} aria-hidden>{h.icono}</span>
                  <span className="flex-1 font-medium">{h.nombre}</span>
                  <span className="text-right">
                    <span className="block text-2xl font-bold tabular-nums">{s.current_streak}</span>
                    <span className="block text-xs text-slate-500">{s.current_streak === 1 ? "día" : "días"}</span>
                  </span>
                </Link>
                <RelapseForm habitId={h.id} currentStreak={s.current_streak ?? 0} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {notToday.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm font-semibold text-slate-500">No tocan hoy ({notToday.length})</summary>
          <ul className="mt-2 flex flex-col gap-1 text-sm text-slate-500">
            {notToday.map(({ h, s }) => (
              <li key={h.id}>
                <Link href={`/habits/${h.id}`} className="flex justify-between rounded-xl px-3 py-2 hover:bg-slate-100">
                  <span>{h.icono} {h.nombre}</span>
                  <span>{subtitleFor(h, s)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
