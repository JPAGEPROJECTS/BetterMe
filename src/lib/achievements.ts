/**
 * Logros. Se derivan de las estadísticas que calcula la BD (habit_stats);
 * aquí no se calcula ninguna racha, solo se comparan cifras con los objetivos.
 */
export type HabitStat = {
  tipo: "build" | "quit";
  total_checks: number;
  recaidas_total: number;
  current_streak: number;
  best_streak: number;
};

export type Achievement = {
  id: string;
  icon: string;
  title: string;
  description: string;
  progress: number; // valor actual
  target: number;
  unlocked: boolean;
};

const max = (xs: number[]) => xs.reduce((a, b) => Math.max(a, b), 0);

export function computeAchievements(stats: HabitStat[], activeHabits: number): Achievement[] {
  const build = stats.filter((s) => s.tipo === "build");
  const quit = stats.filter((s) => s.tipo === "quit");
  const totalChecks = build.reduce((a, s) => a + s.total_checks, 0);
  const bestBuild = max(build.map((s) => s.best_streak));
  const bestQuit = max(quit.map((s) => Math.max(s.best_streak, s.current_streak)));
  const comeback = max(quit.filter((s) => s.recaidas_total > 0).map((s) => s.current_streak));

  const defs: Omit<Achievement, "unlocked">[] = [
    { id: "primer-paso", icon: "👣", title: "Primer paso", description: "Marca un hábito por primera vez.", progress: totalChecks, target: 1 },
    { id: "malabarista", icon: "🤹", title: "Malabarista", description: "Ten 3 hábitos activos a la vez.", progress: activeHabits, target: 3 },
    { id: "racha-7", icon: "🔥", title: "Semana de fuego", description: "Consigue una racha de 7 días.", progress: bestBuild, target: 7 },
    { id: "racha-30", icon: "⚡", title: "Mes imparable", description: "Consigue una racha de 30 días.", progress: bestBuild, target: 30 },
    { id: "racha-100", icon: "💯", title: "Centenario", description: "Consigue una racha de 100 días.", progress: bestBuild, target: 100 },
    { id: "racha-365", icon: "👑", title: "Un año entero", description: "Consigue una racha de 365 días.", progress: bestBuild, target: 365 },
    { id: "marcas-100", icon: "✅", title: "Cien marcas", description: "Marca hábitos 100 veces en total.", progress: totalChecks, target: 100 },
    { id: "libre-7", icon: "🕊️", title: "Una semana libre", description: "Pasa 7 días sin recaer.", progress: bestQuit, target: 7 },
    { id: "libre-30", icon: "🛡️", title: "Un mes libre", description: "Pasa 30 días sin recaer.", progress: bestQuit, target: 30 },
    { id: "libre-100", icon: "🏔️", title: "Cien días libre", description: "Pasa 100 días sin recaer.", progress: bestQuit, target: 100 },
    { id: "volver", icon: "🌅", title: "Volver a empezar", description: "Tras una recaída, vuelve a sumar 7 días.", progress: comeback, target: 7 },
  ];

  return defs.map((d) => ({ ...d, progress: Math.min(d.progress, d.target), unlocked: d.progress >= d.target }));
}
