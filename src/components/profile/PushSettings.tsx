"use client";

import { useEffect, useState, useTransition } from "react";
import { removePushSubscription, savePushSubscription, sendTestPush } from "@/actions/push";
import { Button, FormError } from "@/components/ui";

type Status = "loading" | "unsupported" | "needs-install" | "denied" | "off" | "on";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
}

export function PushSettings({ vapidPublicKey }: { vapidPublicKey?: string }) {
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string>();
  const [info, setInfo] = useState<string>();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const detect = async (): Promise<Status> => {
      if (!vapidPublicKey) return "unsupported";
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        return isIos() && !isStandalone() ? "needs-install" : "unsupported";
      }
      if (Notification.permission === "denied") return "denied";
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      return sub ? "on" : "off";
    };
    detect().then(setStatus, () => setStatus("unsupported"));
  }, [vapidPublicKey]);

  const enable = () =>
    startTransition(async () => {
      setError(undefined);
      setInfo(undefined);
      try {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setStatus(permission === "denied" ? "denied" : "off");
          return;
        }
        const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }));
        await navigator.serviceWorker.ready;
        const sub =
          (await reg.pushManager.getSubscription()) ??
          (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidPublicKey!) }));
        const r = await savePushSubscription(sub.toJSON(), navigator.userAgent);
        if (r.error) throw new Error(r.error);
        setStatus("on");
      } catch (e) {
        setError(e instanceof Error ? e.message : "No se pudieron activar las notificaciones.");
      }
    });

  const disable = () =>
    startTransition(async () => {
      setError(undefined);
      setInfo(undefined);
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await removePushSubscription(sub.endpoint);
        await sub.unsubscribe();
      }
      setStatus("off");
    });

  const test = () =>
    startTransition(async () => {
      setError(undefined);
      const r = await sendTestPush();
      if (r.error) setError(r.error);
      else setInfo("Notificación enviada. Debería llegarte en unos segundos.");
    });

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h2 className="font-semibold">Notificaciones en este dispositivo</h2>
        <p className="text-sm text-slate-500">
          {
            {
              loading: "Comprobando…",
              unsupported: "Este navegador no admite notificaciones push.",
              "needs-install": "En iPhone/iPad, primero añade BetterMe a la pantalla de inicio (Compartir → Añadir a pantalla de inicio) y ábrela desde allí.",
              denied: "Has bloqueado las notificaciones. Actívalas en los ajustes del navegador para este sitio.",
              off: "Desactivadas. Actívalas para recibir recordatorios.",
              on: "Activadas ✅",
            }[status]
          }
        </p>
      </div>
      {status === "off" && <Button onClick={enable} disabled={pending}>Activar notificaciones</Button>}
      {status === "on" && (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={test} disabled={pending}>Enviar prueba</Button>
          <Button variant="ghost" onClick={disable} disabled={pending}>Desactivar</Button>
        </div>
      )}
      <FormError message={error} />
      {info && <p className="text-sm text-emerald-700">{info}</p>}
    </div>
  );
}
