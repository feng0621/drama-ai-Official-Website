import { fileURLToPath, URL } from 'node:url'
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'

function syncAppIcon(): Plugin {
  const source = fileURLToPath(
    new URL(
      '../App/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png',
      import.meta.url,
    ),
  )
  const target = fileURLToPath(new URL('./public/app-icon.png', import.meta.url))

  return {
    name: 'sync-app-icon',
    config() {
      if (!existsSync(source)) {
        throw new Error(`App icon not found: ${source}`)
      }
      mkdirSync(dirname(target), { recursive: true })
      copyFileSync(source, target)
    },
  }
}

export default defineConfig({
  plugins: [syncAppIcon(), vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: true,
    port: 5173,
  },
})
