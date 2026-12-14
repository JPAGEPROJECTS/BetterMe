"use client";

import { submitWithoutReset } from "@/lib/forms";
import { useActionState } from "react";
import { signIn } from "@/actions/auth";
import type { ActionState } from "@/actions/types";
import { Button, Field, FormError, inputClass } from "@/components/ui";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(signIn, {});
  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="flex flex-col gap-4">
      {next && <input type="hidden" name="next" value={next} />}
      <Field label="Email" error={state.fieldErrors?.email}>
        <input name="email" type="email" autoComplete="email" required className={inputClass} />
      </Field>
      <Field label="Contraseña" error={state.fieldErrors?.password}>
        <input name="password" type="password" autoComplete="current-password" required className={inputClass} />
      </Field>
      <FormError message={state.error} />
      <Button type="submit" disabled={pending}>{pending ? "Entrando…" : "Entrar"}</Button>
    </form>
  );
}
