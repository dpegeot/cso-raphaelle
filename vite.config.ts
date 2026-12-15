import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// base './' : le jeu fonctionne depuis n'importe quel dossier d'hébergement.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 2000 },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'CSO Raphaelle',
        short_name: 'CSO Raphaelle',
        description: "Jeu d'équitation : saut d'obstacles et cross country",
        lang: 'fr',
        display: 'standalone',
        orientation: 'landscape',
        background_color: '#3b2a6b',
        theme_color: '#3b2a6b',
        start_url: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: { globPatterns: ['**/*.{js,css,html,png,svg,woff2,woff}'] }
    })
  ]
});
