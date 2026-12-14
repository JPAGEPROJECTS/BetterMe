import { Suspense } from "react";
import { PageSkeleton } from "@/components/Skeleton";
import { createClient } from "@/lib/supabase/server";
import { ProfileForm } from "@/components/profile/ProfileForm";

export const metadata = { title: "Ajustes · BetterMe" };

async function SettingsContent() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const { data: profile } = await supabase
    .from("profiles")
    .select("nombre, timezone")
    .eq("id", claims!.claims.sub)
    .single();

  const timezones = Intl.supportedValuesOf("timeZone");
  if (profile && !timezones.includes(profile.timezone)) timezones.unshift(profile.timezone);

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold">Ajustes</h1>
      <div className="rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-slate-200">
        <ProfileForm nombre={profile?.nombre ?? null} timezone={profile?.timezone ?? "UTC"} timezones={timezones} />
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}
