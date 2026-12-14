// Edge Function push-dispatch: envía las notificaciones Web Push.
//
// Dos modos:
//  - cron: pg_cron llama cada 15 min con la cabecera x-cron-secret. Reclama los avisos
//    que tocan (public.claim_notifications) y los envía a todas las suscripciones del usuario.
//  - test: un usuario autenticado (Authorization: Bearer <access_token>) se envía una
//    notificación de prueba a sí mismo.
//
// Las suscripciones caducadas (404/410) se borran.

import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

type Payload = { title: string; body: string; url?: string; tag?: string };
type Subscription = { id: string; user_id: string; endpoint: string; p256dh: string; auth: string };

const env = (name: string) => {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Falta la variable de entorno ${name}`);
  return value;
};

const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
  auth: { persistSession: false, autoRefreshToken: false },
});

webpush.setVapidDetails(env("VAPID_SUBJECT"), env("VAPID_PUBLIC_KEY"), env("VAPID_PRIVATE_KEY"));

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

/** Comparación en tiempo constante para el secreto del cron. */
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function sendToSubscriptions(subs: Subscription[], payload: Payload) {
  let sent = 0;
  const expired: string[] = [];
  const used: string[] = [];

  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify(payload),
          { TTL: 60 * 60, urgency: "normal" },
        );
        sent++;
        used.push(s.id);
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) expired.push(s.id);
        else console.error("Error enviando push", status, (err as Error).message);
      }
    }),
  );

  if (expired.length) await admin.from("push_subscriptions").delete().in("id", expired);
  if (used.length) await admin.from("push_subscriptions").update({ last_used_at: new Date().toISOString() }).in("id", used);
  return { sent, expired: expired.length };
}

async function subscriptionsOf(userIds: string[]) {
  const { data, error } = await admin
    .from("push_subscriptions")
    .select("id, user_id, endpoint, p256dh, auth")
    .in("user_id", userIds);
  if (error) throw error;
  return (data ?? []) as Subscription[];
}

async function runCron() {
  const { data: claimed, error } = await admin.rpc("claim_notifications");
  if (error) throw error;
  const items = (claimed ?? []) as { user_id: string; habit_id: string | null; tipo: string; title: string; body: string; url: string }[];
  if (!items.length) return { notifications: 0, sent: 0, expired: 0 };

  const subs = await subscriptionsOf([...new Set(items.map((i) => i.user_id))]);
  let sent = 0;
  let expired = 0;
  for (const n of items) {
    const r = await sendToSubscriptions(
      subs.filter((s) => s.user_id === n.user_id),
      { title: n.title, body: n.body, url: n.url, tag: `${n.tipo}-${n.habit_id ?? "general"}` },
    );
    sent += r.sent;
    expired += r.expired;
  }
  return { notifications: items.length, sent, expired };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  try {
    const cronHeader = req.headers.get("x-cron-secret");
    if (cronHeader !== null) {
      if (!safeEqual(cronHeader, env("CRON_SECRET"))) return json({ error: "No autorizado" }, 401);
      return json(await runCron());
    }

    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "No autorizado" }, 401);
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) return json({ error: "No autorizado" }, 401);

    const subs = await subscriptionsOf([data.user.id]);
    if (!subs.length) return json({ error: "No hay dispositivos suscritos" }, 404);
    const r = await sendToSubscriptions(subs, {
      title: "🔔 Notificación de prueba",
      body: "¡Funciona! Así te avisaremos de tus hábitos.",
      url: "/today",
      tag: "test",
    });
    return json(r);
  } catch (err) {
    console.error(err);
    return json({ error: "Error interno" }, 500);
  }
});
