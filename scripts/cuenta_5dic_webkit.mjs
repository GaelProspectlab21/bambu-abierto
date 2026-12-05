// 5-dic-2026: lo nuevo que pide cuenta, con la nube SIMULADA (Playwright contesta lo que pediría Supabase; no toca
// producción). Amigos: llegas por el link de un amigo y ya está buscado (un toque: Mandar solicitud). Ajustes: Ideas y
// bugs manda a bambu_sugerencias y lista lo tuyo. WebKit a 390 y 320, falla si algo se sale o hay errores.
// Uso: node scripts/cuenta_5dic_webkit.mjs <carpeta>
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'

const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { webkit } = require('playwright')
const out = process.argv[2] || 'cuenta-5dic'
await mkdir(out, { recursive: true })
const NUBE = 'http://127.0.0.1:5198', PUERTO = 5194
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: PUERTO, strictPort: true },
  define: { 'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(NUBE), 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify('sb_publishable_prueba') } })
await server.listen()
const browser = await webkit.launch()
const fallas = []
const falla = m => { console.log('  FALLA', m); fallas.push(m) }

const YO = '00000000-0000-4000-8000-00000000000a', KIKI = '00000000-0000-4000-8000-00000000000b'
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url')
const usuario = { id: YO, aud: 'authenticated', role: 'authenticated', email: 'yo@prueba.invalid', user_metadata: { display_name: 'Gael' }, app_metadata: {}, created_at: '2026-11-01T00:00:00Z' }
const sesion = { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: YO, role: 'authenticated', exp: 4102444800 })}.firma`, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, user: usuario }
const CODIGO_KIKI = 'KQ7M4PXA'

function nubeDe(estado) {
  return async route => {
    const req = route.request(), u = new URL(req.url()), p = u.pathname, m = req.method()
    const uno = /vnd\.pgrst\.object/.test(req.headers().accept ?? '')
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': '*', 'content-range': '0-0/0' }, body: JSON.stringify(body) })
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } })
    if (p === '/auth/v1/user') return json(usuario)
    if (p === '/auth/v1/token') return json(sesion)
    if (p === '/rest/v1/bambu_perfiles') {
      if (m !== 'GET') return json([], 201)
      const yo = { user_id: YO, codigo_amigo: 'GAEL2345', apodo: 'Gael', avatar: 1, racha: 3, estadisticas: {} }
      if (u.searchParams.get('user_id') === `eq.${YO}`) return json(uno ? yo : [yo])
      return json([yo])
    }
    if (p === '/rest/v1/rpc/bambu_buscar_por_codigo') { estado.porCodigo = (estado.porCodigo ?? 0) + 1; return json([{ apodo: 'Kiki', avatar: 3 }]) }
    if (p === '/rest/v1/rpc/bambu_buscar_por_apodo') return json([])
    if (p === '/rest/v1/rpc/bambu_directorio') return json([])
    if (p === '/rest/v1/bambu_amistades') return json([])
    if (p === '/rest/v1/bambu_sugerencias') {
      if (m === 'POST') { const b = JSON.parse(req.postData() || '{}'); estado.mandadas.push(b); return json([], 201) }
      return json(estado.mandadas.map((b, i) => ({ id: `s${i}`, tipo: b.tipo, texto: b.texto, estado: 'nueva', respuesta: null, created_at: '2026-12-08T16:00:00Z' })).reverse())
    }
    if (p.startsWith('/rest/v1/rpc/')) return json(null)
    return json(p.startsWith('/functions/') ? {} : [])
  }
}

async function siembra(page) {
  await page.evaluate(async ([yo, s]) => {
    const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
    const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
    setStorageScope(yo)
    await saveAppData(normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael', onboardingComplete: true },
      settings: { ...EMPTY_DATA.settings, age: 13, legal: { version: '2026-11-26', fecha: '2026-11-30T12:00:00Z', salud: true } } }))
    localStorage.setItem('sb-127-auth-token', JSON.stringify(s))
  }, [YO, sesion])
}

async function mide(page, donde) {
  const r = await page.evaluate(() => {
    const vw = innerWidth, malos = []
    for (const el of document.querySelectorAll('body *')) {
      const b = el.getBoundingClientRect(), s = getComputedStyle(el)
      if (!b.width || s.visibility === 'hidden' || s.display === 'none' || s.opacity === '0') continue
      let rec = false
      for (let p = el.parentElement; p && p !== document.body && !rec; p = p.parentElement) { const ps = getComputedStyle(p); if (ps.overflowX !== 'visible' || ps.opacity === '0') rec = true }
      if (!rec && (b.right > vw + 1 || b.left < -1)) malos.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} ${Math.round(b.left)}..${Math.round(b.right)}`)
    }
    return [...new Set(malos)].slice(0, 5)
  })
  if (r.length) falla(`${donde}: se sale ${r.join(', ')}`)
}

