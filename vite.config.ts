import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  build: {
    // heic2any is a lazily loaded chunk of ~1.3 MB; everything else is far below this
    chunkSizeWarningLimit: 1500,
  },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Custom service worker (src/sw.ts) so we can handle push + notificationclick — research.md R3
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      injectRegister: false, // registered manually in src/main.tsx
      registerType: 'autoUpdate',
      manifest: {
        name: 'Objective tracker',
        short_name: 'Objectives',
        description: 'Annual review objectives, evidence and daily reminders',
        start_url: '/objectives',
        scope: '/',
        display: 'standalone',
        background_color: '#f9fafb',
        theme_color: '#1f2937',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,png,svg,webmanifest}'],
        // heic2any (~1.3 MB) is only loaded when a HEIC file is added; don't make every install download it
        globIgnores: ['**/heic2any-*.js'],
      },
      devOptions: { enabled: true, type: 'module' },
    }),
  ],
});
