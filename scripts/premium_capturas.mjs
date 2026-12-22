// 16-dic-2026: capturas de cada sección (pantalla y página completa) para comparar antes y después del rediseño premium.
// Uso: node scripts/premium_capturas.mjs <carpeta> [ancho]
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { webkit } = require('playwright')
const out = resolve(process.argv[2] || 'capturas')
const W = Number(process.argv[3] || 390)
await mkdir(out, { recursive: true })
const PORT = 5195
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: PORT, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await server.listen()
const browser = await webkit.launch()
const HOY = '2026-12-08'
const ctx = await browser.newContext({ viewport: { width: W, height: Number(process.env.H || 844) }, deviceScaleFactor: Number(process.env.DPR || 2), reducedMotion: 'reduce' })
await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort())
const page = await ctx.newPage()
// GYM=1 (22-dic): Entrenar en modo gimnasio.
if (process.env.GYM) await page.addInitScript(() => { globalThis.__GYM = true })
await page.clock.setFixedTime(new Date(`${HOY}T16:30:00-06:00`))
await page.goto(`http://127.0.0.1:${PORT}/`)
await page.evaluate(async ([hoy, fin]) => {
  const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
  const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
  const { shiftDay } = await import('/src/lib/jardin.ts')
  const F = await import('/src/lib/finanzas.ts')
  setStorageScope('local')
  const ayer = shiftDay(hoy, -1)
  let d = normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael', north: 'Servir con lo que hago', onboardingComplete: true },
    settings: { ...EMPTY_DATA.settings, age: 13, footballDays: [1, 3, 5], ...(globalThis.__GYM ? { equipment: ['nada', 'pared', 'gym'] } : {}), legal: { version: '2026-11-26', fecha: '2026-11-30T12:00:00Z', salud: true } },
    checkins: [{ id: ayer, day: ayer, capacity: 70 }, { id: hoy, day: hoy, capacity: 80 }],
    tasks: [{ id: 't1', text: 'Exposición de ciencias', status: 'pending', minutes: 25, updatedAt: Date.now(), dueDate: hoy }, { id: 't3', text: 'Matemáticas', status: 'done', minutes: 30, updatedAt: Date.now(), dueDate: hoy, doneAt: Date.now() }],
    reading: Array.from({ length: 20 }, (_, i) => ({ id: 'r' + i, day: shiftDay(ayer, -i), minutes: 15 + (i % 3) * 5, note: '' })),
    sets: Array.from({ length: 6 }, (_, i) => ({ id: 's' + i, day: shiftDay(hoy, -2 - (i % 2) * 2), exerciseId: i % 2 ? 'pushup' : 'squat', reps: 12, rir: 2, at: Date.now() - 86400000 * 2 })),
    meals: [{ id: 'm1', day: hoy, at: Date.now() - 3600000 * 3, slot: 'desayuno', items: [{ name: 'Huevo', qty: 2, unit: 'pieza', kcal: 140, protein: 12, group: 'proteina' }] }],
    habits: { [ayer]: ['bible', 'food'], [hoy]: ['bible', 'cama', 'agua'] },
    // 22-dic: Gracias y Notas con datos para verlas llenas.
    gracias: [{ id: shiftDay(hoy, -7), day: shiftDay(hoy, -7), items: ['Que mi abuela salió bien de la operación', 'El partido del sábado'], at: 1 }, { id: ayer, day: ayer, items: ['Mi familia', 'Que terminé la exposición a tiempo', 'Un día sin dolor de rodilla'], at: 2 }, { id: hoy, day: hoy, items: ['La misa de hoy en la mañana'], at: 3 }],
    notas: [{ id: 'n1', titulo: 'Ideas para Bambú', texto: 'Una esfera que crece con tu rango.\nQue Finanzas acepte pegar cantidades.\nSección de gracias.', at: 1, editada: Date.now() - 3600000, fijada: true }, { id: 'n2', texto: 'Examen de álgebra el jueves\nRepasar factorización y productos notables, capítulo 4 completo con los ejercicios impares', at: 1, editada: Date.now() - 86400000 * 2 }, { id: 'n3', titulo: 'Libros que quiero leer', texto: 'Hábitos atómicos\nEl hombre en busca de sentido', at: 1, editada: Date.now() - 86400000 * 5 }],
  })
  d = F.guardarCuenta(d, { nombre: 'Efectivo', tipo: 'efectivo', saldo: 50000 })
  d = F.guardarMeta(d, { nombre: 'Tenis de fútbol', objetivo: 150000, llevas: 30000 })
  // FIN=1 (22-dic): Finanzas como la de Gael, cifra de 5 cifras con centavos y categorías de nombre largo.
  if (fin) {
    d = F.guardarCuenta(d, { nombre: 'Banco', tipo: 'debito', saldo: 1500000 })
    d = F.guardarCuenta(d, { nombre: 'Ahorro', tipo: 'ahorro', saldo: 331804 })
    d = F.guardarMov(d, { tipo: 'ingreso', monto: 898985, cuenta: '', categoria: 'Clientes', day: hoy })
    for (const [categoria, monto] of [['Porkbun', 141268], ['Suscripciones', 140999], ['Zapmail', 109267], ['Negocio', 41850], ['Otros', 37000], ['Compras', 22399], ['Google', 17539], ['Regalos', 14000], ['Inversión en uno mismo', 9900]])
      d = F.guardarMov(d, { tipo: 'gasto', monto, cuenta: '', categoria, day: hoy })
  }
  await saveAppData(d)
  localStorage.setItem('bambu.legacy-owner.v1', 'local')
  localStorage.setItem(`bambu.manana.abierta.${hoy}`, '1')
}, [HOY, !!process.env.FIN])

