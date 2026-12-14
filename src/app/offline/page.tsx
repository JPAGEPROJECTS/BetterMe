export const metadata = { title: "Sin conexión · BetterMe" };

export default function OfflinePage() {
  return (
    <main className="mx-auto flex max-w-sm flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="text-5xl">📡</p>
      <h1 className="text-xl font-bold">Sin conexión</h1>
      <p className="text-slate-500">Tus rachas te esperan. Vuelve a intentarlo cuando tengas internet.</p>
      <a href="/today" className="mt-2 inline-flex min-h-11 items-center rounded-xl bg-emerald-600 px-4 text-sm font-medium text-white">
        Reintentar
      </a>
    </main>
  );
}
