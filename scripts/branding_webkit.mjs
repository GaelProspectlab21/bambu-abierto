// 5-dic-2026: auditoría de branding. Abre cada sección en WebKit a 390 y 320 px con datos sembrados y el reloj fijo
// de día, saca captura completa y hace un inventario de lo que se sale del sistema Caña viva:
// cabecera (d-hero o no), cuántos verdes sólidos hay a la vista, sombras con blur, bordes de 1 px, mayúsculas
// gritadas, letra de los títulos y desbordes por elemento. Uso: node scripts/branding_webkit.mjs <carpeta>
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'

const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { webkit } = require('playwright')
const out = process.argv[2] || 'branding'
const SOLO = process.argv[3] ? process.argv[3].split(',') : null
await mkdir(out, { recursive: true })
const PORT = 5191
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: PORT, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await server.listen()
const browser = await webkit.launch()
const fallas = []
const HOY = '2026-12-08'

async function siembra(page, hoy) {
  await page.evaluate(async hoy => {
    const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
    const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
    const { shiftDay } = await import('/src/lib/jardin.ts')
    const F = await import('/src/lib/finanzas.ts')
    setStorageScope('local')
    const ayer = shiftDay(hoy, -1)
    let d = normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael', north: 'Servir con lo que hago', onboardingComplete: true },
      settings: { ...EMPTY_DATA.settings, age: 13, footballDays: [1, 3, 5], legal: { version: '2026-11-26', fecha: '2026-11-30T12:00:00Z', salud: true } },
      checkins: [{ id: ayer, day: ayer, capacity: 70 }],
      tasks: [
        { id: 't1', text: 'Exposición de ciencias sobre el sistema solar', status: 'pending', minutes: 25, updatedAt: Date.now(), dueDate: hoy },
        { id: 't2', text: 'Llamar a la abuela', status: 'pending', minutes: 10, updatedAt: Date.now(), dueDate: hoy },
        { id: 't3', text: 'Tarea de matemáticas', status: 'done', minutes: 30, updatedAt: Date.now(), dueDate: hoy, doneAt: Date.now() },
      ],
      reading: Array.from({ length: 20 }, (_, i) => ({ id: 'r' + i, day: shiftDay(ayer, -i), minutes: 15 + (i % 3) * 5, note: '' })),
      sets: Array.from({ length: 6 }, (_, i) => ({ id: 's' + i, day: shiftDay(hoy, -2 - (i % 2) * 2), exerciseId: i % 2 ? 'pushup' : 'squat', reps: 12, rir: 2, at: Date.now() - 86400000 * 2 })),
      meals: [
        { id: 'm1', day: hoy, at: Date.now() - 3600000 * 3, slot: 'desayuno', items: [{ name: 'Huevo', qty: 2, unit: 'pieza', kcal: 140, protein: 12, group: 'proteina' }, { name: 'Tortilla', qty: 2, unit: 'pieza', kcal: 120, protein: 3, group: 'cereal' }] },
      ],
      habits: { [ayer]: ['bible', 'food'], [hoy]: ['bible'] },
      body: [{ id: 'b1', day: shiftDay(hoy, -7), weight: 48, height: 160 }],
    })
    d = F.guardarCuenta(d, { nombre: 'Efectivo', tipo: 'efectivo', saldo: 50000 })
    const c = d.cuentas[0].id
    for (const [day, monto, categoria, nota, tipo] of [[ayer, 1200, 'Transporte', 'Camión', 'gasto'], [ayer, 6500, 'Salidas', 'Tacos con Ricardo', 'gasto'], [shiftDay(hoy, -3), 20000, 'Domingo', 'Mi domingo', 'ingreso']])
      d = F.guardarMov(d, { tipo, monto, cuenta: c, categoria, nota, day })
    d = F.guardarMeta(d, { nombre: 'Tenis de fútbol', objetivo: 150000, llevas: 30000 })
    await saveAppData(d)
    localStorage.setItem('bambu.legacy-owner.v1', 'local')
  }, hoy)
}