const SECCIONES = (process.env.SECS || 'hoy,entrenar,tareas,lectura,comida,finanzas,gracias,notas,noche,jardin,ajustes,amigos').split(',')
const errores = []
page.on('pageerror', e => errores.push(String(e)))
for (const s of SECCIONES) {
  await page.goto(`http://127.0.0.1:${PORT}/?ir=${s}`)
  await page.waitForSelector('.page', { timeout: 30000 })
  await page.waitForTimeout(900)
  for (const x of await page.locator('.d-scrim .d-x, .d-scrim [aria-label="Cerrar"]').all()) await x.click().catch(() => undefined)
  await page.waitForTimeout(200)
  if (process.env.CSS) { await page.addStyleTag({ content: await readFile(process.env.CSS, 'utf8') }); await page.waitForTimeout(150) }
  // SONDA_ANTES=1: la sonda corre antes de la captura (sirve para poner datos a mano, como el nivel 18 de Gael).
  if (process.env.SONDA && process.env.SONDA_ANTES) { console.log(s, 'antes', JSON.stringify(await page.evaluate(await readFile(process.env.SONDA, 'utf8')))); await page.waitForTimeout(100) }
  await page.screenshot({ path: join(out, `${s}.png`) })
  await page.screenshot({ path: join(out, `${s}-full.png`), fullPage: true })
  // MAS=1: también abre la hoja "Más" de la barra (22-dic, para ver el menú).
  if (process.env.MAS) { await page.getByRole('button', { name: 'Más secciones' }).click(); await page.waitForTimeout(500); await page.screenshot({ path: join(out, `${s}-mas.png`) }); await page.keyboard.press('Escape') }
  if (process.env.SONDA) console.log(s, JSON.stringify(await page.evaluate(await readFile(process.env.SONDA, 'utf8'))))
  const ancho = await page.evaluate(() => document.documentElement.scrollWidth)
  if (ancho > W) console.log('DESBORDE', s, ancho)
}
console.log('errores', errores.length, errores.slice(0, 5).join('\n'))
await browser.close(); await server.close()
console.log('Capturas en', out)
