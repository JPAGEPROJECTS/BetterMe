"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isValidTimeZone, profileInputSchema } from "@/lib/validation/habit";
import { dbErrorMessage, type ActionState } from "./types";

async function currentUserId(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub ?? null;
}

export async function updateProfile(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = profileInputSchema.safeParse({
    nombre: form.get("nombre") ?? undefined,
    timezone: form.get("timezone"),
    quiet_start: form.get("quiet_start") || undefined,
    quiet_end: form.get("quiet_end") || undefined,
    max_notifs_dia: form.get("max_notifs_dia") || undefined,
  });
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  const uid = await currentUserId(supabase);
  if (!uid) return { error: "Sesión caducada." };

  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", uid);
  if (error) return { error: dbErrorMessage(error) };

  revalidatePath("/", "layout");
  return { ok: true };
}

/**
 * Fija la timezone detectada por el navegador si el perfil aún tiene la de por defecto (UTC).
 * Cubre el alta con Google, donde no se puede enviar metadata.
 */
export async function syncTimezone(tz: string): Promise<{ updated: boolean }> {
  if (!isValidTimeZone(tz) || tz === "UTC") return { updated: false };

  const supabase = await createClient();
  const uid = await currentUserId(supabase);
  if (!uid) return { updated: false };

  const { data } = await supabase
    .from("profiles")
    .update({ timezone: tz })
    .eq("id", uid)
    .eq("timezone", "UTC")
    .select("id");

  if (data?.length) revalidatePath("/", "layout");
  return { updated: Boolean(data?.length) };
}

export async function setTimezone(tz: string): Promise<ActionState> {
  if (!isValidTimeZone(tz)) return { error: "Zona horaria no válida." };
  const supabase = await createClient();
  const uid = await currentUserId(supabase);
  if (!uid) return { error: "Sesión caducada." };
  const { error } = await supabase.from("profiles").update({ timezone: tz }).eq("id", uid);
  if (error) return { error: dbErrorMessage(error) };
  revalidatePath("/", "layout");
  return { ok: true };
}
