// Recorrido de lo nuevo de la v14 (versión definitiva): Finanzas, hoja Más, Ajustes de la barra, Entrenar con
// el entrenador y Habilidades, Lectura con sus motivos y la tira de fechas de Tareas. Captura a 390 y 320 px
// en WebKit (como el iPhone) y falla si algo se sale de la pantalla o hay errores de consola.
// Uso: node scripts/recorrido_v14.mjs <carpeta_salida>
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'

const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { webkit } = require('playwright')
const out = process.argv[2] || 'recorrido-v14'
await mkdir(out, { recursive: true })
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: 5182, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await server.listen()
const browser = await webkit.launch()
const fallas = []

async function siembra(page) {
  await page.evaluate(async () => {
    const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
    const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
    const F = await import('/src/lib/finanzas.ts')
    setStorageScope('local')
    let d = normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael', onboardingComplete: true },
      settings: { ...EMPTY_DATA.settings, age: 13, footballDays: [1, 3, 5], habilidades: { pino: 2, lagartija: 4 } },
      checkins: [{ id: '2026-11-27', day: '2026-11-27', capacity: 70 }],
      tasks: [{ id: 't1', text: 'Exposición de ciencias', status: 'pending', minutes: 25, updatedAt: Date.now() }],
      reading: ['2026-11-20', '2026-11-21', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26'].map((day, i) => ({ id: 'r' + i, day, minutes: 20, note: '' })) })
    d = F.guardarCuenta(d, { nombre: 'Efectivo', tipo: 'efectivo', saldo: 50000 })
    const c = d.cuentas[0].id
    for (const [day, monto, categoria, nota, tipo] of [['2026-11-27', 1200, 'Transporte', 'Camión', 'gasto'], ['2026-11-26', 1200, 'Transporte', 'Camión', 'gasto'], ['2026-11-26', 6500, 'Salidas', 'Tacos con Ricardo', 'gasto'], ['2026-11-24', 20000, 'Domingo', 'Mi domingo', 'ingreso'], ['2026-11-20', 34900, 'Compras', 'Balón', 'gasto']])
      d = F.guardarMov(d, { tipo, monto, cuenta: c, categoria, nota, day })
    d = F.guardarDeuda(d, { tipo: 'meDeben', quien: 'Ricardo', monto: 5000 })
    d = F.guardarMeta(d, { nombre: 'Tenis de fútbol', objetivo: 150000, llevas: 30000 })
    d = F.guardarFijo(d, { nombre: 'Netflix', monto: 9900, cuenta: c, categoria: 'Suscripciones', dia: 25 })
    await saveAppData(d)
    localStorage.setItem('bambu.legacy-owner.v1', 'local')
  })
}

async function mide(page, nombre) {
  const r = await page.evaluate(() => {
    const vw = innerWidth, malos = []
    for (const el of document.querySelectorAll('body *')) {
      const b = el.getBoundingClientRect(), s = getComputedStyle(el)
      if (!b.width || s.visibility === 'hidden' || s.display === 'none') continue
      // Lo invisible no cuenta: el switch de haptic.ts vive a propósito en -100 px con opacidad 0.
      let recortado = s.opacity === '0'
      for (let p = el.parentElement; p && p !== document.body && !recortado; p = p.parentElement) { const ps = getComputedStyle(p); if (ps.overflowX !== 'visible' || ps.opacity === '0') recortado = true }
      if (!recortado && (b.right > vw + 1 || b.left < -1)) malos.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} ${Math.round(b.left)}..${Math.round(b.right)}`)
    }
    return malos.slice(0, 5)
  })
  if (r.length) fallas.push(`${nombre}: se sale ${r.join(', ')}`)
}

for (const ancho of [390, 320]) {
  const ctx = await browser.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2 })
  const page = await ctx.newPage()
  page.on('pageerror', e => fallas.push(`${ancho} error: ${e.message}`))
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) fallas.push(`${ancho} consola: ${m.text().slice(0, 160)}`) })
  await page.clock.setFixedTime(new Date('2026-11-27T10:30:00-06:00'))
  await page.goto('http://127.0.0.1:5182/')
  await siembra(page)
  const foto = async (n, completo = true) => { await page.waitForTimeout(700); await mide(page, `${n} ${ancho}`); await page.screenshot({ path: join(out, `${n}-${ancho}.png`), fullPage: completo }) }
  const ir = async s => { await page.goto(`http://127.0.0.1:5182/?ir=${s}`); await page.waitForSelector('.d-page', { timeout: 15000 }) }
  await ir('finanzas'); await foto('finanzas')
  await page.getByRole('button', { name: 'Anotar gasto' }).click(); await page.getByRole('button', { name: '4', exact: true }).click(); await page.getByRole('button', { name: '5', exact: true }).click(); await foto('anotar', false)
  await page.keyboard.press('Escape'); await page.goto('http://127.0.0.1:5182/?ir=finanzas'); await page.waitForSelector('.fin-tienes')
  if (!/Tienes\s*\$262/.test(await page.locator('.fin-tienes h1').innerText())) fallas.push(`${ancho}: la cabecera no dice Tienes $262`)
  await page.getByRole('button', { name: 'Aparté' }).click(); await page.getByLabel('Cuánto apartaste').fill('100'); await page.getByRole('button', { name: 'Guardar' }).click()
  await page.waitForTimeout(500)
  if (!/26%/.test(await page.locator('.fin-meta-head').first().innerText())) fallas.push(`${ancho}: apartar $100 no subió la meta a 26%`)
  await foto('finanzas-meta')
  await ir('hoy'); await page.waitForTimeout(800); for (const x of await page.locator('.d-scrim .d-x').all()) await x.click().catch(() => undefined); await page.getByRole('button', { name: 'Más secciones' }).click(); await foto('mas', false)
  await ir('ajustes'); await page.locator('#tu-barra').scrollIntoViewIfNeeded(); await foto('ajustes-barra', false)
  await ir('entrenar'); await foto('entrenar')
  const hab = page.getByRole('button', { name: /Handstand/ }).first()
  if (await hab.count()) { await hab.click(); await foto('habilidad', false) }
  await ir('lectura'); await foto('lectura', false)
  await ctx.close()
}
await browser.close(); await server.close()
console.log(fallas.length ? fallas.join('\n') : 'Sin desbordes ni errores.')
process.exit(fallas.length ? 1 : 0)
