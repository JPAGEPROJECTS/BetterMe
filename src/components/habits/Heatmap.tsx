import type { CellState, HeatmapCell } from "@/lib/heatmap";

const LABELS: Record<CellState, string> = {
  done: "hecho",
  missed: "sin hacer",
  off: "no tocaba",
  clean: "sin recaer",
  relapse: "recaída",
  before: "antes del inicio",
  future: "",
};

function cellStyle(state: CellState, color: string): React.CSSProperties | undefined {
  switch (state) {
    case "done":
    case "clean":
      return { backgroundColor: color };
    case "relapse":
      return { backgroundColor: "#e11d48" };
    default:
      return undefined;
  }
}

const cellClass: Record<CellState, string> = {
  done: "",
  clean: "opacity-80",
  relapse: "",
  missed: "bg-slate-300",
  off: "bg-slate-200",
  before: "bg-slate-100",
  future: "bg-transparent",
};

export function Heatmap({ grid, color }: { grid: HeatmapCell[][]; color: string }) {
  const monthLabels = grid.map((week, i) => {
    const first = week[0].date;
    const prev = grid[i - 1]?.[0].date;
    return !prev || first.slice(5, 7) !== prev.slice(5, 7)
      ? new Intl.DateTimeFormat("es", { month: "short", timeZone: "UTC" }).format(new Date(`${first}T00:00:00Z`))
      : "";
  });

  return (
    // dir="rtl" hace que el scroll empiece a la derecha (la semana actual) en móvil.
    <figure className="overflow-x-auto" dir="rtl">
      <div className="inline-flex flex-col gap-1" dir="ltr">
        <div className="flex gap-[3px] pl-5 text-[10px] text-slate-400" aria-hidden>
          {monthLabels.map((m, i) => (
            <span key={i} className="w-3 overflow-visible whitespace-nowrap">{m}</span>
          ))}
        </div>
        <div className="flex gap-[3px]">
          <div className="flex w-4 flex-col gap-[3px] text-[9px] leading-3 text-slate-400" aria-hidden>
            {["L", "", "X", "", "V", "", "D"].map((d, i) => <span key={i} className="h-3">{d}</span>)}
          </div>
          {grid.map((week) => (
            <div key={week[0].date} className="flex flex-col gap-[3px]">
              {week.map((c) => (
                <span
                  key={c.date}
                  title={c.state === "future" ? undefined : `${c.date}: ${LABELS[c.state]}`}
                  className={`size-3 rounded-[3px] ${cellClass[c.state]}`}
                  style={cellStyle(c.state, color)}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <figcaption className="sr-only">Historial de las últimas {grid.length} semanas</figcaption>
    </figure>
  );
}
