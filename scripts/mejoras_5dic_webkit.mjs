// 5-dic-2026: lo nuevo en WebKit a 390 y 320. Finanzas (ojo, candado de 4 números, categoría propia), estirar en Hoy
// a su hora y en Entrenar debajo de la sesión, pestañas de Comida e Ideas y bugs en Ajustes.
// Uso: node scripts/mejoras_5dic_webkit.mjs <carpeta>
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'
const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { webkit } = require('playwright')
const out = process.argv[2] || 'mejoras-5dic'
await mkdir(out, { recursive: true })
const PORT = 5193
const server = await createServer({ configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', plugins: [react()], server: { host: '127.0.0.1', port: PORT, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await server.listen()
const browser = await webkit.launch()
const fallas = []
const HOY = '2026-12-08'
const falla = m => { console.log('  FALLA', m); fallas.push(m) }

async function siembra(page) {
  await page.evaluate(async hoy => {
    const { normalizeData, EMPTY_DATA } = await import('/src/lib/model.ts')
    const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
    const { shiftDay } = await import('/src/lib/jardin.ts')
    const F = await import('/src/lib/finanzas.ts')
    setStorageScope('local')
    let d = normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael', north: 'Servir', onboardingComplete: true },
      settings: { ...EMPTY_DATA.settings, age: 13, footballDays: [1, 3, 5], legal: { version: '2026-11-26', fecha: '2026-11-30T12:00:00Z', salud: true } },
      checkins: [{ id: shiftDay(hoy, -1), day: shiftDay(hoy, -1), capacity: 70 }],
      meals: [{ id: 'm1', day: hoy, at: Date.now() - 3600000, slot: 'desayuno', items: [{ name: 'Huevo', qty: 2, unit: 'pieza', kcal: 140, protein: 12, group: 'proteina' }] }] })
    d = F.guardarCuenta(d, { nombre: 'Efectivo', tipo: 'efectivo', saldo: 50000 })
    d = F.guardarMov(d, { tipo: 'gasto', monto: 6500, cuenta: d.cuentas[0].id, categoria: 'Salidas', nota: 'Tacos', day: shiftDay(hoy, -1) })
    await saveAppData(d)
    localStorage.setItem('bambu.legacy-owner.v1', 'local')
  }, HOY)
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
const lista = async (page, s) => { await page.goto(`http://127.0.0.1:${PORT}/?ir=${s}`); await page.waitForFunction(() => { const t = document.querySelector('.page .section-in')?.textContent?.trim() ?? ''; return t.length > 40 && !/^Cargando/.test(t) }, null, { timeout: 60000 }); await page.waitForTimeout(700); for (const x of await page.locator('.d-scrim .d-x').all()) await x.click().catch(() => undefined) }

for (const ancho of [390, 320]) {
  console.log(`== ${ancho}`)
  for (const hora of ['09:00', '21:00']) {
    const ctx = await browser.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
    await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort())
    const page = await ctx.newPage()
    page.on('pageerror', e => falla(`${ancho} ${hora} error: ${e.message}`))
    await page.clock.setFixedTime(new Date(`${HOY}T${hora}:00-06:00`))
    await page.goto(`http://127.0.0.1:${PORT}/`); await siembra(page)
    const foto = async (n, completo = false) => { await mide(page, `${n} ${ancho}`); await page.screenshot({ path: join(out, `${n}-${ancho}.png`), fullPage: completo }) }
    // Hoy: la tarjeta de estirar sale a su hora.
    await lista(page, 'hoy')
    const st = page.locator('.d-unit2.today .stretch-card')
    console.log(`  hoy ${hora}:`, await st.count() ? (await st.innerText()).replace(/\n+/g, ' | ').slice(0, 120) : 'NO SALE')
    if (!await st.count()) falla(`${ancho} ${hora}: Hoy no ofrece estirar`)
    await foto(`hoy-estirar-${hora.slice(0, 2)}`)
    if (hora === '21:00') { await ctx.close(); continue }
    // Entrenar: la fila debajo de la sesión.
    await lista(page, 'entrenar')
    const fila = page.locator('.estirar-ahora')
    console.log('  entrenar:', await fila.count() ? (await fila.innerText()).replace(/\n+/g, ' | ') : 'NO SALE')
    if (!await fila.count()) falla(`${ancho}: Entrenar no ofrece estirar`)
    const verdes = await page.locator('.d-page button.d-btn.green:visible, .d-page .primary-button:visible').count()
    if (verdes > 1) falla(`${ancho}: Entrenar tiene ${verdes} botones verdes`)
    await fila.scrollIntoViewIfNeeded(); await foto('entrenar-estirar')
    await fila.locator('button').click(); await page.waitForTimeout(600)
    if (!await page.locator('.st-intro').count()) falla(`${ancho}: la fila no abrió el estiramiento`)
    await page.locator('.st-intro').screenshot({ path: join(out, `entrenar-estirar-abre-${ancho}.png`) }).catch(() => undefined)
    // Comida: pestañas.
    await lista(page, 'comida')
    for (const t of ['Semana', 'Metas', 'Hoy']) { await page.getByRole('tab', { name: t, exact: true }).click(); await page.waitForTimeout(400); await foto(`comida-${t.toLowerCase()}`, true) }
    // Finanzas: ojo, categoría propia y candado.
    await lista(page, 'finanzas')
    await page.locator('.fin-ojo').click(); await page.waitForTimeout(300)
    const cab = await page.locator('.fin-tienes').innerText()
    console.log('  finanzas oculto:', cab.replace(/\n+/g, ' | '))
    if (!/\$•••/.test(cab) || /\$\d/.test(cab)) falla(`${ancho}: con el ojo no se ocultó la cifra`)
    await foto('finanzas-oculto')
    await page.locator('.fin-ojo').click(); await page.waitForTimeout(200)
    await page.getByRole('button', { name: 'Anotar gasto' }).click()
    for (const k of ['1', '5', '0']) await page.getByRole('button', { name: k, exact: true }).click()
    await page.getByRole('button', { name: '+ Otra' }).click()
    await page.getByLabel('Nombre de tu categoría').fill('videojuegos')
    await foto('finanzas-otra')
    await page.locator('.fin-cat-forma button[type=submit]').click(); await page.waitForTimeout(500)
    const movs = await page.evaluate(async () => { const { loadAppData } = await import('/src/lib/storage.ts'); const { data } = await loadAppData(); return data.movimientos.map(m => `${m.categoria}:${m.monto}`) })
    console.log('  movimientos:', movs.join(', '))
    if (!movs.includes('Videojuegos:15000')) falla(`${ancho}: la categoría propia no se guardó`)
    await page.locator('summary', { hasText: 'Privacidad en este teléfono' }).click()
    await page.getByRole('button', { name: /Candado con código/ }).click()
    await page.getByLabel('Tu código nuevo').fill('2468'); await page.getByLabel('Repite tu código').fill('2468')
    await page.getByRole('button', { name: 'Poner candado' }).click(); await page.waitForTimeout(500)
    await foto('finanzas-privacidad', false)
    await page.getByRole('button', { name: 'Cerrar Finanzas ahora' }).click(); await page.waitForTimeout(400)
    if (!await page.locator('.fin-candado').count()) falla(`${ancho}: Cerrar Finanzas no puso el candado`)
    await page.getByLabel('Tu código de 4 números').fill('1111'); await page.waitForTimeout(400)
    console.log('  código malo:', await page.locator('.fin-candado [role=alert]').innerText().catch(() => 'SIN AVISO'))
    await foto('finanzas-candado')
    await page.getByLabel('Tu código de 4 números').fill('2468'); await page.waitForTimeout(600)
    if (!await page.locator('.fin-tienes').count()) falla(`${ancho}: el código bueno no abrió Finanzas`)
    // Ajustes: Ideas y bugs (sin cuenta dice que hace falta una).
    await lista(page, 'ajustes')
    await page.locator('#ideas-y-bugs summary').click(); await page.waitForTimeout(300)
    console.log('  ideas sin cuenta:', (await page.locator('#ideas-y-bugs').innerText()).replace(/\n+/g, ' | ').slice(0, 140))
    await page.locator('#ideas-y-bugs').scrollIntoViewIfNeeded(); await foto('ajustes-ideas')
    await ctx.close()
  }
}
await browser.close(); await server.close()
console.log(fallas.length ? `FALLAS: ${fallas.length}\n` + fallas.join('\n') : 'TODO BIEN')
process.exit(fallas.length ? 1 : 0)
