// 24-dic-2026: bugs que solo se ven tocando la pantalla. Uso: node scripts/caza_bugs.mjs <parte 1|2> [puerto]
// Cada paso siembra sus datos, toca lo mismo que tocarías tú y truena si vuelve el fallo.
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createRequire } from 'node:module'
const require = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { webkit, chromium } = require('playwright')
const parte = process.argv[2] || '1', PORT = Number(process.argv[3] || 5200 + Number(parte))
const server = await createServer({ logLevel: 'silent', configFile: false, envDir: false, envPrefix: 'BAMBU_AUDIT_UNUSED_', cacheDir: `node_modules/.vite-caza-${parte}`, plugins: [react()], server: { host: '127.0.0.1', port: PORT, strictPort: true }, define: { 'import.meta.env.VITE_SUPABASE_URL': 'undefined', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': 'undefined' } })
await server.listen()
const browser = await webkit.launch()
const HOY = '2026-12-24', ahora = Date.parse(`${HOY}T16:30:00-06:00`)
let malos = 0
async function caso(nombre, ir, siembra, pasos, cuando = ahora, nav = browser) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', timezoneId: 'America/Mexico_City', locale: 'es-MX' })
  await ctx.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort())
  const page = await ctx.newPage(); page.setDefaultTimeout(9000)
  await page.clock.setFixedTime(new Date(cuando))
  try {
    await page.goto(`http://127.0.0.1:${PORT}/privacidad.html`)
    await page.evaluate(async ([hoy, cuerpo, ahora]) => {
      const { normalizeData, EMPTY_DATA, ALL_MODULES } = await import('/src/lib/model.ts')
      const { setStorageScope, saveAppData } = await import('/src/lib/storage.ts')
      setStorageScope('local')
      const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'Prueba', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, age: 25, modules: { ...ALL_MODULES, money: true, bible: true }, legal: { version: '2026-11-26', fecha: '2026-11-30T12:00:00Z', salud: true } } })
      const tarea = o => ({ id: 't', text: 'Regar', status: 'pending', minutes: 25, level: null, updatedAt: 1, notes: '', project: '', subtasks: [], ...o })
      const d = await new Function('d', 'hoy', 'ahora', 'tarea', `return (async () => { ${cuerpo}; return d })()`)(base, hoy, ahora, tarea)
      await saveAppData(normalizeData(d))
      localStorage.setItem('bambu.legacy-owner.v1', 'local'); localStorage.setItem(`bambu.manana.abierta.${hoy}`, '1')
    }, [HOY, siembra, cuando])
    await page.goto(`http://127.0.0.1:${PORT}/?ir=${ir}`)
    await page.waitForSelector('.d-page, .page', { timeout: 30000 })
    await page.waitForTimeout(500)
    const datos = async () => { await page.waitForTimeout(700); return page.evaluate(async () => { const s = await import('/src/lib/storage.ts'); s.setStorageScope('local'); return (await s.loadAppData()).data }) }
    const mal = await pasos(page, datos)
    if (mal) { malos++; console.log(`FALLA ${nombre}: ${mal}`) } else console.log(`pasa  ${nombre}`)
  } catch (e) { malos++; console.log(`TRUENA ${nombre}: ${String(e).split('\n').slice(0, 3).join(' ')}`) }
  await ctx.close()
}
const b = (p, name, exact = true) => p.getByRole('button', { name, exact })
const CUENTAS = `d.cuentas=[{id:'a',nombre:'Cartera',tipo:'efectivo',inicial:0,orden:0,at:1},{id:'b',nombre:'Banco',tipo:'debito',inicial:0,orden:1,at:1}];`

