import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Christmas Wonderland',
        short_name: 'Wonderland',
        description: "Our family's North Pole: countdown, Where's Elfis?, and Christmas memories.",
        theme_color: '#0b2b20',
        background_color: '#0b2b20',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallbackDenylist: [/^\/api\//, /^\/models\//, /^\/games\//],
        runtimeCaching: [
          {
            // Side-game plugins: always check for newer game versions, fall back to cache offline.
            urlPattern: /\/games\//,
            handler: 'NetworkFirst',
            options: { cacheName: 'cw-games', networkTimeoutSeconds: 4, cacheableResponse: { statuses: [200] } },
          },
          {
            // Blender models: always check for a newer export, fall back to cache offline.
            urlPattern: /\/models\//,
            handler: 'NetworkFirst',
            options: { cacheName: 'cw-models', networkTimeoutSeconds: 4, cacheableResponse: { statuses: [200] } },
          },
          {
            // Photos are immutable once stored: cache for offline scrapbook viewing.
            urlPattern: /\/api\/v1\/media\//,
            handler: 'CacheFirst',
            options: { cacheName: 'cw-media', expiration: { maxEntries: 600 }, cacheableResponse: { statuses: [200] } },
          },
          {
            urlPattern: /\/api\/v1\/(season\/current|seasons|memories|elfis\/today|world\/config)/,
            method: 'GET',
            handler: 'NetworkFirst',
            options: { cacheName: 'cw-api', networkTimeoutSeconds: 4, cacheableResponse: { statuses: [200] } },
          },
        ],
      },
    }),
  ],
  server: { proxy: { '/api': { target: 'http://localhost:8000', changeOrigin: true }, '/models': { target: 'https://localhost', secure: false, changeOrigin: true }, '/games': { target: 'https://localhost', secure: false, changeOrigin: true } } },
})
