// Carga pesada (auditoría 28-nov): siembra UN AÑO de datos y mide cuánto bloquea cada sección el hilo principal.
// Uso: node scripts/carga_pesada.mjs (DIAS=7 da la línea base). Modo desarrollo y CPU x4. Sale 1 si una sección
// pasa de 3000 ms de tareas largas al abrir (28-nov: con un año, antes 3800 a 8000 ms; tras el caché 1000 a 2200).
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'

const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { chromium } = require('playwright')
const RUTAS = (process.env.RUTAS || 'hoy,entrenar,lectura,tareas,comida,noche,jardin,ajustes').split(',')
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: 5182, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await server.listen()
const browser = await chromium.launch({ channel: 'msedge', headless: true })
let malo = false
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort())
  await ctx.addInitScript(() => {
    window.__largas = 0
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__largas += e.duration }).observe({ type: 'longtask', buffered: true })
  })
  const page = await ctx.newPage()
  page.on('pageerror', e => console.log('ERROR', e.message))
  await page.clock.setFixedTime(new Date('2026-11-27T10:30:00-06:00'))
  await page.goto('http://127.0.0.1:5182')
  const tam = await page.evaluate(async (DIAS) => {
    const { normalizeData, EMPTY_DATA, dateKey } = await import('/src/lib/model.ts')
    const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
    setStorageScope('local')
    const ex = ['pushup', 'squat', 'pullup-negative', 'pike', 'hollow', 'nordic', 'copenhagen']
    const d = { reading: [], sets: [], meals: [], tasks: [], checkins: [], focus: [], habits: {} }
    for (let i = 0; i < DIAS; i++) {
      const at = Date.parse('2026-11-27T12:00:00') - i * 864e5, day = dateKey(new Date(at))
      d.reading.push({ id: 'r' + i, day, minutes: 10 + (i % 30), note: '' })
      d.checkins.push({ id: day, day, capacity: 50 + (i % 50), given: 40 + (i % 60) })
      d.habits[day] = ['leer', 'orden'].slice(0, 1 + (i % 2))
      for (let k = 0; k < 6; k++) d.sets.push({ id: `s${i}-${k}`, day, at: at + k * 6e4, exercise: ex[(i + k) % ex.length], reps: 5 + k, rir: 1 })
      for (const [j, slot] of ['desayuno', 'comida', 'cena'].entries()) d.meals.push({ id: `m${i}-${j}`, day, at: at + j * 3e6, slot, items: [{ name: 'Huevo', qty: 2, unit: 'pieza', kcal: 144, protein: 12.6, group: 'proteina', foodId: 'huevo' }, { name: 'Tortilla de maíz', qty: 3, unit: 'pieza', kcal: 195, protein: 5.1, group: 'cereal', foodId: 'tortilla' }] })
      if (i % 2 === 0) d.tasks.push({ id: 't' + i, text: 'Tarea ' + i, status: 'done', completedOn: day, dueDate: day, minutes: 20, updatedAt: at })
      if (i % 3 === 0) d.focus.push({ id: 'f' + i, day, task: 'Estudiar', minutes: 25, result: '' })
    }
    const data = normalizeData({ ...EMPTY_DATA, ...d, profile: { name: 'Gael', north: 'Alguien constante', onboardingComplete: true },
      settings: { ...EMPTY_DATA.settings, age: 13, footballDays: [1, 3, 5], habits: [{ id: 'leer', label: 'Leer 20 minutos', mark: 'L' }, { id: 'orden', label: 'Preparar mochila', mark: 'M' }] } })
    await saveAppData(data)
    localStorage.setItem('bambu.legacy-owner.v1', 'local')
    return Math.round(JSON.stringify(data).length / 1024)
  }, Number(process.env.DIAS || 365))
  console.log(`datos sembrados: ${tam} KB`)
  const cdp = await ctx.newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  for (const ruta of RUTAS) {
    // PERFIL=1: perfil de CPU por sección, las 12 funciones con más tiempo propio.
    if (process.env.PERFIL) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start') }
    const t0 = Date.now()
    await page.goto(`http://127.0.0.1:5182/?ir=${ruta}`)
    await page.waitForTimeout(2500)
    const largas = Math.round(await page.evaluate(() => window.__largas))
    if (largas > 3000) malo = true
    if (process.env.PERFIL) {
      const { profile } = await cdp.send('Profiler.stop'), self = new Map(), dt = profile.timeDeltas, cuenta = new Map()
      profile.samples.forEach((id, i) => cuenta.set(id, (cuenta.get(id) || 0) + (dt[i] || 0)))
      for (const n of profile.nodes) {
        const f = n.callFrame, k = `${f.functionName || '(anónima)'} ${f.url.replace(/^.*\/src\//, 'src/').replace(/\?.*$/, '')}:${f.lineNumber + 1}`
        if (!f.url.includes('/src/')) continue
        self.set(k, (self.get(k) || 0) + (cuenta.get(n.id) || 0) / 1000)
      }
      console.log([...self].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `   ${String(Math.round(v)).padStart(6)} ms  ${k}`).join('\n'))
    }
    console.log(`${ruta.padEnd(9)} tareas largas ${String(largas).padStart(5)} ms   (abrir ${Date.now() - t0} ms)${largas > 3000 ? '  <- LENTO' : ''}`)
  }
} finally {
  await browser.close()
  await server.close()
}
process.exit(malo ? 1 : 0)
