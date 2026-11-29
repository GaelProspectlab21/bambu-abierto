// Huella del XP de un año sintético (auditoría 28-nov). Sirve para comprobar que optimizar el cálculo no cambia
// ni un punto: `node checks/xp-equivalencia.cjs > antes.json`, cambias el código, y comparas con el de después.
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const cache = new Map()
function moduleOf(name) {
  if (name === 'supabase') return { supabase: null, cloudConfigured: false }
  if (cache.has(name)) return cache.get(name)
  const exports = {}; cache.set(name, exports)
  const source = fs.readFileSync(path.join(__dirname, '../src/lib', name + '.ts'), 'utf8')
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  new Function('require', 'exports', code)(ref => ref.startsWith('.') ? moduleOf(ref.replace('./', '')) : require(ref), exports)
  return exports
}
const { normalizeData, EMPTY_DATA, dateKey } = moduleOf('model')
const { attack } = moduleOf('aventura')
const { seasonAttack } = moduleOf('temporada')
const { totalXp, xpOn } = moduleOf('xp')

const hoy = '2026-11-27', ex = ['Lagartijas', 'Sentadillas', 'Plancha', 'pushup', 'squat', 'Dominadas']
let data = normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael', north: 'x', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, age: 13, habits: [{ id: 'leer', label: 'Leer', mark: 'L' }] } })
const sets = [], reading = [], tasks = [], habits = {}
for (let i = 0; i < 300; i++) {
  const at = Date.parse(`${hoy}T12:00:00`) - i * 864e5, day = dateKey(new Date(at))
  if (i % 2) reading.push({ id: 'r' + i, day, minutes: 15, note: '' })
  if (i % 3) habits[day] = ['leer']
  if (i % 4 === 0) tasks.push({ id: 't' + i, text: 'T', status: 'done', completedOn: day, minutes: 10, updatedAt: at, ...(i % 8 === 0 ? { sapo: day } : {}) })
  for (let k = 0; k < 4; k++) {
    const e = ex[(i + k) % ex.length], v = 6 + ((i * 7 + k * 3) % 20)
    sets.push({ id: `s${i}-${k}`, day, at: at + k * 6e4, exercise: e, ...(e === 'Plancha' ? { seconds: v * 2 } : { reps: v }), ...(k === 0 ? { note: 'camara' } : {}) })
  }
}
data = normalizeData({ ...data, sets, reading, tasks, habits })
for (let i = 0; i < 120; i += 3) {
  const day = dateKey(new Date(Date.parse(`${hoy}T12:00:00`) - i * 864e5)), at = Date.parse(`${day}T19:00:00`)
  data = attack(data, day, Math.floor((120 - i) / 12), 'Sentadillas', 'reps', 40, at)
  data = seasonAttack(data, day, Math.floor((120 - i) / 20), 'Lagartijas', 'reps', 35, at + 1000)
}
const porDia = {}
for (let i = 0; i < 300; i++) { const d = dateKey(new Date(Date.parse(`${hoy}T12:00:00`) - i * 864e5)); porDia[d] = xpOn(data, d) }
const t0 = Date.now(), total = totalXp(data, hoy), ms = Date.now() - t0
process.stdout.write(JSON.stringify({ total, porDia }) + '\n')
process.stderr.write(`totalXp ${total} en ${ms} ms\n`)
// Cobertura: la huella solo vale si se activan los bonos que dependen de todo el historial.
const { challengeXpOn } = moduleOf('libre'), { adventureXpOn } = moduleOf('aventura'), { seasonXpOn } = moduleOf('temporada')
const dias = Object.keys(porDia)
process.stderr.write(`días con bono: reto ${dias.filter(d => challengeXpOn(data, d)).length}, aventura ${dias.filter(d => adventureXpOn(data, d)).length}, temporada ${dias.filter(d => seasonXpOn(data, d)).length}\n`)
