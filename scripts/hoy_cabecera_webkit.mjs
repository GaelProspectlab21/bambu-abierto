// 5-dic-2026: el primer cuadro de Inicio (saludo + anillos) cerrado y abierto, a 320, 375 y 390, de día y de tarde.
// 5-dic-2026 (tarde): el cuadro ya es la portada .hoy-cab (Cabecera con tres datos); se abre tocando .cab-top.
// Mide por elemento si un texto se encima con otro o se sale. Uso: node scripts/hoy_cabecera_webkit.mjs <carpeta>
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'
const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { webkit } = require('playwright')
const out = process.argv[2] || 'hoy-cabecera'
await mkdir(out, { recursive: true })
const PORT = 5192
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: PORT, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await server.listen()
const browser = await webkit.launch()
const fallas = []
const HOY = '2026-12-09'

async function siembra(page) {
  await page.evaluate(async hoy => {
    const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
    const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
    const { shiftDay } = await import('/src/lib/jardin.ts')
    setStorageScope('local')
    const ayer = shiftDay(hoy, -1)
    await saveAppData(normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael', north: 'Servir', onboardingComplete: true },
      settings: { ...EMPTY_DATA.settings, age: 13, footballDays: [1, 3, 5], walkDaily: true, legal: { version: '2026-11-26', fecha: '2026-11-30T12:00:00Z', salud: true } },
      checkins: [{ id: hoy, day: hoy, capacity: 70 }, { id: ayer, day: ayer, capacity: 70, given: 8 }],
      activities: [{ id: 'dep1', day: hoy, kind: 'other', minutes: 90, intensity: 2, deporte: 'escalar', note: 'Deporte: Escalar' }, { id: 'fut1', day: hoy, kind: 'football', minutes: 60 }],
      reading: Array.from({ length: 20 }, (_, i) => ({ id: 'r' + i, day: shiftDay(i ? ayer : hoy, -i), minutes: 20, note: '' })),
      sets: Array.from({ length: 8 }, (_, i) => ({ id: 's' + i, day: hoy, exerciseId: i % 2 ? 'pushup' : 'squat', reps: 12, rir: 2, at: Date.now() })),
      tasks: Array.from({ length: 5 }, (_, i) => ({ id: "t" + i, text: "Tarea " + i, status: i < 2 ? "done" : "pending", completedOn: i < 2 ? hoy : undefined, minutes: 25, updatedAt: Date.now(), dueDate: hoy })),
      habits: { [hoy]: ['bible', 'food'] } }))
    localStorage.setItem('bambu.legacy-owner.v1', 'local')
  }, HOY)
}

/** Dos cajas de texto que se pisan dentro del cuadro, o una que se sale de él. */
async function encimados(page) {
  return page.evaluate(() => {
    const head = document.querySelector('.d-unit2.today .hoy-cab'); if (!head) return ['NO HAY CABECERA']
    const hb = head.getBoundingClientRect(), malos = []
    const hojas = [...head.querySelectorAll('b, span, small, svg, .d-anillos')].filter(el => el.getBoundingClientRect().width > 0)
    for (const el of hojas) { const b = el.getBoundingClientRect(); if (b.right > hb.right + 1 || b.left < hb.left - 1 || b.bottom > hb.bottom + 1) malos.push(`se sale: ${el.tagName} ${(el.textContent || '').trim().slice(0, 30)}`) }
    const textos = [...head.querySelectorAll('b, span, small')].filter(el => el.children.length === 0 && (el.textContent || '').trim())
    for (let i = 0; i < textos.length; i++) for (let j = i + 1; j < textos.length; j++) {
      const a = textos[i].getBoundingClientRect(), c = textos[j].getBoundingClientRect()
      const x = Math.min(a.right, c.right) - Math.max(a.left, c.left), y = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top)
      if (x > 2 && y > 2) malos.push(`encima: "${textos[i].textContent.trim().slice(0, 20)}" y "${textos[j].textContent.trim().slice(0, 20)}"`)
    }
    const lineas = [...head.querySelectorAll(':scope > div:first-child > *')].map(el => `${el.tagName}:${Math.round(el.getBoundingClientRect().height)}px`)
    return { malos, lineas, alto: Math.round(hb.height), ancho: Math.round(hb.width) }
  })
}

for (const hora of ['10:30', '16:30']) for (const ancho of [320, 375, 390]) {
  const ctx = await browser.newContext({ viewport: { width: ancho, height: 700 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
  await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort())
  const page = await ctx.newPage()
  page.on('pageerror', e => fallas.push(`${ancho} error: ${e.message}`))
  await page.clock.setFixedTime(new Date(`${HOY}T${hora}:00-06:00`))
  await page.goto(`http://127.0.0.1:${PORT}/`); await siembra(page)
  await page.goto(`http://127.0.0.1:${PORT}/?ir=hoy`)
  await page.waitForSelector('.d-unit2.today .hoy-cab', { timeout: 60000 }); await page.waitForTimeout(800)
  for (const x of await page.locator('.d-scrim .d-x').all()) await x.click().catch(() => undefined)
  const cerrado = await encimados(page)
  await page.locator('.d-unit2.today .hoy-cab').screenshot({ path: join(out, `cerrado-${hora.replace(':', '')}-${ancho}.png`) })
  await page.locator('.d-unit2.today .hoy-cab .cab-top').click(); await page.waitForTimeout(500)
  const abierto = await encimados(page)
  await page.locator('.d-unit2.today .hoy-cab').screenshot({ path: join(out, `abierto-${hora.replace(':', '')}-${ancho}.png`) })
  console.log(`${hora} ${ancho}: cerrado ${JSON.stringify(cerrado)}\n          abierto ${JSON.stringify(abierto)}`)
  for (const m of [...(cerrado.malos ?? cerrado), ...(abierto.malos ?? abierto)]) fallas.push(`${hora} ${ancho}: ${m}`)
  await ctx.close()
}
await browser.close(); await server.close()
console.log(fallas.length ? 'FALLAS:\n' + fallas.join('\n') : 'Cabecera limpia.')
process.exit(fallas.length ? 1 : 0)
