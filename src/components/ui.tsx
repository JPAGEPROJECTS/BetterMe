import type { ComponentProps } from "react";

export function Button({ className = "", variant = "primary", ...props }: ComponentProps<"button"> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
}) {
  const styles = {
    primary: "bg-emerald-600 text-white hover:bg-emerald-700",
    secondary: "bg-surface text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50",
    danger: "bg-rose-600 text-white hover:bg-rose-700",
    ghost: "text-slate-600 hover:bg-slate-100",
  }[variant];
  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition disabled:opacity-50 ${styles} ${className}`}
      {...props}
    />
  );
}

export function Field({ label, error, children }: { label: string; error?: string[]; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium text-slate-700">{label}</span>
      {children}
      {error?.map((e) => (
        <span key={e} className="text-xs text-rose-600">{e}</span>
      ))}
    </label>
  );
}

export const inputClass =
  "min-h-11 w-full rounded-xl border border-slate-300 bg-surface px-3 text-base outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200";

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{message}</p>;
}
