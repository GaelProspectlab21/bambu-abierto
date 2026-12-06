// 6-dic-2026: lámina para que Gael elija el color de las portadas. Recorta la portada de cada sección a 390 px en tres
// versiones (la actual, teñida y sólida como Lectura) inyectando el CSS de cada opción, y arma una sola imagen.
// Uso: node scripts/lamina_portadas.mjs <carpeta>
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { webkit } = require('playwright')
const out = resolve(process.argv[2] || 'lamina')
await mkdir(out, { recursive: true })
const PORT = 5194
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: PORT, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await server.listen()
const browser = await webkit.launch()
const HOY = '2026-12-08'

// El color de cada sección (sale de los tokens; Noche usa el índigo de la paleta de músculos).
const SEC = `
.page[data-seccion="Hoy"] { --sec: var(--d-t1); --sec-lip: var(--d-t1-lip); }
.page[data-seccion="Entrenar"] { --sec: var(--d-t3); --sec-lip: var(--d-t3-lip); }
.page[data-seccion="Tareas"], .page[data-seccion="Enfoque"] { --sec: var(--d-t5); --sec-lip: var(--d-t5-lip); }
.page[data-seccion="Comida"] { --sec: var(--d-t7); --sec-lip: var(--d-t7-lip); }
.page[data-seccion="Finanzas"] { --sec: var(--d-t2); --sec-lip: var(--d-t2-lip); }
.page[data-seccion="Noche"] { --sec: var(--d-m4); --sec-lip: var(--d-m7); }
.page[data-seccion="Historial"], .page[data-seccion="Hábitos"] { --sec: var(--d-t8); --sec-lip: var(--d-t8-lip); }
.page[data-seccion="Amigos"] { --sec: var(--d-t9); --sec-lip: var(--d-t9-lip); }
.page[data-seccion="Ajustes"] { --sec: var(--d-t4); --sec-lip: var(--d-t4-lip); }`
const H = '.page[data-seccion] .d-hero.cabecera.campo'
const CSS = {
  actual: '',
  tinta: SEC + `
${H} { background: color-mix(in srgb, var(--sec) 16%, var(--d-page)); border-color: var(--sec-lip); box-shadow: 0 6px 0 var(--sec-lip); }
${H} .d-hero-text p { color: var(--sec); }
${H} .cab-datos { border-top-color: var(--sec-lip); }
${H} .cab-pista > i { background: var(--sec); }
${H} .cab-datos > .bien dd b { color: var(--sec); }`,
  solido: SEC + `
${H} { background: var(--sec); border-color: var(--sec); box-shadow: 0 6px 0 var(--sec-lip); color: var(--d-on-bright); }
${H} .d-hero-text p, ${H} .d-hero-text h1, ${H} .d-hero-text h1 small, ${H} .d-hero-text span { color: var(--d-on-bright); }
${H} .d-hero-text span, ${H} .d-hero-text h1 small { opacity: .8; }
${H} .cab-datos { border-top-color: var(--sec-lip); }
${H} .cab-datos dt, ${H} .cab-datos dd small { color: var(--d-on-bright); opacity: .78; }
${H} .cab-datos dd b, ${H} .cab-datos > .bien dd b { color: var(--d-on-bright); }
${H} .cab-pista { background: var(--sec-lip); }
${H} .cab-pista > i { background: var(--d-on-bright); }`,
}

