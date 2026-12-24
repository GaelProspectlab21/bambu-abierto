// 24-dic-2026: abrir otra página del sitio (/privacidad.html) no puede quedarse en el lugar de la app sin señal.
// Uso: pnpm build && node scripts/sin_senal_otra_pagina.mjs [puerto]
import { createRequire } from 'node:module'
import { preview } from 'vite'
import { fileURLToPath } from 'node:url'
const { chromium } = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')('playwright')
const PORT = Number(process.argv[2] || 5191)
const server = await preview({ root: fileURLToPath(new URL('..', import.meta.url)), preview: { port: PORT, strictPort: true, host: '127.0.0.1' } })
const browser = await chromium.launch({ channel: 'msedge' })
const ctx = await browser.newContext({ serviceWorkers: 'allow' }), page = await ctx.newPage(), url = `http://127.0.0.1:${PORT}`
await page.goto(url + '/'); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(3500)
await page.goto(url + '/privacidad.html'); await page.waitForTimeout(800)
const controlada = await page.evaluate(() => !!navigator.serviceWorker.controller)
await ctx.setOffline(true)
await page.goto(url + '/', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(2000)
const app = await page.evaluate(() => !!document.querySelector('#root')?.children.length)
console.log(JSON.stringify({ controlada, abreLaApp: app, titulo: await page.title() }))
await browser.close(); await server.close()
process.exit(controlada && app ? 0 : 1)
