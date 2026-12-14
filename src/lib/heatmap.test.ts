import { describe, expect, it } from "vitest";
import { buildHeatmap, isoWeekday } from "./heatmap";

const base = { weeks: 2, startDate: "2026-12-01", diasSemana: null, checked: new Set<string>(), relapses: new Set<string>() };

describe("buildHeatmap", () => {
  it("isoWeekday", () => {
    expect(isoWeekday("2026-12-14")).toBe(1);
    expect(isoWeekday("2026-12-20")).toBe(7);
  });

  it("termina en la semana de hoy, de lunes a domingo", () => {
    const g = buildHeatmap({ ...base, today: "2026-12-16", tipo: "build", frecuencia: "daily" });
    expect(g).toHaveLength(2);
    expect(g[0][0].date).toBe("2026-12-07");
    expect(g[1][6].date).toBe("2026-12-20");
    expect(g[1][3].state).toBe("future");
  });

  it("build diario: hecho, fallado y hoy pendiente", () => {
    const g = buildHeatmap({ ...base, today: "2026-12-16", tipo: "build", frecuencia: "daily", checked: new Set(["2026-12-14"]) });
    expect(g[1][0].state).toBe("done");
    expect(g[1][1].state).toBe("missed");
    expect(g[1][2].state).toBe("off");
  });

  it("weekdays: los días no programados no cuentan como fallo", () => {
    const g = buildHeatmap({ ...base, today: "2026-12-16", tipo: "build", frecuencia: "weekdays", diasSemana: [1, 3] });
    expect(g[1][0].state).toBe("missed");
    expect(g[1][1].state).toBe("off");
  });

  it("quit: días limpios, recaídas y antes del inicio", () => {
    const g = buildHeatmap({ ...base, startDate: "2026-12-09", today: "2026-12-16", tipo: "quit", frecuencia: "daily", relapses: new Set(["2026-12-15"]) });
    expect(g[0][0].state).toBe("before");
    expect(g[0][3].state).toBe("clean");
    expect(g[1][1].state).toBe("relapse");
  });
});
