import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'path'
import { build as esbuild } from 'esbuild'

function buildExtensionScripts(): Plugin {
  return {
    name: 'build-extension-scripts',
    async writeBundle() {
      await Promise.all([
        esbuild({
          entryPoints: ['src/content/content.ts'],
          bundle: true,
          outfile: 'dist/content.js',
          format: 'iife',
          target: 'chrome120',
        }),
        esbuild({
          entryPoints: ['src/background/background.ts'],
          bundle: true,
          outfile: 'dist/background.js',
          format: 'iife',
          target: 'chrome120',
        }),
      ])
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), buildExtensionScripts()],
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'chrome120',
    rollupOptions: {
      input: {
        panel: resolve(__dirname, 'panel.html'),
        popup: resolve(__dirname, 'popup.html'),
        devtools: resolve(__dirname, 'devtools.html'),
      },
    },
  },
})
