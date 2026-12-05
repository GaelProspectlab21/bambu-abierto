// 4 y 5-dic-2026: lo nuevo en WebKit a 320 y 390. Coach el día después de escalar (pierna o torso sin jalones,
// tarjeta de agujetas, hoja de deporte con "climbing"), estiramiento de la noche con foco en antebrazo y dorsal,
// y la racha de lectura a las 12:30 am (todavía es tu noche). Uso: node scripts/deporte_estira_webkit.mjs <carpeta>
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
const require = createRequire('C:/dev/_tools/playwright/package.json')
const { webkit, devices } = require('playwright')
const out = process.argv[2]
const HOY = '2026-12-08', AYER = '2026-12-07'
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: 5190, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await server.listen()
const browser = await webkit.launch()
const fallos = []

async function abrir(dev, hora, semilla, ruta) {
  const ctx = await browser.newContext({ ...dev, reducedMotion: 'reduce' })
  await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort())
  const page = await ctx.newPage()
  page.on('pageerror', e => { console.log('ERROR', e.message); fallos.push(e.message) })
  await page.clock.setFixedTime(new Date(hora))
  await page.goto('http://127.0.0.1:5190')
  await page.evaluate(semilla.fn, semilla.arg)
  await page.goto(`http://127.0.0.1:5190/${ruta}`); await page.waitForTimeout(1600)
  return { ctx, page }
}
async function desborde(page, donde) {
  const res = await page.evaluate(() => {
    const W = innerWidth, r = []
    for (const el of document.querySelectorAll('body *')) {
      const b = el.getBoundingClientRect(); if (!b.width || getComputedStyle(el).visibility === 'hidden') continue
      if (b.right > W + 1 || b.left < -1) r.push(`${Math.round(b.left)}..${Math.round(b.right)} <${el.tagName.toLowerCase()} class="${el.className?.baseVal ?? el.className}"> ${(el.textContent || '').trim().slice(0, 40)}`)
    }
    return [...new Set(r)].slice(0, 8)
  })
  if (res.length) { console.log(`  DESBORDA en ${donde}:`); res.forEach(x => console.log('   ', x)); fallos.push(donde) }
}

const sembrarCoach = { arg: { hoy: HOY, ayer: AYER, futMañana: false }, fn: async ({ ayer, futMañana }) => {
  const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
  const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
  setStorageScope('local')
  const activities = [{ id: 'deporte:esc1', day: ayer, kind: 'other', minutes: 90, intensity: 2, deporte: 'escalar', note: 'Deporte: Escalar' }]
  await saveAppData(normalizeData({ ...EMPTY_DATA, activities, profile: { name: 'Gael', north: 'x', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, age: 13, footballDays: futMañana ? [3] : [], legal: { version: '2026-11-26', fecha: '2026-11-30T12:00:00Z', salud: true } } }))
  localStorage.setItem('bambu.legacy-owner.v1', 'local')
} }
const sembrarLectura = { arg: null, fn: async () => {
  const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
  const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
  const { shiftDay } = await import('/src/lib/jardin.ts')
  setStorageScope('local')
  const reading = Array.from({ length: 30 }, (_, i) => ({ id: `r${i}`, day: shiftDay('2026-12-03', -i), minutes: 10, note: '', captureMode: 'manual', source: 'bambu' }))
  await saveAppData(normalizeData({ ...EMPTY_DATA, reading, profile: { name: 'Gael', north: 'x', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, age: 13, legal: { version: '2026-11-26', fecha: '2026-11-30T12:00:00Z', salud: true } } }))
  localStorage.setItem('bambu.legacy-owner.v1', 'local')
} }

