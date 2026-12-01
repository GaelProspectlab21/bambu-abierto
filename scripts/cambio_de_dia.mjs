// Cambio de día con la app suspendida (auditoría 28-nov). iOS congela la PWA en segundo plano y la reanuda con el
// mismo estado: al volver al frente después de medianoche, Hoy tiene que mostrar el día nuevo.
// Uso: node scripts/cambio_de_dia.mjs. Sale 1 si Hoy se queda en el día de ayer.
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'

const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { chromium } = require('playwright')
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: 5183, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await server.listen()
const browser = await chromium.launch({ channel: 'msedge', headless: true })
let ok = false
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort())
  const page = await ctx.newPage()
  page.on('pageerror', e => console.log('ERROR', e.message))
  await page.clock.install({ time: new Date('2026-11-27T23:50:00-06:00') })
  await page.goto('http://127.0.0.1:5183')
  await page.evaluate(async () => {
    const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
    const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
    setStorageScope('local')
    await saveAppData(normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael', north: 'x', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, age: 13 } }))
    localStorage.setItem('bambu.legacy-owner.v1', 'local')
  })
  await page.goto('http://127.0.0.1:5183/?ir=hoy')
  await page.clock.runFor(2000)
  const cabecera = () => page.evaluate(() => (document.querySelector('.d-hero, .hoy-head, header, main')?.innerText || document.body.innerText).match(/(lunes|martes|miércoles|jueves|viernes|sábado|domingo)\s+\d+\s+\w+/i)?.[0] || document.body.innerText.slice(0, 120))
  const antes = await cabecera()
  // La app queda suspendida: el reloj salta sin correr temporizadores, luego vuelve al frente.
  await page.clock.setSystemTime(new Date('2026-11-28T08:00:00-06:00'))
  await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); window.dispatchEvent(new Event('pageshow')) })
  await page.clock.runFor(1500)
  const despues = await cabecera()
  ok = /s[aá]bado\s+28/i.test(despues)
  console.log(`antes: ${antes}\ndespués de volver: ${despues}\n${ok ? 'PASA: Hoy cambió de día' : 'FALLA: Hoy se quedó en ayer'}`)
} finally {
  await browser.close()
  await server.close()
}
process.exit(ok ? 0 : 1)
