// Hoy con la sugerencia de hábito de Brote (Hábitos atómicos) en WebKit a 320 y 390.
// Siembra dos semanas de hábitos cumplidos (propone uno) y otro caso al 60% (te pide afianzar).
// Uso: node scripts/brote_habito_webkit.mjs <carpeta>
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
const require = createRequire('C:/dev/_tools/playwright/package.json')
const { webkit, devices } = require('playwright')
const out = process.argv[2]
const HOY = '2026-11-28'
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: 5191, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await server.listen()
const browser = await webkit.launch()
let malo = false
try {
  for (const [caso, pct] of [['sumar', 1], ['afianzar', 0.6]]) for (const [nombre, dev] of [['se-320', { ...devices['iPhone SE'], viewport: { width: 320, height: 568 } }], ['390', devices['iPhone 13']]]) {
    const ctx = await browser.newContext({ ...dev, reducedMotion: 'reduce' })
    await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort())
    const page = await ctx.newPage()
    page.on('pageerror', e => console.log('ERROR', e.message))
    // 14:00: a las 10 se abre solo el "Buenos días" y tapa todo.
    await page.clock.setFixedTime(new Date(`${HOY}T14:00:00-06:00`))
    await page.goto('http://127.0.0.1:5191')
    await page.evaluate(async ([hoy, pct]) => {
      const { normalizeData, EMPTY_DATA, activeHabits } = await import('/src/lib/model.ts')
      const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
      const { shiftDay } = await import('/src/lib/jardin.ts')
      const { setupMorning } = await import('/src/lib/manana.ts')
      setStorageScope('local')
      const habits = [{ id: 'english', label: 'Inglés', mark: 'I' }, { id: 'speech', label: 'Oratoria', mark: 'O' }]
      // Los hábitos de la mañana ("Tender la cama") los agrega el Buenos días: también se palomean.
      const base = setupMorning(normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael', north: 'x', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, age: 13, habits } }))
      const ids = activeHabits(base.settings).map(h => h.id)
      const dias = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [shiftDay(hoy, -i - 1), (i % 10) / 10 < pct ? ids : ids.slice(0, 1)]))
      await saveAppData(normalizeData({ ...base, habits: dias }))
      localStorage.setItem('bambu.legacy-owner.v1', 'local')
    }, [HOY, pct])
    await page.goto('http://127.0.0.1:5191/?ir=hoy'); await page.waitForTimeout(1500); await page.keyboard.press('Escape')
    // 6-dic: con un "Te toca" la invitación vive dentro del globo de Brote (.d-dice-extra); si no, es la tarjeta suelta.
    const inv = page.locator('.d-brote-invite, .d-dice-extra').first()
    if (!await inv.count()) { console.log(`== ${caso} ${nombre}: SIN TARJETA`); malo = true; await ctx.close(); continue }
    await inv.scrollIntoViewIfNeeded(); await page.waitForTimeout(200)
    const r = await inv.boundingBox()
    console.log(`== ${caso} ${nombre}: tarjeta ${Math.round(r.width)}x${Math.round(r.height)} en x ${Math.round(r.x)}`)
    await page.screenshot({ path: `${out}/brote-${caso}-${nombre}-hoy.png` })
    await inv.click(); await page.waitForTimeout(500)
    const hoja = page.locator('.d-scrim').last()
    const malos = await page.evaluate(() => { const W = innerWidth; return [...document.querySelectorAll('.d-scrim *')].filter(el => { const b = el.getBoundingClientRect(); return b.width && (b.right > W + 1 || b.left < -1) }).map(el => el.className).slice(0, 5) })
    console.log('   hoja:', (await hoja.innerText()).replace(/\n+/g, ' | ').slice(0, 300), malos.length ? `FUERA ${malos}` : 'nada fuera')
    if (malos.length) malo = true
    await page.screenshot({ path: `${out}/brote-${caso}-${nombre}-hoja.png` })
    await ctx.close()
  }
} finally { await browser.close(); await server.close() }
if (malo) { console.log('FALLA: falta la invitación de Brote o algo se sale de la hoja.'); process.exit(1) }
console.log('Invitación de hábito de Brote limpia.')
