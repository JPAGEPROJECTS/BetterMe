import { z } from "zod";

export const HABIT_TYPES = ["build", "quit"] as const;
export const HABIT_FREQUENCIES = ["daily", "weekdays", "times_per_week"] as const;

export const WEEKDAYS = [
  { value: 1, label: "L", name: "lunes" },
  { value: 2, label: "M", name: "martes" },
  { value: 3, label: "X", name: "miércoles" },
  { value: 4, label: "J", name: "jueves" },
  { value: 5, label: "V", name: "viernes" },
  { value: 6, label: "S", name: "sábado" },
  { value: 7, label: "D", name: "domingo" },
] as const;

const isoDate = z.iso.date({ error: "Fecha no válida" });

const base = z.object({
  nombre: z.string().trim().min(1, "Ponle un nombre").max(80, "Máximo 80 caracteres"),
  tipo: z.enum(HABIT_TYPES),
  frecuencia: z.enum(HABIT_FREQUENCIES).default("daily"),
  dias_semana: z.array(z.coerce.number().int().min(1).max(7)).default([]),
  veces_por_semana: z.coerce.number().int().min(1).max(7).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color no válido").default("#10b981"),
  icono: z.string().trim().min(1).max(16).default("✅"),
  start_date: isoDate.optional(),
});

/**
 * Valida los datos de un hábito y los normaliza a la forma de la tabla `habits`:
 * solo se rellena el campo de frecuencia que corresponde, y los quit son siempre diarios.
 */
export const habitInputSchema = base
  .superRefine((v, ctx) => {
    if (v.tipo === "build" && v.frecuencia === "weekdays" && v.dias_semana.length === 0) {
      ctx.addIssue({ code: "custom", path: ["dias_semana"], message: "Elige al menos un día" });
    }
    if (v.tipo === "build" && v.frecuencia === "times_per_week" && v.veces_por_semana === undefined) {
      ctx.addIssue({ code: "custom", path: ["veces_por_semana"], message: "Indica cuántas veces por semana" });
    }
  })
  .transform((v) => {
    const frecuencia = v.tipo === "quit" ? "daily" : v.frecuencia;
    return {
      nombre: v.nombre,
      tipo: v.tipo,
      frecuencia,
      dias_semana: frecuencia === "weekdays" ? [...new Set(v.dias_semana)].sort((a, b) => a - b) : null,
      veces_por_semana: frecuencia === "times_per_week" ? (v.veces_por_semana ?? null) : null,
      color: v.color,
      icono: v.icono,
      ...(v.start_date ? { start_date: v.start_date } : {}),
    };
  });

export type HabitInput = z.output<typeof habitInputSchema>;

/** Convierte un FormData del formulario de hábito en un objeto plano para el esquema. */
export function habitFormToObject(form: FormData) {
  const get = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" && v !== "" ? v : undefined;
  };
  return {
    nombre: get("nombre"),
    tipo: get("tipo"),
    frecuencia: get("frecuencia"),
    dias_semana: form.getAll("dias_semana").map(String),
    veces_por_semana: get("veces_por_semana"),
    color: get("color"),
    icono: get("icono"),
    start_date: get("start_date"),
  };
}

export const relapseInputSchema = z.object({
  habit_id: z.uuid(),
  nota: z.string().trim().max(500, "Máximo 500 caracteres").optional().transform((v) => v || null),
});

export const profileInputSchema = z.object({
  nombre: z.string().trim().max(80).optional().transform((v) => v || null),
  timezone: z.string().refine(isValidTimeZone, "Zona horaria no válida"),
});

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
