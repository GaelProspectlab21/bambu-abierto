// Tareas en WebKit (motor de Safari) a 320 y 390: Lista, Hoy, panel de mover día abierto y Semana.
// Mide cada elemento contra el ancho; lo que vive dentro de un scroll horizontal se mide contra su scroll.
// Uso: node scripts/tareas_webkit.mjs <carpeta>. Ver memoria fb_bambu_desborde_se_mide_por_elemento_en_webkit.
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
const require = createRequire('C:/dev/_tools/playwright/package.json')
const { webkit, devices } = require('playwright')
const out = process.argv[2]
const HOY = '2026-11-28'
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: 5188, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await server.listen()
const browser = await webkit.launch()

async function medir(page) {
  return page.evaluate(() => {
    const W = innerWidth, res = []
    const scroller = el => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll') return p } return null }
    for (const el of document.querySelectorAll('main *, .d-scrim *')) {
      const r = el.getBoundingClientRect(); if (!r.width || getComputedStyle(el).visibility === 'hidden') continue
      const txt = (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 50)
      const s = scroller(el), caja = s ? s.getBoundingClientRect() : { left: 0, right: W }
      if (s && (r.right > caja.right + 1 || r.left < caja.left - 1)) continue
      if (r.right > W + 1 || r.left < -1) res.push(`fuera ${Math.round(r.left)}..${Math.round(r.right)} <${el.tagName.toLowerCase()} class="${el.className?.baseVal ?? el.className}"> ${txt}`)
      else if (el.scrollWidth > el.clientWidth + 2 && ['visible', 'clip', 'hidden'].includes(getComputedStyle(el).overflowX) && el.children.length === 0 && getComputedStyle(el).textOverflow !== 'ellipsis') res.push(`cortado ${el.scrollWidth}>${el.clientWidth} <${el.tagName.toLowerCase()} class="${el.className}"> ${txt}`)
    }
    return { doc: document.documentElement.scrollWidth, W, res: [...new Set(res)].slice(0, 25) }
  })
}

try {
  for (const [nombre, dev] of [['se-320', { ...devices['iPhone SE'], viewport: { width: 320, height: 568 } }], ['390', devices['iPhone 13']]]) {
    const ctx = await browser.newContext({ ...dev, reducedMotion: 'reduce' })
    await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort())
    const page = await ctx.newPage()
    page.on('pageerror', e => console.log('ERROR', e.message))
    await page.clock.setFixedTime(new Date(`${HOY}T14:00:00-06:00`))
    await page.goto('http://127.0.0.1:5188')
    await page.evaluate(async hoy => {
      const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
      const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
      const { shiftDay } = await import('/src/lib/jardin.ts')
      setStorageScope('local')
      const t = (id, text, extra = {}) => ({ id, text, status: 'pending', minutes: 25, level: null, updatedAt: 1, ...extra })
      const tasks = [
        t('t-1', 'Terminar la maqueta de ciencias para el lunes con Ricardo', { dueDate: hoy, sapo: hoy }),
        t('t-2', 'Llamar a mi abuela', { dueDate: shiftDay(hoy, -2) }),
        t('t-3', 'Estudiar para el examen de matemáticas', { dueDate: hoy }),
        t('t-4', 'Comprar cartulina', { dueDate: shiftDay(hoy, 1) }),
        t('t-5', 'Limpiar un cajón de mi cuarto', { dueDate: shiftDay(hoy, 3) }),
        t('t-6', 'Mantenimiento del acuario', { dueDate: shiftDay(hoy, 7), repite: 'semana' }),
        t('t-7', 'Leer sobre Marco Aurelio'),
        t('t-8', 'Ver video de cómo hacer seguimiento a clientes', { status: 'done', completedOn: hoy }),
      ]
      await saveAppData(normalizeData({ ...EMPTY_DATA, tasks, profile: { name: 'Gael', north: 'x', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, age: 13 } }))
      localStorage.setItem('bambu.legacy-owner.v1', 'local')
    }, HOY)
    await page.goto('http://127.0.0.1:5188/?ir=tareas'); await page.waitForTimeout(1500); await page.keyboard.press('Escape')
    const pasos = [
      ['hoy', async () => {}],
      ['todas', async () => { await page.getByRole('tab', { name: 'Todas' }).click() }],
      ['opciones', async () => { await page.getByRole('button', { name: 'Opciones de Mantenimiento del acuario' }).click() }],
      // 11-dic: los tres puntos abren la hoja de la tarea (antes un panel dentro de la lista): se cierra entre pasos.
      ['opciones-atrasada', async () => { await page.locator('.d-scrim .d-sheet-head .d-x').click(); await page.getByRole('tab', { name: 'Hoy' }).click(); await page.getByRole('button', { name: 'Opciones de Llamar a mi abuela' }).click() }],
      ['semana', async () => { await page.locator('.d-scrim .d-sheet-head .d-x').click(); await page.getByRole('tab', { name: 'Semana' }).click() }],
    ]
    for (const [paso, hacer] of pasos) {
      await hacer(); await page.waitForTimeout(400)
      const m = await medir(page)
      console.log(`== ${nombre} ${paso}: documento ${m.doc} de ${m.W}`)
      m.res.forEach(x => console.log('  ', x))
      await page.screenshot({ path: `${out}/tareas-${nombre}-${paso}.png`, fullPage: true })
    }
    await ctx.close()
  }
} finally { await browser.close(); await server.close() }
