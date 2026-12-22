// 22-dic-2026: mide el cambio de sección cuadro por cuadro (el difuminado de arriba "se quedaba cargando").
// Siembra datos con el servidor de desarrollo, luego sirve el build real (dist/, con service worker) en el MISMO
// origen para que la carga de cada sección sea la de producción. Cada cuadro (rAF) registra la altura de .page,
// si sale "Cargando", la opacidad del contenido y el fondo de .page y .main. También saca capturas en ráfaga.
// También prueba (22-dic): la barra marca la pestaña al tocar y cada pestaña recuerda su scroll.
// Uso: pnpm build && node scripts/transicion_seccion.mjs <carpeta> [ancho]
import { createServer, preview } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { webkit } = require('playwright')
const out = resolve(process.argv[2] || 'transicion')
const W = Number(process.argv[3] || 390)
await mkdir(out, { recursive: true })
const PORT = 5196
const root = fileURLToPath(new URL('..', import.meta.url))
const HOY = '2026-12-08'
const browser = await webkit.launch()
const ctx = await browser.newContext({ viewport: { width: W, height: Number(process.env.H || 844) }, deviceScaleFactor: 1 })
await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort())
const page = await ctx.newPage()
await page.clock.setFixedTime(new Date(`${HOY}T16:30:00-06:00`))

// 1. Siembra con el servidor de desarrollo (mismo puerto = mismo IndexedDB después).
const dev = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: PORT, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await dev.listen()
await page.goto(`http://127.0.0.1:${PORT}/`)
await page.evaluate(async hoy => {
  const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
  const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
  const { shiftDay } = await import('/src/lib/jardin.ts')
  const F = await import('/src/lib/finanzas.ts')
  setStorageScope('local')
  const ayer = shiftDay(hoy, -1)
  let d = normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael', north: 'Servir con lo que hago', onboardingComplete: true },
    settings: { ...EMPTY_DATA.settings, age: 13, footballDays: [1, 3, 5], legal: { version: '2026-11-26', fecha: '2026-11-30T12:00:00Z', salud: true } },
    checkins: [{ id: hoy, day: hoy, capacity: 80 }],
    reading: Array.from({ length: 20 }, (_, i) => ({ id: 'r' + i, day: shiftDay(ayer, -i), minutes: 20, note: '' })),
    habits: { [hoy]: ['bible', 'cama'] },
  })
  d = F.guardarCuenta(d, { nombre: 'Efectivo', tipo: 'efectivo', saldo: 50000 })
  await saveAppData(d)
  localStorage.setItem('bambu.legacy-owner.v1', 'local')
  localStorage.setItem(`bambu.manana.abierta.${hoy}`, '1')
}, HOY)
await page.goto('about:blank')
await dev.close()

// 2. Build real en el mismo origen. Primera visita instala el service worker; la segunda ya es "app abierta".
const srv = await preview({ root, preview: { port: PORT, strictPort: true, host: '127.0.0.1' } })
// La conexión viva al servidor de desarrollo ya cerrado puede tronar el primer intento.
for (let i = 0; ; i++) { try { await page.goto(`http://127.0.0.1:${PORT}/?ir=hoy`); break } catch (e) { if (i > 3) throw e; await page.waitForTimeout(500) } }
await page.waitForSelector('.page[data-seccion="Hoy"]', { timeout: 30000 })
await page.waitForTimeout(2500)
await page.reload()
await page.waitForSelector('.page[data-seccion="Hoy"] .section-in > :not(.d-hint)', { timeout: 30000 })
await page.waitForTimeout(Number(process.env.WAIT ?? 3000))
for (const x of await page.locator('.d-scrim .d-x, .d-scrim [aria-label="Cerrar"]').all()) await x.click().catch(() => undefined)