for (const ancho of [390, 320]) {
  console.log(`== ${ancho}`)
  const estado = { mandadas: [] }
  const ctx = await browser.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  await page.route(`${NUBE}/**`, nubeDe(estado))
  // WebKit corta la sincronización a medias cuando el script navega y lo reporta como "access control checks": es del recorrido, no de la app.
  page.on('pageerror', e => { if (!/access control checks/.test(e.message)) falla(`${ancho} error: ${e.message}`) })
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource|WebSocket|access control checks/.test(m.text())) falla(`${ancho} consola: ${m.text().slice(0, 160)}`) })
  await page.clock.setFixedTime(new Date('2026-12-08T10:30:00-06:00'))
  await page.goto(`http://127.0.0.1:${PUERTO}/`); await page.waitForTimeout(800)
  await siembra(page)
  const foto = async (n, completo = false) => { await page.waitForTimeout(700); await mide(page, `${n} ${ancho}`); await page.screenshot({ path: join(out, `${n}-${ancho}.png`), fullPage: completo }) }
  const cerrar = async () => { for (const x of await page.locator('.d-scrim .d-x').all()) await x.click().catch(() => undefined) }

  // Amigos: el link de Kiki abre Amigos con Kiki ya buscado.
  await page.goto(`http://127.0.0.1:${PUERTO}/?amigo=${CODIGO_KIKI}`)
  await page.waitForSelector('.d-page', { timeout: 20000 }); await cerrar()
  const mandar = page.getByRole('button', { name: 'Mandar solicitud' })
  await mandar.first().waitFor({ timeout: 15000 }).catch(() => falla(`${ancho}: el link no buscó solo a Kiki`))
  console.log('  amigos por link:', estado.porCodigo ?? 0, 'búsqueda(s);', await mandar.count(), 'botón(es) Mandar solicitud')
  if ((estado.porCodigo ?? 0) > 1) falla(`${ancho}: buscó ${estado.porCodigo} veces (debe ser 1)`)
  await foto('amigos-link', true)

  // Ajustes: Ideas y bugs con cuenta.
  await page.goto(`http://127.0.0.1:${PUERTO}/?ir=ajustes`)
  await page.waitForSelector('#ideas-y-bugs', { timeout: 20000 }); await cerrar()
  await page.locator('#ideas-y-bugs summary').click(); await page.waitForTimeout(300)
  await page.getByRole('tab', { name: 'Algo falla' }).click()
  await page.getByLabel('Describe el bug').fill('Toqué Guardar en Comida y no se guardó la cena.')
  await page.locator('#ideas-y-bugs').getByRole('button', { name: 'Mandar', exact: true }).click()
  await page.locator('.sug-mias li').first().waitFor({ timeout: 10000 }).catch(() => falla(`${ancho}: lo mandado no aparece en la lista`))
  console.log('  mandado:', JSON.stringify(estado.mandadas[0] ?? null))
  const b = estado.mandadas[0]
  if (!b || b.tipo !== 'bug' || !/Comida/.test(b.texto) || 'estado' in b || 'user_id' in b) falla(`${ancho}: el insert no es el esperado (${JSON.stringify(b)})`)
  console.log('  lista:', (await page.locator('.sug-mias').innerText().catch(() => '')).replace(/\n+/g, ' | '))
  await page.locator('#ideas-y-bugs').scrollIntoViewIfNeeded(); await foto('ajustes-ideas-cuenta')
  await ctx.close()
}
await browser.close(); await server.close()
console.log(fallas.length ? `FALLAS: ${fallas.length}\n` + fallas.join('\n') : 'TODO BIEN')
process.exit(fallas.length ? 1 : 0)
