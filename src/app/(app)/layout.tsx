import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/actions/auth";
import { TimezoneSync } from "@/components/profile/TimezoneSync";
import { BottomNav, BottomNavStatic, TopNav, TopNavStatic } from "@/components/AppNav";

// El acceso lo protege src/proxy.ts; los datos, el RLS. El layout es estático
// y solo la parte que lee la sesión espera a la petición (Cache Components).
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-surface/90 pt-[env(safe-area-inset-top)] backdrop-blur">
        <nav className="mx-auto flex h-14 max-w-2xl items-center gap-1 px-4 text-sm">
          <Link href="/today" className="mr-auto text-lg font-bold">🔥 BetterMe</Link>
          <Suspense fallback={<TopNavStatic />}>
            <TopNav />
          </Suspense>
          <form action={signOut}>
            <button className="rounded-lg px-3 py-2 text-slate-500 hover:bg-slate-100">Salir</button>
          </form>
        </nav>
        <Suspense fallback={null}>
          <ProfileTimezone />
        </Suspense>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:pb-10">
        {children}
      </main>
      <Suspense fallback={<BottomNavStatic />}>
        <BottomNav />
      </Suspense>
    </>
  );
}

async function ProfileTimezone() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const uid = claims?.claims?.sub;
  if (!uid) return null;
  const { data: profile } = await supabase.from("profiles").select("timezone").eq("id", uid).single();
  return profile ? <TimezoneSync profileTimezone={profile.timezone} /> : null;
}
