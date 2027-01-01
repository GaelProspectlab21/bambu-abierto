// 31-dic-2026: la app en un iPhone con muesca (59 px arriba, 34 abajo). Los demás recorridos corren con env() en 0 y por
// eso no veían "Buenos días" metido bajo la barra. Uso: node scripts/celular_muesca.mjs [carpeta]
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { webkit } = require('playwright')
const out = process.argv[2], PORT = 5228, HOY = '2026-12-31'
if (out) mkdirSync(out, { recursive: true })
const muesca = { name: 'muesca', enforce: 'pre', transform: (c, id) => /\.css/.test(id) ? c.replace(/env\(safe-area-inset-top(,[^)]*)?\)/g, '59px').replace(/env\(safe-area-inset-bottom(,[^)]*)?\)/g, '34px') : undefined }
const server = await createServer({ logLevel: 'silent', configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', cacheDir: 'node_modules/.vite-muesca', plugins: [muesca, react()], server: { host: '127.0.0.1', port: PORT, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await server.listen()
const browser = await webkit.launch()
let malos = 0
const ve = (nombre, bien, dato = '') => { if (!bien) malos++; console.log(`${bien ? 'pasa ' : 'FALLA'} ${nombre}${bien ? '' : `: ${dato}`}`) }
for (const W of [393, 320]) {
  const ctx = await browser.newContext({ viewport: { width: W, height: W === 320 ? 640 : 852 }, reducedMotion: 'reduce', timezoneId: 'America/Mexico_City', locale: 'es-MX', serviceWorkers: 'block' })
  await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort())
  const p = await ctx.newPage()
  await p.clock.setFixedTime(new Date(`${HOY}T10:16:00-06:00`))
  await p.goto(`http://127.0.0.1:${PORT}/privacidad.html`)
  await p.evaluate(async hoy => {
    const { normalizeData, EMPTY_DATA, ALL_MODULES } = await import('/src/lib/model.ts'), { setStorageScope, saveAppData } = await import('/src/lib/storage.ts'), { shiftDay } = await import('/src/lib/jardin.ts')
    setStorageScope('local')
    await saveAppData(normalizeData({ ...EMPTY_DATA, profile: { name: 'Prueba', onboardingComplete: true },
      settings: { ...EMPTY_DATA.settings, age: 25, morningSetup: true, habits: [{ id: 'p', label: 'Sin pantalla antes de dormir', mark: 'P', when: 'manana' }, { id: 'agua', label: 'Agua', mark: 'A' }], modules: { ...ALL_MODULES, money: true }, legal: { version: '2026-11-26', fecha: '2026-11-30T12:00:00Z', salud: true } },
      reading: Array.from({ length: 20 }, (_, i) => ({ id: 'r' + i, day: shiftDay(hoy, -i), minutes: 15, note: '' })),
      cuentas: [{ id: 'a', nombre: 'Tarjeta de ahorro larga', tipo: 'debito', inicial: 1234500, orden: 0, at: 1 }],
      movimientos: [{ id: 'm', tipo: 'gasto', monto: 250000, cuenta: '', categoria: 'Suscripciones', day: hoy, at: 1 }] }))
    localStorage.setItem('bambu.legacy-owner.v1', 'local')
  }, HOY)
  const ir = async (s, sel) => { await p.goto(`http://127.0.0.1:${PORT}/?ir=${s}`); await p.waitForSelector(sel, { timeout: 30000 }); await p.waitForTimeout(900) }
  const foto = async s => { if (out) await p.screenshot({ path: `${out}/${W}-${s}.png` }) }
  const caja = (sel, n = 0) => p.locator(sel).nth(n).evaluate(e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom } })
  await ir('hoy', '.d-step2.now')
  await p.locator('.d-big-choice.green').click()
  ve(`${W} una pregunta no es mañana perfecta`, !/perfecta/i.test(await p.locator('.d-quiz-q').innerText()))
  await foto('manana'); await p.locator('.d-quiz .d-btn.green').click()
  await p.evaluate(async h => { const s = await import('/src/lib/storage.ts'); s.setStorageScope('local'); const d = (await s.loadAppData()).data; await s.saveAppData({ ...d, habits: { ...d.habits, [h]: [] } }) }, HOY)
  await ir('hoy', '.d-step2.now')
  const barra = await caja('.top'), cab = await caja('.d-unit2.today .hoy-cab'), carta = await caja('.d-step2.now')
  const letra = await p.locator('.d-step2.now .d-step2-label b').evaluate(e => { const g = document.createRange(), t = e.firstChild, w = t.data.split(' ')[0].length; g.setStart(t, 0); g.setEnd(t, w); const l = e.parentElement.getBoundingClientRect(); return { texto: t.data, renglones: g.getClientRects().length, abajo: l.bottom } })
  ve(`${W} la fecha de Hoy queda debajo de la barra`, cab.y >= barra.b, `barra ${barra.b}, portada ${cab.y}`)
  ve(`${W} "${letra.texto}" no se parte por letras`, letra.renglones === 1, `${letra.renglones} renglones`)
  ve(`${W} el texto de Te toca cabe en su tarjeta`, letra.abajo <= carta.b, `${letra.abajo} contra ${carta.b}`)
  ve(`${W} el engrane está en pantalla`, (await caja('.top-gear')).r <= W, 'se sale')
  await foto('hoy')
  await ir('lectura', '.band-day')
  ve(`${W} los días de lectura no se enciman`, (await caja('.band-day', 0)).r <= (await caja('.band-day', 1)).x, 'encimados')
  await ir('finanzas', '.fin-cuenta')
  ve(`${W} la cuenta no pisa su ícono`, (await caja('.fin-cuenta .duo-icon')).r <= (await caja('.fin-cuenta > span')).x, 'encimados')
  const cat = await p.locator('.fin-barra-btn span').first().evaluate(e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect().right })
  ve(`${W} la categoría no pisa su barra`, cat <= (await caja('.fin-barra-btn i')).x + 1, `${cat}`)
  await ir('noche', '.save-bar .d-btn')
  const luz = await p.locator('.save-bar .d-btn').evaluate(e => { const c = getComputedStyle(e).color.match(/[\d.]+/g).map(Number); return (c[0] + c[1] + c[2]) / 3 })
  ve(`${W} el botón de Noche se lee`, luz > 110, `luz ${luz}`)
  await foto('noche')
  await ir('entrenar', '.d-mode'); await p.locator('.d-mode').getByText('Libre', { exact: true }).click(); await p.waitForSelector('.d-libre-top')
  const ancho = (await caja('.d-libre-top')).r
  ve(`${W} Libre cabe a lo ancho`, ancho <= W, `llega a ${ancho}`)
  await foto('libre'); await ctx.close()
}
await browser.close(); await server.close()
process.exit(malos ? 1 : 0)
