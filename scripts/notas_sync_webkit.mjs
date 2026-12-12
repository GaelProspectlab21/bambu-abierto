// La nota de una tarea viaja entre dos dispositivos: un iPhone (WebKit, 390 px) y una compu (Chromium, 1280 px)
// con la MISMA cuenta y una nube SIMULADA en memoria (bambu_records + bambu_push, la forma de siempre). No toca
// producción. Prueba:
//  1. Nota nueva en el celular -> llega a la compu.
//  2. La compu edita esa nota y agrega un paso -> llega al celular.
//  3. El celular tenía la hoja abierta SIN tocarla mientras la compu editaba: la hoja se actualiza sola y, al
//     cerrarla, no pisa lo de la compu con la versión vieja.
// Uso: node scripts/notas_sync_webkit.mjs <carpeta>
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'

const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { webkit, chromium, devices } = require('playwright')
const out = process.argv[2] || 'notas-sync'
await mkdir(out, { recursive: true })
const NUBE = 'http://127.0.0.1:5198', PUERTO = 5183, HOY = '2026-12-11'
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: PUERTO, strictPort: true },
  define: { 'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(NUBE), 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify('sb_publishable_prueba') } })
await server.listen()
const fallas = []

const YO = '00000000-0000-4000-8000-00000000000a'
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url')
const usuario = { id: YO, aud: 'authenticated', role: 'authenticated', email: 'yo@prueba.invalid', user_metadata: { display_name: 'Gael' }, app_metadata: {}, created_at: '2026-11-01T00:00:00Z' }
const sesion = { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: YO, role: 'authenticated', exp: 4102444800 })}.firma`, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, user: usuario }

// La nube: una fila por registro, con seq creciente como la tabla real. Gana la hora de cliente más nueva.
const filas = new Map()
let seq = 0
async function nube(route) {
  const req = route.request(), u = new URL(req.url()), p = u.pathname
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' }
  const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { ...cors, 'content-range': '0-0/0' }, body: JSON.stringify(body) })
  if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
  if (p === '/auth/v1/user') return json(usuario)
  if (p === '/auth/v1/token') return json(sesion)
  if (p === '/rest/v1/rpc/bambu_push') {
    for (const r of JSON.parse(req.postData() || '{}').p_records ?? []) {
      const llave = `${r.collection}/${r.id}`, ya = filas.get(llave)
      if (ya && ya.client_updated_at > r.clientUpdatedAt) continue
      filas.set(llave, { collection: r.collection, id: r.id, payload: r.payload ?? {}, deleted: !!r.deleted, client_updated_at: r.clientUpdatedAt, seq: ++seq })
    }
    return json(null)
  }
  if (p === '/rest/v1/bambu_records') {
    const desde = Number((u.searchParams.get('seq') ?? 'gt.0').replace('gt.', ''))
    return json([...filas.values()].filter(f => f.seq > desde).sort((a, b) => a.seq - b.seq).slice(0, 1000))
  }
  if (p.startsWith('/rest/v1/rpc/')) return json(null)
  return json(p.startsWith('/functions/') ? {} : [])
}

async function dispositivo(motor, opciones, nombre) {
  const browser = await motor.launch()
  const ctx = await browser.newContext({ ...opciones, reducedMotion: 'reduce' })
  await ctx.route(`${NUBE}/**`, nube)
  await ctx.route('**/*', r => { const h = new URL(r.request().url()).host; return h === `127.0.0.1:${PUERTO}` || h === '127.0.0.1:5198' ? r.fallback() : r.abort() })
  const page = await ctx.newPage()
  page.on('pageerror', e => fallas.push(`${nombre} error: ${e.message}`))
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource|WebSocket|access control checks|ERR_FAILED/.test(m.text())) fallas.push(`${nombre} consola: ${m.text().slice(0, 160)}`) })
  await page.clock.install({ time: new Date(`${HOY}T11:00:00-06:00`) })
  await page.goto(`http://127.0.0.1:${PUERTO}/`)
  await page.evaluate(([llave, s]) => { localStorage.setItem(llave, JSON.stringify(s)) }, ['sb-127-auth-token', sesion])
  return { browser, page, nombre }
}
const ir = async d => {
  await d.page.goto(`http://127.0.0.1:${PUERTO}/?ir=tareas`)
  await d.page.waitForSelector('li:has-text("Revisar el documento")', { timeout: 20000 }).catch(async e => { await d.page.screenshot({ path: join(out, `atorado-${d.nombre}.png`) }); throw e })
  for (const x of await d.page.locator('.d-scrim .d-x').all()) await x.click().catch(() => undefined)
}
// Volver a la app (foco de ventana) es lo que hace que un dispositivo baje lo nuevo sin esperar los 20 s.
const despierta = d => d.page.evaluate(() => window.dispatchEvent(new Event('focus')))
const espera = async (d, que, fn, ms = 15000) => {
  const fin = Date.now() + ms
  for (;;) {
    await despierta(d); await d.page.waitForTimeout(700)
    if (await fn().catch(() => false)) return true
    if (Date.now() > fin) { fallas.push(`${d.nombre}: no llegó ${que}`); await d.page.screenshot({ path: join(out, `no-llego-${d.nombre}.png`) }); return false }
  }
}
const cerrarHoja = d => d.page.locator('.d-scrim').last().locator('.d-sheet-head .d-x').click()
const notaDe = (d, tarea) => d.page.locator(`li:has-text("${tarea}") .tarea-nota-texto`).first().innerText()

