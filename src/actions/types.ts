export type ActionState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

/** Traduce errores de Postgres/PostgREST a un mensaje para el usuario. */
export function dbErrorMessage(error: { code?: string; message: string }): string {
  // Los triggers y RPC lanzan check_violation con mensajes ya en español.
  if (error.code === "23514" && !error.message.includes("violates check constraint")) return error.message;
  if (error.code === "23505") return "Ese registro ya existe.";
  if (error.code === "42501") return "No tienes permiso para hacer eso.";
  return "Algo salió mal. Inténtalo de nuevo.";
}
