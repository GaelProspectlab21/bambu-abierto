// Prueba sin señal (auditoría 28-nov): sirve dist/ con su service worker, carga, corta la red y recarga.
// Uso: pnpm build && node scripts/sin_senal.mjs <captura.png>. La app tiene que abrir con contenido, no la pantalla del navegador.
import { createRequire } from 'node:module'
import { preview } from 'vite'
import { fileURLToPath } from 'node:url'
const require = createRequire('C:/dev/_tools/playwright/package.json')
const { chromium } = require('playwright')
const out = process.argv[2]
const server = await preview({ root: fileURLToPath(new URL('..', import.meta.url)), preview: { port: 5190, strictPort: true, host: '127.0.0.1' } })
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'allow' })
const page = await ctx.newPage()
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push('consola: ' + m.text().slice(0, 200)) }); page.on('requestfailed', r => errs.push('falló ' + r.url().replace('http://127.0.0.1:5190', '') + ' ' + (r.failure()?.errorText || '')))
await page.goto('http://127.0.0.1:5190/')
await page.waitForTimeout(3000)
const sw = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active })
const online = (await page.evaluate(() => document.body.innerText)).slice(0, 120).replace(/\n+/g, ' | ')
await page.waitForTimeout(1500)
const cached = await page.evaluate(async () => (await (await caches.open((await caches.keys()).find(k => k.startsWith('bambu-shell')))).keys()).map(r => new URL(r.url).pathname).filter(p => p.startsWith('/assets/')))
await ctx.setOffline(true)
await page.reload({ waitUntil: 'domcontentloaded' }).catch(e => errs.push('reload ' + e.message))
await page.waitForTimeout(2500)
const txt = (await page.evaluate(() => document.body.innerText)).slice(0, 300).replace(/\n+/g, ' | ')
await page.screenshot({ path: out })
console.log(JSON.stringify({ sw, cached, online, txt, errs }, null, 1))
await browser.close(); await server.close()
process.exit(txt.trim() ? 0 : 1)