const cel = await dispositivo(webkit, devices['iPhone 13'], 'celular')
const compu = await dispositivo(chromium, { viewport: { width: 1280, height: 800 } }, 'compu')
try {
  // La cuenta ya tiene dos tareas: una con nota y otra sin nota.
  await cel.page.evaluate(async ([hoy, yo]) => {
    const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
    const { toRecords } = await import('/src/lib/records.ts')
    const { remoto } = await import('/src/lib/nube.ts')
    const t = (id, text, extra = {}) => ({ id, text, status: 'pending', minutes: 25, level: null, updatedAt: 1, dueDate: hoy, ...extra })
    const data = normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael', north: 'x', onboardingComplete: true },
      settings: { ...EMPTY_DATA.settings, age: 13, legal: { version: '2026-11-26', fecha: '2026-11-30T12:00:00Z', salud: true } },
      tasks: [t('t-nota', 'Revisar el documento de ciencias', { notes: 'Abre el doc y revisa la sección 2.' }), t('t-sola', 'Llamar a mi abuela')] })
    await remoto(yo).push(toRecords(data, 1000))
  }, [HOY, YO])
  await ir(cel); await ir(compu)

  // 1. Nota nueva en el celular.
  await cel.page.getByRole('button', { name: 'Opciones de Llamar a mi abuela' }).click(); await cel.page.waitForSelector('.tarea-detalle')
  await cel.page.locator('.tarea-nota-campo').fill('Desde el celular: su número está en contactos como Abuela Lupe.')
  await cerrarHoja(cel); await cel.page.waitForTimeout(2500)
  await espera(compu, 'la nota del celular', async () => {
    const marca = compu.page.locator('li:has-text("Llamar a mi abuela") .tarea-nota > summary')
    if (!(await marca.count())) return false
    if (!(await compu.page.locator('li:has-text("Llamar a mi abuela") .tarea-nota[open]').count())) await marca.click()
    return (await notaDe(compu, 'Llamar a mi abuela')).includes('Abuela Lupe')
  })
  await compu.page.screenshot({ path: join(out, '1-compu-recibe.png') })

  // 2 y 3. El celular abre la hoja de la otra tarea y NO la toca; la compu edita la nota y agrega un paso.
  await cel.page.getByRole('button', { name: 'Opciones de Revisar el documento' }).click(); await cel.page.waitForSelector('.tarea-detalle')
  await compu.page.getByRole('button', { name: 'Opciones de Revisar el documento' }).click(); await compu.page.waitForSelector('.tarea-detalle')
  await compu.page.locator('.tarea-nota-campo').fill('Editada en la compu: ya está la sección 3 también.')
  await compu.page.locator('.tarea-detalle input[aria-label="Agregar un paso"]').fill('Mandar dudas a Ricardo')
  await compu.page.locator('.tarea-detalle input[aria-label="Agregar un paso"]').press('Enter')
  await cerrarHoja(compu); await compu.page.waitForTimeout(2500)
  await espera(cel, 'lo de la compu a la hoja abierta', async () => (await cel.page.locator('.tarea-nota-campo').inputValue()).startsWith('Editada en la compu'))
  await cel.page.screenshot({ path: join(out, '2-celular-hoja-se-actualiza.png') })
  await cerrarHoja(cel); await cel.page.waitForTimeout(2500)
  await espera(cel, 'la nota y el paso a la lista del celular', async () => {
    const marca = await cel.page.locator('li:has-text("Revisar el documento") .tarea-nota > summary').innerText()
    if (!/0 de 1 paso/i.test(marca)) return false
    if (!(await cel.page.locator('li:has-text("Revisar el documento") .tarea-nota[open]').count())) await cel.page.locator('li:has-text("Revisar el documento") .tarea-nota > summary').click()
    return (await notaDe(cel, 'Revisar el documento')).startsWith('Editada en la compu')
  })
  await cel.page.screenshot({ path: join(out, '3-celular-recibe.png') })
  // Cerrar la hoja sin tocarla no pisó nada: la nube y la compu siguen con la versión de la compu.
  await compu.page.waitForTimeout(1500); await despierta(compu); await compu.page.waitForTimeout(1500)
  const enNube = filas.get('task/t-nota')?.payload.notes ?? ''
  if (!enNube.startsWith('Editada en la compu')) fallas.push(`la nube quedó con "${enNube.slice(0, 50)}": el celular pisó la edición de la compu`)
  if (await compu.page.locator('li:has-text("Revisar el documento") .tarea-nota[open]').count() === 0) await compu.page.locator('li:has-text("Revisar el documento") .tarea-nota > summary').click()
  const enCompu = await notaDe(compu, 'Revisar el documento')
  if (!enCompu.startsWith('Editada en la compu')) fallas.push(`la compu quedó con "${enCompu.slice(0, 50)}"`)
  await compu.page.screenshot({ path: join(out, '4-compu-final.png') })
  console.log(`nube: ${filas.size} filas, seq ${seq}; t-nota = "${enNube}"; t-sola = "${filas.get('task/t-sola')?.payload.notes}"`)
} finally { await cel.browser.close(); await compu.browser.close(); await server.close() }
console.log(fallas.length ? fallas.join('\n') : 'La nota viaja en los dos sentidos y una hoja abierta no pisa lo de la otra compu.')
process.exit(fallas.length ? 1 : 0)
