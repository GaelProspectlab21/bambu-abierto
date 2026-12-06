// 6-dic-2026: el bug de "Buenos días". De mañana y sin check-in, Hoy abre la hoja de preguntas. Captura la hoja al abrir,
// al contestar No y el resumen, y el camino de Hoy si cierras sin contestar. Mide texto encimado (cajas de texto que se
// cruzan) y desbordes. Uso: node scripts/manana_webkit.mjs <carpeta>
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'

const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { webkit } = require('playwright')
const out = process.argv[2] || 'manana'
await mkdir(out, { recursive: true })
const PORT = 5193
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: PORT, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await server.listen()
const browser = await webkit.launch()
const fallas = []
const HOY = '2026-12-08'

async function siembra(page) {
  await page.evaluate(async hoy => {
    const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
    const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
    const { shiftDay } = await import('/src/lib/jardin.ts')
    setStorageScope('local')
    const ayer = shiftDay(hoy, -1)
    const d = normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael', north: 'Servir con lo que hago', onboardingComplete: true },
      settings: { ...EMPTY_DATA.settings, age: 13, footballDays: [1, 3, 5], legal: { version: '2026-11-26', fecha: '2026-11-30T12:00:00Z', salud: true } },
      checkins: [{ id: ayer, day: ayer, capacity: 70 }],
      reading: Array.from({ length: 8 }, (_, i) => ({ id: 'r' + i, day: shiftDay(ayer, -i), minutes: 15, note: '' })),
      habits: { [ayer]: ['bible'] },
    })
    await saveAppData(d)
    localStorage.setItem('bambu.legacy-owner.v1', 'local')
  }, HOY)
}

/** Textos que se enciman: dos hojas de texto visibles cuyas cajas se cruzan más de 3 px. */
async function encimados(page, sel) {
  return page.evaluate(sel => {
    const raiz = document.querySelector(sel) || document.body
    const hojas = [...raiz.querySelectorAll('*')].filter(el => {
      if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return false
      const b = el.getBoundingClientRect(), s = getComputedStyle(el)
      return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0'
    })
    const r = []
    for (let i = 0; i < hojas.length; i++) for (let j = i + 1; j < hojas.length; j++) {
      const a = hojas[i], b = hojas[j]
      if (a.contains(b) || b.contains(a)) continue
      const x = a.getBoundingClientRect(), y = b.getBoundingClientRect()
      const w = Math.min(x.right, y.right) - Math.max(x.left, y.left), h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top)
      if (w > 3 && h > 3) r.push(`"${a.textContent.trim().slice(0, 18)}" con "${b.textContent.trim().slice(0, 18)}"`)
    }
    const vw = innerWidth
    const sale = [...raiz.querySelectorAll('*')].filter(el => { const b = el.getBoundingClientRect(); return b.width > 0 && (b.right > vw + 1 || b.left < -1) }).map(el => `${el.tagName.toLowerCase()}.${[...el.classList][0] || ''}`)
    return { r: [...new Set(r)].slice(0, 8), sale: [...new Set(sale)].slice(0, 6) }
  }, sel)
}

