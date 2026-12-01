// Recorrido de Retos con amigos con la nube SIMULADA: Playwright contesta lo que pediría Supabase, así que
// no toca producción ni hace falta una cuenta. Ves la entrada en Entrenar, la lista de retos, el reto nuevo y
// el resultado con el ganador, a 390 y 320 px en WebKit (como el iPhone). Falla si algo se sale de la
// pantalla o hay errores de consola.
// Uso: node scripts/retos_webkit.mjs <carpeta_salida>
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'

const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { webkit } = require('playwright')
const out = process.argv[2] || 'retos-webkit'
await mkdir(out, { recursive: true })
const NUBE = 'http://127.0.0.1:5199', PUERTO = 5184
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: PUERTO, strictPort: true },
  define: { 'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(NUBE), 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify('sb_publishable_prueba') } })
await server.listen()
const browser = await webkit.launch()
const fallas = []

const YO = '00000000-0000-4000-8000-00000000000a', KIKI = '00000000-0000-4000-8000-00000000000b', CARO = '00000000-0000-4000-8000-00000000000c', BETO = '00000000-0000-4000-8000-00000000000d'
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url')
const usuario = { id: YO, aud: 'authenticated', role: 'authenticated', email: 'yo@prueba.invalid', user_metadata: { display_name: 'Gael' }, app_metadata: {}, created_at: '2026-11-01T00:00:00Z' }
const sesion = { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: YO, role: 'authenticated', exp: 4102444800 })}.firma`, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, user: usuario }
const H = 3600000, ahora = Date.now(), iso = ms => new Date(ms).toISOString()
const reto = (id, de, participantes, tipo, ejercicio, marcas, hace, movido = hace) => ({ id, de, participantes, tipo, ejercicio, marcas, marcado: {}, creado: iso(ahora - hace), movido: iso(ahora - movido) })
const RETOS = [
  reto('r1', KIKI, [KIKI, YO, CARO], 'reps', 'Lagartijas', { [KIKI]: 32 }, 3 * H),
  reto('r2', YO, [YO, CARO], 'aguante', 'Plancha', { [YO]: 95, [CARO]: 80 }, 20 * H, H),
  reto('r3', YO, [YO, KIKI], 'reps', 'Sentadillas', { [YO]: 40 }, H),
  reto('r4', CARO, [CARO, YO], 'cindy', 'Cindy', { [CARO]: 382, [YO]: 300 }, 30 * H, 26 * H),
]
const DIR = [{ uid: YO, apodo: 'Gael', avatar: 1, nivel: 4, privada: false, siguiendo: [KIKI, CARO] }, { uid: KIKI, apodo: 'Kiki', avatar: 3, nivel: 5, privada: false, siguiendo: [YO] }, { uid: CARO, apodo: 'Caro', avatar: 5, nivel: 2, privada: false, siguiendo: [YO] }, { uid: BETO, apodo: 'Beto', avatar: 2, nivel: 0, privada: true, siguiendo: [] }]
const PERFILES = DIR.filter(d => d.uid !== YO).map(d => ({ user_id: d.uid, apodo: d.apodo, avatar: d.avatar, nivel: d.nivel, racha: 3, xp_semana: 40, reps_semana: 120, records: {}, privado: false, estadisticas: {}, updated_at: iso(ahora - H) }))

async function nube(route) {
  const u = new URL(route.request().url()), p = u.pathname
  const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': '0-0/0' }, body: JSON.stringify(body) })
  if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } })
  if (p === '/auth/v1/user') return json(usuario)
  if (p === '/auth/v1/token') return json(sesion)
  if (p === '/rest/v1/rpc/bambu_directorio') return json(DIR)
  if (p === '/rest/v1/bambu_perfiles') return json(u.searchParams.get('select') === '*' ? PERFILES : [])
  if (p === '/rest/v1/bambu_retos') return json(RETOS)
  if (p === '/rest/v1/rpc/bambu_crear_reto') return json('r9')
  if (p.startsWith('/rest/v1/rpc/')) return json(null)
  return json(p.startsWith('/functions/') ? {} : [])
}

async function siembra(page) {
  await page.evaluate(async ([yo, kiki, caro, llave, s]) => {
    const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
    const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
    setStorageScope(yo)
    await saveAppData(normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael', onboardingComplete: true },
      settings: { ...EMPTY_DATA.settings, age: 13, footballDays: [1, 3, 5], legal: { version: '2026-11-26', fecha: '2026-11-30T12:00:00Z', salud: true } } }))
    localStorage.setItem('bambu.retos.felicitados', JSON.stringify(['r2']))
    localStorage.setItem(llave, JSON.stringify(s))
  }, [YO, KIKI, CARO, 'sb-127-auth-token', sesion])
}

async function mide(page, nombre) {
  const r = await page.evaluate(() => {
    const vw = innerWidth, malos = []
    for (const el of document.querySelectorAll('body *')) {
      const b = el.getBoundingClientRect(), s = getComputedStyle(el)
      if (!b.width || s.visibility === 'hidden' || s.display === 'none') continue
      // Lo invisible no cuenta: el switch de haptic.ts vive a propósito en -100 px con opacidad 0.
      let recortado = s.opacity === '0'
      for (let p = el.parentElement; p && p !== document.body && !recortado; p = p.parentElement) { const ps = getComputedStyle(p); if (ps.overflowX !== 'visible' || ps.opacity === '0') recortado = true }
      if (!recortado && (b.right > vw + 1 || b.left < -1)) malos.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} ${Math.round(b.left)}..${Math.round(b.right)}`)
    }
    return malos.slice(0, 5)
  })
  if (r.length) fallas.push(`${nombre}: se sale ${r.join(', ')}`)
}

