"use client";

import { useOptimistic, useState, useTransition } from "react";
import { toggleCheck } from "@/actions/checks";

export function CheckButton({ habitId, checked, color, fecha, label }: {
  habitId: string;
  checked: boolean;
  color: string;
  fecha?: string;
  label?: string;
}) {
  const [optimistic, setOptimistic] = useOptimistic(checked);
  const [error, setError] = useState<string>();
  const [, startTransition] = useTransition();

  return (
    <button
      type="button"
      aria-pressed={optimistic}
      aria-label={label ?? (optimistic ? "Desmarcar hoy" : "Marcar hoy")}
      title={error}
      onClick={() =>
        startTransition(async () => {
          setOptimistic(!optimistic);
          const r = await toggleCheck(habitId, fecha);
          setError(r.error);
        })
      }
      className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 text-base sm:size-11 sm:text-lg font-bold transition active:scale-95"
      style={optimistic ? { backgroundColor: color, borderColor: color, color: "white" } : { borderColor: color }}
    >
      {optimistic ? "✓" : ""}
      {error && <span className="sr-only">{error}</span>}
    </button>
  );
}
