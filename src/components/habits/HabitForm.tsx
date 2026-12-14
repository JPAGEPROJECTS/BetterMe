"use client";

import { submitWithoutReset } from "@/lib/forms";
import { useActionState, useState } from "react";
import type { ActionState } from "@/actions/types";
import { Button, Field, FormError, inputClass } from "@/components/ui";
import { WEEKDAYS } from "@/lib/validation/habit";
import type { Habit } from "@/lib/habits";

type Action = (prev: ActionState, form: FormData) => Promise<ActionState>;

const COLORS = ["#10b981", "#3b82f6", "#8b5cf6", "#ec4899", "#f97316", "#eab308", "#64748b"];

type Reminder = { hora_fija: string | null; inteligente: boolean };

export function HabitForm({ action, habit, reminder, today }: { action: Action; habit?: Habit; reminder?: Reminder | null; today: string }) {
  const [state, formAction, pending] = useActionState(action, {});
  const [tipo, setTipo] = useState<Habit["tipo"]>(habit?.tipo ?? "build");
  const [frecuencia, setFrecuencia] = useState<Habit["frecuencia"]>(habit?.frecuencia ?? "daily");
  const [color, setColor] = useState(habit?.color ?? COLORS[0]);
  const isEdit = Boolean(habit);
  const fe = state.fieldErrors ?? {};

  return (
    <form action={formAction} onSubmit={submitWithoutReset(formAction)} className="flex flex-col gap-5">
      <fieldset className="grid grid-cols-2 gap-2" disabled={isEdit}>
        <legend className="mb-1.5 text-sm font-medium text-slate-700">Tipo {isEdit && "(no se puede cambiar)"}</legend>
        {([
          ["build", "💪 Construir", "Lo marco cada vez que lo hago"],
          ["quit", "🚫 Dejar", "Cuento los días sin hacerlo"],
        ] as const).map(([value, title, hint]) => (
          <label
            key={value}
            className={`cursor-pointer rounded-xl p-3 ring-1 ${tipo === value ? "bg-emerald-50 ring-2 ring-emerald-500" : "bg-surface ring-slate-300"}`}
          >
            <input type="radio" name="tipo" value={value} checked={tipo === value} onChange={() => setTipo(value)} className="sr-only" />
            <span className="block font-medium">{title}</span>
            <span className="block text-xs text-slate-500">{hint}</span>
          </label>
        ))}
      </fieldset>
      {isEdit && <input type="hidden" name="tipo" value={tipo} />}

      <div className="grid grid-cols-[5rem_1fr] gap-3">
        <Field label="Icono" error={fe.icono}>
          <input name="icono" defaultValue={habit?.icono ?? (tipo === "build" ? "✅" : "🚭")} maxLength={16} className={`${inputClass} text-center`} />
        </Field>
        <Field label="Nombre" error={fe.nombre}>
          <input name="nombre" defaultValue={habit?.nombre} required maxLength={80} placeholder={tipo === "build" ? "Leer 20 minutos" : "Fumar"} className={inputClass} />
        </Field>
      </div>

      {tipo === "build" && (
        <div className="flex flex-col gap-3">
          <Field label="Frecuencia" error={fe.frecuencia}>
            <select name="frecuencia" value={frecuencia} onChange={(e) => setFrecuencia(e.target.value as Habit["frecuencia"])} className={inputClass}>
              <option value="daily">Cada día</option>
              <option value="weekdays">Días concretos de la semana</option>
              <option value="times_per_week">X veces por semana</option>
            </select>
          </Field>

          {frecuencia === "weekdays" && (
            <fieldset>
              <legend className="sr-only">Días de la semana</legend>
              <div className="flex justify-between gap-1">
                {WEEKDAYS.map((d) => (
                  <label key={d.value} className="flex-1">
                    <input type="checkbox" name="dias_semana" value={d.value} defaultChecked={habit?.dias_semana?.includes(d.value) ?? d.value <= 5} className="peer sr-only" />
                    <span title={d.name} className="flex h-11 cursor-pointer items-center justify-center rounded-xl bg-surface font-medium ring-1 ring-slate-300 peer-checked:bg-emerald-600 peer-checked:text-white peer-checked:ring-emerald-600 peer-focus-visible:ring-2">
                      {d.label}
                    </span>
                  </label>
                ))}
              </div>
              {fe.dias_semana?.map((e) => <p key={e} className="mt-1 text-xs text-rose-600">{e}</p>)}
            </fieldset>
          )}

          {frecuencia === "times_per_week" && (
            <Field label="Veces por semana" error={fe.veces_por_semana}>
              <input type="number" name="veces_por_semana" min={1} max={7} defaultValue={habit?.veces_por_semana ?? 3} className={inputClass} />
            </Field>
          )}
        </div>
      )}

      <Field label={tipo === "build" ? "Fecha de inicio" : "Sin hacerlo desde"} error={fe.start_date}>
        <input type="date" name="start_date" max={today} defaultValue={habit?.start_date ?? today} className={inputClass} />
      </Field>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-slate-700">Color</legend>
        <input type="hidden" name="color" value={color} />
        <div className="flex gap-2">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Color ${c}`}
              aria-pressed={color === c}
              onClick={() => setColor(c)}
              className={`size-9 rounded-full ${color === c ? "ring-2 ring-slate-900 ring-offset-2" : ""}`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3 rounded-2xl bg-surface p-4 ring-1 ring-slate-200">
        <legend className="px-1 text-sm font-medium text-slate-700">🔔 Recordatorios</legend>
        <Field label="A una hora fija (opcional)" error={fe.hora_fija}>
          <input type="time" name="hora_fija" defaultValue={reminder?.hora_fija?.slice(0, 5) ?? ""} className={inputClass} />
        </Field>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="inteligente" defaultChecked={reminder?.inteligente ?? true} className="mt-0.5 size-5 accent-emerald-600" />
          <span>
            <span className="block font-medium">Recordatorios inteligentes</span>
            <span className="block text-xs text-slate-500">
              {tipo === "build"
                ? "Te avisamos antes de la hora a la que sueles hacerlo y cuando tu racha esté en riesgo."
                : "Te enviamos ánimo antes de las horas en que sueles recaer."}
            </span>
          </span>
        </label>
      </fieldset>

      <FormError message={state.error} />
      <Button type="submit" disabled={pending}>
        {pending ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear hábito"}
      </Button>
    </form>
  );
}
