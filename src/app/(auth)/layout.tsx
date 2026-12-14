export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-5 py-10">
      <div className="text-center">
        <p className="text-4xl">🔥</p>
        <h1 className="mt-2 text-2xl font-bold">BetterMe</h1>
        <p className="text-sm text-slate-500">Construye rachas. Rompe malos hábitos.</p>
      </div>
      {children}
    </main>
  );
}
