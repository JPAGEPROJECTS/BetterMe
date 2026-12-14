import type { Database } from "@/types/database";
import { WEEKDAYS } from "@/lib/validation/habit";

export type Habit = Database["public"]["Tables"]["habits"]["Row"];
export type HabitStreak = Database["public"]["Views"]["habit_streaks"]["Row"];

export function describeFrequency(h: Pick<Habit, "tipo" | "frecuencia" | "dias_semana" | "veces_por_semana">) {
  if (h.tipo === "quit") return "Dejar de hacerlo";
  if (h.frecuencia === "weekdays") {
    const days = h.dias_semana ?? [];
    return days.length === 7 ? "Cada día" : days.map((d) => WEEKDAYS[d - 1]?.label).join(" · ");
  }
  if (h.frecuencia === "times_per_week") return `${h.veces_por_semana} veces por semana`;
  return "Cada día";
}

export function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

/** Suma días a una fecha ISO (YYYY-MM-DD) sin pasar por zonas horarias. */
export function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function formatDay(iso: string) {
  return new Intl.DateTimeFormat("es", { weekday: "short", day: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}
