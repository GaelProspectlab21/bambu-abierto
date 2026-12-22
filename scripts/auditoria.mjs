// Auditoría automática de Bambú (28-nov-2026). Uso: node scripts/auditoria.mjs <carpeta_salida>
// Recorre cada sección (?ir=...) a 320 y 390 px, claro y oscuro, de día y de noche, y mide lo que la vista no ve:
// errores y avisos de consola, desborde horizontal, botones sin nombre, objetivos táctiles chicos,
// imágenes sin alt, campos sin etiqueta y puntuación prohibida en el texto visible (AGENTS.md).
// Sale con código 1 si hay errores de consola, desborde o puntuación prohibida.
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'

const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { chromium } = require('playwright')
const out = process.argv[2] || 'auditoria-out'
await mkdir(out, { recursive: true })
const RUTAS = (process.env.RUTAS || 'hoy,entrenar,duelos,redes,lectura,tareas,enfoque,comida,finanzas,gracias,notas,noche,jardin,amigos,ajustes').split(',')
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: 5181, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await server.listen()
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const hallazgos = []
const anota = (grave, donde, que) => { const k = `${grave}|${donde.split(' ')[0]}|${que}`; if (!hallazgos.some(h => h.k === k)) hallazgos.push({ k, grave, donde, que }) }

async function siembra(page) {
  // VACIO=1: cuenta recién creada (terminó la bienvenida y no tiene nada más), lo que ve un amigo nuevo.
  if (process.env.VACIO) return page.evaluate(async () => {
    const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
    const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
    setStorageScope('local')
    await saveAppData(normalizeData({ ...EMPTY_DATA, profile: { ...EMPTY_DATA.profile, name: 'Ana', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, age: 13 } }))
    localStorage.setItem('bambu.legacy-owner.v1', 'local')
  })
  await page.evaluate(async () => {
    const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
    const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
    setStorageScope('local')
    const data = normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael', north: 'Alguien constante', onboardingComplete: true },
      settings: { ...EMPTY_DATA.settings, age: 13, footballDays: [1, 3, 5], habits: [{ id: 'leer', label: 'Leer 20 minutos', mark: 'L' }, { id: 'orden', label: 'Preparar mochila', mark: 'M' }] },
      tasks: [{ id: 't1', text: 'Exposición de ciencias', status: 'pending', minutes: 25, updatedAt: Date.now() }, { id: 't2', text: 'Tarea de matemáticas con un nombre bastante largo para probar', status: 'done', minutes: 15, updatedAt: Date.now() }],
      reading: [{ id: 'r1', day: '2026-11-26', minutes: 20, note: '' }, { id: 'r2', day: '2026-11-25', minutes: 12, note: '' }],
      checkins: [{ id: '2026-11-27', day: '2026-11-27', capacity: 70 }],
      sets: [['2026-11-20', 'pushup', 12], ['2026-11-22', 'squat', 20], ['2026-11-24', 'pullup-negative', 5], ['2026-11-26', 'backpack-hold', 0, 40]].map(([day, exercise, reps, seconds], i) => ({ id: 's' + i, day, at: Date.parse(day + 'T18:00:00'), exercise, ...(seconds ? { seconds } : { reps }), rir: 1 })),
      meals: [{ id: 'm1', day: '2026-11-27', at: Date.parse('2026-11-27T08:00:00'), slot: 'desayuno', items: [{ name: 'Huevo', qty: 2, unit: 'pieza', kcal: 144, protein: 12.6, group: 'proteina', foodId: 'huevo' }] }] })
    await saveAppData(data)
    localStorage.setItem('bambu.legacy-owner.v1', 'local')
  })
}

