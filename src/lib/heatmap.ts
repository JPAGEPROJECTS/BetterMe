import { addDays } from "@/lib/habits";

export type CellState = "done" | "missed" | "off" | "clean" | "relapse" | "before" | "future";
export type HeatmapCell = { date: string; state: CellState };

type Input = {
  today: string; // YYYY-MM-DD (hoy local del usuario, viene de la BD)
  weeks: number;
  tipo: "build" | "quit";
  startDate: string;
  frecuencia: "daily" | "weekdays" | "times_per_week";
  diasSemana: number[] | null;
  checked: Set<string>;
  relapses: Set<string>;
};

/** Día ISO (1 = lunes … 7 = domingo) de una fecha YYYY-MM-DD. */
export function isoWeekday(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

/**
 * Rejilla de `weeks` columnas (semanas de lunes a domingo) que termina en la semana de hoy.
 * Solo clasifica días para pintarlos: las rachas se calculan en SQL.
 */
export function buildHeatmap(input: Input): HeatmapCell[][] {
  const { today, weeks, tipo, startDate, frecuencia, diasSemana, checked, relapses } = input;
  const firstMonday = addDays(today, -(isoWeekday(today) - 1) - (weeks - 1) * 7);

  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(firstMonday, w * 7 + d);
      let state: CellState;
      if (date > today) state = "future";
      else if (tipo === "quit") state = relapses.has(date) ? "relapse" : date < startDate ? "before" : "clean";
      else if (checked.has(date)) state = "done";
      else if (date < startDate) state = "before";
      else if (frecuencia === "daily" || (frecuencia === "weekdays" && diasSemana?.includes(d + 1))) {
        state = date === today ? "off" : "missed";
      } else state = "off";
      return { date, state };
    }),
  );
}
