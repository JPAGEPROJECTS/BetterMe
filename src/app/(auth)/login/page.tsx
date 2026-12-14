import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { GoogleButton } from "@/components/auth/GoogleButton";

export const metadata = { title: "Entrar · BetterMe" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-slate-200" />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginContent({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { next, error } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;
  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-slate-200">
      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error === "google" ? "No se pudo iniciar sesión con Google." : "El enlace no es válido o ha caducado."}
        </p>
      )}
      <LoginForm next={nextPath} />
      <div className="flex items-center gap-3 text-xs text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />o<span className="h-px flex-1 bg-slate-200" />
      </div>
      <GoogleButton next={nextPath} />
      <p className="text-center text-sm text-slate-600">
        ¿No tienes cuenta? <Link href="/signup" className="font-medium text-emerald-700">Regístrate</Link>
      </p>
    </div>
  );
}
