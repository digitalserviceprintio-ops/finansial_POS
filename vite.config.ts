import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

function readAppVersion(): string {
  try {
    const configPath = path.resolve(__dirname, 'src/utils/appConfig.ts');
    const content = fs.readFileSync(configPath, 'utf-8');
    const match = content.match(/version:\s*['"]([^'"]+)['"]/);
    if (match?.[1]) return match[1];
  } catch {
    // ignore and use fallback
  }
  return '1.2.0';
}

const APP_VERSION = readAppVersion();
const BUILT_AT = new Date().toISOString();
const BUILD_ID =
  process.env.BUILD_ID ||
  `${APP_VERSION}-${BUILT_AT.replace(/[^0-9]/g, '').slice(0, 14)}`;

const VERSION_PAYLOAD = JSON.stringify(
  {
    buildId: BUILD_ID,
    version: APP_VERSION,
    builtAt: BUILT_AT,
  },
  null,
  2
);

function emitVersionJsonPlugin(): Plugin {
  return {
    name: 'delpos-emit-version-json',
    configureServer(server) {
      server.middlewares.use('/version.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader(
          'Cache-Control',
          'no-store, no-cache, must-revalidate, proxy-revalidate'
        );
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        res.end(VERSION_PAYLOAD);
      });
    },
    writeBundle(options) {
      const outDir = options.dir
        ? path.resolve(options.dir)
        : path.resolve(__dirname, 'dist');
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, 'version.json'), VERSION_PAYLOAD, 'utf-8');
    },
  };
}

export default defineConfig(() => {
  return {
    define: {
      __APP_BUILD_ID__: JSON.stringify(BUILD_ID),
      __APP_VERSION__: JSON.stringify(APP_VERSION),
    },
    plugins: [
      react(),
      tailwindcss(),
      emitVersionJsonPlugin(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: false,
        includeAssets: [
          'favicon.svg',
          'apple-touch-icon.png',
          'icon.svg',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/',
          name: 'DelPos - Sistem Kasir Pintar & Manajemen Finansial UMKM',
          short_name: 'DelPos',
          description:
            'Aplikasi Kasir POS & Pembukuan Finansial UMKM mandiri, modern, dan profesional.',
          theme_color: '#0F172A',
          background_color: '#F6F7F9',
          display: 'standalone',
          orientation: 'any',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          globIgnores: ['**/version.json', '**/server.cjs', '**/server.cjs.map'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//, /^\/version\.json$/],
          runtimeCaching: [
            {
              urlPattern: ({ url }) =>
                url.pathname === '/version.json' || url.pathname.startsWith('/api/'),
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'delpos-google-fonts-css',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'delpos-google-fonts-files',
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
    ],
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'recharts',
        'motion/react',
        'lottie-web/build/player/lottie_light',
        'three',
        'three/addons/environments/RoomEnvironment.js',
      ],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