const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort())
const page = await ctx.newPage()
await page.clock.setFixedTime(new Date(`${HOY}T16:30:00-06:00`))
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
    checkins: [{ id: ayer, day: ayer, capacity: 70 }, { id: hoy, day: hoy, capacity: 80 }],
    tasks: [{ id: 't1', text: 'Exposición de ciencias', status: 'pending', minutes: 25, updatedAt: Date.now(), dueDate: hoy }, { id: 't3', text: 'Matemáticas', status: 'done', minutes: 30, updatedAt: Date.now(), dueDate: hoy, doneAt: Date.now() }],
    reading: Array.from({ length: 20 }, (_, i) => ({ id: 'r' + i, day: shiftDay(ayer, -i), minutes: 15 + (i % 3) * 5, note: '' })),
    sets: Array.from({ length: 6 }, (_, i) => ({ id: 's' + i, day: shiftDay(hoy, -2 - (i % 2) * 2), exerciseId: i % 2 ? 'pushup' : 'squat', reps: 12, rir: 2, at: Date.now() - 86400000 * 2 })),
    meals: [{ id: 'm1', day: hoy, at: Date.now() - 3600000 * 3, slot: 'desayuno', items: [{ name: 'Huevo', qty: 2, unit: 'pieza', kcal: 140, protein: 12, group: 'proteina' }] }],
    habits: { [ayer]: ['bible', 'food'], [hoy]: ['bible', 'cama', 'agua'] },
  })
  d = F.guardarCuenta(d, { nombre: 'Efectivo', tipo: 'efectivo', saldo: 50000 })
  d = F.guardarMeta(d, { nombre: 'Tenis de fútbol', objetivo: 150000, llevas: 30000 })
  await saveAppData(d)
  localStorage.setItem('bambu.legacy-owner.v1', 'local')
  localStorage.setItem(`bambu.manana.abierta.${hoy}`, '1')
}, HOY)

const SECCIONES = [['hoy', 'Hoy'], ['entrenar', 'Entrenar'], ['tareas', 'Tareas'], ['lectura', 'Lectura'], ['comida', 'Comida'], ['finanzas', 'Finanzas'], ['noche', 'Noche'], ['jardin', 'Jardín'], ['ajustes', 'Ajustes']]
for (const [s] of SECCIONES) {
  await page.goto(`http://127.0.0.1:${PORT}/?ir=${s}`)
  await page.waitForSelector('.page .cabecera', { timeout: 30000 })
  await page.waitForTimeout(700)
  for (const x of await page.locator('.d-scrim .d-x, .d-scrim [aria-label="Cerrar"]').all()) await x.click().catch(() => undefined)
  for (const [op, css] of Object.entries(CSS)) {
    const tag = css ? await page.addStyleTag({ content: css }) : null
    await page.waitForTimeout(120)
    const cab = page.locator('.page .cabecera').first()
    const b = await cab.boundingBox()
    await page.screenshot({ path: join(out, `${op}-${s}.png`), clip: { x: Math.max(0, b.x - 8), y: Math.max(0, b.y - 8), width: Math.min(390, b.width + 16), height: b.height + 16 } })
    if (tag) await tag.evaluate(el => el.remove())
  }
}
await ctx.close()

// La lámina: una fila por sección y una columna por opción.
const COL = [['actual', 'Hoy en producción'], ['tinta', 'B · Teñida'], ['solido', 'A · Sólida (como Lectura)']]
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#0e1411;color:#eef4f0;font:800 15px system-ui;padding:20px}
.g{display:grid;grid-template-columns:90px repeat(3,390px);gap:14px 18px;align-items:center}h2{margin:0;font-size:17px}img{width:390px;display:block}.s{color:#a9b9b0}</style>
<div class="g"><div></div>${COL.map(([, t]) => `<h2>${t}</h2>`).join('')}
${SECCIONES.map(([s, n]) => `<div class="s">${n}</div>${COL.map(([op]) => `<img src="${pathToFileURL(join(out, `${op}-${s}.png`))}">`).join('')}`).join('\n')}</div>`
await writeFile(join(out, 'lamina.html'), html)
const p2 = await (await browser.newContext({ viewport: { width: 1340, height: 900 }, deviceScaleFactor: 1 })).newPage()
await p2.goto(pathToFileURL(join(out, 'lamina.html')).href)
await p2.waitForTimeout(500)
await p2.screenshot({ path: join(out, 'lamina.png'), fullPage: true })
await browser.close(); await server.close()
console.log('Lámina lista:', join(out, 'lamina.png'))
