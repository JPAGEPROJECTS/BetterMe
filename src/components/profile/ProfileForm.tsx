"use client";

import { submitWithoutReset } from "@/lib/forms";
import { useActionState } from "react";
import { updateProfile } from "@/actions/profile";
import type { ActionState } from "@/actions/types";
import { Button, Field, FormError, inputClass } from "@/components/ui";

export function ProfileForm({ nombre, timezone, timezones }: { nombre: string | null; timezone: string; timezones: string[] }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateProfile, {});
  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="flex flex-col gap-4">
      <Field label="Nombre" error={state.fieldErrors?.nombre}>
        <input name="nombre" defaultValue={nombre ?? ""} maxLength={80} className={inputClass} />
      </Field>
      <Field label="Zona horaria" error={state.fieldErrors?.timezone}>
        <select name="timezone" defaultValue={timezone} className={inputClass}>
          {timezones.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
        </select>
      </Field>
      <p className="text-xs text-slate-500">Define cuándo empieza y termina tu día para las rachas y los recordatorios.</p>
      <FormError message={state.error} />
      {state.ok && <p className="text-sm text-emerald-700">Guardado.</p>}
      <Button type="submit" disabled={pending}>{pending ? "Guardando…" : "Guardar"}</Button>
    </form>
  );
}
