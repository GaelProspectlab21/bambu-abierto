// 5-dic-2026 (tarde): recorrido de "otras ligas" en WebKit a 390 y 320. Sin tocar producción.
// A) Local: el plato nuevo de Comida, Tuyos al buscar, editar un movimiento de Finanzas, Diagnóstico y renombrar una tarea.
// B) Nube SIMULADA: Amigos con Kiki y Ana (rival, podio, puntos de hoy, campeón, te chocó los cinco y chocar).
// Falla si algo se sale de la pantalla, si hay errores o si falta lo que se prometió. Uso: node scripts/otras_ligas_webkit.mjs <carpeta>
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'

const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { webkit } = require('playwright')
const out = process.argv[2] || 'otras-ligas'
await mkdir(out, { recursive: true })
const HOY = '2026-12-08', LUNES = '2026-12-07'
const fallas = []
const falla = m => { console.log('  FALLA', m); fallas.push(m) }
const browser = await webkit.launch()

async function servidor(puerto, nube) {
  const define = nube
    ? { 'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(nube), 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify('sb_publishable_prueba') }
    : { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' }
  const s = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: puerto, strictPort: true }, define })
  await s.listen()
  return s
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

function vigila(page, ancho) {
  page.on('pageerror', e => { if (!/access control checks/.test(e.message)) falla(`${ancho} error: ${e.message}`) })
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource|WebSocket|access control checks/.test(m.text())) falla(`${ancho} consola: ${m.text().slice(0, 160)}`) })
}