for (const ancho of [390, 320]) {
  for (const hora of ['07:40', '11:50']) {
    const ctx = await browser.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
    await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort())
    const page = await ctx.newPage()
    page.on('pageerror', e => fallas.push(`${ancho} error: ${e.message}`))
    await page.clock.setFixedTime(new Date(`${HOY}T${hora}:00-06:00`))
    await page.goto(`http://127.0.0.1:${PORT}/`)
    await siembra(page)
    await page.goto(`http://127.0.0.1:${PORT}/?ir=hoy`)
    await page.waitForSelector('.page', { timeout: 15000 })
    const tag = `${ancho}-${hora.replace(':', '')}`
    const hoja = await page.waitForSelector('.d-scrim .d-quiz', { timeout: 15000 }).catch(() => null)
    if (!hoja) { fallas.push(`${tag}: la hoja de Buenos días no abrió sola`); await page.screenshot({ path: join(out, `${tag}-sin-hoja.png`) }) }
    else {
      await page.waitForTimeout(700)
      await page.screenshot({ path: join(out, `${tag}-1-hoja.png`) })
      let e = await encimados(page, '.d-scrim'); if (e.r.length || e.sale.length) fallas.push(`${tag} hoja: ${[...e.r, ...e.sale].join(' · ')}`)
      await page.getByRole('button', { name: /^×?\s*No/ }).first().click()
      await page.waitForTimeout(500)
      await page.screenshot({ path: join(out, `${tag}-2-uno-no.png`) })
      e = await encimados(page, '.d-scrim'); if (e.r.length || e.sale.length) fallas.push(`${tag} tras un No: ${[...e.r, ...e.sale].join(' · ')}`)
      // Cierra sin terminar: así queda "sin contestar".
      await page.locator('.d-scrim .d-x, .d-scrim [aria-label="Cerrar"]').first().click()
      await page.waitForTimeout(600)
    }
    await page.evaluate(() => document.querySelector('.d-unit2.today')?.scrollIntoView({ block: 'start' }))
    await page.waitForTimeout(300)
    await page.screenshot({ path: join(out, `${tag}-3-camino.png`) })
    const e = await encimados(page, '.d-unit2.today'); if (e.r.length || e.sale.length) fallas.push(`${tag} camino: ${[...e.r, ...e.sale].join(' · ')}`)
    // Brote se toca: cambia la frase del globo.
    const globo = async () => (await page.locator('.d-dice-say p').innerText().catch(() => '')).trim()
    const f1 = await globo()
    if (!f1) fallas.push(`${tag}: no hay globo de Brote`)
    await page.evaluate(() => document.querySelector('.brote-toca')?.scrollIntoView({ block: 'center' }))
    await page.locator('.brote-toca').click()
    await page.waitForTimeout(500)
    const f2 = await globo()
    if (f2 === f1) fallas.push(`${tag}: tocar a Brote no cambió la frase (${f1})`)
    await page.screenshot({ path: join(out, `${tag}-4-toca.png`) })
    // Terminas Buenos días: Brote festeja.
    if (hora === '07:40') {
      await page.locator('.d-step2.now .d-node2').click()
      await page.waitForSelector('.d-scrim .d-quiz', { timeout: 5000 })
      // El primer No ya quedó guardado: vuelve a la pregunta 1 para contestar todo que sí.
      if (await page.getByRole('button', { name: 'Atrás', exact: true }).count()) await page.getByRole('button', { name: 'Atrás', exact: true }).click()
      while (await page.locator('.d-scrim .d-big-choice.green').count()) { await page.locator('.d-scrim .d-big-choice.green').click(); await page.waitForTimeout(400) }
      await page.getByRole('button', { name: 'Listo', exact: true }).click()
      await page.waitForTimeout(500)
      const f3 = await globo()
      if (!/Eso|Así se hace|nudo|creciendo/.test(f3)) fallas.push(`${tag}: Brote no festejó al terminar Buenos días (${f3})`)
      await page.screenshot({ path: join(out, `${tag}-5-festejo.png`) })
      // Brote en las portadas: se toca y suelta su globo debajo de las cifras.
      for (const s of ['lectura', 'tareas', 'noche']) {
        await page.goto(`http://127.0.0.1:${PORT}/?ir=${s}`)
        await page.waitForSelector('.cabecera .brote-toca', { timeout: 15000 }).catch(() => fallas.push(`${tag} ${s}: Brote de la portada no es botón`))
        await page.locator('.d-scrim [aria-label="Cerrar"]').first().click({ timeout: 1500 }).catch(() => undefined)
        await page.locator('.cabecera .brote-toca').click()
        await page.waitForTimeout(500)
        const t = (await page.locator('.cabecera .cab-dice p').innerText().catch(() => '')).trim()
        if (!t) fallas.push(`${tag} ${s}: tocar a Brote no sacó globo`)
        const e2 = await encimados(page, '.cabecera'); if (e2.r.length || e2.sale.length) fallas.push(`${tag} ${s} portada: ${[...e2.r, ...e2.sale].join(' · ')}`)
        await page.screenshot({ path: join(out, `${tag}-6-portada-${s}.png`) })
      }
    }
    await ctx.close()
  }
}
await browser.close(); await server.close()
console.log(fallas.length ? 'FALLAS:\n' + fallas.join('\n') : 'Buenos días limpio.')
