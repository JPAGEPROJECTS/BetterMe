import { describe, expect, it } from "vitest";
import { computeAchievements, type HabitStat } from "./achievements";

const b = (o: Partial<HabitStat>): HabitStat => ({ tipo: "build", total_checks: 0, recaidas_total: 0, current_streak: 0, best_streak: 0, ...o });
const q = (o: Partial<HabitStat>): HabitStat => ({ ...b(o), tipo: "quit" });
const unlocked = (stats: HabitStat[], active = stats.length) =>
  computeAchievements(stats, active).filter((a) => a.unlocked).map((a) => a.id);

describe("computeAchievements", () => {
  it("sin datos no hay logros", () => {
    expect(unlocked([], 0)).toEqual([]);
  });

  it("primer paso y rachas de build usan la mejor racha", () => {
    expect(unlocked([b({ total_checks: 1, best_streak: 1 })])).toEqual(["primer-paso"]);
    expect(unlocked([b({ total_checks: 40, best_streak: 30, current_streak: 0 })])).toEqual(["primer-paso", "racha-7", "racha-30"]);
  });

  it("los hábitos quit cuentan para 'libre', no para las rachas build", () => {
    const ids = unlocked([q({ current_streak: 8, best_streak: 8 })]);
    expect(ids).toContain("libre-7");
    expect(ids).not.toContain("racha-7");
    expect(ids).not.toContain("volver");
  });

  it("volver a empezar exige una recaída previa y 7 días actuales", () => {
    expect(unlocked([q({ recaidas_total: 2, current_streak: 7, best_streak: 20 })])).toContain("volver");
    expect(unlocked([q({ recaidas_total: 2, current_streak: 3, best_streak: 20 })])).not.toContain("volver");
  });

  it("suma los checks de todos los hábitos y cuenta los activos", () => {
    const ids = unlocked([b({ total_checks: 60 }), b({ total_checks: 40 }), q({})], 3);
    expect(ids).toEqual(expect.arrayContaining(["marcas-100", "malabarista"]));
  });

  it("el progreso no supera el objetivo", () => {
    const a = computeAchievements([b({ total_checks: 500, best_streak: 500 })], 1).find((x) => x.id === "racha-7")!;
    expect(a).toMatchObject({ progress: 7, target: 7, unlocked: true });
  });
});