// ── A) Local ─────────────────────────────────────────────────────────────
const A = 5195
const sa = await servidor(A)
for (const ancho of [390, 320]) {
  console.log(`== local ${ancho}`)
  const ctx = await browser.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2 })
  const page = await ctx.newPage()
  vigila(page, ancho)
  await page.clock.setFixedTime(new Date(`${HOY}T13:30:00-06:00`))
  await page.goto(`http://127.0.0.1:${A}/`); await page.waitForTimeout(800)
  await page.evaluate(async hoy => {
    const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
    const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
    const F = await import('/src/lib/finanzas.ts')
    setStorageScope('local')
    const ayer = '2026-12-07'
    let d = normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael', onboardingComplete: true },
      settings: { ...EMPTY_DATA.settings, age: 13, legal: { version: '2026-11-26', fecha: '2026-11-30T12:00:00Z', salud: true } },
      tasks: [{ id: 't1', text: 'Exposicion de ciencias', status: 'pending', minutes: 25, updatedAt: Date.now(), dueDate: hoy }, { id: 't2', text: 'Pagar el internet', status: 'pending', minutes: 10, updatedAt: Date.now(), dueDate: '2026-12-05' }],
      meals: [
        { id: 'm1', day: ayer, at: Date.now() - 86400000, slot: 'comida', items: [{ name: 'Torta de la esquina', qty: 1, unit: 'porción', kcal: 520, protein: 24, group: 'platillo' }] },
        { id: 'm2', day: ayer, at: Date.now() - 80000000, slot: 'cena', items: [{ name: 'Torta de la esquina', qty: 1, unit: 'porción', kcal: 520, protein: 24, group: 'platillo' }, { name: 'Huevo', qty: 2, unit: 'pieza', kcal: 144, protein: 12.6, group: 'proteina', foodId: 'huevo' }] },
      ] })
    d = F.guardarCuenta(d, { nombre: 'Efectivo', tipo: 'efectivo', saldo: 50000 })
    d = F.guardarMov(d, { tipo: 'gasto', monto: 6500, cuenta: d.cuentas[0].id, categoria: 'Salidas', nota: 'Tacos con Ricardo', day: ayer })
    await saveAppData(d)
    localStorage.setItem('bambu.legacy-owner.v1', 'local')
  }, HOY)
  const foto = async (n, completo = false) => { await page.waitForTimeout(600); await mide(page, `${n} ${ancho}`); await page.screenshot({ path: join(out, `${n}-${ancho}.png`), fullPage: completo }) }

  // El plato nuevo: se dispara el festejo con un plato de verdad. La cifra son las kcal del día (también en crecimiento).
  await page.goto(`http://127.0.0.1:${A}/?ir=comida`); await page.waitForTimeout(1500)
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('bambu:celebrate', { detail: { kind: 'meta', title: '¡Llegaste a tu energía para crecer!', text: 'Tu cuerpo tiene con qué entrenar, crecer y recuperarse.',
    cifra: { valor: 2140, unidad: 'kcal hoy' }, plato: [{ label: 'Proteína', color: 'var(--d-green)', pct: 34 }, { label: 'Granos', color: 'var(--d-gold)', pct: 28 }, { label: 'Fruta y verdura', color: 'var(--d-leaf-2)', pct: 14 }, { label: 'Lácteos', color: 'var(--d-silver)', pct: 10 }, { label: 'Platillos y más', color: 'var(--d-bronze)', pct: 14 }],
    tiempos: [{ label: 'Desayuno', ok: true }, { label: 'Comida', ok: true }, { label: 'Cena', ok: true }, { label: 'Colación', ok: false }], extra: 'Y también tu proteína: 62 g' } })))
  await page.waitForTimeout(450); await page.screenshot({ path: join(out, `plato-medio-${ancho}.png`) })
  await page.waitForTimeout(2400)
  const plato = await page.evaluate(() => ({ reb: document.querySelectorAll('.mm-rebanada').length, cifra: document.querySelector('.mm-cifra b')?.textContent, tiempos: document.querySelectorAll('.mm-tiempos li.ok').length, kcal: /kcal hoy/.test(document.querySelector('.meta-moment')?.textContent ?? '') }))
  console.log('  plato:', JSON.stringify(plato))
  if (plato.reb !== 5 || plato.cifra !== '2,140' || plato.tiempos !== 3) falla(`plato ${ancho}: ${JSON.stringify(plato)}`)
  if (!plato.kcal) falla(`plato ${ancho}: no enseña las kcal del día`)
  await foto('plato')
  await page.locator('.meta-moment .sm-go').click()

  // Tuyos: lo que anotaste a mano sale primero y se encuentra al buscar.
  await page.locator('.d-comida .d-btn.green').first().click(); await page.waitForTimeout(500)
  await page.getByRole('tab', { name: 'Buscar' }).click(); await page.waitForTimeout(300)
  const hint = await page.locator('.food-hint').first().textContent()
  if (!/Lo que más comes/.test(hint ?? '')) falla(`tuyos ${ancho}: no dice "Lo que más comes" (${hint})`)
  await foto('comida-tuyos')
  await page.locator('.food-search').fill('esquina'); await page.waitForTimeout(300)
  const tuyo = await page.locator('.food-results .food-tuyo').count()
  if (!tuyo) falla(`tuyos ${ancho}: buscar "esquina" no encuentra la torta como Tuyo`)
  await page.locator('.food-results button').first().click()
  const enPlato = await page.locator('.food-cart li').count()
  if (enPlato !== 1) falla(`tuyos ${ancho}: no llegó al plato`)
  await foto('comida-buscar-tuyo')
  await page.keyboard.press('Escape')

  // Finanzas: tocar un movimiento abre la edición con el monto y Borrar.
  await page.goto(`http://127.0.0.1:${A}/?ir=finanzas`); await page.waitForTimeout(1500)
  const fila = page.locator('button.fin-mov').first()
  if (!(await fila.count())) falla(`finanzas ${ancho}: los movimientos no son tocables`)
  else {
    await fila.scrollIntoViewIfNeeded(); await fila.click(); await page.waitForTimeout(500)
    const hoja = await page.evaluate(() => document.querySelector('.d-scrim, .ql-scrim')?.textContent ?? '')
    if (!/Guardar cambios/.test(hoja) || !/Borrar/.test(hoja) || !/65/.test(hoja)) falla(`finanzas ${ancho}: la hoja de editar no trae Guardar cambios y Borrar (${hoja.slice(0, 90)})`)
    await foto('finanzas-editar')
    await page.keyboard.press('Escape')
  }

  // Ajustes: el Diagnóstico abre con versión, revisión de datos y botones.
  await page.goto(`http://127.0.0.1:${A}/?ir=ajustes`); await page.waitForTimeout(1500)
  const diag = page.locator('details.diag > summary').first()
  if (!(await diag.count())) falla(`ajustes ${ancho}: no hay Diagnóstico`)
  else {
    await diag.scrollIntoViewIfNeeded(); await diag.click(); await page.waitForTimeout(500)
    await diag.evaluate(el => el.scrollIntoView({ block: 'start' }))
    const abierto = await page.locator('details.diag').evaluate(el => el.open)
    if (!abierto) falla(`ajustes ${ancho}: Diagnóstico no abre`)
    const txt = await page.locator('details.diag').textContent()
    if (!/Revisar|Copiar|Sincronizar|registros/i.test(txt ?? '')) falla(`ajustes ${ancho}: Diagnóstico sin contenido (${(txt ?? '').slice(0, 80)})`)
    await foto('ajustes-diagnostico')
  }

  // Tareas: el texto se corrige desde los tres puntos; la portada avisa la atrasada.
  await page.goto(`http://127.0.0.1:${A}/?ir=tareas`); await page.waitForTimeout(1500)
  const sub = await page.locator('.cabecera .d-hero-text span').first().textContent()
  if (!/atrasada/.test(sub ?? '')) falla(`tareas ${ancho}: la portada no avisa la atrasada (${sub})`)
  await page.getByRole('button', { name: 'Opciones de Exposicion de ciencias' }).click(); await page.waitForTimeout(300)
  // 11-dic: se renombra en el título de la hoja de la tarea y se guarda al cerrarla.
  await page.locator('.tarea-titulo').fill('Exposición de ciencias: el sistema solar')
  await page.locator('.d-scrim .d-sheet-head .d-x').click(); await page.waitForTimeout(300)
  if (!(await page.getByText('Exposición de ciencias: el sistema solar').count())) falla(`tareas ${ancho}: no se renombró`)
  await foto('tareas-renombrada')
  await ctx.close()
}
await sa.close()

