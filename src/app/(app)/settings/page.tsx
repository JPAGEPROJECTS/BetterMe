import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";
import { PageSkeleton } from "@/components/Skeleton";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { PushSettings } from "@/components/profile/PushSettings";
import { ThemeSelect } from "@/components/profile/ThemeSelect";

export const metadata = { title: "Ajustes · BetterMe" };

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold">Ajustes</h1>
      <div className="rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-slate-200">
        <PushSettings vapidPublicKey={env.NEXT_PUBLIC_VAPID_PUBLIC_KEY} />
      </div>
      <div className="rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-slate-200">
        <ThemeSelect />
      </div>
      <Suspense fallback={<PageSkeleton />}>
        <SettingsContent />
      </Suspense>
    </div>
  );
}

async function SettingsContent() {
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("nombre, timezone, quiet_start, quiet_end, max_notifs_dia")
    .maybeSingle();

  const timezones = Intl.supportedValuesOf("timeZone");
  if (profile && !timezones.includes(profile.timezone)) timezones.unshift(profile.timezone);

  return (
    <div className="rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-slate-200">
      <ProfileForm
        nombre={profile?.nombre ?? null}
        timezone={profile?.timezone ?? "UTC"}
        timezones={timezones}
        quietStart={profile?.quiet_start ?? "22:00"}
        quietEnd={profile?.quiet_end ?? "08:00"}
        maxNotifs={profile?.max_notifs_dia ?? 3}
      />
    </div>
  );
}
