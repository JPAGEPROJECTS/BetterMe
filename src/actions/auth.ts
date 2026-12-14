"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";
import { isValidTimeZone } from "@/lib/validation/habit";
import type { ActionState } from "./types";

const credentials = z.object({
  email: z.email("Email no válido"),
  password: z.string().min(8, "Mínimo 8 caracteres"),
});

function safeNext(next: FormDataEntryValue | null) {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/habits";
}

async function siteUrl() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return host ? `${proto}://${host}` : env.NEXT_PUBLIC_SITE_URL;
}

export async function signIn(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = credentials.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return {
      error: error.code === "email_not_confirmed"
        ? "Confirma tu email antes de entrar."
        : "Email o contraseña incorrectos.",
    };
  }
  redirect(safeNext(form.get("next")));
}

export async function signUp(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = credentials
    .extend({ nombre: z.string().trim().max(80).optional() })
    .safeParse({ email: form.get("email"), password: form.get("password"), nombre: form.get("nombre") || undefined });
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };

  // La timezone la detecta el navegador y viaja en la metadata; el trigger la guarda en profiles.
  const tz = String(form.get("timezone") ?? "");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${await siteUrl()}/auth/callback`,
      data: { nombre: parsed.data.nombre, timezone: isValidTimeZone(tz) ? tz : "UTC" },
    },
  });
  if (error) {
    return { error: error.code === "user_already_exists" ? "Ya existe una cuenta con ese email." : error.message };
  }
  if (!data.session) return { ok: true }; // Hay que confirmar el email.
  redirect("/habits");
}

export async function signInWithGoogle(form: FormData) {
  const supabase = await createClient();
  const next = safeNext(form.get("next"));
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await siteUrl()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) redirect("/login?error=google");
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
