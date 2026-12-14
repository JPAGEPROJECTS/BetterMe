"use client";

import { useEffect, useState } from "react";
import { applyTheme, THEME_KEY, type Theme } from "@/lib/theme";

const OPTIONS: { value: Theme; label: string }[] = [
  { value: "system", label: "Sistema" },
  { value: "light", label: "Claro" },
  { value: "dark", label: "Oscuro" },
];

export function ThemeSelect() {
  const [theme, setTheme] = useState<Theme>("system");

  useEffect(() => {
    // Lee la preferencia guardada (sistema externo: localStorage).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme((localStorage.getItem(THEME_KEY) as Theme | null) ?? "system");
  }, []);

  useEffect(() => {
    if (theme !== "system") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [theme]);

  const choose = (t: Theme) => {
    setTheme(t);
    localStorage.setItem(THEME_KEY, t);
    applyTheme(t);
  };

  return (
    <fieldset>
      <legend className="mb-2 font-semibold">Apariencia</legend>
      <div className="grid grid-cols-3 gap-2" role="radiogroup">
        {OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={theme === o.value}
            onClick={() => choose(o.value)}
            className="min-h-11 rounded-xl text-sm ring-1 ring-slate-300 aria-checked:bg-emerald-600 aria-checked:font-medium aria-checked:text-white aria-checked:ring-emerald-600"
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
