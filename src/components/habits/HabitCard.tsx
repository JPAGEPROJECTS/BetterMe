import Link from "next/link";
import { describeFrequency, type Habit, type HabitStreak } from "@/lib/habits";
import { CheckButton } from "./CheckButton";
import { StreakBadge } from "./StreakBadge";

export function HabitCard({ habit, streak }: { habit: Habit; streak?: HabitStreak }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-slate-200">
      <span
        className="flex size-11 shrink-0 items-center justify-center rounded-xl text-xl"
        style={{ backgroundColor: `${habit.color}22` }}
        aria-hidden
      >
        {habit.icono}
      </span>
      <Link href={`/habits/${habit.id}`} className="min-w-0 flex-1">
        <p className="truncate font-medium">{habit.nombre}</p>
        <p className="text-xs text-slate-500">{describeFrequency(habit)}</p>
        <StreakBadge tipo={habit.tipo} current={streak?.current_streak ?? 0} best={streak?.best_streak ?? 0} />
      </Link>
      {habit.tipo === "build" && !habit.archivado && (
        <CheckButton habitId={habit.id} checked={Boolean(streak?.completado_hoy)} color={habit.color} />
      )}
    </li>
  );
}
