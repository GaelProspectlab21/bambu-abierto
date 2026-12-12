// Tareas con notas, pasos y copiar, en WebKit (motor de Safari) a 390 y 320 px.
// Siembra una tarea con nota larga (con link y saltos de línea), una con pasos y una sin nada, y recorre:
// Tareas (marca cerrada y abierta), hoja de detalle, Hoy (Tu lista), foco al elegir y foco corriendo (cajón).
// Falla si algo se sale de la pantalla, hay errores de consola o falta una pieza.
// Uso: node scripts/tareas_notas_webkit.mjs <carpeta> [--antes]   (--antes: solo capturas de lo que ya existía)
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'

const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { webkit, devices } = require('playwright')
const out = process.argv[2] || 'tareas-notas'
const antes = process.argv.includes('--antes')
await mkdir(out, { recursive: true })
const HOY = '2026-12-11', PUERTO = 5187
const NOTA = 'Es la tarea que te dejó Claudio para el proyecto de ciencias.\n\nQué hacer: abre el documento, revisa la sección 2 y manda tus dudas a Ricardo antes del viernes.\nLink: https://example.com/doc/ciencias-v2?tab=2.\n\nSi no te da tiempo, muévela al lunes y avísale.'
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: PUERTO, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await server.listen()
const browser = await webkit.launch()
const fallas = []

