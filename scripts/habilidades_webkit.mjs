// 6-dic-2026: Habilidades con imagen en cada paso, ver cualquier paso y brincar a él, práctica según la meta
// (series de repeticiones o reloj de aguantar) e historial. WebKit a 390 y 320, falla si algo se sale.
// Uso: node scripts/habilidades_webkit.mjs <carpeta>
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'

const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { webkit } = require('playwright')
const out = process.argv[2] || 'habilidades'
await mkdir(out, { recursive: true })
const PORT = 5198
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: PORT, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': '""', 'import.meta.env.VITE_SUPABASE_ANON_KEY': '""' } })
await server.listen()
const browser = await webkit.launch()
const fallas = []
const HOY = '2026-12-08'
const T0 = new Date(`${HOY}T18:00:00-06:00`).getTime()

/** Elementos de la hoja que se salen a lo ancho (medido por elemento, como en el iPhone). */
const desborde = page => page.evaluate(() => [...document.querySelectorAll('.d-sheet *')]
  .filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 })
  .map(e => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`).slice(0, 5))
const datos = page => page.evaluate(async () => { const { loadAppData } = await import('/src/lib/storage.ts'); return (await loadAppData()).data })

for (const ancho of [390, 320]) {
  const ctx = await browser.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
  await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort())
  const page = await ctx.newPage()
  page.on('pageerror', e => fallas.push(`${ancho} error: ${e.message}`))
  await page.clock.setFixedTime(T0)
  await page.goto(`http://127.0.0.1:${PORT}/`)
  await page.evaluate(async hoy => {
    const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
    const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
    setStorageScope('local')
    const d = normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael', onboardingComplete: true },
      settings: { ...EMPTY_DATA.settings, age: 13, habilidades: { pino: 1 }, legal: { version: '2026-11-26', fecha: '2026-11-30T12:00:00Z', salud: true } },
      activities: [{ id: 'p1', day: '2026-12-06', kind: 'other', minutes: 4, note: 'Habilidad: Handstand, Pica con pies en silla' }],
    })
    await saveAppData(d)
    localStorage.setItem('bambu.legacy-owner.v1', 'local')
  }, HOY)
  await page.goto(`http://127.0.0.1:${PORT}/?ir=entrenar`)
  await page.waitForSelector('details.hab-card', { timeout: 20000 })
  for (const x of await page.locator('.d-scrim [aria-label="Cerrar"]').all()) await x.click().catch(() => undefined)
  await page.locator('details.hab-card > summary').click()
  await page.locator('details.hab-card').scrollIntoViewIfNeeded()
  await page.screenshot({ path: join(out, `${ancho}-0-lista.png`) })

  // Handstand: vas en el paso 2; el historial dice cuándo practicaste y la tarjeta trae su imagen.
  await page.locator('.hab-fila', { hasText: 'Handstand' }).click()
  await page.waitForSelector('.d-sheet .hab-paso')
  const hist = await page.locator('.hab-historial').innerText().catch(() => '')
  if (!/1 vez.*hace 2 días/i.test(hist)) fallas.push(`${ancho}: historial raro: "${hist}"`)
  const img = page.locator('.hab-paso .move-image img').first()
  await img.scrollIntoViewIfNeeded()
  await page.waitForFunction(() => { const i = document.querySelector('.hab-paso .move-image img'); return i && i.complete && i.naturalWidth > 0 }, null, { timeout: 8000 }).catch(() => fallas.push(`${ancho}: la imagen del paso no cargó`))
  if (!/pike-elevated/.test(await img.getAttribute('src') ?? '')) fallas.push(`${ancho}: el paso 2 debía enseñar pike-elevated`)
  await page.screenshot({ path: join(out, `${ancho}-1-paso.png`) })

  // Ver el paso 4 sin moverte, luego brincar a él.
  await page.locator('.hab-escalera li button', { hasText: 'Pecho a la pared' }).click()
  await page.waitForTimeout(300)
  const ceja = await page.locator('.hab-paso .eyebrow').innerText()
  if (!/PASO 4 DE 6.*EL 2/i.test(ceja)) fallas.push(`${ancho}: la ceja del paso visto dice "${ceja}"`)
  await page.waitForFunction(() => /handstand-chest/.test(document.querySelector('.hab-paso .move-image img')?.getAttribute('src') ?? ''), null, { timeout: 5000 }).catch(() => fallas.push(`${ancho}: el paso 4 no enseña su dibujo`))
  await page.waitForTimeout(400)
  await page.screenshot({ path: join(out, `${ancho}-2-visto.png`) })
  await page.locator('.hab-acciones').scrollIntoViewIfNeeded()
  await page.screenshot({ path: join(out, `${ancho}-2b-acciones.png`) })
  await page.getByRole('button', { name: 'Empezar en este paso', exact: true }).click()
  await page.waitForTimeout(500)
  if ((await datos(page)).settings.habilidades?.pino !== 3) fallas.push(`${ancho}: brincar no dejó el handstand en el paso 4`)
  const d1 = await desborde(page); if (d1.length) fallas.push(`${ancho}: se sale en Handstand: ${d1.join(', ')}`)
  await page.screenshot({ path: join(out, `${ancho}-3-brinco.png`) })

  // Aguantar (paso 1, cuerpo hueco, 3 series de 20 s): reloj de serie; terminar al arrancar no guarda nada.
  await page.locator('.hab-escalera li button', { hasText: 'Cuerpo hueco' }).click()
  await page.getByRole('button', { name: 'Practicar este paso' }).click()
  const reloj = await page.locator('.hab-reloj').innerText()
  if (!/Aguanta · serie 1 de 3/i.test(reloj) || !/20/.test(reloj)) fallas.push(`${ancho}: el reloj de aguantar dice "${reloj.replace(/\s+/g, ' ')}"`)
  await page.locator('.hab-reloj').scrollIntoViewIfNeeded()
  await page.screenshot({ path: join(out, `${ancho}-4-aguanta.png`) })
  await page.locator('.hab-reloj').getByRole('button', { name: 'Terminar ya' }).click()
  if ((await datos(page)).activities.length !== 1) fallas.push(`${ancho}: terminar al arrancar guardó una práctica`)
  await page.locator('.d-sheet [aria-label="Cerrar"]').click()

  // Repeticiones (Lagartija, en la pared, 3 series de 15): series con descanso y se guarda al final.
  await page.locator('.hab-fila', { hasText: 'Lagartija' }).click()
  await page.getByRole('button', { name: 'Practicar este paso' }).click()
  const serie = await page.locator('.hab-reloj').innerText()
  if (!/Serie 1 de 3/i.test(serie) || !/15/.test(serie) || !/repeticiones/i.test(serie)) fallas.push(`${ancho}: la serie dice "${serie.replace(/\s+/g, ' ')}"`)
  await page.locator('.hab-reloj').scrollIntoViewIfNeeded()
  await page.screenshot({ path: join(out, `${ancho}-5-serie.png`) })
  await page.getByRole('button', { name: 'Serie hecha' }).click()
  await page.waitForSelector('.hab-reloj.descanso')
  await page.screenshot({ path: join(out, `${ancho}-6-descanso.png`) })
  await page.clock.setFixedTime(T0 + 61000)
  await page.waitForSelector('.hab-reloj.arriba', { timeout: 5000 }).catch(() => fallas.push(`${ancho}: el descanso no terminó solo`))
  await page.getByRole('button', { name: 'Serie hecha' }).click()
  await page.getByRole('button', { name: 'Ya descansé' }).click()
  await page.getByRole('button', { name: 'Serie hecha' }).click()
  await page.waitForTimeout(500)
  const acts = (await datos(page)).activities
  if (!acts.some(a => a.note === 'Habilidad: Lagartija, En la pared' && a.minutes === 1)) fallas.push(`${ancho}: la práctica por series no se guardó (${JSON.stringify(acts.map(a => a.note))})`)
  const d2 = await desborde(page); if (d2.length) fallas.push(`${ancho}: se sale en Lagartija: ${d2.join(', ')}`)
  await page.locator('.d-sheet [aria-label="Cerrar"]').click()
  const fila = await page.locator('.hab-fila', { hasText: 'Lagartija' }).innerText()
  if (!/practicaste hoy/i.test(fila)) fallas.push(`${ancho}: la fila no dice que practicaste hoy ("${fila.replace(/\s+/g, ' ')}")`)
  await page.screenshot({ path: join(out, `${ancho}-7-lista-final.png`) })
  await page.clock.setFixedTime(T0)
  await ctx.close()
}
await browser.close(); await server.close()
console.log(fallas.length ? 'FALLAS:\n' + fallas.join('\n') : 'Habilidades: imagen, ver y brincar de paso, práctica e historial.')
