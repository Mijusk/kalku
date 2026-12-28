import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * Panel de desarrollo (src/dev): en local y en las vistas previas de
 * Cloudflare (cualquier rama que no sea main). En la web publicada vale
 * false y el código ni se incluye.
 */
function devTools(mode: string): boolean {
  // loadEnv también lee las variables del entorno que empiezan por CF_PAGES (las pone Cloudflare al compilar).
  const env = loadEnv(mode, '.', 'CF_PAGES');
  return mode === 'development' || (env.CF_PAGES === '1' && env.CF_PAGES_BRANCH !== 'main');
}

/** Dirección de la web publicada. Cuando haya dominio propio, se cambia aquí. */
export const PUBLIC_URL = 'https://kalku-6ty.pages.dev';

/**
 * Dirección absoluta para la vista previa al compartir (og:image y og:url):
 * WhatsApp y compañía no aceptan rutas relativas. En main y en local es la
 * web publicada; en la vista previa de una rama, la de esa rama, para poder
 * probar la miniatura antes de fusionar.
 */
function siteUrl(mode: string): string {
  const env = loadEnv(mode, '.', 'CF_PAGES');
  if (env.CF_PAGES === '1' && env.CF_PAGES_BRANCH !== 'main' && env.CF_PAGES_URL) return env.CF_PAGES_URL.replace(/\/$/, '');
  return PUBLIC_URL;
}

export default defineConfig(({ mode }) => ({
  define: { __DEV_TOOLS__: JSON.stringify(devTools(mode)) },
  server: { host: true },
  build: {
    // Phaser ocupa ~1 MB; es normal y se cachea con el service worker.
    chunkSizeWarningLimit: 2000,
    // Seis entradas: el juego, /privacidad, /docentes, /baja, /accesibilidad y /papel (sin Phaser).
    rollupOptions: {
      input: {
        main: 'index.html',
        privacidad: 'privacidad.html',
        docentes: 'docentes.html',
        baja: 'baja.html',
        accesibilidad: 'accesibilidad.html',
        papel: 'papel.html',
      },
    },
  },
  plugins: [
    {
      name: 'kalku-url',
      transformIndexHtml: (html: string) => html.replaceAll('%KALKU_URL%', siteUrl(mode)),
    },
    {
      name: 'kalku-sala-de-prueba',
      // Solo en las vistas previas: que el navegador deje conectar con la sala de prueba (apps/class-room).
      // La web publicada sigue sin poder hablar con nadie más que Supabase.
      closeBundle() {
        const file = 'dist/_headers';
        if (!devTools(mode) || !existsSync(file)) return;
        writeFileSync(file, readFileSync(file, 'utf8').replace('wss://*.supabase.co;', 'wss://*.supabase.co wss://*.workers.dev;'));
      },
    },
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Kalku',
        short_name: 'Kalku',
        description: 'Aventura de matemáticas para niños de 6 a 12 años',
        lang: 'es',
        theme_color: '#2f6b3a',
        background_color: '#1b2a1f',
        display: 'fullscreen',
        // Se juega en vertical y en horizontal: el juego se adapta a los dos (ver worldViewport y battleLayout).
        orientation: 'any',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,json}'],
        // La miniatura al compartir solo la piden WhatsApp y compañía: no hace falta guardarla en el aparato.
        globIgnores: ['miniatura.png'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        // /privacidad, /docentes, /baja, /accesibilidad y /papel son páginas propias: no se sustituyen por index.html.
        navigateFallbackDenylist: [/^\/privacidad/, /^\/docentes/, /^\/baja/, /^\/accesibilidad/, /^\/papel/],
      },
    }),
  ],
}));