// Corre dentro de la página: devuelve lo que encuentra en la pantalla actual.
const revisa = () => {
  const vw = innerWidth, res = { desborde: [], sinNombre: [], chicos: [], sinAlt: 0, sinEtiqueta: [], puntuacion: [] }
  const visible = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05 }
  const recortado = el => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o !== 'visible') return true } return false }
  const etiqueta = el => (el.getAttribute('aria-label') || el.getAttribute('title') || el.innerText || [...el.querySelectorAll('img[alt],svg[aria-label]')].map(i => i.getAttribute('alt') || i.getAttribute('aria-label')).join('') || (el.getAttribute('aria-labelledby') && document.getElementById(el.getAttribute('aria-labelledby'))?.innerText) || '').trim()
  const nombre = el => (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : el.tagName.toLowerCase()) + ' «' + (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 30) + '»'
  if (document.documentElement.scrollWidth > vw + 1) res.desborde.push(`página ${document.documentElement.scrollWidth}px en ${vw}`)
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el)) continue
    const r = el.getBoundingClientRect()
    if (r.right > vw + 2 && !recortado(el) && res.desborde.length < 6) res.desborde.push(nombre(el) + ` termina en ${Math.round(r.right)}px`)
  }
  for (const el of document.querySelectorAll('button, [role=button], a[href], [role=tab], [role=switch]')) {
    // Lo de adentro de un Plegable cerrado no se ve ni se toca: su innerText sale vacío y daba "sin nombre" falso.
    if (!visible(el) || el.closest('[aria-hidden=true]') || el.closest('details:not([open]) > :not(summary)')) continue
    if (!etiqueta(el)) res.sinNombre.push(el.outerHTML.slice(0, 110))
    const r = el.getBoundingClientRect()
    if ((r.width < 32 || r.height < 32) && !el.closest('p, li span') && res.chicos.length < 10) res.chicos.push(nombre(el) + ` ${Math.round(r.width)}x${Math.round(r.height)}`)
  }
  res.sinAlt = [...document.querySelectorAll('img')].filter(i => visible(i) && !i.hasAttribute('alt')).length
  for (const el of document.querySelectorAll('input:not([type=hidden]), textarea, select')) {
    if (!visible(el)) continue
    const ok = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.closest('label') || (el.id && document.querySelector(`label[for="${el.id}"]`)) || el.getAttribute('title')
    if (!ok) res.sinEtiqueta.push(`${el.tagName.toLowerCase()} placeholder=«${el.getAttribute('placeholder') || ''}»`)
  }
  // iPhone: Safari hace zoom a la fuerza al tocar un campo con letra menor a 16 px.
  res.zoom = [...document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=range]), textarea, select')].filter(el => visible(el) && parseFloat(getComputedStyle(el).fontSize) < 16).map(el => `${el.tagName.toLowerCase()} «${el.getAttribute('placeholder') || el.getAttribute('aria-label') || ''}» ${getComputedStyle(el).fontSize}`)
  // Contraste WCAG: texto contra el primer fondo sólido de sus ancestros (los degradados se ignoran: puede dar ruido).
  const rgb = c => { const m = c.match(/[\d.]+/g); return m ? m.map(Number) : [0, 0, 0, 0] }
  const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
  const fondo = el => { for (let p = el; p; p = p.parentElement) { const c = rgb(getComputedStyle(p).backgroundColor); if ((c[3] ?? 1) > 0.9 && !getComputedStyle(p).backgroundImage.includes('gradient')) return c } return [255, 255, 255, 1] }
  res.contraste = []
  for (const el of document.querySelectorAll('body *')) {
    if (res.contraste.length >= 8 || !visible(el) || el.closest('[aria-hidden=true]') || el.closest('button:disabled, [aria-disabled=true]')) continue
    const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ').trim()
    if (own.length < 2) continue
    const cs = getComputedStyle(el), c = rgb(cs.color), bg = fondo(el)
    if ((c[3] ?? 1) < 0.5) continue
    const [L1, L2] = [lum(c), lum(bg)].sort((x, y) => y - x), ratio = (L1 + 0.05) / (L2 + 0.05)
    const size = parseFloat(cs.fontSize), grande = size >= 24 || (size >= 18.66 && Number(cs.fontWeight) >= 700)
    if (ratio < (grande ? 3 : 4.5)) res.contraste.push(`«${own.slice(0, 40)}» ${ratio.toFixed(2)}:1 a ${Math.round(size)}px`)
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const malo = /—| - |\.\.\.|…|[a-záéíóúñ]\/[a-záéíóúñ]/i
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.textContent || '', p = n.parentElement
    if (!p || ['SCRIPT', 'STYLE', 'CODE'].includes(p.tagName) || !visible(p) || p.closest('[aria-hidden=true]')) continue
    if (malo.test(t)) res.puntuacion.push(t.trim().slice(0, 90))
  }
  for (const el of document.querySelectorAll('[aria-label],[title],[placeholder]')) for (const a of ['aria-label', 'title', 'placeholder']) { const v = el.getAttribute(a); if (v && malo.test(v)) res.puntuacion.push(`${a}: ${v.slice(0, 80)}`) }
  return res
}

