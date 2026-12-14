"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { habitFormToObject, habitInputSchema, type HabitInput } from "@/lib/validation/habit";
import { dbErrorMessage, type ActionState } from "./types";

const id = z.uuid();

export async function createHabit(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = habitInputSchema.safeParse(habitFormToObject(form));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  // Si no llega start_date, el trigger habits_before_write pone el "hoy" local del usuario.
  const row = parsed.data as HabitInput & { start_date: string };
  const { data, error } = await supabase.from("habits").insert(row).select("id").single();
  if (error) return { error: dbErrorMessage(error) };

  revalidatePath("/habits");
  redirect(`/habits/${data.id}`);
}

export async function updateHabit(habitId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  if (!id.safeParse(habitId).success) return { error: "Hábito no válido." };
  const parsed = habitInputSchema.safeParse(habitFormToObject(form));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };

  // El tipo no se puede cambiar: se excluye del update.
  const changes: Partial<HabitInput> = { ...parsed.data };
  delete changes.tipo;
  const supabase = await createClient();
  const { error } = await supabase.from("habits").update(changes).eq("id", habitId);
  if (error) return { error: dbErrorMessage(error) };

  revalidatePath("/habits");
  redirect(`/habits/${habitId}`);
}

export async function setArchived(habitId: string, archivado: boolean): Promise<ActionState> {
  if (!id.safeParse(habitId).success) return { error: "Hábito no válido." };
  const supabase = await createClient();
  const { error } = await supabase.from("habits").update({ archivado }).eq("id", habitId);
  if (error) return { error: dbErrorMessage(error) };
  revalidatePath("/habits");
  return { ok: true };
}

export async function deleteHabit(habitId: string) {
  if (!id.safeParse(habitId).success) return { error: "Hábito no válido." };
  const supabase = await createClient();
  const { error } = await supabase.from("habits").delete().eq("id", habitId);
  if (error) return { error: dbErrorMessage(error) };
  revalidatePath("/habits");
  redirect("/habits");
}