if (parte === '1') {
  await caso('cuenta en negativo se puede editar', 'finanzas', CUENTAS + `d.movimientos=[{id:'m',tipo:'gasto',monto:15000,cuenta:'a',categoria:'Comida',day:hoy,at:1}]`, async p => {
    await b(p, 'Cambiar la cuenta Cartera').click()
    return await b(p, 'Guardar cambios').isDisabled() ? '"Guardar cambios" sale apagado con saldo negativo' : ''
  })
  await caso('mover sin destino no dice Movido', 'finanzas', CUENTAS, async (p, datos) => {
    await b(p, 'Anotar gasto').click(); await p.getByRole('tab', { name: 'Mover' }).click()
    await p.keyboard.type('50'); await p.keyboard.press('Enter'); await p.waitForTimeout(300)
    const txt = await p.locator('body').innerText(), n = (await datos()).movimientos.length
    return /Movido/.test(txt) && n === 0 ? 'dice "Movido" y no guardó nada' : ''
  })
  await caso('sumarle a un monto ya anotado', 'finanzas', `d.movimientos=[{id:'m',tipo:'gasto',monto:1200,cuenta:'',categoria:'Comida',nota:'Tacos',day:hoy,at:1}]`, async p => {
    await b(p, 'Cambiar Tacos').click(); await p.waitForTimeout(300); await p.keyboard.type('+5')
    const t = await p.locator('.fin-pantalla').innerText(); return t === '$17' ? '' : `12 + 5 da ${t}`
  })
  await caso('buscar camion encuentra camión', 'finanzas', `d.movimientos=Array.from({length:8},(_,i)=>({id:'m'+i,tipo:'gasto',monto:1200+i,cuenta:'',categoria:'Transporte',nota:i?'Otro '+i:'Camión',day:hoy,at:i}))`, async p => {
    await p.getByRole('searchbox').fill('camion'); await p.waitForTimeout(200)
    return await b(p, 'Cambiar Camión').count() ? '' : 'no encuentra nada'
  })
  const COMIDA = `d.meals=[{id:'c1',day:hoy,at:ahora-9e6,slot:'comida',items:[{name:'Mole',qty:1,unit:'plato',kcal:1916,protein:40,group:'platillo'}]}]`
  // WebKit de prueba no guarda Blob en IndexedDB: este va en Edge.
  const edge = await chromium.launch({ channel: 'msedge' })
  await caso('deshacer regresa la foto de la comida', 'comida', COMIDA + `;const F=await import('/src/lib/fotosComida.ts');await F.guardarFotoComida('c1',new Blob(['x'],{type:'image/jpeg'}))`, async p => {
    await p.getByRole('button', { name: /^Lo que comiste en/ }).click(); await p.getByRole('button', { name: 'Borrar Mole' }).click()
    await p.getByRole('button', { name: /Deshacer/ }).click(); await p.waitForTimeout(500)
    return await p.evaluate(async () => !!(await (await import('/src/lib/fotosComida.ts')).fotoComida('c1'))) ? '' : 'la comida regresa sin su foto'
  }, ahora, edge)
  await edge.close()
  await caso('miles con coma en Comida', 'comida', COMIDA, async p => { const t = await p.locator('.cabecera').innerText(); return /1,916/.test(t) ? '' : 'dice ' + t.match(/1.?916[^\n]*/)?.[0] })
  await caso('peso con coma decimal', 'comida', COMIDA, async (p, datos) => {
    await p.getByRole('tab', { name: 'Metas' }).click(); await p.getByLabel('Peso (kg)').pressSequentially('70,5'); await b(p, 'Guardar').click()
    const w = (await datos()).body.at(-1)?.weightKg; return w === 70.5 ? '' : `70,5 guardó ${w}`
  })
} else {
  await caso('una tarea semanal no dice Solo hoy', 'hoy', `d.tasks=[tarea({dueDate:hoy,repite:'semana'})]`, async p => {
    await p.locator('.d-unit2.today .d-node2[aria-label^="Tu lista"]').click(); const t = await p.locator('.d-tasks li', { hasText: 'Regar' }).innerText()
    return /Cada semana/i.test(t) ? '' : `dice ${t.replace(/\n/g, ' ')}`
  })
  await caso('los minutos de Biblia se suman', 'hoy', `d.reading=[{id:'r',day:hoy,minutes:20,note:'',captureMode:'manual',source:'bambu',title:'Novela',workId:'w'}];d.works=[{id:'w',title:'Novela',status:'reading'}]`, async (p, datos) => {
    await p.locator('.d-unit2.today .d-node2[aria-label^="¿Leíste"]').click(); await b(p, 'Agregar otra lectura').click(); await p.getByRole('button', { name: /^Sí, ya leí/ }).click()
    await b(p, 'La Biblia').click(); await p.locator('.d-bible-caps button').first().click(); await b(p, '30').click(); await p.getByRole('button', { name: /^Guardar/ }).last().click()
    const n = (await datos()).reading.reduce((s, r) => s + r.minutes, 0); return n === 50 ? '' : `guardó ${n} min en total, eran 50`
  })
  await caso('terminar un capítulo cuenta en la racha', 'lectura', '', async (p, datos) => {
    await p.getByRole('tab', { name: 'Biblia' }).click(); await b(p, 'Abrir la Biblia').click(); await p.getByRole('button', { name: /^Terminé el capítulo/ }).click()
    const d = await datos(); return d.bible.length === 1 && d.reading.length === 1 ? '' : 'dice "Ya cuenta en tu racha" y no guardó lectura'
  })
  await caso('seguir leyendo no suma el cierre', 'lectura', `d.activeReading={id:'r',day:hoy,startedAt:ahora-18e5,endedAt:ahora-12e5,title:'',location:''}`, async p => {
    await b(p, 'Seguir leyendo').click(); await p.waitForTimeout(300); const t = await p.locator('.big-clock').innerText(); return /^10:0/.test(t) ? '' : `leyó 10 min y dice ${t}`
  })
  await caso('volver al bloque no suma el cierre', 'tareas', `d.activeFocus={id:'a',task:'Tesis',startedAt:ahora-18e5,endedAt:ahora-12e5,phase:'closing',plannedMinutes:45,level:null,micro:[{id:'x',text:'Tesis',done:false}]}`, async p => {
    if (!await b(p, 'Volver al bloque').count()) await p.getByRole('button', { name: /[Bb]loque/ }).first().click()
    await b(p, 'Volver al bloque').click(); await p.waitForTimeout(300); const t = await p.locator('.fb-clock').innerText(); return /^35:0|^34:5/.test(t) ? '' : `faltaban 35 min y dice ${t}`
  })
  await caso('leer a las 12:30 am es de la noche de ayer', 'lectura', '', async (p, datos) => {
    const e = b(p, 'Empezar lectura'); await e.click(); const day = (await datos()).activeReading?.day; return day === '2026-12-24' ? '' : `la guardó en ${day}`
  }, Date.parse('2026-12-25T00:30:00-06:00'))
}
await browser.close(); await server.close()
console.log(malos ? `${malos} fallas` : 'todo pasa'); process.exit(malos ? 1 : 0)