/** El inventario: lo que mide si una pantalla habla el idioma de Bambú. */
async function inventario(page) {
  return page.evaluate(() => {
    const vw = innerWidth
    const vis = el => { const b = el.getBoundingClientRect(), s = getComputedStyle(el); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && s.opacity !== '0' }
    const root = document.querySelector('.page .section-in') || document.querySelector('.page') || document.body
    const todos = [...root.querySelectorAll('*')].filter(vis)
    const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim()
    const hex2rgb = h => { const m = h.replace('#', ''); const n = parseInt(m.length === 3 ? m.split('').map(x => x + x).join('') : m, 16); return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})` }
    const verde = hex2rgb(css('--d-green') || '#37cb69')
    const primero = root.querySelector('section > *:not(.offline-banner)') || root.firstElementChild
    const cab = (() => { const h = root.querySelector('.d-hero'); return h ? `d-hero ${[...h.classList].filter(c => c !== 'd-hero').join(' ')}` : 'SIN d-hero' })()
    const primeraCaja = (() => { let el = root; for (let i = 0; i < 6 && el && el.children.length; i++) { const hijo = [...el.children].find(vis); if (!hijo) break; el = hijo; if (el.getBoundingClientRect().height > 40 && el.children.length > 1) break } return el ? `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}` : '' })()
    const verdes = todos.filter(el => { const s = getComputedStyle(el); return s.backgroundColor === verde && el.getBoundingClientRect().height >= 30 && /^(BUTTON|A)$/.test(el.tagName) }).map(el => (el.textContent || '').trim().slice(0, 24))
    const blur = todos.filter(el => { const s = getComputedStyle(el).boxShadow; if (!s || s === 'none') return false; return s.split(/,(?![^(]*\))/).some(p => { const n = p.replace(/rgba?\([^)]*\)/, '').trim().split(/\s+/).map(parseFloat).filter(x => !isNaN(x)); return n.length >= 3 && n[2] > 0 && !/inset/.test(p) }) }).map(el => `${el.tagName.toLowerCase()}.${[...el.classList][0] || ''}`)
    const borde1 = todos.filter(el => { const s = getComputedStyle(el); return ['Top', 'Right', 'Bottom', 'Left'].some(k => s[`border${k}Style`] !== 'none' && parseFloat(s[`border${k}Width`]) > 0 && parseFloat(s[`border${k}Width`]) < 2) }).map(el => `${el.tagName.toLowerCase()}.${[...el.classList][0] || ''}`)
    const gritos = todos.filter(el => getComputedStyle(el).textTransform === 'uppercase' && (el.textContent || '').trim().length > 2 && el.children.length === 0).map(el => (el.textContent || '').trim().slice(0, 20))
    const titulos = [...root.querySelectorAll('h1,h2')].filter(vis).map(h => `${h.tagName}:${getComputedStyle(h).fontFamily.split(',')[0].replace(/"/g, '')}:${(h.textContent || '').trim().slice(0, 22)}`)
    const desborde = todos.filter(el => { const b = el.getBoundingClientRect(); let rec = false; for (let p = el.parentElement; p && p !== document.body && !rec; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') rec = true; return !rec && (b.right > vw + 1 || b.left < -1) }).map(el => `${el.tagName.toLowerCase()}.${[...el.classList][0] || ''} ${Math.round(el.getBoundingClientRect().left)}..${Math.round(el.getBoundingClientRect().right)}`)
    const uniq = a => [...new Set(a)]
    // 5-dic (tarde): la portada mide lo mismo en todas las secciones. Alto de la caja de arriba y renglones del título.
    const cabEl = root.querySelector('.cabecera')
    const h1 = cabEl?.querySelector('h1')
    const portada = cabEl ? { alto: Math.round(cabEl.getBoundingClientRect().height), arriba: Math.round(cabEl.querySelector('.cab-top')?.getBoundingClientRect().height ?? 0), renglones: h1 ? Math.round(h1.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).lineHeight)) : 0, datos: cabEl.querySelectorAll('.cab-datos > div').length, cifra: !!cabEl.querySelector('.cab-num'),
      // 22-dic (Tu caña v2): la portada de Hoy lleva sus tres datos dentro de la caña (Tu día, hechos, XP).
      cana: !!cabEl.querySelector('.tc .tc-cifra b') && /hechos/.test(cabEl.querySelector('.tc-cifra span')?.textContent ?? '') && /XP/.test(cabEl.querySelector('.tc-cifra span')?.textContent ?? '') } : null
    return { portada, cab, primeraCaja, primero: primero ? `${primero.tagName.toLowerCase()}.${[...primero.classList].join('.')}` : '', verdes: uniq(verdes), blur: uniq(blur).slice(0, 8), borde1: uniq(borde1).slice(0, 8), gritos: uniq(gritos).slice(0, 8), titulos: titulos.slice(0, 6), desborde: uniq(desborde).slice(0, 6), alto: Math.round(document.documentElement.scrollHeight) }
  })
}

const SECCIONES = ['hoy', 'entrenar', 'tareas', 'lectura', 'comida', 'finanzas', 'noche', 'jardin', 'ajustes']
// 6-dic: Gael quiere que las portadas midan igual también en laptop. ANCHOS=390,320,1280 por defecto.
const ANCHOS = (process.env.ANCHOS || '390,320,1280').split(',').map(Number)
const informe = {}
for (const ancho of ANCHOS) {
  const ctx = await browser.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
  await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort())
  const page = await ctx.newPage()
  page.on('pageerror', e => fallas.push(`${ancho} error: ${e.message}`))
  await page.clock.setFixedTime(new Date(`${HOY}T10:30:00-06:00`))
  await page.goto(`http://127.0.0.1:${PORT}/`)
  await siembra(page, HOY)
  for (const s of SECCIONES) {
    if (SOLO && !SOLO.includes(s)) continue
    await page.goto(`http://127.0.0.1:${PORT}/?ir=${s}`)
    await page.waitForSelector('.page', { timeout: 15000 })
    await page.waitForFunction(() => { const t = document.querySelector('.page .section-in')?.textContent?.trim() ?? ''; return t.length > 40 && !/^Cargando/.test(t) }, null, { timeout: 60000 }).catch(() => fallas.push(`${s} ${ancho}: se quedó en Cargando`))
    await page.waitForTimeout(900)
    for (const x of await page.locator('.d-scrim .d-x, .d-scrim [aria-label="Cerrar"]').all()) await x.click().catch(() => undefined)
    await page.waitForTimeout(300)
    const inv = await inventario(page)
    if (!/Gael|Hoy|Entrenar|Tareas|Lectura|Comida|Finanzas|Noche|Jardín|Historial|Ajustes|racha|plan|Tienes|anillos|Te toca/i.test(await page.locator('.page').innerText())) fallas.push(`${s} ${ancho}: no cargó la sección`)
    if (inv.desborde.length) fallas.push(`${s} ${ancho}: se sale ${inv.desborde.join(', ')}`)
    ;(informe[s] ??= {})[ancho] = inv
    await page.screenshot({ path: join(out, `${s}-${ancho}.png`), fullPage: true })
    await page.screenshot({ path: join(out, `${s}-${ancho}-arriba.png`), fullPage: false })
  }
  await ctx.close()
}
await browser.close(); await server.close()
await writeFile(join(out, 'inventario.json'), JSON.stringify(informe, null, 2))
for (const [s, por] of Object.entries(informe)) {
  const i = por[390] ?? por[320]
  console.log(`== ${s}: cabecera ${i.cab} | primera ${i.primeraCaja} | verdes ${i.verdes.length} [${i.verdes.join(' · ')}] | blur ${i.blur.length} | borde1 ${i.borde1.length} | gritos ${i.gritos.length} [${i.gritos.join(' · ')}] | alto ${i.alto}`)
  console.log(`   títulos: ${i.titulos.join(' · ')}`)
  if (i.blur.length) console.log(`   blur: ${i.blur.join(', ')}`)
  if (i.borde1.length) console.log(`   borde1: ${i.borde1.join(', ')}`)
}
for (const ancho of ANCHOS) {
  const p = Object.entries(informe).map(([s, por]) => [s, por[ancho]?.portada]).filter(([, x]) => x)
  if (!p.length) continue
  console.log(`-- portadas a ${ancho}: ${p.map(([s, x]) => `${s} ${x.arriba}+${x.alto - x.arriba}px ${x.renglones}r ${x.datos}d`).join(' | ')}`)
  // 22-dic (fusión): las portadas con cifra enorme ("20 días leyendo") son más altas a propósito; se comparan entre ellas.
  // La de Hoy con Tu caña es otro molde (la caña es la protagonista) y no entra en la comparación de alturas.
  for (const conCifra of [true, false]) {
    const altos = p.filter(([, x]) => !x.cana && !!x.cifra === conCifra).map(([, x]) => x.arriba)
    if (altos.length > 1 && Math.max(...altos) - Math.min(...altos) > 40) fallas.push(`portadas ${conCifra ? 'con' : 'sin'} cifra a ${ancho}: la parte de arriba va de ${Math.min(...altos)} a ${Math.max(...altos)} px (máximo 40 de diferencia)`)
  }
  for (const [s, x] of p) if (s === 'hoy' && !x.cana) fallas.push(`portada de hoy a ${ancho}: sin Tu caña con sus datos (Tu día, hechos, XP)`)
  for (const [s, x] of p) if (!x.cana && x.datos !== 3) fallas.push(`portada de ${s} a ${ancho}: ${x.datos} cifras, el molde lleva 3`)
}
console.log(fallas.length ? 'FALLAS:\n' + fallas.join('\n') : 'Sin desbordes ni errores.')
