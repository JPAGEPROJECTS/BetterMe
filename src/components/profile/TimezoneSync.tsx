"use client";

import { useEffect, useState, useTransition } from "react";
import { setTimezone, syncTimezone } from "@/actions/profile";

const DISMISS_KEY = "betterme:tz-dismissed";

/**
 * - Si el perfil sigue en UTC (alta con Google), fija la timezone del navegador en silencio.
 * - Si el perfil tiene otra zona distinta a la del navegador (p. ej. de viaje), pregunta.
 */
export function TimezoneSync({ profileTimezone }: { profileTimezone: string }) {
  const [suggested, setSuggested] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!browserTz || browserTz === profileTimezone) return;
    if (profileTimezone === "UTC") {
      void syncTimezone(browserTz);
      return;
    }
    if (sessionStorage.getItem(DISMISS_KEY) === browserTz) return;
    // Sincroniza con el navegador (sistema externo): el aviso solo existe en cliente.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSuggested(browserTz);
  }, [profileTimezone]);

  if (!suggested) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 bg-amber-50 px-4 py-2 text-sm text-amber-900">
      <span className="flex-1">
        Tu dispositivo está en <b>{suggested}</b>, pero tu perfil usa <b>{profileTimezone}</b>.
      </span>
      <button
        className="rounded-lg bg-amber-200 px-3 py-1.5 font-medium disabled:opacity-50"
        disabled={pending}
        onClick={() => startTransition(async () => { await setTimezone(suggested); setSuggested(null); })}
      >
        Usar {suggested}
      </button>
      <button
        className="rounded-lg px-3 py-1.5"
        onClick={() => { sessionStorage.setItem(DISMISS_KEY, suggested); setSuggested(null); }}
      >
        Mantener
      </button>
    </div>
  );
}
