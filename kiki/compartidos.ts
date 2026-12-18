import { copyFileSync, createReadStream, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'

/**
 * La Biblia, las fotos de ejercicios y el modelo de la cámara son los mismos en las dos versiones. En el repo están una
 * sola vez, en `public/`; al construir se copian a `dist/kiki/` los que dice `compartidos.json`.
 */
const aqui = dirname(fileURLToPath(import.meta.url))
export const LISTA = JSON.parse(readFileSync(resolve(aqui, 'compartidos.json'), 'utf8')) as string[]
const DE = resolve(aqui, '../public')
const TIPOS: Record<string, string> = { json: 'application/json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', js: 'text/javascript', mp4: 'video/mp4', wasm: 'application/wasm' }

export function faltan(): string[] { return LISTA.filter(f => !existsSync(resolve(DE, f))) }

export function compartidos(): Plugin {
  let salida = ''
  return {
    name: 'compartidos',
    configResolved(c) { salida = resolve(c.root, c.build.outDir) },
    buildStart() {
      const no = faltan()
      if (no.length) this.error(`La versión de Ricardo usa ${no.length} archivo(s) que ya no están en public/: ${no.slice(0, 5).join(', ')}. Pásalos a kiki/public/ y quítalos de kiki/compartidos.json.`)
    },
    closeBundle() {
      for (const f of LISTA) { const a = resolve(salida, f); mkdirSync(dirname(a), { recursive: true }); copyFileSync(resolve(DE, f), a) }
    },
    configureServer(server) {
      const hay = new Set(LISTA)
      server.middlewares.use((req, res, next) => {
        const f = decodeURIComponent((req.url ?? '').split('?')[0]).replace(/^\/kiki\//, '')
        if (!hay.has(f)) return next()
        res.setHeader('Content-Type', TIPOS[f.split('.').pop() ?? ''] ?? 'application/octet-stream')
        res.setHeader('Content-Length', statSync(resolve(DE, f)).size)
        createReadStream(resolve(DE, f)).pipe(res)
      })
    },
  }
}
