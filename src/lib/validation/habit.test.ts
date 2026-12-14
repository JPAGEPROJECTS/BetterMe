import { describe, expect, it } from "vitest";
import {
  habitFormToObject,
  habitInputSchema,
  isValidTimeZone,
  profileInputSchema,
  pushSubscriptionSchema,
  reminderFormToObject,
  reminderInputSchema,
} from "./habit";

describe("habitInputSchema", () => {
  it("normaliza un hábito diario", () => {
    const r = habitInputSchema.parse({ nombre: "  Leer ", tipo: "build" });
    expect(r).toMatchObject({ nombre: "Leer", frecuencia: "daily", dias_semana: null, veces_por_semana: null });
  });

  it("ordena y deduplica los días de la semana", () => {
    const r = habitInputSchema.parse({ nombre: "Gym", tipo: "build", frecuencia: "weekdays", dias_semana: ["5", "1", "3", "1"] });
    expect(r.dias_semana).toEqual([1, 3, 5]);
    expect(r.veces_por_semana).toBeNull();
  });

  it("exige al menos un día para 'weekdays'", () => {
    const r = habitInputSchema.safeParse({ nombre: "Gym", tipo: "build", frecuencia: "weekdays", dias_semana: [] });
    expect(r.success).toBe(false);
  });

  it("exige veces_por_semana para 'times_per_week' y descarta los días", () => {
    expect(habitInputSchema.safeParse({ nombre: "Correr", tipo: "build", frecuencia: "times_per_week" }).success).toBe(false);
    const r = habitInputSchema.parse({ nombre: "Correr", tipo: "build", frecuencia: "times_per_week", veces_por_semana: "3", dias_semana: ["1"] });
    expect(r).toMatchObject({ veces_por_semana: 3, dias_semana: null });
  });

  it("rechaza veces_por_semana fuera de 1..7", () => {
    expect(habitInputSchema.safeParse({ nombre: "x", tipo: "build", frecuencia: "times_per_week", veces_por_semana: 8 }).success).toBe(false);
  });

  it("un hábito quit siempre es diario", () => {
    const r = habitInputSchema.parse({ nombre: "Fumar", tipo: "quit", frecuencia: "weekdays", dias_semana: ["1"] });
    expect(r).toMatchObject({ frecuencia: "daily", dias_semana: null, veces_por_semana: null });
  });

  it("rechaza nombres vacíos, colores y fechas inválidos", () => {
    expect(habitInputSchema.safeParse({ nombre: "   ", tipo: "build" }).success).toBe(false);
    expect(habitInputSchema.safeParse({ nombre: "a", tipo: "build", color: "red" }).success).toBe(false);
    expect(habitInputSchema.safeParse({ nombre: "a", tipo: "build", start_date: "2026-13-01" }).success).toBe(false);
  });

  it("no incluye start_date si no se envía (lo pone la BD)", () => {
    expect(habitInputSchema.parse({ nombre: "a", tipo: "build" })).not.toHaveProperty("start_date");
  });
});

describe("habitFormToObject", () => {
  it("lee los días múltiples y omite campos vacíos", () => {
    const f = new FormData();
    f.set("nombre", "Gym");
    f.set("tipo", "build");
    f.set("frecuencia", "weekdays");
    f.append("dias_semana", "1");
    f.append("dias_semana", "4");
    f.set("start_date", "");
    const r = habitInputSchema.parse(habitFormToObject(f));
    expect(r.dias_semana).toEqual([1, 4]);
    expect(r).not.toHaveProperty("start_date");
  });
});

describe("timezones", () => {
  it("valida zonas IANA", () => {
    expect(isValidTimeZone("America/Panama")).toBe(true);
    expect(isValidTimeZone("Pacific/Kiritimati")).toBe(true);
    expect(isValidTimeZone("Marte/Olympus")).toBe(false);
    expect(profileInputSchema.safeParse({ timezone: "Europe/Madrid" }).success).toBe(true);
  });
});

describe("recordatorios y notificaciones", () => {
  it("hora fija opcional y casilla de inteligentes", () => {
    const f = new FormData();
    f.set("hora_fija", "08:30");
    f.set("inteligente", "on");
    expect(reminderInputSchema.parse(reminderFormToObject(f))).toEqual({ hora_fija: "08:30", inteligente: true });
    expect(reminderInputSchema.parse(reminderFormToObject(new FormData()))).toEqual({ hora_fija: null, inteligente: false });
    expect(reminderInputSchema.safeParse({ hora_fija: "25:00", inteligente: true }).success).toBe(false);
  });

  it("valida horas de silencio y tope diario", () => {
    expect(profileInputSchema.safeParse({ timezone: "UTC", quiet_start: "22:00", quiet_end: "07:30", max_notifs_dia: "3" }).success).toBe(true);
    expect(profileInputSchema.safeParse({ timezone: "UTC", max_notifs_dia: "50" }).success).toBe(false);
  });

  it("solo acepta suscripciones push https", () => {
    const keys = { p256dh: "abc", auth: "def" };
    expect(pushSubscriptionSchema.safeParse({ endpoint: "https://fcm.googleapis.com/x", keys }).success).toBe(true);
    expect(pushSubscriptionSchema.safeParse({ endpoint: "http://evil.local/x", keys }).success).toBe(false);
  });
});
