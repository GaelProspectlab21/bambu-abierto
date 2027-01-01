// Ajustes en WebKit (motor de Safari) a 320, 375 y 390, con lo plegable abierto; mide cada elemento contra el ancho (29-nov).
// Uso: node scripts/ajustes_webkit.mjs <carpeta>. Ver memoria fb_bambu_desborde_se_mide_por_elemento_en_webkit.
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
const require = createRequire('C:/dev/_tools/playwright/package.json')
const { webkit, devices } = require('playwright')
const out = process.argv[2]
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: 5187, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await server.listen()
const browser = await webkit.launch()
try {
  for (const [nombre, dev] of [['se-320', { ...devices['iPhone SE'], viewport: { width: 320, height: 568 } }], ['375', { ...devices['iPhone SE'], viewport: { width: 375, height: 667 } }], ['390', devices['iPhone 13']]]) {
    const ctx = await browser.newContext({ ...dev, reducedMotion: 'reduce' })
    await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort())
    const page = await ctx.newPage()
    page.on('pageerror', e => console.log('ERROR', e.message))
    await page.clock.setFixedTime(new Date('2026-11-28T14:00:00-06:00'))
    await page.goto('http://127.0.0.1:5187')
    await page.evaluate(async () => {
      const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
      const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
      setStorageScope('local')
      await saveAppData(normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael Sosa Larguísimo', north: 'x', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, age: 13, footballDays: [4] } }))
      localStorage.setItem('bambu.legacy-owner.v1', 'local')
    })
    await page.goto('http://127.0.0.1:5187/?ir=ajustes'); await page.waitForTimeout(1500); await page.keyboard.press('Escape')
    const n = await page.evaluate(() => { let k = 0; document.querySelectorAll('details:not([open])').forEach(d => { d.open = true; k++ }); return k })
    const botones = await page.locator('main [aria-expanded="false"]').all()
    for (const b of botones) { try { await b.click({ timeout: 1500 }); await page.waitForTimeout(150) } catch { /* oculto */ } }
    await page.waitForTimeout(500)
    const malos = await page.evaluate(() => {
      const W = innerWidth, res = []
      for (const el of document.querySelectorAll('main *, .d-scrim *')) {
        const r = el.getBoundingClientRect(); if (!r.width || getComputedStyle(el).visibility === 'hidden') continue
        const txt = (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 50)
        if (r.right > W + 1 || r.left < -1) res.push(`fuera ${Math.round(r.left)}..${Math.round(r.right)} <${el.tagName.toLowerCase()} class="${el.className?.baseVal ?? el.className}"> ${txt}`)
        else if (el.scrollWidth > el.clientWidth + 2 && ['visible', 'clip', 'hidden'].includes(getComputedStyle(el).overflowX) && el.children.length === 0 && getComputedStyle(el).textOverflow !== 'ellipsis') res.push(`cortado ${el.scrollWidth}>${el.clientWidth} <${el.tagName.toLowerCase()} class="${el.className}"> ${txt}`)
      }
      return { doc: document.documentElement.scrollWidth, W, res: [...new Set(res)].slice(0, 25) }
    })
    console.log(`== ${nombre}: plegables abiertos ${n} + ${botones.length} botones, documento ${malos.doc} de ${malos.W}`)
    malos.res.forEach(x => console.log('  ', x))
    await page.screenshot({ path: `${out}/ajustes-webkit-${nombre}.png`, fullPage: true, scale: 'css' }) // a 3x pasa del tope de 32767 px
    if (nombre === "se-320") { const l = page.locator(".d-nfc").first(); await l.scrollIntoViewIfNeeded(); await l.screenshot({ path: `${out}/nfc-320.png` }) }
    await ctx.close()
  }
} finally { await browser.close(); await server.close() }