async function mide(page, nombre) {
  const r = await page.evaluate(() => {
    const vw = innerWidth, malos = []
    for (const el of document.querySelectorAll('body *')) {
      const b = el.getBoundingClientRect(), s = getComputedStyle(el)
      if (!b.width || s.visibility === 'hidden' || s.display === 'none') continue
      let recortado = s.opacity === '0'
      for (let p = el.parentElement; p && p !== document.body && !recortado; p = p.parentElement) { const ps = getComputedStyle(p); if (ps.overflowX !== 'visible' || ps.opacity === '0') recortado = true }
      if (!recortado && (b.right > vw + 1 || b.left < -1)) malos.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} ${Math.round(b.left)}..${Math.round(b.right)}`)
    }
    // Una hoja o tarjeta con scroll de lado también es desborde (el chequeo de arriba la cuenta como recortada).
    for (const el of document.querySelectorAll('.d-sheet, .d-card, .d-page')) if (el.scrollWidth > el.clientWidth + 2) malos.push(`${String(el.className).split(' ').slice(0, 2).join('.')} se ensancha ${el.scrollWidth}>${el.clientWidth}`)
    return malos.slice(0, 5)
  })
  if (r.length) fallas.push(`${nombre}: se sale ${r.join(', ')}`)
}

for (const [ancho, dev] of [[390, devices['iPhone 13']], [320, { ...devices['iPhone SE'], viewport: { width: 320, height: 568 } }]]) {
  const ctx = await browser.newContext({ ...dev, reducedMotion: 'reduce' })
  await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort())
  // El portapapeles de verdad no se deja leer en WebKit de prueba: se guarda lo copiado en window.__copiado.
  await ctx.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { window.__copiado = t } } }) })
  const page = await ctx.newPage()
  page.on('pageerror', e => fallas.push(`${ancho} error: ${e.message}`))
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource|WebSocket|access control checks/.test(m.text())) fallas.push(`${ancho} consola: ${m.text().slice(0, 160)}`) })
  await page.clock.setFixedTime(new Date(`${HOY}T11:00:00-06:00`))
  await page.goto(`http://127.0.0.1:${PUERTO}`)
  await page.evaluate(async ([hoy, nota]) => {
    const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
    const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
    setStorageScope('local')
    const t = (id, text, extra = {}) => ({ id, text, status: 'pending', minutes: 25, level: null, updatedAt: 1, dueDate: hoy, ...extra })
    const tasks = [
      t('t-nota', 'Revisar el documento de ciencias que dejó Claudio', { notes: nota }),
      t('t-pasos', 'Preparar la exposición de historia', { subtasks: [{ id: 's1', text: 'Buscar 3 fuentes', done: true }, { id: 's2', text: 'Hacer las diapositivas', done: false }, { id: 's3', text: 'Ensayar con cronómetro', done: false }] }),
      t('t-sola', 'Llamar a mi abuela'),
      t('t-luego', 'Comprar cartulina', { dueDate: '2026-12-14', notes: 'La blanca, tamaño doble carta.' }),
    ]
    await saveAppData(normalizeData({ ...EMPTY_DATA, tasks, profile: { name: 'Gael', north: 'x', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, age: 13 } }))
    localStorage.setItem('bambu.legacy-owner.v1', 'local')
  }, [HOY, NOTA])
  const foto = async (n, completo = true) => { await page.waitForTimeout(500); await mide(page, `${n} ${ancho}`); await page.screenshot({ path: join(out, `${n}-${ancho}.png`), fullPage: completo }) }
  const ir = async s => { await page.goto(`http://127.0.0.1:${PUERTO}/?ir=${s}`); await page.waitForSelector('.d-page', { timeout: 15000 }).catch(async e => { await page.screenshot({ path: join(out, `atorado-${s}-${ancho}.png`) }); console.log(await page.evaluate(() => document.body.innerText.slice(0, 400))); throw e }); await page.waitForTimeout(900); for (const x of await page.locator('.d-scrim .d-x').all()) await x.click().catch(() => undefined) }
  const falta = async (sel, que) => { if (!(await page.locator(sel).count())) fallas.push(`${ancho}: falta ${que} (${sel})`) }

  // Tareas
  await ir('tareas'); await foto('tareas')
  if (antes) {
    await page.getByRole('button', { name: 'Opciones de Revisar el documento' }).click(); await foto('tareas-opciones')
  } else {
    await falta('li:has-text("Revisar el documento") .tarea-nota > summary', 'la marca de nota en la lista')
    if (await page.locator('.tarea-nota[open]').count()) fallas.push(`${ancho}: la nota debe venir cerrada`)
    await page.locator('li:has-text("Revisar el documento") .tarea-nota > summary').click(); await foto('tareas-nota-abierta')
    await falta('.tarea-nota[open] a[href^="https://example.com/doc/ciencias-v2?tab=2"]', 'el link tocable (sin el punto final)')
    await page.locator('li:has-text("Preparar la exposición") .tarea-nota > summary').click()
    await falta('li:has-text("Preparar la exposición") .tarea-nota[open] .tarea-pasos input[type=checkbox]', 'los pasos palomeables')
    await page.locator('li:has-text("Preparar la exposición") .tarea-pasos label', { hasText: 'Hacer las diapositivas' }).click(); await page.waitForTimeout(300)
    const marcaPasos = await page.locator('li:has-text("Preparar la exposición") .tarea-nota > summary').innerText()
    if (!/2 de 3 pasos/i.test(marcaPasos)) fallas.push(`${ancho}: palomear un paso no movió la marca (${marcaPasos})`)
    if (await page.locator('li:has-text("Llamar a mi abuela") .tarea-nota').count()) fallas.push(`${ancho}: la tarea sin nota no debe llevar marca`)
    await page.getByRole('button', { name: 'Opciones de Revisar el documento' }).click(); await page.waitForSelector('.tarea-detalle'); await foto('detalle', false)
    await falta('.tarea-detalle textarea', 'la nota editable en la hoja')
    await page.locator('.d-sheet').last().evaluate(el => { el.scrollTop = el.scrollHeight }); await foto('detalle-abajo', false)
    // Editar la nota y cerrar: la marca de la lista enseña lo nuevo.
    await page.locator('.tarea-nota-campo').fill('Nota editada en el celular.\nhttps://example.com/nuevo')
    await page.locator('.d-scrim').last().locator('.d-sheet-head .d-x').click(); await page.waitForTimeout(400)
    const nueva = await page.locator('li:has-text("Revisar el documento") .tarea-nota-texto').innerText().catch(() => '')
    if (!nueva.includes('Nota editada en el celular.')) fallas.push(`${ancho}: la nota editada no se ve en la lista (${nueva.slice(0, 60)})`)
    // Una tarea sin nota recibe su primera nota desde la hoja y le sale la marca.
    await page.getByRole('button', { name: 'Opciones de Llamar a mi abuela' }).click(); await page.waitForSelector('.tarea-detalle')
    await page.locator('.tarea-nota-campo').fill('Su número está en mis contactos como Abuela Lupe.')
    await page.locator('.d-scrim').last().locator('.d-sheet-head .d-x').click(); await page.waitForTimeout(400)
    await falta('li:has-text("Llamar a mi abuela") .tarea-nota > summary', 'la marca en la tarea que acaba de recibir nota')
    // Se queda guardada al recargar.
    await ir('tareas')
    if (!(await page.locator('li:has-text("Revisar el documento") .tarea-nota').count())) fallas.push(`${ancho}: la nota no sobrevivió a recargar`)
    // Regresa la siembra para lo que sigue (la abuela vuelve a ir sin nota).
    await page.getByRole('button', { name: 'Opciones de Llamar a mi abuela' }).click(); await page.waitForSelector('.tarea-detalle')
    await page.locator('.tarea-nota-campo').fill(''); await page.locator('.d-scrim').last().locator('.d-sheet-head .d-x').click(); await page.waitForTimeout(400)
  }

  // Hoy: Tu lista
  await ir('hoy')
  await page.locator('button.d-node2[aria-label^="Tu lista"]').click(); await page.waitForSelector('.d-sheet'); await foto('hoy-lista', false)
  if (!antes) {
    await falta('.d-sheet .tarea-nota > summary', 'la marca de nota en Hoy')
    await page.locator('.d-sheet .tarea-nota > summary').first().click()
    await page.locator('.d-sheet .tarea-nota[open]').first().scrollIntoViewIfNeeded(); await foto('hoy-lista-nota', false)
  }

  // Foco al elegir
  await ir('enfoque'); await foto('foco-elegir')
  if (!antes) {
    await falta('.fb-tasks .tarea-copiar', 'el botón de copiar al elegir')
    await falta('.fb-tasks .tarea-nota > summary', 'la marca de nota al elegir')
  }
  await page.locator('.fb-tasks button', { hasText: 'Revisar el documento' }).first().click()
  await page.locator('.fb-tasks button', { hasText: 'Llamar a mi abuela' }).first().click()
  await page.getByRole('button', { name: /^Empezar/ }).click(); await page.waitForSelector('.fb-run'); await foto('foco-corriendo')
  if (!antes) {
    if (await page.locator('.fb-lista[open]').count()) fallas.push(`${ancho}: el cajón del foco debe venir cerrado`)
    await page.locator('.fb-lista > summary').click(); await page.locator('.fb-lista').scrollIntoViewIfNeeded(); await foto('foco-cajon', false)
    await falta('.fb-lista[open] .tarea-copiar', 'copiar con el reloj corriendo')
    await falta('.fb-lista .fb-check li:has-text("Revisar el documento") .tarea-nota > summary', 'la nota de la tarea del bloque')
    await page.locator('.fb-lista .fb-check li:has-text("Revisar el documento") .tarea-copiar').click(); await page.waitForTimeout(200)
    const copiado = await page.evaluate(() => window.__copiado ?? '')
    if (!copiado.startsWith('Revisar el documento') || !copiado.includes('Nota editada en el celular.')) fallas.push(`${ancho}: copiar no llevó título y nota (${copiado.slice(0, 80)})`)
    await page.locator('.fb-lista .fb-check li:has-text("Revisar el documento") .tarea-nota > summary').click()
    await page.locator('.fb-lista .tarea-editar').first().click(); await page.waitForSelector('.tarea-detalle')
    await falta('.d-scrim.quieta', 'la hoja sin animación dentro del foco')
    await page.locator('.d-scrim').last().locator('.d-sheet-head .d-x').click(); await page.waitForTimeout(300)
    await page.locator('.fb-lista .fb-resto > summary').click(); await page.locator('.fb-resto').scrollIntoViewIfNeeded(); await foto('foco-cajon-resto', false)
    await falta('.fb-resto[open] li:has-text("Preparar la exposición")', 'el resto de hoy en el cajón')
    const anima = await page.evaluate(() => [...document.querySelectorAll('.fb-lista *')].filter(el => { const s = getComputedStyle(el); return s.animationName !== 'none' && s.animationDuration !== '0s' }).map(el => el.className).slice(0, 3))
    if (anima.length) fallas.push(`${ancho}: algo anima dentro del cajón: ${anima.join(', ')}`)
  }
  await ctx.close()
}
await browser.close(); await server.close()
console.log(fallas.length ? fallas.join('\n') : 'Sin desbordes ni errores.')
process.exit(fallas.length ? 1 : 0)
