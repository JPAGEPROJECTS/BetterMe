import type { CapacitorConfig } from "@capacitor/cli";

/**
 * La app usa Server Actions y renderizado en servidor, así que no se puede exportar
 * como estática: la app nativa carga la web desplegada (CAPACITOR_SERVER_URL, p. ej. el
 * dominio de Vercel). capacitor/www solo es el respaldo sin conexión.
 *
 *   CAPACITOR_SERVER_URL=https://betterme.vercel.app npx cap sync android
 */
const serverUrl = process.env.CAPACITOR_SERVER_URL;

const config: CapacitorConfig = {
  appId: "app.betterme.habits",
  appName: "BetterMe",
  webDir: "capacitor/www",
  server: serverUrl
    ? {
        url: serverUrl,
        cleartext: serverUrl.startsWith("http://"), // solo para pruebas en red local
        errorPath: "index.html",
      }
    : undefined,
  android: {
    backgroundColor: "#f8fafc",
  },
};

export default config;
