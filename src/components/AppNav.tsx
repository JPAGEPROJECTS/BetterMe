"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/today", label: "Hoy", icon: "☀️" },
  { href: "/habits", label: "Hábitos", icon: "📋" },
  { href: "/stats", label: "Progreso", icon: "📈" },
  { href: "/settings", label: "Ajustes", icon: "⚙️" },
] as const;

type IsActive = (href: string) => boolean;
const none: IsActive = () => false;

function useActive(): IsActive {
  const pathname = usePathname();
  return (href) => pathname === href || pathname.startsWith(`${href}/`);
}

// usePathname lee la URL: con Cache Components tiene que ir tras <Suspense>.
// Las versiones *View sin estado activo sirven de fallback estático.
export const TopNav = () => <TopNavView isActive={useActive()} />;
export const BottomNav = () => <BottomNavView isActive={useActive()} />;
export const TopNavStatic = () => <TopNavView isActive={none} />;
export const BottomNavStatic = () => <BottomNavView isActive={none} />;

/** Enlaces en la cabecera (pantallas anchas). */
function TopNavView({ isActive }: { isActive: IsActive }) {
  return (
    <div className="hidden items-center gap-1 sm:flex">
      {ITEMS.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          aria-current={isActive(i.href) ? "page" : undefined}
          className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100 aria-[current=page]:font-semibold aria-[current=page]:text-emerald-700"
        >
          {i.label}
        </Link>
      ))}
    </div>
  );
}

/** Barra inferior tipo app (móvil y PWA). */
function BottomNavView({ isActive }: { isActive: IsActive }) {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {ITEMS.map((i) => (
          <li key={i.href}>
            <Link
              href={i.href}
              aria-current={isActive(i.href) ? "page" : undefined}
              className="flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] text-slate-500 aria-[current=page]:font-semibold aria-[current=page]:text-emerald-700"
            >
              <span className="text-xl" aria-hidden>{i.icon}</span>
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