try {
  for (const hora of ['10:30', '21:30']) for (const tema of ['dark', 'light']) for (const width of [320, 390]) {
    if (hora === '21:30' && width === 320) continue
    const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 1, colorScheme: tema, reducedMotion: 'reduce' })
    await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort())
    const page = await ctx.newPage()
    let ruta = 'arranque'
    page.on('pageerror', e => anota('error', `${ruta} ${width} ${tema} ${hora}`, 'excepción: ' + e.message.slice(0, 160)))
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') { const t = m.text(); if (!/net::ERR_FAILED|Failed to load resource|ERR_BLOCKED|\[vite\]|React DevTools/.test(t)) anota(m.type() === 'error' ? 'error' : 'aviso', `${ruta} ${width} ${tema} ${hora}`, 'consola: ' + t.slice(0, 180)) } })
    await page.clock.setFixedTime(new Date(`2026-11-27T${hora}:00-06:00`))
    await page.goto('http://127.0.0.1:5181')
    await siembra(page)
    for (ruta of RUTAS) {
      await page.goto(`http://127.0.0.1:5181/?ir=${ruta}`)
      await page.waitForTimeout(1100)
      const r = await page.evaluate(revisa)
      const donde = `${ruta} ${width} ${tema} ${hora}`
      r.desborde.forEach(d => anota('grave', donde, 'desborde: ' + d))
      r.puntuacion.forEach(d => anota('grave', donde, 'puntuación: ' + d))
      r.sinNombre.forEach(d => anota('a11y', donde, 'botón sin nombre: ' + d))
      r.sinEtiqueta.forEach(d => anota('a11y', donde, 'campo sin etiqueta: ' + d))
      r.zoom.forEach(d => anota('iphone', donde, 'zoom al escribir: ' + d))
      r.contraste.forEach(d => anota('contraste', donde, d))
      if (r.sinAlt) anota('a11y', donde, `${r.sinAlt} imágenes sin alt`)
      if (width === 320) r.chicos.forEach(d => anota('tacto', donde, 'objetivo chico: ' + d))
      if (width === 390) await page.screenshot({ path: join(out, `${ruta}-${tema}-${hora.replace(':', '')}.png`), fullPage: true })
    }
    await ctx.close()
  }
} finally {
  await browser.close()
  await server.close()
}
const orden = { error: 0, grave: 1, iphone: 2, aviso: 3, contraste: 4, a11y: 5, tacto: 6 }
hallazgos.sort((a, b) => orden[a.grave] - orden[b.grave])
const txt = hallazgos.map(h => `[${h.grave}] ${h.donde} :: ${h.que}`).join('\n')
await writeFile(join(out, 'hallazgos.txt'), txt + '\n')
console.log(txt || 'sin hallazgos')
console.log(`\n${hallazgos.length} hallazgos`)
process.exit(hallazgos.some(h => h.grave === 'error' || h.grave === 'grave') ? 1 : 0)
