"use client";

import { submitWithoutReset } from "@/lib/forms";
import { useActionState, useState } from "react";
import { registerRelapse } from "@/actions/relapses";
import type { ActionState } from "@/actions/types";
import { Button, FormError, inputClass } from "@/components/ui";

/** Botón "Registrar recaída" con paso de confirmación. */
export function RelapseForm({ habitId, currentStreak }: { habitId: string; currentStreak: number }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<ActionState, FormData>(async (prev, form) => {
    const r = await registerRelapse(prev, form);
    if (r.ok) setOpen(false);
    return r;
  }, {});

  if (!open) {
    return (
      <div className="flex flex-col gap-2">
        <Button variant="secondary" className="text-rose-700" onClick={() => setOpen(true)}>Registrar recaída</Button>
        {state.ok && <p className="text-sm text-slate-600">Registrado. Mañana es un nuevo día 💙</p>}
      </div>
    );
  }

  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="flex flex-col gap-3 rounded-2xl bg-rose-50 p-4 ring-1 ring-rose-200">
      <input type="hidden" name="habit_id" value={habitId} />
      <p className="text-sm text-rose-900">
        ¿Seguro? Tu racha de <b>{currentStreak}</b> {currentStreak === 1 ? "día" : "días"} volverá a 0. Recaer es parte del proceso.
      </p>
      <textarea name="nota" maxLength={500} rows={2} placeholder="¿Qué pasó? (opcional, solo lo ves tú)" className={`${inputClass} py-2`} />
      <FormError message={state.error ?? state.fieldErrors?.nota?.[0]} />
      <div className="flex gap-2">
        <Button type="submit" variant="danger" disabled={pending}>{pending ? "Guardando…" : "Sí, registrar"}</Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
      </div>
    </form>
  );
}
