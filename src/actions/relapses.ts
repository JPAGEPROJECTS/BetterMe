"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { relapseInputSchema } from "@/lib/validation/habit";
import { dbErrorMessage, type ActionState } from "./types";

export async function registerRelapse(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = relapseInputSchema.safeParse({
    habit_id: form.get("habit_id"),
    nota: form.get("nota") ?? undefined,
  });
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  const { error } = await supabase.from("relapses").insert(parsed.data);
  if (error) return { error: dbErrorMessage(error) };

  // Todos los datos son del usuario: se invalida el árbol entero (Hoy, Hábitos, detalle, edición, Progreso).
  revalidatePath("/", "layout");
  revalidatePath(`/habits/${parsed.data.habit_id}`);
  return { ok: true };
}

export async function deleteRelapse(relapseId: string, habitId: string): Promise<ActionState> {
  if (!z.uuid().safeParse(relapseId).success) return { error: "Recaída no válida." };
  const supabase = await createClient();
  const { error } = await supabase.from("relapses").delete().eq("id", relapseId);
  if (error) return { error: dbErrorMessage(error) };
  // Todos los datos son del usuario: se invalida el árbol entero (Hoy, Hábitos, detalle, edición, Progreso).
  revalidatePath("/", "layout");
  return { ok: true };
}
