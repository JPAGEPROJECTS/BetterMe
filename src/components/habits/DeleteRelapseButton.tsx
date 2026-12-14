"use client";

import { useTransition } from "react";
import { deleteRelapse } from "@/actions/relapses";

export function DeleteRelapseButton({ relapseId, habitId }: { relapseId: string; habitId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-label="Eliminar esta recaída"
      className="rounded-lg px-2 text-slate-400 hover:bg-slate-100 hover:text-rose-600 disabled:opacity-50"
      onClick={() => {
        if (confirm("¿Eliminar esta recaída? Tu racha se recalculará.")) {
          startTransition(async () => { await deleteRelapse(relapseId, habitId); });
        }
      }}
    >
      ✕
    </button>
  );
}
