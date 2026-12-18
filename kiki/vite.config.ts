import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { CSP } from '../vite.config'
import { compartidos } from './compartidos'

// La versión de Ricardo: misma cuenta, misma base y misma política que la app, en /kiki/. Se construye después de la app
// porque su carpeta de salida queda dentro de dist/.
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: '/kiki/',
  envDir: fileURLToPath(new URL('..', import.meta.url)),
  build: { outDir: '../dist/kiki', emptyOutDir: true },
  server: { port: 5174, fs: { allow: ['..'] } },
  preview: { port: 4174 },
  plugins: [react(), compartidos(), { name: 'csp', apply: 'build', transformIndexHtml: html => html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${CSP}">`) }],
})
