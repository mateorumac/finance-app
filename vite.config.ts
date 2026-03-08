import { defineConfig } from 'vite'
import { readFileSync, existsSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const __dirname = dirname(fileURLToPath(import.meta.url))

function getAppVersion() {
  const versionPath = resolve(__dirname, 'public', 'version.json')
  if (existsSync(versionPath)) {
    try {
      return JSON.parse(readFileSync(versionPath, 'utf-8')).version
    } catch { /* fall through */ }
  }
  return 'dev'
}

export default defineConfig({
  base: '/',
  define: {
    __APP_VERSION__: JSON.stringify(getAppVersion()),
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png'],
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        globIgnores: ['**/og-image.png'],
        navigateFallbackDenylist: [/^\/version\.json$/],
      }
    })
  ],
})
