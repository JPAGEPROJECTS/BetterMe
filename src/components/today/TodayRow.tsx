"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { toggleCheck } from "@/actions/checks";

type Props = {
  habitId: string;
  nombre: string;
  icono: string;
  color: string;
  subtitle: string;
  streak: number;
  done: boolean;
};

/** Fila de la vista Hoy: un toque en cualquier parte marca o desmarca el hábito. */
export function TodayRow({ habitId, nombre, icono, color, subtitle, streak, done }: Props) {
  const [optimistic, setOptimistic] = useOptimistic(done);
  const [error, setError] = useState<string>();
  const [, startTransition] = useTransition();

  const toggle = () =>
    startTransition(async () => {
      setOptimistic(!optimistic);
      if (!optimistic && "vibrate" in navigator) navigator.vibrate?.(15);
      const r = await toggleCheck(habitId);
      setError(r.error);
    });

  return (
    <li className="flex items-stretch overflow-hidden rounded-2xl bg-surface shadow-sm ring-1 ring-slate-200">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={optimistic}
        className="flex min-h-16 flex-1 items-center gap-3 p-3 text-left transition active:scale-[0.99]"
      >
        <span
          className="flex size-11 shrink-0 items-center justify-center rounded-full border-2 text-lg font-bold text-white transition"
          style={optimistic ? { backgroundColor: color, borderColor: color } : { borderColor: color }}
          aria-hidden
        >
          {optimistic ? "✓" : icono}
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block truncate font-medium ${optimistic ? "text-slate-400 line-through" : ""}`}>{nombre}</span>
          <span className="block text-xs text-slate-500">{error ?? subtitle}</span>
        </span>
        <span className="text-sm font-semibold tabular-nums text-slate-600">
          🔥 {streak + (optimistic && !done ? 1 : 0) - (!optimistic && done ? 1 : 0)}
        </span>
      </button>
      <Link href={`/habits/${habitId}`} aria-label={`Detalle de ${nombre}`} className="flex w-10 items-center justify-center text-slate-400 hover:bg-slate-50">
        ›
      </Link>
    </li>
  );
}
