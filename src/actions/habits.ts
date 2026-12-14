"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  habitFormToObject,
  habitInputSchema,
  reminderFormToObject,
  reminderInputSchema,
  type HabitInput,
} from "@/lib/validation/habit";
import { dbErrorMessage, type ActionState } from "./types";

const id = z.uuid();

function parseHabitForm(form: FormData) {
  const habit = habitInputSchema.safeParse(habitFormToObject(form));
  const reminder = reminderInputSchema.safeParse(reminderFormToObject(form));
  if (!habit.success || !reminder.success) {
    return {
      error: {
        fieldErrors: {
          ...(habit.success ? {} : z.flattenError(habit.error).fieldErrors),
          ...(reminder.success ? {} : z.flattenError(reminder.error).fieldErrors),
        },
      } satisfies ActionState,
    };
  }
  return { habit: habit.data, reminder: reminder.data };
}

export async function createHabit(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseHabitForm(form);
  if (parsed.error) return parsed.error;

  const supabase = await createClient();
  // Si no llega start_date, el trigger habits_before_write pone el "hoy" local del usuario.
  const row = parsed.habit as HabitInput & { start_date: string };
  const { data, error } = await supabase.from("habits").insert(row).select("id").single();
  if (error) return { error: dbErrorMessage(error) };

  // La fila de reminders la crea un trigger al insertar el hábito.
  const { error: reminderError } = await supabase.from("reminders").update(parsed.reminder).eq("habit_id", data.id);
  if (reminderError) return { error: dbErrorMessage(reminderError) };

  // Todos los datos son del usuario: se invalida el árbol entero (Hoy, Hábitos, detalle, edición, Progreso).
  revalidatePath("/", "layout");
  redirect(`/habits/${data.id}`);
}

export async function updateHabit(habitId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  if (!id.safeParse(habitId).success) return { error: "Hábito no válido." };
  const parsed = parseHabitForm(form);
  if (parsed.error) return parsed.error;

  // El tipo no se puede cambiar: se excluye del update.
  const changes: Partial<HabitInput> = { ...parsed.habit };
  delete changes.tipo;
  const supabase = await createClient();
  const { error } = await supabase.from("habits").update(changes).eq("id", habitId);
  if (error) return { error: dbErrorMessage(error) };

  const { error: reminderError } = await supabase.from("reminders").update(parsed.reminder).eq("habit_id", habitId);
  if (reminderError) return { error: dbErrorMessage(reminderError) };

  // Todos los datos son del usuario: se invalida el árbol entero (Hoy, Hábitos, detalle, edición, Progreso).
  revalidatePath("/", "layout");
  redirect(`/habits/${habitId}`);
}

export async function setArchived(habitId: string, archivado: boolean): Promise<ActionState> {
  if (!id.safeParse(habitId).success) return { error: "Hábito no válido." };
  const supabase = await createClient();
  const { error } = await supabase.from("habits").update({ archivado }).eq("id", habitId);
  if (error) return { error: dbErrorMessage(error) };
  // Todos los datos son del usuario: se invalida el árbol entero (Hoy, Hábitos, detalle, edición, Progreso).
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteHabit(habitId: string) {
  if (!id.safeParse(habitId).success) return { error: "Hábito no válido." };
  const supabase = await createClient();
  const { error } = await supabase.from("habits").delete().eq("id", habitId);
  if (error) return { error: dbErrorMessage(error) };
  // Todos los datos son del usuario: se invalida el árbol entero (Hoy, Hábitos, detalle, edición, Progreso).
  revalidatePath("/", "layout");
  redirect("/habits");
}
