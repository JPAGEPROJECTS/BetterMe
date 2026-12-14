import Link from "next/link";
import { SignupForm } from "@/components/auth/SignupForm";
import { GoogleButton } from "@/components/auth/GoogleButton";

export const metadata = { title: "Crear cuenta · BetterMe" };

export default function SignupPage() {
  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-slate-200">
      <SignupForm />
      <div className="flex items-center gap-3 text-xs text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />o<span className="h-px flex-1 bg-slate-200" />
      </div>
      <GoogleButton />
      <p className="text-center text-sm text-slate-600">
        ¿Ya tienes cuenta? <Link href="/login" className="font-medium text-emerald-700">Entra</Link>
      </p>
    </div>
  );
}