try {
  for (const [nombre, dev] of [['320', { ...devices['iPhone SE'], viewport: { width: 320, height: 568 } }], ['390', devices['iPhone 13']]]) {
    console.log(`== ${nombre}`)
    // 1. Coach, el día después de escalar 90 min.
    {
      const { ctx, page } = await abrir(dev, `${HOY}T10:00:00-06:00`, sembrarCoach, '?ir=entrenar')
      await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      console.log('  hero:', (await page.locator('.d-hero').first().innerText()).replace(/\n+/g, ' | '))
      const ag = page.locator('.agujetas-ask')
      console.log('  agujetas:', await ag.count() ? (await ag.innerText()).replace(/\n+/g, ' | ') : 'NO SALE')
      if (!await ag.count()) fallos.push('sin tarjeta de agujetas')
      await desborde(page, `coach ${nombre}`)
      await page.screenshot({ path: `${out}/coach-escalo-ayer-${nombre}.png`, fullPage: true })
      if (await ag.count()) {
        await ag.getByRole('button', { name: 'Antebrazo' }).click(); await ag.getByRole('button', { name: 'Guardar' }).click(); await page.waitForTimeout(500)
        console.log('  tras agujetas:', await page.locator('.agujetas-ask').count() ? 'SIGUE' : 'se fue', '| check-in:', await page.evaluate(async () => { const { loadAppData } = await import('/src/lib/storage.ts'); const { data: d } = await loadAppData(); return JSON.stringify(d.checkins.map(c => c.soreness)) }))
      }
      await page.getByRole('button', { name: 'Hice otro deporte' }).click(); await page.waitForTimeout(400)
      await page.getByLabel('Buscar deporte').fill('climbing'); await page.waitForTimeout(200)
      const opciones = await page.locator('.d-deporte-lista button').allInnerTexts()
      console.log('  busca climbing:', opciones.join(', '))
      await page.locator('.d-deporte-lista button', { hasText: 'Escalar' }).first().click(); await page.waitForTimeout(300)
      await page.getByRole('button', { name: 'Ayer' }).click(); await page.waitForTimeout(200)
      console.log('  decide:', (await page.locator('.d-deporte-decision').innerText()).replace(/\n+/g, ' | '))
      console.log('  ojo dedos:', await page.locator('.deporte-ojo').count() ? 'sí' : 'NO')
      await desborde(page, `hoja deporte ${nombre}`)
      await page.screenshot({ path: `${out}/hoja-deporte-${nombre}.png` })
      await ctx.close()
    }
    // 2. Con fútbol mañana: torso sin jalones.
    {
      const { ctx, page } = await abrir(dev, `${HOY}T10:00:00-06:00`, { ...sembrarCoach, arg: { ...sembrarCoach.arg, futMañana: true } }, '?ir=entrenar')
      await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      console.log('  con fútbol mañana:', (await page.locator('.d-hero').first().innerText()).replace(/\n+/g, ' | '))
      const fuera = page.locator('.plan-fuera')
      console.log('  sale:', await fuera.count() ? await fuera.innerText() : 'NO SALE')
      await desborde(page, `torso sin jalones ${nombre}`)
      await page.screenshot({ path: `${out}/torso-sin-jalones-${nombre}.png`, fullPage: true })
      await ctx.close()
    }
    // 3. Estiramiento de la noche después de escalar.
    {
      const { ctx, page } = await abrir(dev, `${HOY}T21:00:00-06:00`, sembrarCoach, '?estirar=noche')
      const intro = page.locator('.st-intro')
      console.log('  estira intro:', await intro.count() ? (await intro.innerText()).replace(/\n+/g, ' | ').slice(0, 420) : 'NO ABRE')
      await desborde(page, `estiramiento intro ${nombre}`)
      await page.screenshot({ path: `${out}/estira-intro-${nombre}.png`, fullPage: true })
      if (await intro.count()) {
        await page.locator('.st-go').click(); await page.waitForTimeout(500)
        console.log('  postura 1:', (await page.locator('.st-play').innerText()).replace(/\n+/g, ' | ').slice(0, 300))
        await desborde(page, `estiramiento postura ${nombre}`)
        await page.screenshot({ path: `${out}/estira-postura-${nombre}.png` })
      }
      await ctx.close()
    }
    // 4. Lectura a las 12:30 am del 5, leíste hasta el 3 y el 4 todavía no: la racha sigue viva.
    {
      const { ctx, page } = await abrir(dev, '2026-12-05T00:30:00-06:00', sembrarLectura, '?ir=lectura')
      await page.keyboard.press('Escape'); await page.waitForTimeout(300)
      const hero = page.locator('.lect-hero')
      const txt = await hero.count() ? (await hero.innerText()).replace(/\n+/g, ' | ') : 'NO SALE'
      console.log('  lectura 12:30 am:', txt)
      if (!/Todavía es tu noche/.test(txt)) fallos.push('lectura de madrugada sin aviso')
      await desborde(page, `lectura ${nombre}`)
      await page.screenshot({ path: `${out}/lectura-madrugada-${nombre}.png` })
      await ctx.close()
    }
  }
} finally { await browser.close(); await server.close() }
console.log(fallos.length ? `FALLOS: ${fallos.length}` : 'TODO BIEN')
