"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { dbErrorMessage, type ActionState } from "./types";

const input = z.object({ habitId: z.uuid(), fecha: z.iso.date().optional() });

/** Marca o desmarca un día (hoy por defecto). La BD valida el rango permitido. */
export async function toggleCheck(habitId: string, fecha?: string): Promise<ActionState & { checked?: boolean }> {
  const parsed = input.safeParse({ habitId, fecha });
  if (!parsed.success) return { error: "Datos no válidos." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("toggle_check", {
    p_habit_id: parsed.data.habitId,
    ...(parsed.data.fecha ? { p_fecha: parsed.data.fecha } : {}),
  });
  if (error) return { error: dbErrorMessage(error) };

  // Todos los datos son del usuario: se invalida el árbol entero (Hoy, Hábitos, detalle, edición, Progreso).
  revalidatePath("/", "layout");
  return { ok: true, checked: data };
}
