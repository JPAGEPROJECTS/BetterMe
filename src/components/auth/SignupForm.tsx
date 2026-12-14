"use client";

import { submitWithoutReset } from "@/lib/forms";
import { useActionState, useSyncExternalStore } from "react";
import { signUp } from "@/actions/auth";
import type { ActionState } from "@/actions/types";
import { Button, Field, FormError, inputClass } from "@/components/ui";

const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export function SignupForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(signUp, {});
  // La zona horaria se detecta en el navegador y se envía con el alta.
  const timezone = useSyncExternalStore(() => () => {}, browserTimeZone, () => "");

  if (state.ok) {
    return (
      <p className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
        Te hemos enviado un email para confirmar tu cuenta. Ábrelo para empezar.
      </p>
    );
  }

  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="flex flex-col gap-4">
      <input type="hidden" name="timezone" value={timezone} />
      <Field label="Nombre" error={state.fieldErrors?.nombre}>
        <input name="nombre" autoComplete="given-name" className={inputClass} />
      </Field>
      <Field label="Email" error={state.fieldErrors?.email}>
        <input name="email" type="email" autoComplete="email" required className={inputClass} />
      </Field>
      <Field label="Contraseña" error={state.fieldErrors?.password}>
        <input name="password" type="password" autoComplete="new-password" minLength={8} required className={inputClass} />
      </Field>
      {timezone && <p className="text-xs text-slate-500">Zona horaria detectada: {timezone}</p>}
      <FormError message={state.error} />
      <Button type="submit" disabled={pending}>{pending ? "Creando cuenta…" : "Crear cuenta"}</Button>
    </form>
  );
}
