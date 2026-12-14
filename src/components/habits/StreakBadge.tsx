import { plural } from "@/lib/habits";

export function StreakBadge({ current, best, tipo }: { current: number; best: number; tipo: "build" | "quit" }) {
  return (
    <div className="flex items-baseline gap-3">
      <span className="text-2xl font-bold tabular-nums" aria-label={`Racha actual: ${plural(current, "día", "días")}`}>
        {tipo === "build" ? "🔥" : "🛡️"} {current}
      </span>
      <span className="text-xs text-slate-500">mejor: {plural(best, "día", "días")}</span>
    </div>
  );
}