// ── B) Amigos con nube simulada ──────────────────────────────────────────
const NUBE = 'http://127.0.0.1:5199', B = 5196
const sb = await servidor(B, NUBE)
const YO = '00000000-0000-4000-8000-00000000000a', KIKI = '00000000-0000-4000-8000-00000000000b', ANA = '00000000-0000-4000-8000-00000000000c'
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url')
const usuario = { id: YO, aud: 'authenticated', role: 'authenticated', email: 'yo@prueba.invalid', user_metadata: { display_name: 'Gael' }, app_metadata: {}, created_at: '2026-11-01T00:00:00Z' }
const sesion = { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: YO, role: 'authenticated', exp: 4102444800 })}.firma`, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, user: usuario }
const huella = (de, para) => createHash('sha256').update(`bambu-choque:${de}>${para}>${HOY}`).digest().subarray(0, 6).toString('hex')
const perfiles = () => [
  { user_id: YO, codigo_amigo: 'GAEL2345', apodo: 'Gael', avatar: 1, racha: 3, estadisticas: { semanaDe: LUNES, puntos: 7, puntosPrev: 10, oros: 1, hoy: { dia: HOY, puntos: 2 } } },
  { user_id: KIKI, codigo_amigo: 'KQ7M4PXA', apodo: 'Kiki', avatar: 3, racha: 9, estadisticas: { semanaDe: LUNES, puntos: 9, puntosPrev: 20, oros: 2, hoy: { dia: HOY, puntos: 3 }, choques: { dia: HOY, h: [huella(KIKI, YO)] } } },
  { user_id: ANA, codigo_amigo: 'ANA77777', apodo: 'Ana', avatar: 2, racha: 1, estadisticas: { semanaDe: LUNES, puntos: 4, puntosPrev: 12, oros: 0 } },
]
function nube(estado) {
  return async route => {
    const req = route.request(), u = new URL(req.url()), p = u.pathname, m = req.method()
    const uno = /vnd\.pgrst\.object/.test(req.headers().accept ?? '')
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': '*', 'content-range': '0-0/0' }, body: JSON.stringify(body) })
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } })
    if (p === '/auth/v1/user') return json(usuario)
    if (p === '/auth/v1/token') return json(sesion)
    if (p === '/rest/v1/bambu_perfiles') {
      if (m === 'PATCH') { estado.parches.push(JSON.parse(req.postData() || '{}')); return json([], 200) }
      if (m !== 'GET') return json([], 201)
      const yo = perfiles()[0]
      if (u.searchParams.get('user_id') === `eq.${YO}`) return json(uno ? yo : [yo])
      return json(perfiles())
    }
    if (p === '/rest/v1/rpc/bambu_directorio') return json(perfiles().slice(1).map(x => ({ user_id: x.user_id, apodo: x.apodo, avatar: x.avatar, siguiendo: [YO], estado: 'aceptada' })))
    if (p === '/rest/v1/bambu_amistades') return json([])
    if (p.startsWith('/rest/v1/rpc/')) return json(null)
    return json(p.startsWith('/functions/') ? {} : [])
  }
}
for (const ancho of [390, 320]) {
  console.log(`== amigos ${ancho}`)
  const estado = { parches: [] }
  const ctx = await browser.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  await page.route(`${NUBE}/**`, nube(estado))
  vigila(page, ancho)
  await page.clock.setFixedTime(new Date(`${HOY}T10:30:00-06:00`))
  await page.goto(`http://127.0.0.1:${B}/`); await page.waitForTimeout(800)
  await page.evaluate(async ([yo, s]) => {
    const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
    const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
    setStorageScope(yo)
    await saveAppData(normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, age: 13, legal: { version: '2026-11-26', fecha: '2026-11-30T12:00:00Z', salud: true } } }))
    localStorage.setItem('sb-127-auth-token', JSON.stringify(s))
  }, [YO, sesion])
  await page.goto(`http://127.0.0.1:${B}/?ir=amigos`); await page.waitForTimeout(2500)
  const vista = await page.evaluate(() => ({
    titulo: document.querySelector('.cabecera h1')?.textContent, sub: document.querySelector('.cabecera .d-hero-text span')?.textContent,
    podio: document.querySelectorAll('.am-escalon').length, filas: document.querySelectorAll('.am-tabla:not(.fantasma) li').length,
    choque: document.querySelector('.am-choque p')?.textContent ?? '', campeon: document.querySelector('.am-campeon')?.textContent ?? '', retar: !!document.querySelector('.am-retar'),
  }))
  console.log('  amigos:', JSON.stringify(vista))
  if (vista.filas !== 3 || vista.podio !== 3) falla(`amigos ${ancho}: tabla o podio incompletos ${JSON.stringify(vista)}`)
  if (!/faltan \d+ puntos para pasar a Ana/.test(vista.sub ?? '')) falla(`amigos ${ancho}: el rival no es Ana, la de justo arriba (${vista.sub})`)
  const cuadra = await page.evaluate(() => { const yo = [...document.querySelectorAll('.am-tabla li.yo .am-pts b')].map(b => b.textContent)[0]; const port = [...document.querySelectorAll('.cab-datos div')].find(d => /Puntos/.test(d.textContent))?.querySelector('dd b')?.textContent; return { yo, port } })
  if (cuadra.yo !== cuadra.port) falla(`amigos ${ancho}: la portada (${cuadra.port}) no cuadra con tu fila (${cuadra.yo})`)
  if (!/Kiki/.test(vista.choque)) falla(`amigos ${ancho}: no avisa que Kiki te chocó los cinco`)
  if (!/ganó Kiki con 20/.test(vista.campeon)) falla(`amigos ${ancho}: campeón pasado mal (${vista.campeon})`)
  if (!vista.retar) falla(`amigos ${ancho}: no está Crear un reto`)
  await page.waitForTimeout(400); await mide(page, `amigos ${ancho}`)
  await page.screenshot({ path: join(out, `amigos-${ancho}.png`), fullPage: true })
  await page.getByRole('button', { name: 'Chocar los cinco con Ana' }).click(); await page.waitForTimeout(800)
  const hecho = await page.getByRole('button', { name: 'Ya le chocaste los cinco a Ana' }).count()
  const subio = estado.parches.some(x => x.estadisticas?.choques?.h?.includes(huella(YO, ANA)))
  if (!hecho || !subio) falla(`amigos ${ancho}: chocar con Ana no quedó (botón ${hecho}, nube ${subio})`)
  if (estado.parches.some(x => x.estadisticas && !('semanaDe' in x.estadisticas))) falla(`amigos ${ancho}: chocar borró tu semana publicada`)
  await page.screenshot({ path: join(out, `amigos-chocado-${ancho}.png`) })
  await page.getByRole('button', { name: 'Crear un reto' }).click(); await page.waitForTimeout(1200)
  const modo = await page.evaluate(() => localStorage.getItem('bambu.entreno.modo'))
  if (modo !== 'duelos') falla(`amigos ${ancho}: Crear un reto no abre Duelos (${modo})`)
  await page.screenshot({ path: join(out, `amigos-reto-${ancho}.png`) })
  await ctx.close()
}
await sb.close()
await browser.close()
if (fallas.length) { console.log(`\n${fallas.length} falla(s)`); process.exit(1) }
console.log('\nOtras ligas en pantalla: sin desbordes ni errores.')