await page.evaluate(() => {
  window.__cuadros = []
  const t0 = { v: 0 }
  // El reloj arranca en el click real (Playwright tarda ~100 ms en darlo): así no cuenta cuadros de antes del toque.
  window.__marca = () => { t0.v = 0; window.__cuadros = []; document.addEventListener('click', () => { t0.v = performance.now() }, { capture: true, once: true }) }
  const paso = () => {
    const p = document.querySelector('.page'); const m = document.querySelector('.main'); const s = document.querySelector('.section-in')
    if (p && t0.v) window.__cuadros.push({
      ms: Math.round(performance.now() - t0.v), sec: p.dataset.seccion, alto: p.offsetHeight,
      cargando: !!document.querySelector('.section-in > .d-hint'), op: s ? Number(getComputedStyle(s).opacity).toFixed(2) : null,
      fondoPage: getComputedStyle(p).backgroundImage.slice(0, 70), fondoMain: getComputedStyle(m).backgroundImage.slice(0, 70),
      marca: document.querySelector('.bottom-nav button.on')?.getAttribute('aria-label') ?? null,
    })
    requestAnimationFrame(paso)
  }
  requestAnimationFrame(paso)
})

const RUTA = (process.env.RUTA || 'Entrenar,Lectura,Hoy,Tareas').split(',')
const informe = {}
for (const nombre of RUTA) {
  const boton = page.locator(`.bottom-nav button[aria-label="${nombre}"]`)
  await page.evaluate(() => window.__marca())
  await boton.click()
  for (let i = 0; i < Number(process.env.SHOTS ?? 8); i++) await page.screenshot({ path: join(out, `${nombre}-${i}.png`) })
  await page.waitForTimeout(900)
  const c = await page.evaluate(() => window.__cuadros)
  // Resume: solo los cuadros donde algo cambia.
  const r = []; let prev = ''
  for (const f of c) { const k = `${f.sec}|${f.alto}|${f.cargando}|${f.op}|${f.fondoPage}|${f.fondoMain}|${f.marca}`; if (k !== prev) r.push(f); prev = k }
  informe[nombre] = r
  // La pestaña se marca desde el primer cuadro después del toque, aunque la sección siga cargando.
  const tarde = c.find(f => f.marca !== nombre)
  if (tarde) informe[nombre].push({ ...tarde, pestanaTarde: true })
  console.log('\n==', nombre, `(${c.length} cuadros)`); for (const f of r) console.log(JSON.stringify(f))
}
// Cada pestaña recuerda dónde ibas; tocar la pestaña en la que estás sube hasta arriba.
const tab = n => page.locator(`.bottom-nav button[aria-label="${n}"]`).click()
await tab('Entrenar'); await page.waitForTimeout(900)
await page.evaluate(() => window.scrollTo({ top: 900 })); await page.waitForTimeout(200)
await tab('Lectura'); await page.waitForTimeout(900)
const enLectura = await page.evaluate(() => scrollY)
await tab('Entrenar'); await page.waitForTimeout(900)
const deVuelta = await page.evaluate(() => scrollY)
await tab('Entrenar'); await page.waitForTimeout(1500)
const arriba = await page.evaluate(() => scrollY)
const memoria = { enLectura, deVuelta, arriba }
console.log('\n== memoria de scroll', JSON.stringify(memoria))
await writeFile(join(out, 'cuadros.json'), JSON.stringify(informe, null, 1))
await browser.close(); await srv.close()
console.log('Listo en', out)
// La prueba: ningún cuadro enseña "Cargando" ni la luz pintada en .page (se cortaba con la página corta).
const malos = Object.entries(informe).flatMap(([n, r]) => r.filter(f => f.cargando || f.fondoPage !== 'none' || f.pestanaTarde).map(f => `${n} a ${f.ms} ms: ${f.pestanaTarde ? `la barra marcaba ${f.marca}` : f.cargando ? 'Cargando' : 'luz en .page'} (alto ${f.alto})`))
if (memoria.enLectura !== 0) malos.push(`Lectura abrió en ${memoria.enLectura}, no arriba`)
if (Math.abs(memoria.deVuelta - 900) > 2) malos.push(`Entrenar volvió en ${memoria.deVuelta}, no en 900`)
if (memoria.arriba !== 0) malos.push(`tocar la pestaña activa dejó el scroll en ${memoria.arriba}`)
if (malos.length) { console.log('FALLA\n' + malos.join('\n')); process.exit(1) }
console.log('PASA: sin "Cargando", la luz no se corta, la barra marca al instante y cada pestaña recuerda su lugar')
