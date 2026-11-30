import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'ExamDrill',
        short_name: 'ExamDrill',
        lang: 'es',
        theme_color: '#111315',
        background_color: '#111315',
        icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
      },
      workbox: { globPatterns: ['**/*.{html,js,css,svg,woff2,woff,ttf}'] },
    }),
  ],
})
