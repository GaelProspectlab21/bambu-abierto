// Entrenar > Cuerpo en WebKit a 320 y 390 con un mes de entrenos realista (torso, pierna, fútbol, check-ins).
// Mide cada elemento contra el ancho y guarda capturas. Uso: node scripts/cuerpo_webkit.mjs <carpeta>
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
const require = createRequire('C:/dev/_tools/playwright/package.json')
const { webkit, devices } = require('playwright')
const out = process.argv[2]
const HOY = '2026-11-28'
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: 5190, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await server.listen()
const browser = await webkit.launch()
try {
  for (const [nombre, dev] of [['se-320', { ...devices['iPhone SE'], viewport: { width: 320, height: 568 } }], ['390', devices['iPhone 13']]]) {
    const ctx = await browser.newContext({ ...dev, reducedMotion: 'reduce' })
    await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort())
    const page = await ctx.newPage()
    page.on('pageerror', e => console.log('ERROR', e.message))
    await page.clock.setFixedTime(new Date(`${HOY}T14:00:00-06:00`))
    await page.goto('http://127.0.0.1:5190')
    await page.evaluate(async hoy => {
      const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
      const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
      const { shiftDay } = await import('/src/lib/jardin.ts')
      const { exerciseList } = await import('/src/lib/libre.ts')
      setStorageScope('local')
      const lista0 = exerciseList({ ...EMPTY_DATA }); const de = g => lista0.filter(e => e.group === g).slice(0, 2).map(e => e.name)
      const torso = [...de('Pecho'), ...de('Espalda'), ...de('Hombros'), ...de('Tríceps')]
      const pierna = [...de('Piernas'), ...de('Abdomen')]
      const sets = [], activities = [], checkins = []
      for (let i = 28; i >= 1; i--) {
        const day = shiftDay(hoy, -i), dow = new Date(`${day}T12:00:00`).getDay()
        const lista = dow === 1 || dow === 4 ? torso : dow === 2 || dow === 5 ? pierna : []
        lista.forEach((ex, k) => { for (let s = 0; s < 3; s++) sets.push({ id: `s-${day}-${k}-${s}`, day, at: Date.parse(`${day}T17:${10 + k}:00-06:00`) + s * 90000, exercise: ex, reps: 8 + (i % 3) }) })
        if (dow === 3) activities.push({ id: `a-${day}`, day, kind: 'football', minutes: 90 })
        checkins.push({ id: `c-${day}`, day, sleepHours: 7 + (i % 3) * 0.5, energy: 3 + (i % 2), soreness: dow === 3 ? 3 : 1 })
      }
      await saveAppData(normalizeData({ ...EMPTY_DATA, sets, activities, checkins, profile: { name: 'Gael', north: 'x', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, age: 13, footballDays: [3] } }))
      localStorage.setItem('bambu.legacy-owner.v1', 'local')
    }, HOY)
    await page.goto('http://127.0.0.1:5190/?ir=entrenar'); await page.waitForTimeout(1500); await page.keyboard.press('Escape')
    await page.getByRole('tab', { name: 'Cuerpo' }).click(); await page.waitForTimeout(600)
    const m = await page.evaluate(() => {
      const W = innerWidth, res = []
      for (const el of document.querySelectorAll('main *')) {
        const r = el.getBoundingClientRect(); if (!r.width || getComputedStyle(el).visibility === 'hidden') continue
        if (r.right > W + 1 || r.left < -1) res.push(`fuera ${Math.round(r.left)}..${Math.round(r.right)} <${el.tagName.toLowerCase()} class="${el.className?.baseVal ?? el.className}"> ${(el.textContent || '').trim().slice(0, 40)}`)
      }
      const alto = document.querySelector('main')?.scrollHeight ?? 0
      const tarjetas = [...document.querySelectorAll('main .d-card, main .card, main section')].map(c => `${(c.querySelector('h2,h3')?.textContent || c.className).toString().trim().slice(0, 30)}: ${Math.round(c.getBoundingClientRect().height)} px`)
      return { doc: document.documentElement.scrollWidth, W, alto, tarjetas: [...new Set(tarjetas)].slice(0, 20), res: [...new Set(res)].slice(0, 20) }
    })
    console.log(`== ${nombre}: documento ${m.doc} de ${m.W}, alto ${m.alto} px`)
    m.tarjetas.forEach(x => console.log('   tarjeta', x))
    m.res.forEach(x => console.log('  ', x))
    await page.screenshot({ path: `${out}/cuerpo-${nombre}.png`, fullPage: true })
    const recup = page.locator('.mu-recup')
    if (await recup.count()) {
      await recup.locator('summary').click(); await page.waitForTimeout(300)
      await recup.scrollIntoViewIfNeeded(); await recup.screenshot({ path: `${out}/recuperacion-${nombre}.png` })
      console.log('   recuperación abierta:', (await recup.innerText()).replace(/\n+/g, ' | ').slice(0, 400))
    }
    await ctx.close()
  }
} finally { await browser.close(); await server.close() }
