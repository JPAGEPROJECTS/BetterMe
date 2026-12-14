"use client";

import { useActionState } from "react";
import { updateProfile } from "@/actions/profile";
import type { ActionState } from "@/actions/types";
import { Button, Field, FormError, inputClass } from "@/components/ui";
import { submitWithoutReset } from "@/lib/forms";

type Props = {
  nombre: string | null;
  timezone: string;
  timezones: string[];
  quietStart: string;
  quietEnd: string;
  maxNotifs: number;
};

export function ProfileForm({ nombre, timezone, timezones, quietStart, quietEnd, maxNotifs }: Props) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateProfile, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="flex flex-col gap-4">
      <Field label="Nombre" error={fe.nombre}>
        <input name="nombre" defaultValue={nombre ?? ""} maxLength={80} className={inputClass} />
      </Field>
      <Field label="Zona horaria" error={fe.timezone}>
        <select name="timezone" defaultValue={timezone} className={inputClass}>
          {timezones.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
        </select>
      </Field>
      <p className="-mt-2 text-xs text-slate-500">Define cuándo empieza y termina tu día para las rachas y los recordatorios.</p>

      <fieldset className="flex flex-col gap-3 border-t border-slate-200 pt-4">
        <legend className="sr-only">Avisos</legend>
        <p className="text-sm font-medium text-slate-700">Horas de silencio (sin avisos)</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Desde" error={fe.quiet_start}>
            <input type="time" name="quiet_start" defaultValue={quietStart.slice(0, 5)} className={inputClass} />
          </Field>
          <Field label="Hasta" error={fe.quiet_end}>
            <input type="time" name="quiet_end" defaultValue={quietEnd.slice(0, 5)} className={inputClass} />
          </Field>
        </div>
        <Field label="Máximo de avisos al día" error={fe.max_notifs_dia}>
          <input type="number" name="max_notifs_dia" min={0} max={20} defaultValue={maxNotifs} className={inputClass} />
        </Field>
      </fieldset>

      <FormError message={state.error} />
      {state.ok && <p className="text-sm text-emerald-700">Guardado.</p>}
      <Button type="submit" disabled={pending}>{pending ? "Guardando…" : "Guardar"}</Button>
    </form>
  );
}
