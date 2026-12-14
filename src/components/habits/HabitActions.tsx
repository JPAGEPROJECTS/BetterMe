"use client";

import Link from "next/link";
import { useTransition } from "react";
import { deleteHabit, setArchived } from "@/actions/habits";
import { Button } from "@/components/ui";

export function HabitActions({ habitId, archivado }: { habitId: string; archivado: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-wrap gap-2">
      <Link href={`/habits/${habitId}/edit`} className="inline-flex min-h-11 items-center rounded-xl bg-surface px-4 text-sm font-medium ring-1 ring-slate-300 hover:bg-slate-50">
        Editar
      </Link>
      <Button variant="secondary" disabled={pending} onClick={() => startTransition(async () => { await setArchived(habitId, !archivado); })}>
        {archivado ? "Desarchivar" : "Archivar"}
      </Button>
      <Button
        variant="ghost"
        className="text-rose-600"
        disabled={pending}
        onClick={() => {
          if (confirm("¿Borrar este hábito y todo su historial? No se puede deshacer.")) {
            startTransition(async () => { await deleteHabit(habitId); });
          }
        }}
      >
        Borrar
      </Button>
    </div>
  );
}