for (const ancho of [390, 320]) {
  const ctx = await browser.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2 })
  const page = await ctx.newPage()
  await page.route(`${NUBE}/**`, nube)
  page.on('pageerror', e => fallas.push(`${ancho} error: ${e.message}`))
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource|WebSocket|access control checks/.test(m.text())) fallas.push(`${ancho} consola: ${m.text().slice(0, 160)}`) })
  await page.goto(`http://127.0.0.1:${PUERTO}/`)
  await page.waitForTimeout(800)
  await siembra(page)
  const foto = async (n, completo = true) => { await page.waitForTimeout(900); await mide(page, `${n} ${ancho}`); await page.screenshot({ path: join(out, `${n}-${ancho}.png`), fullPage: completo }) }
  const ir = async (s, modo) => {
    if (modo) await page.evaluate(m => localStorage.setItem('bambu.entreno.modo', m), modo)
    await page.goto(`http://127.0.0.1:${PUERTO}/?ir=${s}`)
    await page.waitForSelector('.d-page', { timeout: 15000 }).catch(async e => { await page.screenshot({ path: join(out, `atorado-${ancho}.png`) }); throw e })
    for (const x of await page.locator('.d-scrim .d-x').all()) await x.click().catch(() => undefined)
  }
  await ir('entrenar', 'rutina'); await page.waitForSelector('.d-reto-aviso', { timeout: 15000 }); await foto('entrenar', false)
  await page.locator('.d-reto-aviso').click(); await page.waitForSelector('.d-duelos', { timeout: 15000 }); await foto('retos')
  await page.locator('.d-duelo.gane .d-am-who').click(); await page.waitForSelector('.d-reto-festejo'); await foto('ganaste', false)
  await page.getByRole('button', { name: 'Cerrar' }).click(); await page.waitForTimeout(400)
  await page.locator('.d-duelo.terminado .d-am-who').first().click(); await foto('perdiste', false)
  await page.getByRole('button', { name: 'Cerrar' }).click(); await page.waitForTimeout(400)
  await page.getByRole('button', { name: 'Retar', exact: true }).click(); await page.waitForSelector('.d-reto-tipos')
  const chips = await page.locator('.d-sheet .d-chips').last().locator('button').allInnerTexts()
  if (chips.includes('Beto') || !chips.includes('Kiki') || !chips.includes('Caro')) fallas.push(`${ancho}: para retar salen ${chips.join(', ')} (debe ser Todos, Kiki y Caro; Beto está pendiente)`)
  await foto('nuevo', false)
  await ctx.close()
}
await browser.close(); await server.close()
console.log(fallas.length ? fallas.join('\n') : 'Sin desbordes ni errores.')
process.exit(fallas.length ? 1 : 0)
