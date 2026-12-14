import { readFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  preview: {
    headers: {
      'Content-Security-Policy': readFileSync('public/_headers', 'utf8').match(
        /Content-Security-Policy: (.*)/,
      )![1],
    },
  },
  build: {
    rollupOptions: { output: { manualChunks: { charts: ['recharts'], motion: ['motion/react'] } } },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      manifest: {
        name: 'Scatbot Jeorge',
        short_name: 'Scatbot Jeorge',
        id: '/',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#fafafc',
        background_color: '#fafafc',
        icons: [192, 512].map((size) => ({
          src: '/icon-' + size + '.png',
          sizes: size + 'x' + size,
          type: 'image/png',
          purpose: 'any maskable',
        })),
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
      },
    }),
  ],
  test: { include: ['tests/**/*.test.ts'] },
})
