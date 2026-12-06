// 6-dic-2026: subrayar versículos al cerrar una lectura del NFC. Siembra una lectura detenida (como tras el
// segundo toque), elige el capítulo, "Unos versículos", toca el último, guarda y revisa la marca de la Biblia.
// Uso: node scripts/versos_webkit.mjs <carpeta>
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'

const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { webkit } = require('playwright')
const out = process.argv[2] || 'versos'
await mkdir(out, { recursive: true })
const PORT = 5197
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: PORT, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await server.listen()
const browser = await webkit.launch()
const fallas = []
const HOY = '2026-12-08'

for (const ancho of [390, 320]) {
  const ctx = await browser.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
  await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort())
  const page = await ctx.newPage()
  page.on('pageerror', e => fallas.push(`${ancho} error: ${e.message}`))
  await page.clock.setFixedTime(new Date(`${HOY}T21:10:00-06:00`))
  await page.goto(`http://127.0.0.1:${PORT}/`)
  await page.evaluate(async hoy => {
    const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
    const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
    setStorageScope('local')
    const t = Date.now()
    const d = normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael', onboardingComplete: true },
      settings: { ...EMPTY_DATA.settings, age: 13, modules: { ...EMPTY_DATA.settings.modules, bible: true, reading: true }, legal: { version: '2026-11-26', fecha: '2026-11-30T12:00:00Z', salud: true } },
      // Juan 3 a medias (1 al 15) y una lectura que la etiqueta acaba de detener.
      bible: [{ id: '43:1', book: 43, chapter: 1, day: '2026-12-01' }, { id: '43:2', book: 43, chapter: 2, day: '2026-12-02' }, { id: '43:3', book: 43, chapter: 3, day: '2026-12-07', verses: '1-15' }],
      activeReading: { id: 'reading:nfc1', day: hoy, startedAt: t - 9 * 60000, endedAt: t, title: '', location: '' },
    })
    await saveAppData(d)
    localStorage.setItem('bambu.legacy-owner.v1', 'local')
  }, HOY)
  await page.goto(`http://127.0.0.1:${PORT}/?ir=lectura`)
  await page.waitForSelector('.reading-session', { timeout: 20000 })
  for (const x of await page.locator('.d-scrim [aria-label="Cerrar"]').all()) await x.click().catch(() => undefined)
  const chip = page.locator('[aria-label="Capítulos"] button', { hasText: 'Juan 3' })
  if (!(await chip.count())) { fallas.push(`${ancho}: Juan 3 (a medias) no sale en las sugerencias`); await page.screenshot({ path: join(out, `${ancho}-sin-chip.png`), fullPage: true }); await ctx.close(); continue }
  await chip.click()
  await page.getByRole('button', { name: 'Unos versículos', exact: true }).click()
  await page.waitForSelector('.vr-cuentas button', { timeout: 10000 })
  const guia = await page.locator('.vr-guia').innerText()
  if (!/16/.test(guia)) fallas.push(`${ancho}: no arrancó donde te quedaste (${guia})`)
  await page.locator('.vr-cuentas button', { hasText: /^18$/ }).click()
  await page.waitForTimeout(300)
  const citas = await page.locator('.vr-citas p').count()
  if (citas !== 2) fallas.push(`${ancho}: esperaba las dos puntas del tramo, salen ${citas}`)
  await page.locator('.vr').scrollIntoViewIfNeeded()
  await page.screenshot({ path: join(out, `${ancho}-1-subrayado.png`) })
  await page.locator('textarea').first().fill('Dios amó tanto al mundo.')
  await page.getByRole('button', { name: 'Guardar lectura' }).click()
  await page.waitForTimeout(600)
  const marca = await page.evaluate(async () => { const { loadAppData } = await import('/src/lib/storage.ts'); const { data: d } = await loadAppData(); return { m: d.bible.find(x => x.id === '43:3'), r: d.reading.find(x => x.id === 'reading:nfc1') } })
  if (marca.m?.verses !== '1-18') fallas.push(`${ancho}: Juan 3 debía quedar 1-18, quedó ${marca.m?.verses}`)
  if (marca.r?.location !== 'Juan 3:16-18') fallas.push(`${ancho}: la lectura debía decir Juan 3:16-18, dice ${marca.r?.location}`)
  await page.screenshot({ path: join(out, `${ancho}-2-guardado.png`) })
  await ctx.close()
}
await browser.close(); await server.close()
console.log(fallas.length ? 'FALLAS:\n' + fallas.join('\n') : 'Versículos subrayados y guardados.')
