// Densidad visual: qué tan cargada está cada sección. Mide alto de la página (en pantallas de iPhone), tarjetas,
// botones y bloques de texto, y captura cada una completa a 390 px en WebKit con datos realistas.
// Uso: node scripts/densidad.mjs <carpeta_salida> [secciones separadas por coma]
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'

const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { webkit } = require('playwright')
const out = process.argv[2] || 'densidad'
const RUTAS = (process.argv[3] || 'hoy,entrenar,comida,lectura,tareas,finanzas,noche,jardin,ajustes').split(',')
await mkdir(out, { recursive: true })
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: 5183, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await server.listen()
const browser = await webkit.launch()
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })
const page = await ctx.newPage()
await page.clock.setFixedTime(new Date('2026-11-27T10:30:00-06:00'))
await page.goto('http://127.0.0.1:5183/')
await page.evaluate(async () => {
  const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
  const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
  const F = await import('/src/lib/finanzas.ts')
  setStorageScope('local')
  let d = normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael', north: 'Alguien constante', onboardingComplete: true },
    settings: { ...EMPTY_DATA.settings, age: 13, footballDays: [1, 3, 5], habilidades: { pino: 2 } },
    checkins: [{ id: '2026-11-27', day: '2026-11-27', capacity: 70 }],
    tasks: [{ id: 't1', text: 'Exposición de ciencias', status: 'pending', minutes: 25, updatedAt: Date.now() }, { id: 't2', text: 'Tarea de matemáticas', status: 'pending', minutes: 15, day: '2026-11-27', updatedAt: Date.now() }],
    reading: ['2026-11-21', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26'].map((day, i) => ({ id: 'r' + i, day, minutes: 20, note: '' })),
    meals: [{ id: 'm1', day: '2026-11-27', at: Date.parse('2026-11-27T08:00:00'), slot: 'desayuno', items: [{ name: 'Huevo', qty: 2, unit: 'pieza', kcal: 144, protein: 12.6, group: 'proteina', foodId: 'huevo' }] }] })
  d = F.guardarMov(d, { tipo: 'gasto', monto: 1200, cuenta: '', categoria: 'Transporte', nota: 'Camión', day: '2026-11-27' })
  await saveAppData(d)
  localStorage.setItem('bambu.legacy-owner.v1', 'local')
})
const filas = []
for (const ruta of RUTAS) {
  await page.goto(`http://127.0.0.1:5183/?ir=${ruta}`)
  await page.waitForTimeout(1500)
  for (const x of await page.locator('.d-scrim .d-x').all()) await x.click().catch(() => undefined)
  await page.waitForTimeout(300)
  const m = await page.evaluate(() => {
    const vis = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden' }
    const pagina = document.querySelector('.page') || document.body
    const q = sel => [...pagina.querySelectorAll(sel)].filter(vis)
    const tarjetas = q('.d-card, .card, .d-hero, details.d-card')
    return {
      pantallas: +(document.documentElement.scrollHeight / innerHeight).toFixed(1),
      tarjetas: tarjetas.length,
      botones: q('button, a[href], select, input').length,
      textos: q('p, li, small').filter(e => e.innerText.trim().length > 25).length,
      titulos: tarjetas.map(t => (t.querySelector('h1,h2,h3,summary,.eyebrow')?.innerText || '').trim().split('\n')[0].slice(0, 28)).filter(Boolean),
    }
  })
  filas.push({ ruta, ...m })
  await page.screenshot({ path: join(out, `${ruta}.png`), fullPage: true })
}
await browser.close(); await server.close()
for (const f of filas.sort((a, b) => b.pantallas - a.pantallas)) console.log(`${f.ruta.padEnd(9)} ${String(f.pantallas).padStart(4)} pantallas · ${String(f.tarjetas).padStart(2)} tarjetas · ${String(f.botones).padStart(3)} botones · ${String(f.textos).padStart(3)} textos | ${f.titulos.join(' / ')}`)
