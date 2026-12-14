import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { PageSkeleton } from "@/components/Skeleton";
import { computeAchievements } from "@/lib/achievements";
import { WEEKDAYS } from "@/lib/validation/habit";

export const metadata = { title: "Progreso · BetterMe" };

const PERIOD_DAYS = 30;

export default function StatsPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Tu progreso</h1>
      <Suspense fallback={<PageSkeleton />}>
        <StatsContent />
      </Suspense>
    </div>
  );
}

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-slate-200">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-2xl font-bold tabular-nums">{value}</p>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

async function StatsContent() {
  const supabase = await createClient();
  const [{ data: habits }, { data: stats }, { data: weekdays }] = await Promise.all([
    supabase.from("habits").select("id, nombre, icono, color, tipo, archivado").order("created_at"),
    supabase.rpc("habit_stats", { p_days: PERIOD_DAYS }),
    supabase.rpc("checks_by_weekday", { p_days: 90 }),
  ]);

  const active = (habits ?? []).filter((h) => !h.archivado);
  if (!active.length) {
    return <p className="rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center text-slate-500">Crea un hábito para empezar a ver tu progreso.</p>;
  }

  const byId = new Map((stats ?? []).map((s) => [s.habit_id, s]));
  const activeStats = active.flatMap((h) => (byId.has(h.id) ? [{ h, s: byId.get(h.id)! }] : []));
  const build = activeStats.filter(({ h }) => h.tipo === "build");
  const quit = activeStats.filter(({ h }) => h.tipo === "quit");

  const programados = build.reduce((a, { s }) => a + s.programados, 0);
  const hechos = build.reduce((a, { s }) => a + s.hechos, 0);
  const rate = programados ? Math.round((hechos / programados) * 100) : null;
  const bestBuild = Math.max(0, ...build.map(({ s }) => s.best_streak));
  const totalChecks = (stats ?? []).reduce((a, s) => a + s.total_checks, 0);
  const longestClean = Math.max(0, ...quit.map(({ s }) => s.current_streak));

  const week = (weekdays ?? []).map((w) => ({ ...w, label: WEEKDAYS[w.dia - 1] }));
  const weekMax = Math.max(1, ...week.map((w) => w.total));
  const bestDay = week.reduce<(typeof week)[number] | null>((best, w) => (w.total > (best?.total ?? 0) ? w : best), null);

  const achievements = computeAchievements(
    (stats ?? []).map((s) => ({ tipo: s.tipo, total_checks: s.total_checks, recaidas_total: s.recaidas_total, current_streak: s.current_streak, best_streak: s.best_streak })),
    active.length,
  );
  const unlocked = achievements.filter((a) => a.unlocked).length;

  return (
    <>
      <section className="grid grid-cols-2 gap-3" aria-label="Resumen">
        <Tile label={`Cumplimiento (${PERIOD_DAYS} días)`} value={rate === null ? "—" : `${rate}%`} hint={programados ? `${hechos} de ${programados}` : undefined} />
        <Tile label="Mejor racha" value={String(bestBuild)} hint={bestBuild === 1 ? "día" : "días"} />
        <Tile label="Marcas totales" value={String(totalChecks)} />
        {quit.length > 0 ? (
          <Tile label="Más tiempo sin recaer" value={String(longestClean)} hint={longestClean === 1 ? "día" : "días"} />
        ) : (
          <Tile label="Hábitos activos" value={String(active.length)} />
        )}
      </section>

      {build.length > 0 && (
        <section className="flex flex-col gap-3 rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-sm font-semibold text-slate-500">Cumplimiento por hábito · últimos {PERIOD_DAYS} días</h2>
          <ul className="flex flex-col gap-3">
            {build.map(({ h, s }) => {
              const pct = s.programados ? Math.round((s.hechos / s.programados) * 100) : 0;
              return (
                <li key={h.id}>
                  <div className="flex justify-between text-sm">
                    <span className="truncate">{h.icono} {h.nombre}</span>
                    <span className="tabular-nums text-slate-600">{s.programados ? `${pct}%` : "—"}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${pct}% (${s.hechos} de ${s.programados})`}>
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: h.color }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {quit.length > 0 && (
        <section className="flex flex-col gap-2 rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-sm font-semibold text-slate-500">Hábitos que estás dejando</h2>
          <ul className="flex flex-col divide-y divide-slate-100">
            {quit.map(({ h, s }) => (
              <li key={h.id} className="flex items-center justify-between py-2 text-sm">
                <span>{h.icono} {h.nombre}</span>
                <span className="text-right text-slate-600">
                  <b className="tabular-nums text-foreground">{s.current_streak}</b> días · mejor {s.best_streak} · {s.recaidas_periodo} {s.recaidas_periodo === 1 ? "recaída" : "recaídas"} en {PERIOD_DAYS} días
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {totalChecks > 0 && (
        <section className="flex flex-col gap-3 rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-sm font-semibold text-slate-500">Por día de la semana · últimos 90 días</h2>
          <div className="flex h-28 items-end gap-2" role="img" aria-label={week.map((w) => `${w.label.name}: ${w.total}`).join(", ")}>
            {week.map((w) => (
              <div key={w.dia} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[11px] tabular-nums text-slate-500">{w.total || ""}</span>
                <div
                  className={`w-full rounded-t-md ${w.dia === bestDay?.dia ? "bg-emerald-500" : "bg-emerald-300/60"}`}
                  style={{ height: `${Math.max(4, (w.total / weekMax) * 72)}px` }}
                />
                <span className="text-xs text-slate-500">{w.label.label}</span>
              </div>
            ))}
          </div>
          {bestDay && <p className="text-sm text-slate-600">Tu día más constante es el <b>{bestDay.label.name}</b>.</p>}
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-slate-500">Logros · {unlocked}/{achievements.length}</h2>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {achievements.map((a) => (
            <li
              key={a.id}
              className={`flex flex-col gap-1 rounded-2xl p-3 ring-1 ${a.unlocked ? "bg-emerald-50 ring-emerald-200" : "bg-surface ring-slate-200"}`}
            >
              <span className={`text-2xl ${a.unlocked ? "" : "opacity-40 grayscale"}`} aria-hidden>{a.icon}</span>
              <span className="text-sm font-semibold">{a.title}</span>
              <span className="text-xs text-slate-500">{a.description}</span>
              {!a.unlocked && (
                <span className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-label={`${a.progress} de ${a.target}`}>
                  <span className="block h-full rounded-full bg-emerald-500" style={{ width: `${(a.progress / a.target) * 100}%` }} />
                </span>
              )}
              {a.unlocked && <span className="text-xs font-medium text-emerald-700">¡Conseguido!</span>}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
