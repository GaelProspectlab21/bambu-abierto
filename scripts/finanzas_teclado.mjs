// 22-dic-2026: prueba de pantalla del teclado de Finanzas: teclas de la compu, suma, borrar, pegar y Enter guarda.
// Uso: FIN=1 node scripts/finanzas_teclado.mjs <carpeta> [ancho]   (truena si algo no cuadra)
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
    settings: { ...EMPTY_DATA.settings, age: 13, footballDays: [1, 3, 5], legal: { version: '2026-11-26', fecha: '2026-11-30T12:00:00Z', salud: true } },
    checkins: [{ id: ayer, day: ayer, capacity: 70 }, { id: hoy, day: hoy, capacity: 80 }],
    tasks: [{ id: 't1', text: 'Exposición de ciencias', status: 'pending', minutes: 25, updatedAt: Date.now(), dueDate: hoy }, { id: 't3', text: 'Matemáticas', status: 'done', minutes: 30, updatedAt: Date.now(), dueDate: hoy, doneAt: Date.now() }],
    reading: Array.from({ length: 20 }, (_, i) => ({ id: 'r' + i, day: shiftDay(ayer, -i), minutes: 15 + (i % 3) * 5, note: '' })),
    sets: Array.from({ length: 6 }, (_, i) => ({ id: 's' + i, day: shiftDay(hoy, -2 - (i % 2) * 2), exerciseId: i % 2 ? 'pushup' : 'squat', reps: 12, rir: 2, at: Date.now() - 86400000 * 2 })),
    meals: [{ id: 'm1', day: hoy, at: Date.now() - 3600000 * 3, slot: 'desayuno', items: [{ name: 'Huevo', qty: 2, unit: 'pieza', kcal: 140, protein: 12, group: 'proteina' }] }],
    habits: { [ayer]: ['bible', 'food'], [hoy]: ['bible', 'cama', 'agua'] },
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


const errores = []
page.on('pageerror', e => errores.push(String(e)))
await page.goto(`http://127.0.0.1:${PORT}/?ir=finanzas`)
await page.waitForSelector('.fin', { timeout: 30000 })
await page.waitForTimeout(800)
await page.getByRole('button', { name: 'Anotar gasto' }).click()
await page.waitForTimeout(400)
await page.keyboard.type('120+45')
await page.waitForTimeout(150)
const r = { pantalla: await page.locator('.fin-pantalla').innerText(), cuenta: await page.locator('.fin-operacion').textContent(),
  columnas: await page.locator('.fin-teclado').evaluate(e => getComputedStyle(e).gridTemplateColumns.split(' ').length) }
await page.screenshot({ path: join(out, 'anotar.png') })
for (let i = 0; i < 3; i++) await page.keyboard.press('Backspace')
r.trasBorrar = await page.locator('.fin-pantalla').innerText()
await page.evaluate(() => { const dt = new DataTransfer(); dt.setData('text/plain', 'Cargo: $1,234.56 MXN'); window.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt })) })
await page.waitForTimeout(150)
r.pegado = await page.locator('.fin-pantalla').innerText()
await page.keyboard.press('Enter')
await page.waitForTimeout(600)
r.cerro = await page.locator('.fin-teclado').count() === 0
r.guardado = /1,234\.56/.test(await page.locator('.fin-movs').innerText())
console.log(JSON.stringify(r))
const bien = r.pantalla === '$165' && /120 \+ 45/.test(r.cuenta ?? '') && r.columnas === 4 && r.trasBorrar === '$120' && r.pegado === '$1,234.56' && r.cerro && r.guardado && !errores.length
console.log(bien ? 'PASA teclado de Finanzas' : 'FALLA teclado de Finanzas', errores.slice(0, 3).join('\n'))
await browser.close(); await server.close()
process.exit(bien ? 0 : 1)
