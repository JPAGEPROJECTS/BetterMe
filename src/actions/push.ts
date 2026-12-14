"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";
import { pushSubscriptionSchema } from "@/lib/validation/habit";
import { dbErrorMessage, type ActionState } from "./types";

/** Guarda la suscripción Web Push del navegador actual para el usuario autenticado. */
export async function savePushSubscription(subscription: unknown, userAgent?: string): Promise<ActionState> {
  const parsed = pushSubscriptionSchema.safeParse(subscription);
  if (!parsed.success) return { error: "Suscripción no válida." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("save_push_subscription", {
    p_endpoint: parsed.data.endpoint,
    p_p256dh: parsed.data.keys.p256dh,
    p_auth: parsed.data.keys.auth,
    p_user_agent: userAgent?.slice(0, 300),
  });
  if (error) return { error: dbErrorMessage(error) };
  return { ok: true };
}

export async function removePushSubscription(endpoint: string): Promise<ActionState> {
  if (!z.url().safeParse(endpoint).success) return { error: "Suscripción no válida." };
  const supabase = await createClient();
  const { error } = await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  if (error) return { error: dbErrorMessage(error) };
  return { ok: true };
}

/** Pide a la Edge Function que envíe una notificación de prueba a los dispositivos del usuario. */
export async function sendTestPush(): Promise<ActionState> {
  const supabase = await createClient();
  // getSession solo se usa para reenviar el token a la función, que lo valida con Auth.
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { error: "Sesión caducada." };

  const res = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/push-dispatch`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY, "Content-Type": "application/json" },
    body: "{}",
    cache: "no-store",
  }).catch(() => null);

  if (!res) return { error: "No se pudo contactar con el servicio de notificaciones." };
  const body = (await res.json().catch(() => ({}))) as { sent?: number; error?: string };
  if (!res.ok) return { error: body.error ?? "No se pudo enviar la notificación." };
  if (!body.sent) return { error: "No se pudo entregar a ningún dispositivo. Vuelve a activar las notificaciones." };
  return { ok: true };
}
