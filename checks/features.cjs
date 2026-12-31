// Pruebas de la lógica pura de Bambú. Sin navegador: transpila src/lib y verifica reglas.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const ts = require('typescript')
const cache = new Map()
const NUBE_PORT = 5699
function moduleOf(name) {
  if (name === 'supabase') return { supabase: null, cloudConfigured: false }
  if (cache.has(name)) return cache.get(name)
  const exports = {}; cache.set(name, exports)
  const source = fs.readFileSync(path.join(__dirname, '../src/lib', name + '.ts'), 'utf8').replace(/import\.meta\.env\.VITE_NUBE_PRUEBA/g, `'http://localhost:${NUBE_PORT}'`)
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  new Function('require', 'exports', code)(ref => ref.startsWith('.') ? moduleOf(ref.replace('./', '')) : require(ref), exports)
  return exports
}
const { normalizeData, EMPTY_DATA } = moduleOf('model')
// v9: conservar Atajos y Scriptable sin revelar identidad ni campos adicionales.
{
  const L = moduleOf('../../supabase/functions/bambu-llave/formato')
  const base = 'https://example.test/functions/v1/bambu-llave'
  for (const query of ['', '?tipo=pase', '?tipo=perfil&k=abcdefghijklmnop', '?tipo=pase&k=corta', '?tipo=pase&k=' + 'x'.repeat(41), '?tipo=widget&k=abcdefghijklmn%2F%3F']) {
    assert.equal(L.consultaLlave(base + query), null)
  }
  assert.deepEqual(L.consultaLlave(base + '?tipo=widget&k=abcdefghijklmnop'), { tipo: 'widget', llave: 'abcdefghijklmnop' })
  assert.deepEqual(L.salidaLlave('pase', { hasta: '2026-11-25T12:30:00-06:00', user_id: 'secreto' }), { fields: { hasta: { stringValue: '2026-11-25T18:30:00.000Z' } } })
  assert.equal(L.salidaLlave('pase', { hasta: 'ayer' }), null)
  assert.equal(L.salidaLlave('widget', { estado: [] }), null)
  const widget = L.salidaLlave('widget', { user_id: 'secreto', estado: { dia: '2026-11-25', rutina: 'Lista', racha: 3, nivel: 2, xpHoy: 20, meta: 100, minutos: -4, correo: 'privado' } })
  assert.deepEqual(widget, { fields: { dia: { stringValue: '2026-11-25' }, rutina: { stringValue: 'Lista' }, racha: { integerValue: '3' }, nivel: { integerValue: '2' }, xpHoy: { integerValue: '20' }, meta: { integerValue: '100' }, minutos: { integerValue: '0' }, retos: { integerValue: '0' } } })
  assert.doesNotMatch(JSON.stringify(widget), /secreto|privado|correo|user_id/)
  console.log('PASA v9 lectura por llave: validación, formato y minimización')
}
const { streak, progress, backfillDays } = moduleOf('progress')
const { readingSeconds, pauseReading, finishReading } = moduleOf('readingSession')
const { diffRecords, applyRecords, toRecords } = moduleOf('records')
const { bibleProgress, describeRanges, toRanges, nextChapters, TOTAL_CHAPTERS, BOOKS } = moduleOf('bible')
const { progression, todayPlan, muscleStates, massPlan, weekSessions, weightTrend, weekPlan } = moduleOf('coach')
const { exercise, EXERCISES, ladder } = moduleOf('exercises')
const { verdict, summarize } = moduleOf('focusStats')
const { parseNfc, nfcUrl } = moduleOf('nfc')
const { game, levelFor, questsFor } = moduleOf('gamification')
const { dueNotes, dueKinds, schedule, bedtime, noteKey } = moduleOf('reminders')
const { cleanReminders } = moduleOf('model')
const { nfcServerAction } = moduleOf('nfcActions')
const { nextStep } = moduleOf('nextStep')
const { broteSays } = moduleOf('brote')
const { talloSays } = moduleOf('tallo')
const { photoSummary } = moduleOf('photoSummary')
const { resolveTheme } = moduleOf('theme')
const { localGuess, buildBlock, snapBlock, sizeToMinutes, askJev, suggestPick } = moduleOf('assist')
const { verdict: dayVerdict, measures, measureStats, compareDay, bandOf } = moduleOf('measure')
const { votesOn, neverTwice, isRescue, rescueRow, dayTime, voteLine } = moduleOf('identity')
const { parseVerses, formatVerses, addVerseMark } = moduleOf('verses')
const { currentForSlot } = moduleOf('coach')
const { stepsOf, totalSeconds, stretchRow, isStretch, stretchStreak, stretchedOn, stretchSlot } = moduleOf('stretch')
const passed = []
const ok = (name) => passed.push(name)
ok('v9 lectura por llave: validación, formato y minimización')
{
  const S = moduleOf('nubeSocialFormato')
  assert.equal(S.codigoAmigo('  abcdef23 '), 'ABCDEF23')
  for (const code of ['ABCD0F23', 'ABCDOF23', 'ABCD1F23', 'ABCDIF23', 'abcdef', '']) assert.throws(() => S.codigoAmigo(code))
  assert.equal(S.repeticiones(20.6), 21)
  for (const reps of [NaN, Infinity, -1, 301]) assert.throws(() => S.repeticiones(reps))
  assert.equal(S.repeticiones(0), 0)
  assert.equal(S.repeticiones(300), 300)
  assert.equal(S.enlaceLlave('https://example.test/', 'pase', 'abcdefghijklmnop'), 'https://example.test/functions/v1/bambu-llave?tipo=pase&k=abcdefghijklmnop')
  assert.throws(() => S.llaveSocial('abcdefghijklmnop&x=1'))
  const row = { user_id: 'B', apodo: 'Kiki', avatar: 2, nivel: 5, racha: 8, xp_semana: 45, reps_semana: 22, privado: true, records: { Lagartijas: 8 }, estadisticas: { xp: 1200, cartas: 3, semanaDe: '2026-11-23', siguiendo: ['intruso'] } }
  const pending = [{ de: 'A', para: 'B', estado: 'pendiente' }]
  const p = S.perfilDesdeFila(row, pending)
  assert.deepEqual(p.siguiendo, [])
  assert.deepEqual(p.aprobados, [])
  assert.equal(p.publica, false)
  const friends = [{ ...pending[0], estado: 'aceptada' }]
  const accepted = S.perfilDesdeFila(row, friends)
  assert.deepEqual(accepted.siguiendo, ['A'])
  assert.equal(accepted.xpSemana, 45)
  assert.equal(accepted.xp, 1200)
  const stored = S.perfilFila(accepted)
  assert.equal(stored.privado, true)
  assert.equal('siguiendo' in stored, false)
  assert.equal('aprobados' in stored, false)
  assert.deepEqual(S.perfilDesdeFila(stored, friends), accepted)
  const duel = S.dueloDesdeFila({ id: 'd', de: 'A', para: 'B', ejercicio: 'Fondos', de_reps: 12, para_reps: 0, estado: 'listo', creado: '2026-11-25T00:00:00Z', respondido: '2026-11-25T01:00:00Z' })
  assert.equal(duel.paraReps, 0)
  assert.equal(duel.respondido - duel.creado, 3600000)
  assert.equal(S.dueloDesdeFila({ para_reps: null }).paraReps, null)
  ok('v9 cliente social: códigos, límites, permisos del servidor y contratos compatibles')
}

{
  const { pauseHistory } = moduleOf('pauseHistory')
  const actions = [
    ['2026-11-11','youtube · resistida'], ['2026-11-11','youtube · resistida'],
    ['2026-11-24','instagram · resistida'], ['2026-11-24','youtube · pase 10 min'],
    ['2026-11-24','youtube · pase 99 min'], ['2026-11-10','youtube · pase 15 min'],
    ['2026-11-25','youtube · resistida'],
  ].map(([day,note],i) => ({ id:`p${i}`, day, kind:'other', note:`Pausa: ${note}` }))
  const p = pauseHistory(normalizeData({ ...EMPTY_DATA, activities:actions }), '2026-11-24')
  assert.equal(p.days.length, 14)
  assert.equal(p.days[0].day, '2026-11-11')
  assert.equal(p.days[13].day, '2026-11-24')
  assert.equal(p.passMinutes, 10, 'only supported passes inside the window')
  assert.equal(p.resisted, 3)
  assert.equal(p.best.day, '2026-11-11')
  const empty = pauseHistory(EMPTY_DATA, '2026-03-01')
  assert.equal(empty.days[0].day, '2026-02-16')
  assert.equal(empty.best, null)
  assert.equal(empty.passMinutes, 0)
  ok('v8 historial de pausa: ventana inclusiva, pases válidos, mejor día y vacío')
}

{
  const { oauthErrorUrl, googleProviderEnabled, googleIdentityLinked } = moduleOf('oauth')
  for (const href of ['https://b.test/?error_description=denied&error=x&ir=ajustes', 'https://b.test/?ir=ajustes#error_description=denied&error_code=bad']) {
    assert.deepEqual(oauthErrorUrl(href), { error: true, cleanHref: '/?ir=ajustes' })
  }
  assert.deepEqual(oauthErrorUrl('https://b.test/?code=good#section'), { error: false, cleanHref: '/?code=good#section' })
  assert.deepEqual(oauthErrorUrl('https://b.test/?error_description=%3Cscript%3E#section'), { error: true, cleanHref: '/#section' })
  for (const s of [null, {}, { external: null }, { external: { google: 'true' } }, { external: { google: false } }]) assert.equal(googleProviderEnabled(s), false)
  assert.equal(googleProviderEnabled({ external: { google: true } }), true)
  assert.equal(googleIdentityLinked([{ provider: 'email' }]), false)
  assert.equal(googleIdentityLinked([{ provider: 'email' }, { provider: 'google' }]), true)
  ok('v8 Google: proveedor activo, identidades y limpieza de errores sin perder callbacks válidos')
}

{
  const { healthyProgress } = moduleOf('healthyProgress')
  const d = normalizeData({ ...EMPTY_DATA, reading: [
    { id: 'a', day: '2026-11-01', minutes: 5 }, { id: 'b', day: '2026-11-01', minutes: 5 },
    { id: 'c', day: '2026-11-02', minutes: 5 }, { id: 'e', day: '2026-11-03', minutes: 5, estimated: true },
    { id: 'future', day: '2026-11-25', minutes: 5 }],
    sets: [18,18,17,25].map((n,i) => ({ id: `s${i}`, at: 1000 + i, day: `2026-11-${n}`, exercise: 'pushup', reps: 5, rir: 2 })) })
  const p = healthyProgress(d, '2026-11-24')
  assert.equal(p.reading.total, 2)
  assert.equal(p.reading.best, 2)
  assert.equal(p.reading.current, 0, 'a gap does not erase the historical total')
  assert.equal(p.strengthDays, 1, 'unique days within seven days, never future sets')
  assert.equal(p.votes, 0)
  ok('v8 progreso sano: conserva historia, fuerza por día y ningún premio inventado')
}

{
  const { onboardingResult } = moduleOf('onboarding')
  const mods = { reading: false, bible: true, training: true, focus: false, food: false }
  const skipped = onboardingResult('  Ana  ', 13, mods, 'agua', false)
  assert.deepEqual(skipped.firstVotes, [], 'skipping is not a recorded achievement')
  assert.equal(skipped.name, 'Ana')
  assert.equal(skipped.age, 13)
  assert.equal(skipped.modules.reading, true)
  assert.equal(skipped.trainingLevel, 1)
  const done = onboardingResult('Ana', 14, mods, 'gratitud', true)
  assert.deepEqual(done.firstVotes, ['gratitud'])
  assert.deepEqual(done.habits.map(h => h.id), done.firstVotes)
  assert.equal(mods.reading, false)
  ok('v8 bienvenida: solo hechos confirmados, edad y nivel inicial')
}

{
  const { soundAllowed, SCORES, SCALE, comboStep, completeScore, COMBO_WINDOW, STALE_MS, primeSounds } = moduleOf('sounds')
  // v10.3.1: la tarjeta de audio de una laptop tardó 609 ms en despertar; con 250 ms el primer premio se perdía.
  assert.ok(STALE_MS >= 1000, 'la guarda de retraso no puede tirar el primer sonido')
  assert.equal(typeof primeSounds, 'function')
  // v10.3: encendido salvo que lo apagues; nunca con la app escondida, interrumpida o con audio sonando.
  for (const preference of [null, '1', 'garbage']) assert.equal(soundAllowed(preference, false, false, false), true)
  assert.equal(soundAllowed('0', false, false, false), false)
  for (const flags of [[true,false,false], [false,true,false], [false,false,true]]) assert.equal(soundAllowed('1', ...flags), false)
  // Cada momento suena distinto y toda nota cae dentro de la escala.
  const scores = Object.values(SCORES)
  assert.equal(new Set(scores.map(x => JSON.stringify(x))).size, scores.length)
  for (const score of scores) for (const [, degree, at] of score) { assert.ok(degree >= 0 && degree < SCALE.length); assert.ok(at >= 0 && at < 3) }
  // El impulso: marcas seguidas suben un grado, con tope; tras la ventana vuelve a empezar.
  let step = -1, at = -Infinity
  const climb = []
  for (let i = 0; i < 12; i++) { step = comboStep(step, at, i * 1000); at = i * 1000; climb.push(step) }
  assert.deepEqual(climb.slice(0, 4), [0, 1, 2, 3])
  assert.equal(Math.max(...climb), SCALE.length - 4)
  assert.equal(comboStep(5, 0, COMBO_WINDOW + 1), 0)
  for (let s = 0; s <= SCALE.length - 4; s++) for (const [, degree] of completeScore(s)) assert.ok(degree < SCALE.length, `grado ${degree} fuera de escala`)
  assert.equal(completeScore(0).length, 1)
  assert.equal(completeScore(5).length, 2, 'en racha suma la campana')
  ok('v10.3 sonido: encendido por defecto, interrupciones, partituras en escala e impulso con tope')
}

{
  const { holdCues, transitionCue, variedSteps } = moduleOf('stretch')
  const { SCORES } = moduleOf('sounds')
  // v11.5: el estiramiento cuenta 3, 2, 1 una sola vez aunque el reloj salte de 250 en 250 ms.
  let prev = 30, all = []
  for (let left = 30; left >= -0.25; left -= 0.25) { all.push(...holdCues(prev, left, 30, 'static')); prev = left }
  assert.deepEqual(all, ['breathe', 'count', 'count', 'count'])
  // Un salto grande (el teléfono se durmió) no se come la cuenta: cruza los tres umbrales.
  assert.deepEqual(holdCues(5, 0, 30, 'static'), ['count', 'count', 'count'])
  // Las dinámicas y las cortas no llevan soplo; una de 2 s no cuenta un 3 que no existe.
  assert.deepEqual(holdCues(16, 14, 30, 'dynamic'), [])
  assert.deepEqual(holdCues(2, 0, 2, 'static'), ['count'])
  // Mismo estiramiento del otro lado: suena del lado que toca. Postura nueva: campanita.
  const izq = { name: 'Cuádriceps', side: 'Lado izquierdo' }, der = { name: 'Cuádriceps', side: 'Lado derecho' }
  assert.equal(transitionCue(izq, der), 'sideR')
  assert.equal(transitionCue(der, izq), 'sideL')
  assert.equal(transitionCue(der, { name: 'Gato y vaca' }), 'pose')
  assert.ok(SCORES.sideL.every(n => n[4] < 0) && SCORES.sideR.every(n => n[4] > 0), 'cada lado suena de su oído')
  const steps = variedSteps('noche', '2026-11-27')
  for (let k = 1; k < steps.length; k++) assert.ok(['sideL', 'sideR', 'pose'].includes(transitionCue(steps[k - 1], steps[k])))
  ok('v11.5 estiramiento con sonido: cuenta 3 2 1, soplo a la mitad y el lado en su oído')
}

{
  // v11.5: la cuenta dueña invita desde Ajustes; el enlace trae el código y no arrastra lo que había en la URL.
  const { mensajeInvitacion } = moduleOf('invitar')
  const m = mensajeInvitacion('AB23CD45', 'https://bambu-personal-gael.vercel.app/?ir=ajustes#x')
  assert.match(m, /https:\/\/bambu-personal-gael\.vercel\.app\/\?invita=AB23CD45 /)
  assert.doesNotMatch(m, /ir=ajustes|#x/)
  assert.match(m, /AB23CD45\. Sirve una vez/)
  assert.doesNotMatch(m, /—| - |\.\.\./, 'puntuación humana')
  ok('v11.5 invitar: enlace limpio con el código puesto')
}

{
  // v12: una mano a la vez. La serie espera las dos manos y cuenta la más débil.
  const { juntarManos, unaManoPorDefecto } = moduleOf('unaMano')
  assert.deepEqual(juntarManos(40, 35, 's'), { value: 35, note: 'Por mano: primera 40 s, segunda 35 s' })
  assert.equal(juntarManos(12, 15, 'reps').value, 12)
  assert.equal(unaManoPorDefecto({ id: 'backpack-hold', slot: 'agarre' }), true)
  assert.equal(unaManoPorDefecto({ id: 'row-backpack-1arm', slot: 'jalon' }), true)
  assert.equal(unaManoPorDefecto({ id: 'pushup', slot: 'empuje' }), false)
  ok('v12 una mano a la vez: espera las dos y guarda la más débil')
}

{
  // v12: tareas para cualquier día. La tira arranca hoy, cruza meses sin saltarse días.
  const { proximosDias, moverTarea } = moduleOf('tareas')
  const t = proximosDias('2026-11-27', 14)
  assert.equal(t.length, 14)
  assert.deepEqual(t.slice(0, 3).map(d => d.nombre), ['hoy', 'mañ', 'dom'])
  assert.equal(t[4].day, '2026-12-01'); assert.equal(t[4].num, 1)
  const d0 = { ...EMPTY_DATA, tasks: [{ id: 'a', text: 'x', status: 'pending', updatedAt: 1 }] }
  assert.equal(moverTarea(d0, 'a', '2026-12-10').tasks[0].dueDate, '2026-12-10')
  ok('v12 tareas: tira de 14 días y mover a cualquier fecha')
}

{
  // v13: tareas que se repiten (cada semana, cada 2 semanas, cada mes) y la vista de Hoy.
  const T = moduleOf('tareas')
  const { dateKey } = moduleOf('model')
  const { shiftDay } = moduleOf('jardin')
  assert.equal(T.sumarRepite('2026-11-28', 'semana'), '2026-12-05')
  assert.equal(T.sumarRepite('2026-11-28', 'quincena'), '2026-12-12')
  assert.equal(T.sumarRepite('2026-01-31', 'mes'), '2026-02-28', 'el 31 cae en el último día de un mes corto')
  assert.equal(T.sumarRepite('2026-12-15', 'mes'), '2027-01-15', 'cruza el año')
  const tarea = (extra = {}) => ({ id: 'a', text: 'Limpiar un cajón', status: 'pending', minutes: 25, level: null, updatedAt: 1, notes: '', project: '', subtasks: [{ id: 's', text: 'sacar todo', done: true }], dueDate: '2026-11-28', repite: 'semana', ...extra })
  const d0 = { ...EMPTY_DATA, tasks: [tarea()] }
  // A tiempo: nace la del próximo sábado con id fijo, sin sapo y con subtareas sin palomear.
  const d1 = T.alternarTarea(d0, 'a', '2026-11-28', 5)
  const sig = d1.tasks.find(t => t.id === 'a@2026-12-05')
  assert.ok(sig, 'nace la siguiente vez')
  assert.equal(sig.status, 'pending'); assert.equal(sig.dueDate, '2026-12-05'); assert.equal(sig.serie, 'a'); assert.equal(sig.repite, 'semana')
  assert.equal(sig.subtasks[0].done, false)
  assert.equal(d1.tasks.find(t => t.id === 'a').status, 'done'); assert.equal(d1.tasks.find(t => t.id === 'a').completedOn, '2026-11-28')
  // Tarde (la del sábado 21 hecha el 28) o antes (hecha el jueves): sigue cayendo en sábado y después del día en que la hiciste.
  assert.equal(T.proximaVez(tarea({ dueDate: '2026-11-21' }), '2026-11-28'), '2026-12-05')
  assert.equal(T.proximaVez(tarea({ dueDate: '2026-11-21' }), '2026-11-24'), '2026-11-28')
  assert.equal(T.proximaVez(tarea(), '2026-11-26'), '2026-12-05')
  assert.equal(T.proximaVez(tarea({ dueDate: undefined }), '2026-11-28'), '2026-12-05', 'sin fecha cuenta desde el día en que la hiciste')
  // La serie sigue con el mismo id base: la tercera vez es a@2026-12-12, no a@2026-12-05@2026-12-12.
  const d2 = T.alternarTarea(d1, 'a@2026-12-05', '2026-12-05', 6)
  assert.ok(d2.tasks.some(t => t.id === 'a@2026-12-12'))
  // Deshacer se lleva la siguiente vez; volver a marcar la revive sin duplicarla.
  const d3 = T.alternarTarea(d1, 'a', '2026-11-28', 7)
  assert.equal(d3.tasks.find(t => t.id === 'a').status, 'pending')
  assert.equal(d3.tasks.find(t => t.id === 'a@2026-12-05').status, 'archived')
  const d4 = T.alternarTarea(d3, 'a', '2026-11-28', 8)
  assert.equal(d4.tasks.filter(t => t.id === 'a@2026-12-05').length, 1)
  assert.equal(d4.tasks.find(t => t.id === 'a@2026-12-05').status, 'pending')
  // Marcar dos veces la misma en una sola llamada no duplica; una que no se repite no deja nada.
  assert.equal(T.completarTareas(d0.tasks, ['a', 'a'], '2026-11-28', 9).length, 2)
  assert.equal(T.completarTareas([tarea({ repite: undefined })], ['a'], '2026-11-28', 9).length, 1)
  // Repetir pide fecha; quitarlo borra el campo.
  const sinFecha = { ...EMPTY_DATA, tasks: [tarea({ repite: undefined, dueDate: undefined })] }
  const r1 = T.repetirTarea(sinFecha, 'a', 'mes', '2026-11-28', 10)
  assert.equal(r1.tasks[0].repite, 'mes'); assert.equal(r1.tasks[0].dueDate, '2026-11-28')
  assert.equal('repite' in T.repetirTarea(r1, 'a', undefined, '2026-11-28', 11).tasks[0], false)
  // La forma nueva sobrevive a la limpieza (app y servidor usan normalizeTasks); la vieja sigue entrando sin el campo.
  const { normalizeTasks } = moduleOf('personal')
  const [n1] = normalizeTasks([{ ...sig }])
  assert.equal(n1.repite, 'semana'); assert.equal(n1.serie, 'a')
  const [n2] = normalizeTasks([{ id: 'b', text: 'vieja', status: 'pending', repite: 'diario', serie: 3 }])
  assert.equal('repite' in n2, false); assert.equal('serie' in n2, false)
  const { toRecords, applyRecords } = moduleOf('records')
  const ida = applyRecords(EMPTY_DATA, toRecords({ ...EMPTY_DATA, tasks: [sig] }))
  assert.equal(ida.tasks[0].repite, 'semana', 'el registro de la nube conserva la repetición')
  // Cerrar un bloque de enfoque con una tarea que se repite también deja lista la siguiente vez.
  const B = moduleOf('bloque')
  const hoy = dateKey()
  let b = B.startBlock({ ...EMPTY_DATA, tasks: [tarea({ dueDate: hoy })] }, [{ id: 'a', text: 'Limpiar un cajón' }], 25, 1000)
  b = B.toggleItem(b, `${B.TASK_ID}a`)
  b = B.closeBlock(b, { score: 4 }, 2000)
  assert.equal(b.tasks.find(t => t.id === 'a').status, 'done')
  assert.ok(b.tasks.some(t => t.id === `a@${shiftDay(hoy, 7)}` && t.status === 'pending'), 'el bloque deja la siguiente vez')
  // Hoy: sapo, atrasadas y lo de hoy. Todas: separadores en orden.
  assert.equal(T.esDeHoy(tarea({ dueDate: '2026-11-29' }), '2026-11-28'), false)
  assert.equal(T.esDeHoy(tarea({ dueDate: '2026-11-20' }), '2026-11-28'), true)
  assert.equal(T.esDeHoy(tarea({ dueDate: undefined, sapo: '2026-11-28' }), '2026-11-28'), true)
  const gs = T.enGrupos([tarea({ id: '1', dueDate: undefined }), tarea({ id: '2', dueDate: '2026-12-20' }), tarea({ id: '3', dueDate: '2026-11-29' }), tarea({ id: '4', dueDate: '2026-11-20' }), tarea({ id: '5', dueDate: '2026-11-26' }), tarea({ id: '6', dueDate: '2026-11-27' })], '2026-11-26')
  assert.deepEqual(gs.map(g => g.titulo), ['Atrasadas', 'Hoy', 'Mañana', 'Esta semana', 'Más adelante', 'Sin fecha'])
  assert.deepEqual(gs.map(g => g.tareas.map(t => t.id).join()), ['4', '5', '6', '3', '2', '1'])
  assert.equal(T.cuandoToca(tarea({ dueDate: '2026-11-26' }), '2026-11-28', d => `jue ${d.slice(8)}`), 'Cada semana, atrasada, jue 26')
  assert.equal(T.cuandoToca(tarea(), '2026-11-28', d => d), 'Cada semana')
  assert.equal(T.cuandoToca(tarea({ repite: undefined }), '2026-11-28', d => d), '')
  ok('v13 tareas que se repiten: semana, 2 semanas y mes, deshacer sin duplicar, bloque de enfoque, forma vieja y nueva, y la vista de Hoy')
}

{
  // 29-nov: el coach no veía las series de Libre y Redes (se guardan por nombre, no por id).
  const E = moduleOf('exercises')
  const C = moduleOf('coach')
  assert.equal(E.musculosDeSerie('Lagartijas').pecho, 1)
  assert.equal(E.musculosDeSerie('Wall sit').cuadriceps, 1, 'wall sit es pierna, no "L sit"')
  assert.equal(E.musculosDeSerie('L sit').core, 1)
  assert.equal(E.musculosDeSerie('Lagartijas con toque de hombro').pecho, 1)
  assert.equal(E.musculosDeSerie('Subidas de talones en wall sit').pantorrillas, 1)
  assert.equal(E.musculosDeSerie('Pike push ups').hombros, 1)
  assert.equal(E.musculosDeSerie('Elevaciones laterales de hombro').hombros, 1, 'un ejercicio tuyo de hombro')
  assert.deepEqual(E.musculosDeSerie('Burpees suaves sin lagartija'), {}, 'cardio no carga un músculo')
  const id = E.EXERCISES[0].id
  assert.deepEqual(E.musculosDeSerie(id), E.exercise(id).muscles, 'las del coach siguen igual')
  // Lunes lagartijas en Libre, martes sentadillas en Redes: cuentan como torso y pierna esta semana.
  const serie = (day, exercise, k) => ({ id: `${day}-${k}`, day, at: Date.parse(`${day}T17:0${k}:00-06:00`), exercise, reps: 12 })
  const sets = [0, 1, 2, 3].map(k => serie('2026-11-23', 'Lagartijas', k)).concat([0, 1, 2, 3].map(k => serie('2026-11-24', 'Sentadillas', k)))
  const d = { ...EMPTY_DATA, sets }
  const w = C.weekSessions(d, '2026-11-25')
  assert.equal(w.torso, 1); assert.equal(w.pierna, 1)
  // Y el pecho entrenado ayer está recuperando, con sus series en la semana.
  const pecho = C.muscleStates(d, Date.parse('2026-11-24T10:00:00-06:00')).find(m => m.id === 'pecho')
  assert.equal(pecho.status, 'recuperando')
  assert.ok(pecho.weekSets >= 4)
  ok('coach: las series de Libre y Redes cuentan para la recuperación y para esta semana')
}

{
  // 29-nov: racha limpia (sin escudos) y cada racha es un capítulo que queda en el librero.
  const { rachaLectura, hitoAlcanzado } = moduleOf('rachaLectura')
  const { shiftDay } = moduleOf('progress')
  const seguidos = (desde, n) => Array.from({ length: n }, (_, i) => shiftDay(desde, i))
  // Un día sin leer cierra la racha aunque llevaras 7: nada la cubre.
  let r = rachaLectura([...seguidos('2026-11-01', 7), ...seguidos('2026-11-09', 3)], '2026-11-11')
  assert.equal(r.actual, 3); assert.equal(r.mejor, 7)
  assert.equal(r.escudos, undefined, 'ya no hay escudos')
  // El capítulo cerrado no se pierde: queda con sus días y el nuevo está abierto.
  assert.deepEqual(r.capitulos.map(c => [c.numero, c.dias, c.abierto]), [[1, 7, false], [2, 3, true]])
  assert.equal(r.recienCerrado, null)
  // Hoy sin leer no cierra: la racha sigue viva y está en riesgo.
  r = rachaLectura(seguidos('2026-11-01', 5), '2026-11-06')
  assert.equal(r.actual, 5); assert.equal(r.hoyHecho, false); assert.equal(r.enRiesgo, true)
  assert.equal(r.semana.at(-1).estado, 'hoy'); assert.equal(r.capitulos.at(-1).abierto, true)
  // Ayer no leíste: el capítulo se cerró ayer y se menciona; a la semana ya no.
  r = rachaLectura(seguidos('2026-11-01', 9), '2026-11-11')
  assert.equal(r.actual, 0); assert.equal(r.recienCerrado.dias, 9); assert.equal(r.capitulos[0].abierto, false)
  assert.equal(rachaLectura(seguidos('2026-11-01', 9), '2026-11-20').recienCerrado, null)
  assert.ok(!r.semana.some(d => d.estado === 'protegido'))
  r = rachaLectura(seguidos('2026-11-01', 22), '2026-11-22')
  assert.equal(r.hito, 30); assert.equal(r.faltan, 8)
  assert.equal(hitoAlcanzado(16), 14); assert.equal(hitoAlcanzado(2), 0)
  ok('racha de lectura limpia: un día sin leer la cierra, cada racha queda como capítulo, hoy no cierra e hitos')
}

{
  // v12: nutrientes sin cambiar la forma de la comida: salen del foodId por cantidad.
  const { nutrientesDia, llegoAMeta, nutrDe } = moduleOf('nutrientes')
  const { filaAFood } = moduleOf('alimentosMx')
  const { registrarAlimentos } = moduleOf('foods')
  const lata = filaAFood(['7501055300075', 'Refresco de cola', 'Marca', 'lata 355 ml', 355, 42, 0, 10.6, 10.6, 0, 0, 4])
  assert.equal(lata.id, 'off-7501055300075'); assert.equal(lata.kcal, 149); assert.equal(lata.sugar, 37.6); assert.equal(lata.group, 'bebida')
  assert.equal(filaAFood(['1', 'Galletas de avena', '', '', 0, 450, 6, 70, 30, 16, 3, 300]).unit, '100 g')
  registrarAlimentos([lata])
  assert.equal(nutrDe(lata.id).sugar, 37.6)
  const d = { ...EMPTY_DATA, meals: [{ id: 'm', day: '2026-11-27', at: 1, slot: 'comida', items: [
    { name: 'Refresco', qty: 2, unit: 'lata', kcal: 280, protein: 0, group: 'bebida', foodId: 'refresco' },
    { name: 'Frijoles', qty: 1, unit: '1/2 taza', kcal: 115, protein: 7.5, group: 'leguminosa', foodId: 'frijoles' },
    { name: 'Algo a ojo', qty: 1, unit: 'porción', kcal: 200, protein: 5, group: 'platillo' }] }] }
  const n = nutrientesDia(d, '2026-11-27')
  assert.equal(n.sugar, 78.3); assert.equal(n.fiber, 7.5); assert.equal(n.conDatos, 2); assert.equal(n.total, 3)
  // El festejo es el momento de cruzar la meta, no cada vez que abres la app con la meta ya hecha.
  assert.equal(llegoAMeta(1800, 2100, 2000), true)
  assert.equal(llegoAMeta(2100, 2300, 2000), false)
  assert.equal(llegoAMeta(0, 500, undefined), false)
  ok('v12 comida: nutrientes por foodId, etiquetas de Open Food Facts y festejo al cruzar la meta')
}

{
  // v12: Tu cuerpo dice qué te toca: lo más lejos de su rango semanal que ya descansó.
  const { balance, MUSCLES } = moduleOf('musculos')
  const st = Object.fromEntries(MUSCLES.map(m => [m, { muscle: m, sets: 0, lastDay: null }]))
  st.Pecho = { muscle: 'Pecho', sets: 10, lastDay: '2026-11-27' }
  st.Espalda = { muscle: 'Espalda', sets: 2, lastDay: '2026-11-20' }
  st.Piernas = { muscle: 'Piernas', sets: 30, lastDay: '2026-11-25' }
  const b = balance(st, 'semana', '2026-11-27')
  const fila = m => b.filas.find(f => f.muscle === m)
  assert.equal(fila('Pecho').estado, 'bien'); assert.equal(fila('Pecho').recuperando, true)
  assert.equal(fila('Piernas').estado, 'mucho'); assert.equal(fila('Espalda').estado, 'falta')
  assert.ok(['Hombros', 'Brazos', 'Abdomen'].includes(b.teToca), 'lo que tiene cero va antes que espalda con 2')
  assert.equal(balance(st, 'siempre', '2026-11-27').teToca, null)
  ok('v12 tu cuerpo: series por semana contra rango sano y lo que te toca')
}

{
  // v12: jerarquía de volumen del sistema: el tacto es lo más bajito de la casa y el festejo de comida sube nota por nota.
  const { SCORES } = moduleOf('sounds')
  const vol = n => n[3] ?? 1
  const tacto = Math.max(...SCORES.tacto.map(vol))
  for (const [k, sc] of Object.entries(SCORES)) if (k !== 'tacto') assert.ok(Math.max(...sc.map(vol)) > tacto, `${k} debe sonar más que el tacto`)
  const subida = SCORES.feast.filter(n => n[0] === 'wood').map(n => n[1])
  assert.deepEqual(subida, [...subida].sort((a, b) => a - b)); assert.equal(subida.length, 10)
  ok('v12 sonido: el tacto es lo más bajito y el festejo de comida sube la escala')
}

// Rachas y lectura
const today = '2026-11-04'
assert.equal(streak(['2026-11-01', '2026-11-02', '2026-11-03'], today).current, 3)
assert.equal(streak(['2026-11-01', '2026-11-02'], today).current, 0)
assert.equal(streak(['2028-02-28', '2028-02-29', '2028-03-01'], '2028-03-01').current, 3)
const session = { id: 'test', day: today, startedAt: 1000, title: 'Libro', location: '1 a 3' }
const paused = pauseReading(session, 61000)
assert.equal(readingSeconds(paused, 90000), 60)
assert.equal(readingSeconds(finishReading(pauseReading(paused, 121000), 181000), 999000), 120)
const estimates = normalizeData({ ...EMPTY_DATA, reading: [{ id: 'e', day: today, minutes: 20, note: '', estimated: true }] })
assert.equal(progress(estimates, today).reading.current, 0)
const confirmed = normalizeData({ ...EMPTY_DATA, reading: [{ id: 'c1', day: '2026-11-03', minutes: 20, note: '', estimated: true, dayConfirmed: true }, { id: 'c2', day: today, minutes: 20, note: '', estimated: true, dayConfirmed: true }] })
assert.equal(progress(confirmed, today).reading.current, 2)
ok('rachas, pausa de lectura y estimaciones fuera')

// Modelo: un respaldo v2 viejo abre sin perder nada y llena lo nuevo con valores por omisión
const v2 = { version: 2, profile: { name: 'Gael', onboardingComplete: true }, habits: { [today]: ['bible'] }, reading: [{ id: 'r', day: today, minutes: 0, seconds: 30, note: 'Nota', title: 'Libro' }], training: [], focus: [{ id: 'cauce:1', day: today, task: 'Grabar', minutes: 45, result: 'listo', source: 'cauce', status: 'completed' }], activeFocus: null, tasks: [{ id: 't', text: 'Tarea', status: 'pending', minutes: 25, level: 2.3, updatedAt: 1 }] }
const opened = normalizeData(v2)
assert.equal(opened.reading[0].seconds, 30)
assert.equal(opened.focus[0].task, 'Grabar')
assert.equal(opened.settings.footballDays.length, 3)
assert.deepEqual(opened.sets, [])
assert.deepEqual(normalizeData(JSON.parse(JSON.stringify(opened))), opened)
ok('respaldo v2 abre en v3 y el viaje de ida y vuelta no cambia nada')

// Compartir: perfiles nuevos genéricos, respaldo histórico intacto y texto local sin identidad fija.
{
  const generic = normalizeData({})
  assert.equal(generic.settings.weeklyFocusGoal, 0)
  assert.deepEqual(generic.settings.footballDays, [])
  assert.ok(!generic.settings.habits.some(h => h.id === 'prospect'))
  const custom = normalizeData({ ...EMPTY_DATA, settings: { ...EMPTY_DATA.settings, weeklyFocusGoal: 540, footballDays: [1, 2, 4], age: 13 } })
  assert.equal(custom.settings.weeklyFocusGoal, 540)
  assert.deepEqual(custom.settings.footballDays, [1, 2, 4])
  assert.equal(custom.settings.age, 13)
  assert.equal(opened.settings.weeklyFocusGoal, 540)
  assert.ok(opened.settings.habits.some(h => h.id === 'prospect'))
  const time = new Date('2026-11-05T12:00:00').getTime()
  assert.notEqual(todayPlan(generic, time).kind, 'futbol')
  const football = { ...generic, settings: { ...generic.settings, footballDays: [4] } }
  assert.match(todayPlan(football, time).reasons[0].text, /dos sesiones/)
  const localText = JSON.stringify([generic.profile, generic.settings, todayPlan(generic, time), progress(generic), broteSays(generic, time), moduleOf('companion').suggestionsFor('Ajustes', generic, time)])
  assert.doesNotMatch(localText, /Gael|00000000-0000-0000-0000-000000000000|tienes 13|13 años|Prospección|PL21/i)
  // Inspecciona texto y literales de las pantallas, no comentarios ni identificadores.
  for (const file of fs.readdirSync(path.join(__dirname, '../src')).filter(file => file.endsWith('.tsx') && file !== 'CambiarVersion.tsx')) {
    const source = ts.createSourceFile(file, fs.readFileSync(path.join(__dirname, '../src', file), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
    const visit = node => {
      if (ts.isJsxText(node) || ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
        assert.doesNotMatch(node.text, /\bGael\b|00000000-0000-0000-0000-000000000000|tienes 13|13 años/i, `Identidad fija en ${file}`)
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
  }
  assert.doesNotMatch(moduleOf('reminders').reminderNote('read', generic, time).body, /No la rompas/)
  const disabled = { ...generic, settings: { ...generic.settings, modules: { reading: false, bible: false, training: false, focus: true } } }
  for (const kind of ['read', 'train', 'photos']) assert.equal(moduleOf('reminders').reminderNote(kind, disabled, time), null)
  const tired = { ...generic, settings: { ...generic.settings, sleepTarget: 8 }, activities: [1, 2, 3, 4, 5].map(n => ({ id: String(n), day: moduleOf('coach').shift('2026-11-05', -n), kind: 'football' })) }
  assert.match(todayPlan(tired, time).summary, /8 horas/)
  const { weekPace } = moduleOf('focusStats')
  assert.doesNotMatch(weekPace(0, 0), /atrás|adelante|9 h|de 0/)
  assert.match(weekPace(0, 540, new Date('2026-11-05T12:00:00')), /9 h.*atrás/)
  ok('compartir: defaults genéricos, ajustes históricos intactos y texto local sin identidad fija')
}

// Registros: diff mínimo, borrado como lápida, aplicar reconstruye igual
const base = normalizeData(v2)
const withSet = { ...base, sets: [{ id: 's1', day: today, at: 5, exercise: 'pushup', reps: 12, rir: 1 }] }
let rows = diffRecords(base, withSet, 100)
assert.equal(rows.length, 1)
assert.equal(rows[0].collection, 'set')
const removed = { ...withSet, reading: [] }
rows = diffRecords(withSet, removed, 200)
assert.equal(rows.length, 1)
assert.equal(rows[0].deleted, true)
const habitChange = { ...withSet, habits: { ...withSet.habits, '2026-11-05': ['bible'] } }
rows = diffRecords(withSet, habitChange)
assert.equal(rows.length, 1)
assert.equal(rows[0].collection, 'habit')
const all = toRecords(habitChange)
const rebuilt = applyRecords({ ...EMPTY_DATA }, all)
assert.deepEqual(normalizeData(rebuilt), normalizeData(habitChange))
assert.equal(applyRecords(rebuilt, []), rebuilt)
const tomb = applyRecords(rebuilt, [{ collection: 'set', id: 's1', payload: {}, deleted: true, clientUpdatedAt: 9 }])
assert.equal(tomb.sets.length, 0)
assert.equal(applyRecords(rebuilt, [{ collection: 'set', id: 'x', payload: { day: 'mal' }, deleted: false, clientUpdatedAt: 9 }]).sets.length, 1)
ok('diff por registro, lápidas, reconstrucción exacta y rechazo de basura')

// Biblia
assert.equal(BOOKS.reduce((s, b) => s + b.chapters, 0), TOTAL_CHAPTERS)
const bibleData = { ...EMPTY_DATA, bible: [{ id: '43:1', book: 43, chapter: 1, day: today }, { id: '43:2', book: 43, chapter: 2, day: today }, { id: '43:4', book: 43, chapter: 4, day: today }] }
assert.equal(describeRanges(toRanges(bibleData.bible)), 'Juan 1-2, 4')
assert.deepEqual(nextChapters(bibleData, 'ruta', 2), [{ book: 43, chapter: 3 }, { book: 43, chapter: 5 }])
const bp = bibleProgress(bibleData, 'ruta', today)
assert.equal(bp.read, 3)
assert.ok(bp.finishOn && bp.finishOn > today)
ok('Biblia: 1,189 capítulos, rangos, lo que sigue y proyección')

// Coach: doble progresión
const pushup = exercise('pushup')
const at = (d, h) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`).getTime()
const mk = (id, day, reps, h = 17, ex = 'pushup', rir = 1) => ({ id, day, at: at(day, h), exercise: ex, reps, rir })
const fresh = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, footballDays: [1, 2, 4], equipment: ['nada', 'pared', 'silla', 'paralelas', 'mochila', 'libros', 'toalla', 'puerta'] } })
assert.equal(progression(fresh, pushup).verdict, 'nuevo')
const growing = { ...fresh, sets: [mk('a', '2026-11-01', 10), mk('b', '2026-11-01', 9)] }
assert.deepEqual(progression(growing, pushup).target, [11, 10])
const top = { ...fresh, sets: [mk('a', '2026-11-01', 15), mk('b', '2026-11-01', 15)] }
const up = progression(top, pushup)
assert.equal(up.verdict, 'subir')
assert.equal(up.next.id, 'pushup-parallettes')
const drop = { ...fresh, sets: [mk('a', '2026-10-30', 14), mk('b', '2026-10-30', 13), mk('c', '2026-11-01', 8), mk('d', '2026-11-01', 7)] }
assert.equal(progression(drop, pushup).verdict, 'fatiga')
const midSession = { ...growing, sets: [...growing.sets, mk('c', today, 11)] }
assert.deepEqual(progression(midSession, pushup, 2, today).target, [11, 10])
ok('doble progresión: nuevo, +1 por serie, subir de escalón y fatiga')

// Coach: plan del día
const wed = '2026-11-04' // miércoles, sin fútbol por omisión (lun, mar, jue)
const planWed = todayPlan(fresh, at(wed, 16))
assert.equal(planWed.kind, 'torso')
assert.equal(planWed.items.length, 8)
assert.ok(planWed.items.some(i => i.slot === 'cuello_flex'))
assert.equal(todayPlan(fresh, at('2026-11-05', 16)).kind, 'futbol')
const pain = { ...fresh, checkins: [{ id: wed, day: wed, pain: 'pecho' }] }
const painPlan = todayPlan(pain, at(wed, 9))
assert.equal(painPlan.kind, 'dolor')
assert.equal(painPlan.items.length, 0)
const torsoYesterday = { ...fresh, sets: ['pushup', 'row-backpack-1arm', 'pike', 'curl-backpack'].flatMap((e, i) => [mk(`t${i}a`, '2026-11-03', 10, 18, e), mk(`t${i}b`, '2026-11-03', 9, 18, e)]) }
const states = muscleStates(torsoYesterday, at(wed, 9))
assert.equal(states.find(s => s.id === 'pecho').status, 'recuperando')
assert.equal(states.find(s => s.id === 'cuadriceps').status, 'pendiente')
assert.notEqual(todayPlan(torsoYesterday, at(wed, 9)).kind, 'torso')
const football = { ...fresh, activities: [{ id: 'f', day: '2026-11-03', kind: 'football', minutes: 90 }] }
assert.equal(muscleStates(football, at(wed, 9)).find(s => s.id === 'cuadriceps').status, 'recuperando')
assert.equal(weekSessions(torsoYesterday, wed).torso, 1)
// 28-nov: torso el lunes a las 6 pm. El miércoles decía descanso a las 9 am y torso a las 7 pm sin registrar nada.
const torsoMonday = { ...fresh, sets: ['pushup', 'row-backpack-1arm', 'pike', 'curl-backpack'].flatMap((e, i) => [mk(`m${i}a`, '2026-11-02', 10, 18, e), mk(`m${i}b`, '2026-11-02', 9, 18, e)]) }
const morning = todayPlan(torsoMonday, at(wed, 9)), evening = todayPlan(torsoMonday, at(wed, 19))
assert.equal(morning.kind, 'torso')
assert.equal(evening.kind, 'torso')
assert.ok(morning.reasons.some(r => /termina de recuperar hoy a las 6:00/.test(r.text)), 'en la mañana avisa desde qué hora conviene')
assert.ok(!evening.reasons.some(r => /termina de recuperar/.test(r.text)), 'en la noche ya no hay nada que esperar')
assert.equal(weekPlan(torsoMonday, at(wed, 9)).find(d => d.day === wed).plan, 'torso')
ok('plan: torso en día libre, fútbol en día de partido, dolor de pecho para todo, recuperación de 48 h, fútbol carga pierna y el plan no cambia con la hora')

// Coach: masa
const body = { ...fresh, body: [...Array.from({ length: 5 }, (_, i) => ({ id: `w${i}`, day: `2026-10-0${i + 1}`, weightKg: 45 })), ...Array.from({ length: 5 }, (_, i) => ({ id: `n${i}`, day: `2026-11-0${i}`.replace('-0', '-0'), weightKg: 45.1 })).filter(b => /^\d{4}-\d{2}-\d{2}$/.test(b.day))] }
const mass = massPlan(normalizeData(body), today)
assert.equal(mass.proteinGrams, 72)
assert.equal(mass.status, 'lento')
ok('masa: proteína 1.6 g/kg y promedio estancado pide comer más')

// Catálogo
assert.ok(EXERCISES.every(e => e.range[0] < e.range[1] && e.cues.length > 0))
assert.ok(ladder('empuje').map(e => e.id).includes('pushup-parallettes'))
assert.equal(new Set(EXERCISES.map(e => e.id)).size, EXERCISES.length)
ok('catálogo: rangos válidos, técnica escrita, ids únicos')

// Enfoque
const week = summarize([{ id: '1', day: '2026-11-02', task: 'x', minutes: 300, result: '', level: 4 }, { id: '2', day: '2026-11-03', task: 'y', minutes: 240, result: '', level: 2 }], '2026-11-02')
assert.equal(week.minutes, 540)
assert.equal(week.highLeverage, 56)
assert.equal(verdict(week, 540, null, 7).signals[0].light, 'verde')
assert.equal(verdict(summarize([], '2026-11-02'), 540, null).title, 'Semana sin bloques')
ok('enfoque: semana, aguja N3-N4 y veredicto')

// NFC
assert.deepEqual(parseNfc('?nfc=reading'), { tag: 'reading' })
assert.deepEqual(parseNfc('?quick=read'), { tag: 'reading' })
assert.deepEqual(parseNfc('?nfc=habit&h=bed'), { tag: 'habit', habit: 'bed' })
assert.equal(parseNfc('?nfc=borrar-todo'), null)
assert.equal(nfcUrl('https://x.app', { tag: 'habit', habit: 'bed' }), 'https://x.app/?nfc=habit&h=bed')
ok('NFC: etiquetas válidas, enlace viejo y rechazo de desconocidas')


// Gamificación
assert.deepEqual(levelFor(0), { level: 1, start: 0, end: 100 })
assert.equal(levelFor(99).level, 1)
assert.equal(levelFor(100).level, 2)
assert.equal(levelFor(219).level, 2)
assert.equal(levelFor(220).level, 3)
assert.equal(levelFor(359).level, 3)
const gd = '2026-11-04'
const full = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true },
  reading: [{ id: 'r', day: gd, minutes: 10, note: '', source: 'bambu' }],
  focus: [{ id: 'f', day: gd, task: 'x', minutes: 30, result: 'ok' }],
  activities: [{ id: 'a', day: gd, kind: 'football', minutes: 60 }],
  checkins: [{ id: gd, day: gd, sleepHours: 9 }], habits: { [gd]: ['bible', 'food', 'speech'] } })
assert.equal(questsFor(full, gd).every(q => q.done), true)
const g1 = game(full, gd)
assert.equal(g1.dayComplete, true)
assert.equal(g1.todayXp, 25 + 10 + 15 + 5 + 15 + 25)
const missing = { ...full, checkins: [] }
assert.equal(game(missing, gd).dayComplete, false)
assert.equal(game(missing, gd).todayXp, 25 + 10 + 15 + 15)
const unconfirmed = normalizeData({ ...EMPTY_DATA, reading: Array.from({ length: 8 }, (_, i) => ({ id: `u${i}`, day: `2026-10-2${i}`, minutes: 20, note: '', estimated: true })) })
assert.equal(game(unconfirmed, '2026-10-29').achievements.find(a => a.id === 'read-7').unlocked, false)
const confirmedWeek = { ...unconfirmed, reading: unconfirmed.reading.map(r => ({ ...r, dayConfirmed: true })) }
assert.equal(game(confirmedWeek, '2026-10-29').achievements.find(a => a.id === 'read-7').unlocked, true)
ok('gamificación: niveles crecientes, 5 misiones, bono de día completo y días estimados solo con confirmación')

// Recordatorios: suenan a su hora, solo dentro de la gracia y nunca si ya lo hiciste
const rem = { on: true, checkin: '07:00', read: '20:00', train: '17:30', wake: '06:30', photos: true }
const rdata = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, footballDays: [1, 2, 4], reminders: rem, train: moduleOf('rutina').kikiWeek() } })
assert.equal(bedtime(cleanReminders(rem), 9), '21:30')
assert.deepEqual(schedule(cleanReminders(rem), 9).map(x => x.kind), ['photos', 'checkin', 'train', 'read', 'sleep'])
assert.deepEqual(dueKinds(cleanReminders({ ...rem, on: false }), 9, at(wed, 20)), [])
assert.deepEqual(dueNotes(rdata, at(wed, 19)).map(n => n.kind), ['trainLate'])
assert.deepEqual(dueNotes({ ...rdata, settings: { ...rdata.settings, train: moduleOf('rutina').seedWeek() } }, at(wed, 19)).map(n => n.kind), [], 'la rutina de inicio no tiene candado: no avisa redes bloqueadas')
const at2 = (d, h, m) => new Date(`${d}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`).getTime()
assert.deepEqual(dueNotes(rdata, at2(wed, 20, 5)).map(n => n.kind), ['read', 'trainLate'])
assert.deepEqual(dueNotes(rdata, at2(wed, 21, 31)).map(n => n.kind), ['sleep'])
const readToday = { ...rdata, reading: [{ id: 'x', day: wed, minutes: 6, note: '' }] }
assert.deepEqual(dueNotes(readToday, at2(wed, 20, 5)).map(n => n.kind), ['trainLate'])
assert.equal(dueNotes(rdata, at2(wed, 17, 35))[0].title, 'Hoy toca Espalda, bíceps y antebrazo')
assert.deepEqual(dueNotes(rdata, at2('2026-11-05', 17, 35)).map(n => n.kind), ['train'])
assert.deepEqual(dueNotes({ ...rdata, sets: [mk('s', wed, 10)] }, at2(wed, 17, 35)).map(n => n.kind), [])
assert.deepEqual(dueNotes({ ...rdata, sets: [mk('s', wed, 10)] }, at(wed, 19)).map(n => n.kind), [])
assert.deepEqual(dueNotes(rdata, at2(wed, 21, 0)).map(n => n.kind), ['read', 'sleep'])
assert.deepEqual(dueNotes(rdata, at2(wed, 6, 31)).map(n => n.kind), ['photos'])
assert.deepEqual(dueNotes({ ...rdata, body: [{ id: wed, day: wed, photos: true }] }, at2(wed, 6, 31)).map(n => n.kind), [])
assert.equal(noteKey('photos', at(wed, 7)), 'photos:2026-11')
assert.equal(noteKey('read', at(wed, 20)), 'read:2026-11-04')
assert.equal(cleanReminders({ read: '25:00', checkin: '' }).read, '20:00')
assert.equal(cleanReminders({ read: '25:00', checkin: '' }).checkin, '')
ok('recordatorios: a su hora, gracia de 90 min, nada si ya leíste o entrenaste, sin entreno en fútbol o dolor, fotos una vez al mes')

// Peso: promedio por semana y franja de volumen limpio
const wt = weightTrend(normalizeData({ ...EMPTY_DATA, body: [
  { id: '2026-10-06', day: '2026-10-06', weightKg: 44 }, { id: '2026-10-07', day: '2026-10-07', weightKg: 46 },
  { id: '2026-11-03', day: '2026-11-03', weightKg: 45.5 }] }), '2026-11-04', 6)
assert.equal(wt.length, 6)
assert.equal(wt[5].end, '2026-11-04')
assert.equal(wt[1].avg, 45)
assert.equal(wt[0].low, null)
assert.equal(wt[1].low, 45)
assert.ok(Math.abs(wt[5].high - 45 * (1 + 0.02 * 28 / 30.4)) < 1e-9)
assert.ok(wt[5].avg > wt[5].low && wt[5].avg < wt[5].high)
assert.equal(wt[2].avg, null)
ok('peso: promedio semanal y franja de +0.5% a +2% al mes')

// Semana: lo pasado es lo que pasó, hoy es el coach, lo que viene respeta fútbol y descansos
const wp = weekPlan({ ...torsoYesterday, activities: [{ id: 'fm', day: '2026-11-02', kind: 'football', minutes: 90 }] }, at(wed, 9))
assert.deepEqual(wp.map(d => d.day), ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06', '2026-11-07', '2026-11-08'])
assert.deepEqual(wp[0].done, ['futbol'])
assert.deepEqual(wp[1].done, ['torso'])
assert.equal(wp[1].plan, null)
assert.equal(wp[2].isToday, true)
assert.equal(wp[2].plan, todayPlan(torsoYesterday, at(wed, 9)).kind)
assert.equal(wp[3].plan, 'futbol')
for (let i = 1; i < 7; i++) if (wp[i].plan === 'torso') assert.ok(wp[i - 1].plan !== 'torso' && !wp[i - 1].done.includes('torso'), 'torso dos días seguidos')
for (let i = 0; i < 6; i++) if (wp[i].plan === 'pierna') assert.notEqual(wp[i + 1].plan, 'futbol', 'pierna la víspera del fútbol')
const torsos = wp.filter(d => d.plan === 'torso' || d.done.includes('torso')).length
assert.ok(torsos <= 3)
assert.ok(wp.slice(4).some(d => d.plan === 'torso'))
ok('semana: pasado real, hoy del coach, fútbol fijo, sin torso seguido ni pierna antes del partido')

// NFC sin sesión: la etiqueta hace la acción en el servidor con la misma regla de la app
const nd = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true } })
const t0 = at(wed, 20)
let r1 = nfcServerAction(nd, { tag: 'reading' }, t0, wed)
assert.equal(r1.title, 'Lectura iniciada')
assert.equal(r1.next.activeReading.day, wed)
assert.equal(r1.next.activeReading.startedAt, t0)
assert.equal(nfcServerAction(r1.next, { tag: 'reading' }, t0 + 3000, wed).next, r1.next)
const r2 = nfcServerAction(r1.next, { tag: 'reading' }, t0 + 20 * 60000, wed)
assert.equal(r2.title, 'Lectura guardada: 20 min')
assert.equal(r2.next.activeReading.endedAt, t0 + 20 * 60000)
assert.equal(nfcServerAction(r2.next, { tag: 'reading' }, t0 + 30 * 60000, wed).open, true)
const rowsR = diffRecords(nd, r1.next)
assert.deepEqual(rowsR.map(x => `${x.collection}/${x.id}`), ['meta/activeReading'])
const h1 = nfcServerAction(nd, { tag: 'habit', habit: 'food' }, t0, wed)
assert.deepEqual(h1.next.habits[wed], ['food'])
assert.equal(nfcServerAction(h1.next, { tag: 'habit', habit: 'food' }, t0, wed).next, h1.next)
assert.equal(nfcServerAction(nd, { tag: 'habit', habit: 'no-existe' }, t0, wed).next, nd)
const w1 = nfcServerAction(nd, { tag: 'training' }, t0, wed)
assert.equal(w1.next.activeWorkout.startedAt, t0)
const w2 = nfcServerAction({ ...w1.next, sets: [mk('z', wed, 10)] }, { tag: 'training' }, t0 + 40 * 60000, wed)
assert.equal(w2.next.activeWorkout, null)
assert.equal(w2.title, 'Rutina cerrada: 1 serie')
const w3 = nfcServerAction(w1.next, { tag: 'training' }, t0 + 40 * 60000, wed)
assert.equal(w3.title, 'Cerrada sin series')
assert.equal(w3.next.activeWorkout, null)
assert.equal(nfcServerAction(nd, { tag: 'focus' }, t0, wed).next, nd)
ok('NFC sin sesión: lectura empieza y para, doble toque ignorado, hábito una vez, entreno abre y cierra, enfoque manda a la app')

// Lo que sigue: la siguiente vuelta según la hora y lo hecho
const ns = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, footballDays: [1, 2, 4], reminders: { on: true, checkin: '07:00', read: '20:00', train: '17:30', wake: '06:30', photos: true } } })
assert.equal(nextStep(ns, at2(wed, 7, 0)).id, 'checkin')
assert.equal(nextStep({ ...ns, checkins: [{ id: wed, day: wed, sleepHours: 9 }] }, at2(wed, 7, 0)).id, 'read')
assert.equal(nextStep(ns, at2(wed, 5, 0)).id, 'read')
assert.equal(nextStep(ns, at2(wed, 16, 0)).id, 'train')
assert.equal(nextStep(ns, at2('2026-11-05', 16, 0)).id, 'read')
const readW = { ...ns, checkins: [{ id: wed, day: wed, sleepHours: 9 }], reading: [{ id: 'x', day: wed, minutes: 6, note: '' }] }
assert.equal(nextStep(readW, at2(wed, 10, 0)).id, 'focus')
assert.equal(nextStep(readW, at2(wed, 20, 45)).id, 'reflect')
const doneW = { ...readW, checkins: [{ id: wed, day: wed, sleepHours: 9, capacity: 40, given: 40 }] }
assert.equal(nextStep(doneW, at2(wed, 20, 45)).id, 'sleep')
assert.equal(nextStep(ns, at2(wed, 20, 45)).id, 'read')
assert.equal(nextStep(doneW, at2(wed, 23, 10)).title, 'Ya es hora de dormir')
assert.equal(nextStep(doneW, at2(wed, 20, 45)).title, 'A la cama a las 21:30')
const ended = { ...ns, activeReading: { id: 'r', day: wed, startedAt: at(wed, 6), endedAt: at(wed, 7), title: '', location: '' } }
assert.equal(nextStep(ended, at2(wed, 7, 0)).id, 'save-reading')
ok('lo que sigue: lectura sin guardar primero, check-in en la mañana, entreno en la tarde si toca, leer antes de dormir, dormir al final')

// Banda de 14 días para registrar lo olvidado
const bf = backfillDays(normalizeData({ ...EMPTY_DATA, reading: [{ id: 'a', day: '2026-11-04', minutes: 14, seconds: 846, note: '' }, { id: 'b', day: '2026-11-03', minutes: 20, note: '', estimated: true }] }), '2026-11-07')
assert.equal(bf.length, 14)
assert.equal(bf[0].day, '2026-10-25')
assert.equal(bf[13].day, '2026-11-07')
assert.equal(bf[13].isToday, true)
assert.deepEqual([bf[10].read, bf[10].minutes], [true, 14])
assert.equal(bf[9].read, false)
ok('banda de 14 días: hoy al final, minutos reales y estimados sin confirmar no cuentan')

// Navegación de pestañas: flechas, extremos y teclas ajenas.
const { tabDestination } = moduleOf('navigation')
assert.equal(tabDestination('ArrowRight', 2, 3), 0)
assert.equal(tabDestination('ArrowLeft', 0, 3), 2)
assert.equal(tabDestination('ArrowRight', 0, 3), 1)
assert.equal(tabDestination('ArrowLeft', 2, 3), 1)
assert.equal(tabDestination('Home', 2, 3), 0)
assert.equal(tabDestination('End', 0, 3), 2)
assert.equal(tabDestination('Enter', 1, 3), null)
assert.equal(tabDestination('ArrowRight', 0, 0), null)
ok('pestañas: flechas circulares, Home, End y teclas ajenas')
const { elapsedSeconds, timerCues } = moduleOf('exerciseTimer')
assert.equal(elapsedSeconds(1000, 21499), 20)
assert.equal(elapsedSeconds(1000, 21500), 21)
assert.equal(elapsedSeconds(4000, 1000), 0)
assert.deepEqual(timerCues(9, 21, 10, 20), ['minimum', 'target'])
assert.deepEqual(timerCues(21, 22, 10, 20), [])
assert.deepEqual(timerCues(9, 10, 10, 10), ['minimum'])
const timerData = normalizeData({ ...EMPTY_DATA, activeWorkout: { startedAt: 1000, timer: { exercise: 'plank', startedAt: 4000, rir: 1, loadKg: 3 } } })
assert.equal(normalizeData(JSON.parse(JSON.stringify(timerData))).activeWorkout.timer.startedAt, 4000)
assert.equal(timerData.activeWorkout.timer.loadKg, 3)
assert.equal(normalizeData({ ...EMPTY_DATA, activeWorkout: { startedAt: 1000 } }).activeWorkout.timer, undefined)
ok('cronómetro: tiempo real, avisos por cruce y persistencia compatible')

// Auditoría Codex 8-nov: lectura
const { addChapterMarks } = moduleOf('bible')
const { realReading } = moduleOf('progress')
const marked = [{ id: '43:1', book: 43, chapter: 1, day: '2026-11-01', source: 'bambu' }, { id: '43:2', book: 43, chapter: 2, day: '2026-11-01', verses: '1-10' }]
const reread = addChapterMarks(marked, [{ book: 43, chapter: 1 }], '2026-11-05')
assert.equal(reread, marked) // releer no cambia nada ni genera registro
assert.equal(addChapterMarks(marked, [{ book: 43, chapter: 1 }], '2026-10-30').find(m => m.id === '43:1').day, '2026-10-30') // la primera vez gana
const completed = addChapterMarks(marked, [{ book: 43, chapter: 2 }, { book: 43, chapter: 3 }], '2026-11-05')
assert.equal(completed.find(m => m.id === '43:2').verses, undefined)
assert.equal(completed.find(m => m.id === '43:2').day, '2026-11-05')
assert.equal(completed.filter(m => m.id === '43:2').length, 1)
assert.equal(completed.length, 3)
const partials = { ...EMPTY_DATA, bible: Array.from({ length: 10 }, (_, i) => ({ id: `1:${i + 1}`, book: 1, chapter: i + 1, day: gd, verses: '1-3' })) }
assert.equal(bibleProgress(partials, 'ruta', gd).perDay30, 0)
assert.equal(bibleProgress(partials, 'ruta', gd).daysActive30, 1)
assert.equal(game(partials, gd).todayXp, 0)
assert.equal(game({ ...partials, bible: [...partials.bible, { id: '2:1', book: 2, chapter: 1, day: gd }] }, gd).todayXp, 2)
const readSec = (rows) => questsFor(normalizeData({ ...EMPTY_DATA, reading: rows.map((s, i) => ({ id: `q${i}`, day: gd, minutes: Math.floor(s / 60), seconds: s, note: '', source: 'bambu' })) }), gd).find(q => q.id === 'read').done
assert.equal(readSec([299]), false)
assert.equal(readSec([300]), true)
assert.equal(readSec([150, 150]), true)
assert.equal(readSec([30]), false)
assert.equal(streak(normalizeData({ ...EMPTY_DATA, reading: [{ id: 'q', day: gd, minutes: 0, seconds: 30, note: '' }] }).reading.filter(realReading).map(r => r.day), gd).current, 1) // la racha no cambia
ok('lectura: releer conserva la fecha, parciales sin velocidad ni XP de capítulo, misión pide 300 s reales')

// UI/UX 8-nov: etapas del bambú (imagen por etapa, siguiente etapa a la vista)
const { rankOf, rankImage } = moduleOf('gamification')
assert.equal(rankOf(1).name, 'Semilla'); assert.equal(rankOf(3).index, 0); assert.equal(rankOf(4).name, 'Brote')
assert.equal(rankOf(13).name, 'Caña'); assert.equal(rankOf(13).next.name, 'Bambú joven'); assert.equal(rankOf(13).next.level, 16)
assert.equal(rankOf(28).name, 'Bosque antiguo'); assert.equal(rankOf(28).next, null); assert.equal(rankOf(99).index, 9)
assert.equal(rankOf(0).index, 0)
for (let i = 0; i < 10; i++) assert.ok(fs.existsSync(path.join(__dirname, '../public', rankImage(i))), `falta ${rankImage(i)}`)
assert.equal(game(full, gd).rankInfo.name, game(full, gd).rank)
const trainQuest = (acts) => questsFor(normalizeData({ ...EMPTY_DATA, activities: acts }), gd).find(q => q.id === 'train').done
assert.equal(trainQuest([]), false)
assert.equal(trainQuest([{ id: 'w', day: gd, kind: 'walk', minutes: 30 }]), true) // descanso activo cuenta
assert.equal(trainQuest([{ id: 'r', day: gd, kind: 'rest' }]), true)
assert.equal(trainQuest([{ id: 'o', day: gd, kind: 'other' }]), false)
ok('etapas: cada 3 niveles, siguiente etapa con su nivel, las 10 imágenes existen')

// Auditoría Codex 8-nov: sincronización
const { SyncEngine, newerState } = moduleOf('sync')
assert.equal(newerState({ cursor: 1, pending: {}, bootstrapped: true, savedAt: 5 }, { cursor: 2, pending: { a: 1 }, bootstrapped: true, savedAt: 9 }).cursor, 2)
assert.equal(newerState({ cursor: 1, pending: {}, bootstrapped: true, savedAt: 9 }, { cursor: 2, pending: {}, bootstrapped: true, savedAt: 5 }).cursor, 1)
assert.equal(newerState(null, { cursor: 3, pending: {}, bootstrapped: true }).cursor, 3)
assert.equal(newerState({ cursor: 1, pending: {}, bootstrapped: true }, { cursor: 2, pending: {}, bootstrapped: true, savedAt: 1 }).cursor, 2) // la copia sin sello pierde
ok('cola: entre IndexedDB y el espejo gana la copia más nueva')

global.window = { setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {}, addEventListener: () => {}, removeEventListener: () => {} }
global.document = { hidden: false, addEventListener: () => {}, removeEventListener: () => {} }
const remote = { collection: 'task', id: 't1', payload: { id: 't1' }, deleted: false, client_updated_at: 50, seq: 7 }
function fakeClient({ pushFails = false, rows = [remote] } = {}) {
  // Latencia real (macrotarea): sin ella todo se resuelve en microtareas y las carreras no se ven.
  const net = (value) => new Promise(r => setTimeout(() => r(value), 3))
  return {
    pull: async () => { await net(); return { rows: rows.map(r => ({ collection: r.collection, id: r.id, payload: r.payload, deleted: r.deleted, clientUpdatedAt: r.client_updated_at })), cursor: rows.length ? 7 : 0 } },
    push: async () => { await net(); if (pushFails) throw new Error('red caída') },
  }
}
async function syncChecks() {
  const quiet = console.warn; console.warn = () => {}
  try {
    // 1) Si guardar los datos falla, el cursor NO avanza (si avanzara, esas filas no volverían a bajar).
    const saved = []
    const store = { load: async () => null, save: async s => { saved.push(JSON.parse(JSON.stringify(s))) } }
    const failing = new SyncEngine({ client: fakeClient(), userId: 'u', store, onRemote: async () => { throw new Error('disco lleno') }, onStatus: () => {} })
    assert.equal(await failing.sync(), false)
    assert.equal(saved.every(s => s.cursor === 0), true)
    // 2) Con éxito, el cursor se guarda DESPUÉS de que los datos quedaron guardados.
    const events = []
    const store2 = { load: async () => null, save: async s => { events.push(`cursor:${s.cursor}`) } }
    const good = new SyncEngine({ client: fakeClient(), userId: 'u', store: store2, onRemote: async () => { await new Promise(r => setTimeout(r, 5)); events.push('datos') }, onStatus: () => {} })
    assert.equal(await good.sync(), true)
    assert.deepEqual(events.slice(-2), ['datos', 'cursor:7'])
    // 3) Una subida fallida resuelve false y conserva lo pendiente (el refresco por versión no debe seguir).
    const pend = new SyncEngine({ client: fakeClient({ pushFails: true }), userId: 'u', store: { load: async () => null, save: async () => {} }, onRemote: async () => {}, onStatus: () => {} })
    pend.track([{ collection: 'task', id: 't1', payload: { id: 't1' }, deleted: false, clientUpdatedAt: 99 }])
    assert.equal(await pend.syncNow(), false)
    assert.equal(pend.pendingCount(), 1)
    // 4) Lo que baja y es más viejo que lo pendiente no pisa lo local.
    assert.equal(pend.keepNewer([{ collection: 'task', id: 't1', payload: {}, deleted: false, clientUpdatedAt: 50 }]).length, 0)
    assert.equal(pend.keepNewer([{ collection: 'task', id: 't1', payload: {}, deleted: false, clientUpdatedAt: 120 }]).length, 1)
    // 5) syncNow espera la vuelta en curso y hace una propia (antes sync() devolvía sin subir nada).
    //    La vuelta en curso ya tomó su mochila vacía; el cambio que llega después debe estar subido al resolver.
    const slow = new SyncEngine({ client: fakeClient({ rows: [] }), userId: 'u', store: { load: async () => null, save: async () => {} }, onRemote: async () => {}, onStatus: () => {} })
    const first = slow.sync()
    slow.track([{ collection: 'task', id: 't2', payload: { id: 't2' }, deleted: false, clientUpdatedAt: 99 }])
    assert.equal(await slow.syncNow(), true)
    assert.equal(slow.pendingCount(), 0)
    await first
  } finally { console.warn = quiet }
  ok('sincronización: datos antes que cursor, resultado explícito y refresco sin pisar lo pendiente')
}
const { binauralWav, AUDIO_PRESETS, LOOP_SECONDS } = moduleOf('binaural')
assert.deepEqual(AUDIO_PRESETS.map(p => [p.name, p.beat]), [['Leer', 10], ['Calma', 6], ['Enfoque', 14]])
assert.ok(LOOP_SECONDS >= 30 && LOOP_SECONDS <= 60)
for (const beat of [6, 10, 14]) {
  const wav = binauralWav(beat), v = new DataView(wav)
  assert.equal(Buffer.from(wav).toString('ascii', 0, 4), 'RIFF')
  assert.equal(Buffer.from(wav).toString('ascii', 8, 12), 'WAVE')
  assert.equal(v.getUint16(22, true), 2)
  assert.equal(v.getUint32(24, true), 44100)
  assert.equal(v.getUint32(40, true), wav.byteLength - 44)
  for (let channel = 0; channel < 2; channel++) {
    let crossings = 0
    for (let i = 1; i < 44100 * LOOP_SECONDS; i++) if (v.getInt16(44 + i * 4 + channel * 2, true) > 0 && v.getInt16(44 + (i - 1) * 4 + channel * 2, true) <= 0) crossings++
    assert.equal(crossings, LOOP_SECONDS * (200 + channel * beat))
    assert.equal(v.getInt16(44 + channel * 2, true), 0)
    assert.ok(Math.abs(v.getInt16(wav.byteLength - 4 + channel * 2, true)) < 340)
  }
}
assert.throws(() => binauralWav(99))
ok('WAV: cabecera, estéreo, frecuencias por canal y continuidad del bucle')
// Herencia y semana sólida
{
  const days = ['2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13']
  const week = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true },
    reading: [...days, '2026-10-20'].map((day, i) => ({ id: `w${i}`, day, minutes: 10, note: '', source: 'bambu' })),
    focus: days.map((day, i) => ({ id: `wf${i}`, day, task: 'x', minutes: 30, result: 'ok' })),
    checkins: days.map(day => ({ id: day, day, sleepHours: 9 })) })
  const gw = game(week, '2026-11-13')
  assert.equal(gw.heritageXp, 25)
  assert.equal(gw.bambuXp, 5 * 40 + 40)
  assert.equal(gw.week.good, 5)
  assert.equal(gw.week.bonus, true)
  const four = game(week, '2026-11-12')
  assert.equal(four.week.good, 4)
  assert.equal(four.bambuXp, 4 * 40)
  assert.equal(game(week, '2026-11-13').bambuDay, 12)
  ok('gamificación: la historia anterior a Bambú se cuenta aparte y la semana sólida da bono a la quinta')
}
// Brote, Tallo, fotos y tema
{
  const noon = (day, h) => new Date(`${day}T${String(h).padStart(2, '0')}:00:00`).getTime()
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true } })
  // Dolor de pecho: Brote se calma y Tallo manda a descansar con alerta, sin plan de entreno.
  const pain = { ...base, checkins: [{ id: '2026-11-10', day: '2026-11-10', pain: 'pecho' }] }
  assert.equal(broteSays(pain, noon('2026-11-10', 10)).mood, 'calma')
  const t = talloSays(pain, noon('2026-11-10', 10))
  assert.equal(t.pose, 'rest'); assert.equal(t.lines[0].tone, 'alerta')
  // De noche con la lectura hecha: sueño. Mañana sin check-in: feliz con saludo.
  const read = { ...base, reading: [{ id: 'r', day: '2026-11-10', minutes: 10, note: '', source: 'bambu' }] }
  assert.equal(broteSays(read, noon('2026-11-10', 22)).mood, 'sueno')
  assert.match(broteSays(base, noon('2026-11-10', 9)).lines[0], /Buenos días/)
  // Racha en riesgo por la tarde: nombra los días sin culpa.
  const streakData = { ...base, reading: [1, 2, 3].map(n => ({ id: `s${n}`, day: `2026-11-0${n + 6}`, minutes: 10, note: '', source: 'bambu' })) }
  assert.match(broteSays(streakData, noon('2026-11-10', 18)).lines[0], /Llevas 3 días/)
  // Los consejos son los mismos todo el día (no cambian solos).
  assert.deepEqual(broteSays(base, noon('2026-11-10', 9)).lines.slice(1), broteSays(base, noon('2026-11-10', 15)).lines.slice(1))
  // Fotos: 60 días, entrenos y promedio de peso alrededor de cada foto.
  const withBody = { ...base, sets: [{ id: 's', day: '2026-10-20', at: 1, exercise: 'pushup', reps: 10 }],
    body: [{ id: 'a', day: '2026-09-10', weightKg: 44 }, { id: 'b', day: '2026-11-09', weightKg: 46 }] }
  const ps = photoSummary(withBody, '2026-09-10', '2026-11-09')
  assert.equal(ps.days, 60); assert.equal(ps.trainDays, 1); assert.equal(ps.weightFrom, 44); assert.equal(ps.weightTo, 46)
  assert.match(photoSummary(withBody, '2026-11-09', '2026-11-09').lines[0], /mismo día/)
  assert.equal(resolveTheme('auto', true), 'dark'); assert.equal(resolveTheme('claro', true), 'light'); assert.equal(resolveTheme('oscuro', false), 'dark')
  ok('Brote, Tallo, fotos y tema: ánimo por hora y dolor, consejos estables, resumen de datos entre fotos')
}
// La medida del día: capacidad contra entrega
{
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true } })
  assert.equal(dayVerdict(20, 20).kind, 'todo'); assert.match(dayVerdict(20, 20).text, /vale tanto como un día de cien/)
  assert.equal(dayVerdict(80, 76).kind, 'todo'); assert.equal(dayVerdict(80, 70).kind, 'parte'); assert.equal(dayVerdict(40, 60).kind, 'mas')
  // Dar el 100% de un 20% cuenta igual que dar el 100% de un 100%: día sólido y +25 XP sin ninguna misión.
  const dayX = '2026-11-10'
  const low = normalizeData({ ...base, checkins: [{ id: dayX, day: dayX, capacity: 20, given: 20 }] })
  const gl = game(low, dayX)
  assert.equal(gl.gave.today, true); assert.equal(gl.week.good, 1); assert.equal(gl.gave.streak, 1)
  // 25 por dar lo que traías + 5 por registrar el check-in; ninguna misión de producir hace falta
  assert.equal(gl.todayXp, 25 + 5)
  const high = normalizeData({ ...base, checkins: [{ id: dayX, day: dayX, capacity: 100, given: 40 }] })
  assert.equal(game(high, dayX).gave.today, false); assert.equal(game(high, dayX).week.good, 0)
  assert.equal(game(base, dayX).gave.today, null)
  // Sin reflexión no hay dato; pasarse cinco días seguidos activa el aviso de cuidado, no un premio.
  const over = normalizeData({ ...base, checkins: [1, 2, 3, 4, 5].map(n => ({ id: `2026-11-0${n}`, day: `2026-11-0${n}`, capacity: 40, given: 80 })) })
  const st = measureStats(measures(over, '2026-11-05', 14))
  assert.equal(st.counted, 5); assert.equal(st.overGiving, true); assert.equal(st.gaveDays, 5)
  // Módulos: quien no entrena ni enfoca solo tiene lectura, medida y hábitos como misiones.
  const light = normalizeData({ ...base, settings: { ...base.settings, modules: { reading: true, bible: false, training: false, focus: false } } })
  assert.deepEqual(questsFor(light, dayX).map(q => q.id), ['read', 'checkin', 'habits'])
  assert.equal(questsFor(base, dayX).length, 5)
  // Una lista de hábitos vacía es válida (no se rellena con los de otra persona).
  assert.equal(normalizeData({ ...base, settings: { ...base.settings, habits: [] } }).settings.habits.length, 0)
  // El dolor de pecho de anoche sigue bloqueando el plan de hoy.
  const nightPain = normalizeData({ ...base, checkins: [{ id: '2026-11-09', day: '2026-11-09', pain: 'pecho' }] })
  assert.equal(todayPlan(nightPain, new Date('2026-11-10T10:00:00').getTime()).kind, 'dolor')
  ok('medida del día: capacidad contra entrega, día sólido con poco, aviso de dar de más, módulos y dolor de anoche')
}
// Comparadores de la noche
{
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true } })
  assert.equal(bandOf(40), 'bajo'); assert.equal(bandOf(60), 'medio'); assert.equal(bandOf(80), 'alto')
  const days = ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04']
  const data = normalizeData({ ...base,
    checkins: [{ id: days[0], day: days[0], capacity: 100, sleepHours: 8.5 }, { id: days[1], day: days[1], capacity: 90, sleepHours: 8.5 }, { id: days[2], day: days[2], capacity: 20, sleepHours: 6 }, { id: days[3], day: days[3], capacity: 20, sleepHours: 6 }, { id: '2026-11-05', day: '2026-11-05', capacity: 100, sleepHours: 6 }],
    reading: [{ id: 'a', day: days[0], minutes: 30, note: '' }, { id: 'b', day: days[1], minutes: 20, note: '' }, { id: 'c', day: days[2], minutes: 5, note: '' }, { id: 'd', day: days[3], minutes: 5, note: '' }, { id: 'e', day: '2026-11-05', minutes: 6, note: '' }],
    focus: [{ id: 'f1', day: days[0], task: 'x', minutes: 60, result: 'ok' }, { id: 'f2', day: days[1], task: 'x', minutes: 40, result: 'ok' }] })
  const c = compareDay(data, '2026-11-05', 100)
  assert.equal(c.todayBand, 'alto'); assert.equal(c.enough, true)
  assert.equal(c.rows.find(r => r.band === 'alto').avg.readMin, 25)
  assert.equal(c.rows.find(r => r.band === 'bajo').avg.readMin, 5)
  assert.equal(c.today.readMin, 6)
  assert.ok(c.lines.some(l => /Cuando traes 80% o más sueles leer 25 min/.test(l)))
  assert.ok(c.lines.some(l => /dormiste 6 h/.test(l)))   // 100% con 6 h cuando tus 100% duermen 8.5
  // Sin días suficientes no inventa referencias.
  assert.equal(compareDay(base, '2026-11-05', 60).enough, false)
  ok('comparadores de la noche: banda por capacidad, promedios reales y duda cuando el sueño no cuadra con el 100%')
}
// NFC de la noche
{
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true } })
  assert.deepEqual(parseNfc('?nfc=night'), { tag: 'night' })
  const open = nfcServerAction(base, { tag: 'night' }, 1, '2026-11-10')
  assert.equal(open.open, true); assert.equal(open.next, base)
  const morning = { ...base, checkins: [{ id: '2026-11-10', day: '2026-11-10', capacity: 40, sleepHours: 8 }] }
  const r = nfcServerAction(morning, { tag: 'night', night: { capacity: 40, given: 38, reflection: '  Leí y entrené ligero ' } }, 1, '2026-11-10', '22:00')
  const row = r.next.checkins.find(c => c.day === '2026-11-10')
  assert.equal(row.given, 38); assert.equal(row.capacity, 40); assert.equal(row.sleepHours, 8)   // conserva lo de la mañana
  assert.equal(row.reflection, 'Leí y entrené ligero'); assert.match(r.title, /38% de 40%/)
  assert.equal(nfcServerAction(base, { tag: 'night', night: { capacity: 250, given: -5 } }, 1, '2026-11-10', '22:00').next.checkins[0].capacity, 100)  // acota
  ok('NFC de la noche: sin datos abre la app, con datos registra y conserva el check-in de la mañana, y acota valores')
}
// Bloque desde tareas: Jev propone, tú revisas
(async () => {
  const T = (id, text, o = {}) => ({ id, text, status: 'pending', minutes: 25, level: null, updatedAt: 1, notes: '', project: '', subtasks: [], ...o })
  assert.equal(localGuess(T('a', 'Pagar internet')).level, 1)
  assert.equal(localGuess(T('b', 'Mandar propuesta a un cliente')).level, 4)
  assert.equal(snapBlock(10), 25); assert.equal(snapBlock(25), 25); assert.equal(snapBlock(70), 90); assert.equal(snapBlock(500), 120)
  assert.equal(sizeToMinutes(2.2), 45); assert.equal(sizeToMinutes(9), 120)
  // Varias tareas: un bloque con nombre unido, minutos sumados y redondeados, nivel más alto y cada tarea como mini entregable.
  const tasks = [T('a', 'Responder correos'), T('b', 'Editar video', { minutes: 60 }), T('c', 'Pagar internet', { level: 1 })]
  const guesses = [{ id: 'a', level: 4, size: 1, source: 'jev' }, { id: 'b', level: 3, size: 2, source: 'jev' }, { id: 'c', level: 1, size: 0, source: 'jev' }]
  const b = buildBlock(tasks, guesses)
  assert.equal(b.task, 'Responder correos + Editar video + Pagar internet')
  assert.equal(b.minutes, 120)                    // 25 + 60 (lo fijado por ti manda) + 25 de Jev para pagar = 110, redondeado arriba
  assert.equal(b.level, 4); assert.equal(b.micro.length, 3); assert.equal(b.source, 'jev')
  assert.equal(b.taskIds.join(), 'a,b,c')
  // Lo que ya fijaste tú manda sobre la sugerencia.
  assert.equal(buildBlock([T('x', 'Algo', { level: 2, minutes: 90 })], [{ id: 'x', level: 4, size: 0, source: 'jev' }]).level, 2)
  // Una sola tarea con subtareas: su primera pendiente es la meta y las demás los mini entregables.
  const one = buildBlock([T('s', 'Lanzar campaña', { subtasks: [{ id: '1', text: 'Escribir E1', done: true }, { id: '2', text: 'Escribir E2', done: false }, { id: '3', text: 'Subir a Smartlead', done: false }] })], [])
  assert.equal(one.goal, 'Escribir E2'); assert.equal(one.micro.length, 2); assert.equal(one.source, 'local')
  // Jev caído, lento o sin nube: devuelve null y la app usa la regla local.
  assert.equal(await askJev(tasks, null), null)
  assert.equal(await askJev(tasks, async () => { throw new Error('red') }), null)
  assert.equal(await askJev(tasks, () => new Promise(() => {}), 30), null)
  const ok = await askJev(tasks, async () => ({ data: { items: [{ id: 'a', level: 4, size: 1 }, { id: 'z', level: 9, size: 1 }] }, error: null }))
  assert.equal(ok.length, 1); assert.equal(ok[0].source, 'jev')   // descarta lo fuera de rango
  assert.equal(suggestPick([T('l', 'Pagar internet'), T('h', 'Mandar propuesta a cliente'), T('d', 'Hecha', { status: 'done' })], 2)[0].id, 'h')
  console.log('ok-assist')
})().catch(e => { console.error(e); process.exit(1) })
ok('bloque desde tareas: nivel y tamaño de Jev, regla local de respaldo, suma de minutos y lo fijado por ti manda')
// Sesión a la medida del tiempo (session.ts): exprés, superseries, prioridad, descanso, dedazos y blindaje
{
  const S = moduleOf('session')
  const settings = { restSeconds: 90 }
  const torso = todayPlan(fresh, at(wed, 16))
  const st = muscleStates(fresh, at(wed, 16))
  // Descanso: 90 s en lo grande, 60 en lo chico, 45 en exprés.
  assert.equal(S.restFor(exercise('pushup'), settings), 90)
  assert.equal(S.restFor(exercise('curl-backpack'), settings), 60)
  assert.equal(S.restFor(exercise('pushup'), settings, true), 45)
  // Sin límite va completa; con 15 min entra en exprés, cabe y nunca queda vacía.
  const full = S.fitToTime(torso.items, null, settings, st)
  assert.equal(full.items.length, 8); assert.equal(full.express, false)
  const fast = S.fitToTime(torso.items, 15, settings, st)
  assert.equal(fast.express, true)
  assert.ok(fast.minutes <= 15, `exprés de ${fast.minutes} min`)
  assert.ok(fast.items.length >= 2 && fast.items.length < 8)
  assert.ok(S.fitToTime(torso.items, 1, settings, st).items.length >= 1)
  // Superseries: empuje con jalón juntos, y la cola alterna A1, B1, A2, B2.
  const g = S.groups(torso.items)
  assert.ok(g.some(x => x.length === 2 && x.map(i => i.slot).sort().join() === 'empuje,jalon'))
  const q = S.sessionQueue([g.find(x => x.some(i => i.slot === 'empuje'))])
  assert.deepEqual(q.map(s => `${s.item.slot}${s.set}`), ['empuje1', 'jalon1', 'empuje2', 'jalon2'])
  // Espalda sin barra (video de Seba Galex): grosor, ancho y desde arriba; sin remo en puerta.
  assert.deepEqual(torso.items.filter(i => ['jalon', 'jalon_ancho', 'aduccion'].includes(i.slot)).map(i => i.exercise.id), ['row-backpack', 'row-backpack-1arm', 'floor-towel-pull'])
  assert.equal(torso.items.find(i => i.slot === 'aduccion').sets, 1)             // la del piso: una sola, al máximo
  assert.equal(torso.items.find(i => i.slot === 'aduccion').progression.target.length, 1)
  assert.equal(exercise('row-towel-door'), undefined)
  assert.ok(S.groups(torso.items).some(x => x.map(i => i.slot).sort().join() === 'hombro,jalon_ancho'))
  const withTable = { ...fresh, settings: { ...fresh.settings, equipment: [...fresh.settings.equipment, 'mesa'] }, sets: [mk('t1', '2026-11-01', 15, 17, 'row-backpack'), mk('t2', '2026-11-01', 15, 17, 'row-backpack')] }
  assert.equal(progression(withTable, exercise('row-backpack')).next.id, 'row-table')   // tope en mochila: sube a la mesa
  assert.equal(todayPlan({ ...withTable, sets: [] }, at(wed, 16)).items.find(i => i.slot === 'jalon').exercise.id, 'row-backpack')
  // Cambiar ejercicio: mismo hueco sí; otro movimiento o id inventado, no.
  const swapped = S.applySwaps(torso.items, { jalon: 'row-table', empuje: 'squat', hombro: 'no-existe' }, fresh, wed)
  assert.equal(swapped.find(i => i.slot === 'jalon').exercise.id, 'row-table')
  assert.equal(swapped.find(i => i.slot === 'jalon').progression.verdict, 'nuevo')
  assert.equal(swapped.find(i => i.slot === 'empuje').exercise.id, torso.items.find(i => i.slot === 'empuje').exercise.id)
  assert.equal(swapped.find(i => i.slot === 'hombro').exercise.id, torso.items.find(i => i.slot === 'hombro').exercise.id)
  // Prioridad: si el pecho ya tiene su volumen de la semana, el par de empuje es lo primero que sale.
  const chestDone = { ...fresh, sets: Array.from({ length: 6 }, (_, k) => mk(`p${k}`, '2026-10-31', 12)) }
  const st2 = muscleStates(chestDone, at(wed, 16))
  const fit2 = S.fitToTime(todayPlan(chestDone, at(wed, 16)).items, 12, settings, st2)
  assert.ok(fit2.dropped.some(i => i.slot === 'empuje'), 'el pecho cubierto se recorta primero')
  // La siguiente serie sale de lo registrado hoy: sobrevive a recargar.
  const half = { ...fresh, sets: [mk('x1', wed, 10, 16, torso.items[0].exercise.id)] }
  const cur = S.currentStep(S.sessionQueue(S.groups(torso.items)), half, wed)
  assert.equal(cur.done, 1)
  assert.notEqual(`${cur.step.item.exercise.id}${cur.step.set}`, `${torso.items[0].exercise.id}1`)
  // Dedazos: 5 s de agarre o 60 lagartijas piden confirmar; lo normal pasa.
  assert.ok(S.checkValue(exercise('backpack-hold'), 5))
  assert.ok(S.checkValue(exercise('pushup'), 60))
  assert.equal(S.checkValue(exercise('pushup'), 12), null)
  assert.equal(S.checkValue(exercise('plank'), 45), null)
  // Día de fútbol: blindaje de una serie (Copenhagen y nórdico), y no bloquea la pierna.
  const fb = todayPlan(fresh, at('2026-11-05', 16))
  assert.deepEqual(fb.items.map(i => i.exercise.id), ['copenhagen', 'nordic'])
  assert.ok(fb.items.every(i => i.sets === 1))
  const shield = { ...fresh, sets: [mk('n1', '2026-11-05', 4, 17, 'nordic')] }
  assert.notEqual(muscleStates(shield, at('2026-11-06', 9)).find(s => s.id === 'isquios').status, 'recuperando')
  // Fútbol sin registrar: pregunta hoy desde las 6 pm o ayer, y no repite si ya respondiste.
  const thu6pm = new Date('2026-11-05T19:00:00'), fri = new Date('2026-11-06T09:00:00')
  const dk = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  assert.equal(S.footballToAsk(fresh, thu6pm, () => false, dk), '2026-11-05')
  assert.equal(S.footballToAsk(fresh, fri, () => false, dk), '2026-11-05')
  assert.equal(S.footballToAsk(fresh, fri, () => true, dk), null)
  assert.equal(S.footballToAsk({ ...fresh, activities: [{ id: 'f', day: '2026-11-05', kind: 'football' }] }, fri, () => false, dk), null)
  // Cada dibujo técnico va precargado en el service worker: sin señal la técnica se ve igual.
  const sw = fs.readFileSync(path.join(__dirname, '../public/sw.js'), 'utf8')
  for (const id of moduleOf('exercises').DRAWN) assert.ok(sw.includes(`'${id}'`), `sw.js no precarga ${id}`)
  // Todo ejercicio del catálogo tiene imagen (foto o dibujo) y los dibujos existen en disco.
  const { imageOf: img } = moduleOf('exercises')
  // 22-dic: los de gimnasio no llevan imagen hasta tener fotos reales (una foto de casa enseña mal la técnica).
  for (const e of EXERCISES) {
    if (e.gym) { assert.equal(img(e.id), null, `${e.id}: sin foto prestada`); continue }
    const i = img(e.id)
    assert.ok(i, `${e.id} sin imagen`)
    for (const f of [i.start, i.end]) assert.ok(fs.existsSync(path.join(__dirname, '../public', f)), `falta ${f}`)
  }
}
ok('sesión a tu tiempo: exprés cabe, superseries alternan, se recorta lo cubierto, dedazos, blindaje de fútbol e imágenes completas')

// La vara (vara.ts): promesas que se marcan solas, preguntas de conducta y cabeza contra hechos
{
  const V = moduleOf('vara')
  const d = '2026-11-12'
  assert.deepEqual([20, 40, 60, 79, 80, 100].map(V.promiseCount), [1, 1, 2, 2, 3, 3])
  const tasks = [{ id: 'hi', text: 'Mandar propuesta', status: 'pending', minutes: 30, level: 4, updatedAt: 1 }, { id: 'lo', text: 'Ordenar', status: 'pending', minutes: 10, level: 1, updatedAt: 1 }]
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true }, tasks })
  const sug = V.suggestPromises(base, 40)
  assert.equal(sug[0].ref, 'hi')                                   // la tarea de más palanca va primero
  assert.equal(sug.find(p => p.kind === 'reading').target, 5)     // con poca capacidad, la meta es chica
  assert.equal(V.suggestPromises(base, 100).find(p => p.kind === 'reading').target, 25)
  // Se marcan solas con los registros del día (y solo de ese día).
  const done = normalizeData({ ...base,
    reading: [{ id: 'r', day: d, minutes: 0, seconds: 16 * 60, note: '' }, { id: 'r2', day: '2026-11-11', minutes: 60, note: '' }],
    sets: Array.from({ length: 8 }, (_, k) => ({ id: `s${k}`, day: d, at: 1 + k, exercise: 'pushup', reps: 10 })),
    focus: [{ id: 'f', day: d, task: 'x', minutes: 45, result: '' }],
    tasks: [{ ...tasks[0], status: 'done', completedOn: d }, tasks[1]], habits: { [d]: ['speech'] } })
  const P = (kind, extra = {}) => ({ id: kind, kind, label: kind, ...extra })
  assert.equal(V.promiseKept(P('reading', { target: 15 }), done, d), true)
  assert.equal(V.promiseKept(P('reading', { target: 25 }), done, d), false)
  assert.equal(V.promiseKept(P('reading', { target: 15 }), done, '2026-11-13'), false)
  assert.equal(V.promiseKept(P('training', { target: 8 }), done, d), true)
  assert.equal(V.promiseKept(P('focus', { target: 45 }), done, d), true)
  assert.equal(V.promiseKept(P('task', { ref: 'hi' }), done, d), true)
  assert.equal(V.promiseKept(P('task', { ref: 'lo' }), done, d), false)
  assert.equal(V.promiseKept(P('task', { ref: 'hi' }), done, '2026-11-13'), false)   // terminada otro día no cuenta hoy
  assert.equal(V.promiseKept(P('habit', { ref: 'speech' }), done, d), true)
  assert.equal(V.promiseKept(P('free'), done, d), false)
  assert.equal(V.promiseKept(P('free', { done: true }), done, d), true)
  // Puntuación: 70% promesas y 30% conducta; lo que diste = capacidad por puntuación.
  const all = { start: true, escape: true, people: true }
  const two = [P('reading', { target: 15 }), P('task', { ref: 'lo' })]
  assert.equal(V.varaOf({ capacity: 70, promises: two, anchors: all }, done, d).given, Math.round(70 * (0.7 * 0.5 + 0.3)))
  assert.equal(V.varaOf({ capacity: 70, promises: [two[0]], anchors: all }, done, d).given, 70)
  assert.equal(V.varaOf({ capacity: 40, anchors: { start: true, escape: false, people: true } }, done, d).given, Math.round(40 * 2 / 3))
  assert.equal(V.varaOf({ capacity: 70 }, done, d).given, null)                         // sin nada, no inventa
  // Cabeza contra hechos: habla solo con 15 puntos o más de diferencia, y en la dirección correcta.
  assert.equal(V.gutCheck(60, 70, { kept: 1, total: 1 }), null)
  assert.match(V.gutCheck(40, 70, { kept: 2, total: 2 }), /cobrando de más/)
  assert.match(V.gutCheck(90, 50, { kept: 1, total: 2 }), /promete menos/)
  // El modelo guarda la vara y tira la basura; un registro viejo sin vara abre igual.
  const clean = normalizeData({ ...EMPTY_DATA, checkins: [{ id: d, day: d, capacity: 70, felt: 55, anchors: { start: true, escape: 'x', people: false },
    promises: [P('reading', { target: 15 }), { id: 'z', kind: 'hackeo', label: 'x' }, P('free', { done: true }), P('task', { ref: 'a' }), P('focus', { target: 9999 })] }] }).checkins[0]
  assert.deepEqual(clean.anchors, { start: true, people: false })
  assert.equal(clean.felt, 55)
  assert.deepEqual(clean.promises.map(p => p.kind), ['reading', 'free', 'task'])   // máximo 3, tipo válido
  assert.equal(normalizeData({ ...EMPTY_DATA, checkins: [{ id: d, day: d, capacity: 70, given: 60 }] }).checkins[0].given, 60)
  assert.deepEqual(V.keptToday(normalizeData({ ...done, checkins: [{ id: d, day: d, capacity: 70, promises: [P('reading', { target: 15 }), P('task', { ref: 'lo' })] }] }), d), ['reading'])
  const rt = applyRecords({ ...EMPTY_DATA }, toRecords(normalizeData({ ...EMPTY_DATA, checkins: [{ id: d, day: d, capacity: 70, promises: [P('reading', { target: 15 })], anchors: all }] })))
  assert.equal(rt.checkins[0].promises[0].target, 15)
  assert.deepEqual(rt.checkins[0].anchors, all)
}
ok('la vara: promesas por capacidad, se marcan solas con registros del día, 70/30, cabeza contra hechos y el modelo la conserva')

// Reporte de la semana (weekly.ts): tú contra tu semana pasada
{
  const W = moduleOf('weekly')
  const sun = '2026-11-15', mon = '2026-11-16'
  const R = (id, day, min, extra = {}) => ({ id, day, minutes: min, note: '', ...extra })
  const S = (id, day) => ({ id, day, at: 1, exercise: 'pushup', reps: 10 })
  const data = normalizeData({ ...EMPTY_DATA,
    reading: [R('a', '2026-11-10', 20), R('b', '2026-11-12', 30), R('c', '2026-11-13', 60, { estimated: true }), R('d', '2026-11-04', 10)],
    sets: [S('s1', '2026-11-10'), S('s2', '2026-11-10'), S('s3', '2026-11-14'), S('s4', '2026-11-05')],
    checkins: [{ id: '2026-11-11', day: '2026-11-11', capacity: 70, given: 70, promises: [{ id: 'reading', kind: 'reading', label: 'Leer', target: 5 }] },
      { id: '2026-11-12', day: '2026-11-12', capacity: 70, given: 40 }] })
  const r = W.weekReport(data, sun)
  assert.equal(r.now.start, '2026-11-09')                 // domingo: la semana que cierra hoy
  assert.equal(r.now.readMin, 50)                          // lo estimado no suma
  assert.equal(r.now.readDays, 2)
  assert.equal(r.now.sets, 3); assert.equal(r.now.trainDays, 2)
  assert.equal(r.now.measured, 2); assert.equal(r.now.gaveDays, 1)
  assert.equal(r.now.promised, 1); assert.equal(r.now.kept, 0)   // el 11 no leyó: promesa sin cumplir
  assert.equal(r.before.readMin, 10)
  assert.ok(r.wins.some(w => /40 más/.test(w)))            // 50 contra 10
  assert.equal(W.weekReport(data, mon).now.start, '2026-11-09')   // lunes: todavía la semana que acaba de cerrar
  assert.equal(W.weekReport(normalizeData({ ...EMPTY_DATA }), sun).empty, true)
  // Una sola cosa a vigilar: muchas promesas incumplidas pesan más que todo lo demás.
  const broken = normalizeData({ ...data, checkins: ['2026-11-10', '2026-11-11', '2026-11-12'].map(d => ({ id: d, day: d, capacity: 80, promises: [{ id: 'f', kind: 'free', label: 'x' }] })) })
  assert.match(W.weekReport(broken, sun).watch, /promete menos/)
}
ok('reporte semanal: domingo y lunes, lo estimado no suma, promesas cumplidas y una sola cosa a vigilar')

// Conteos con plural: "1 hábitos" no debe volver a salir en pantalla
{
  const { plural } = moduleOf('text')
  assert.equal(plural(1, 'serie', 'series'), '1 serie'); assert.equal(plural(0, 'serie', 'series'), '0 series'); assert.equal(plural(3, 'día', 'días'), '3 días')
  const words = 'series|hábitos|días|sesiones|promesas|registros|tareas|lecturas|repeticiones|niveles|capítulos'
  const raw = new RegExp('\$\{([^{}]{1,40})\} (' + words + ')\b', 'g')
  const bad = []
  for (const dir of ['../src', '../src/lib']) for (const f of fs.readdirSync(path.join(__dirname, dir)).filter(n => /\.tsx?$/.test(n))) {
    const src = fs.readFileSync(path.join(__dirname, dir, f), 'utf8')
    for (const m of src.matchAll(raw)) if (!/toFixed|goal/.test(m[1])) bad.push(`${f}: ${m[0]}`)
  }
  assert.deepEqual(bad, [], 'conteo sin plural()')
}
ok('conteos con plural: 1 serie, 0 series, y ningún conteo crudo en el código')

// Votos por tu norte, rescates y nunca falles dos veces (identity.ts)
{
  const day = '2026-11-21'
  const base = normalizeData({ ...EMPTY_DATA, settings: { ...EMPTY_DATA.settings, habits: [{ id: 'agua', label: 'Agua', mark: 'A' }] } })
  const d = { ...base, habits: { [day]: ['agua', 'borrado'] },
    reading: [{ id: 'r1', day, minutes: 5, seconds: 300, note: '', title: 'Libro' }, { id: 'r2', day, minutes: 0, note: '', title: 'x', estimated: true }],
    sets: [{ id: 's1', day, at: 1, exercise: 'pushup', reps: 8 }, { id: 's2', day, at: 2, exercise: 'pushup', reps: 8 }],
    activities: [rescueRow('Tomar agua', day), { id: 'f', day, kind: 'football', minutes: 60 }] }
  const v = votesOn(d, day)
  assert.equal(v.by.lectura, 1, 'la lectura estimada sin confirmar no vota')
  assert.equal(v.by.entreno, 1, 'el entreno es un voto por día, no por serie')
  assert.equal(v.by.habito, 1, 'un hábito que ya no existe no vota')
  assert.equal(v.by.rescate, 1)
  assert.equal(v.total, 4)
  assert.ok(isRescue(rescueRow('x')) && !isRescue({ id: 'o', day, kind: 'other', note: 'otra cosa' }))
  const t = dayTime(d, day)
  assert.equal(t.lectura, 5); assert.equal(t.entreno, 64); assert.equal(t.rescates, 1)
  assert.equal(neverTwice(new Set(['2026-11-19']), day), 'save', 'ayer faltó y antier sí: hoy se rescata')
  assert.equal(neverTwice(new Set(['2026-11-20']), day), null, 'ayer sí leyó: no hay aviso')
  assert.equal(neverTwice(new Set(['2026-11-10']), day), 'fresh')
  assert.equal(neverTwice(new Set(), day), null, 'alguien nuevo no recibe aviso de racha perdida')
  assert.equal(voteLine('alguien constante', 1), 'Tu primer hecho de hoy. Sigue.')
  assert.equal(votesOn({ ...base, habits: {} }, day).total, 0)
}
ok('votos por tu norte: un voto por acción real, entreno por día, rescates y nunca falles dos veces')

// Versículos sueltos (verses.ts) y nivel de arranque del coach
{
  assert.deepEqual([...parseVerses('16-18,21')], [16, 17, 18, 21])
  assert.equal(formatVerses([21, 16, 17, 18, 3]), '3,16-18,21')
  let b = addVerseMark([], 43, 3, [16, 17, 18], 36, '2026-11-21')
  assert.equal(b[0].verses, '16-18', 'unos versículos dejan el capítulo a medias')
  b = addVerseMark(b, 43, 3, [19, 20], 36, '2026-11-22')
  assert.equal(b[0].verses, '16-20'); assert.equal(b[0].day, '2026-11-21', 'conserva el día en que empezó')
  b = addVerseMark(b, 43, 3, Array.from({ length: 36 }, (_, i) => i + 1), 36, '2026-11-23')
  assert.equal(b[0].verses, undefined, 'al leer todos, el capítulo queda completo'); assert.equal(b.length, 1)
  assert.equal(addVerseMark(b, 43, 3, [1], 36, '2026-11-24'), b, 'un capítulo completo no se toca')
  const base = normalizeData({ ...EMPTY_DATA })
  const nuevo = normalizeData({ ...base, settings: { ...base.settings, trainingLevel: 1, equipment: ['nada', 'pared', 'silla'] } })
  const avanzado = normalizeData({ ...base, settings: { ...base.settings, trainingLevel: 4, equipment: ['nada', 'pared', 'silla'] } })
  assert.equal(nuevo.settings.trainingLevel, 1, 'el nivel sobrevive al limpiar')
  assert.ok(currentForSlot(nuevo, 'empuje').level < currentForSlot(avanzado, 'empuje').level, 'nivel 1 arranca más abajo que nivel 4')
  assert.equal(currentForSlot(base, 'empuje').id, 'pushup', 'sin nivel, arranca como antes')
  // 21-dic: el escalón sale de la serie más reciente aunque no sea la última de la lista; si empatan, la primera.
  const serie = (id, exercise, at) => ({ id, day: '2026-12-01', exercise, reps: 10, at })
  const desorden = normalizeData({ ...base, sets: [serie('a', 'pushup-wall', 500), serie('b', 'pushup-knee', 900), serie('c', 'squat', 999), serie('d', 'pushup-incline', 100)] })
  assert.equal(currentForSlot(desorden, 'empuje').id, 'pushup-knee', 'la serie más reciente del patrón, no la última de la lista')
  const empate = normalizeData({ ...base, sets: [serie('a', 'pushup-incline', 700), serie('b', 'pushup-wall', 700)] })
  assert.equal(currentForSlot(empate, 'empuje').id, 'pushup-incline', 'con empate gana la que va primero, como el sort de antes')
}
ok('versículos sueltos se suman al capítulo y el coach arranca en el escalón de tu nivel')

// Estiramiento diario (stretch.ts): dura lo prometido, sobrevive al guardarse y suma su voto
{
  for (const w of ['manana', 'noche']) {
    const t = totalSeconds(stepsOf(w))
    assert.ok(t >= 240 && t <= 600, `${w}: la rutina dura entre 4 y 10 minutos (dura ${t} s)`)
    const short = totalSeconds(stepsOf(w, true))
    assert.ok(short >= 120 && short < 180, `${w}: la versión sin ganas ronda los 2 minutos (dura ${short} s)`)
  }
  // 4-dic: cada postura con lados va izquierdo y derecho en la misma vuelta; en la noche las 2 más importantes van dos veces.
  for (const w of ['manana', 'noche']) for (const s of stepsOf(w, false, '2026-12-05').filter(x => x.sides)) {
    assert.equal(stepsOf(w, false, '2026-12-05').filter(x => x.name === s.name && x.round === s.round).length, 2, `${s.name}: lo que va por lado se hace de los dos lados`)
  }
  assert.equal(new Set(stepsOf('noche', false, '2026-12-05').filter(s => s.round === 2).map(s => s.name)).size, 2, 'en la noche lo más importante va dos veces (ACSM: unos 60 s por músculo)')
  const base = normalizeData({ ...EMPTY_DATA })
  const day = '2026-11-22'
  const rows = [stretchRow('manana', 270, day), stretchRow('noche', 480, day), stretchRow('noche', 480, day), stretchRow('noche', 480, '2026-11-21')]
  const d = normalizeData({ ...base, activities: rows })
  assert.equal(d.activities.filter(isStretch).length, 4, 'el estiramiento sobrevive a normalizeData (no se pierde al sincronizar)')
  assert.deepEqual([...stretchedOn(d, day)].sort(), ['manana', 'noche'])
  assert.equal(votesOn(d, day).by.estira, 2, 'mañana y noche suman, repetir no infla')
  assert.equal(votesOn(d, day).by.entreno, 0, 'estirar no cuenta como entrenar')
  assert.equal(votesOn(d, day).by.rescate, 0, 'un estiramiento no es un rescate')
  assert.equal(stretchStreak(d, day), 2)
  assert.equal(stretchStreak(d, '2026-11-23'), 2, 'si hoy todavía no, la racha cuenta hasta ayer')
  assert.equal(stretchStreak(d, '2026-11-24'), 0)
  assert.equal(dayTime(d, day).entreno, 5 + 8 + 8, 'sus minutos entran a tu día medido')
  assert.equal(stretchSlot(7), 'manana'); assert.equal(stretchSlot(22), 'noche'); assert.equal(stretchSlot(15), null)
}
ok('estiramiento: dura lo prometido, sobrevive al guardarse, suma su voto y lleva racha')

// Marca predecible (docs/BRAND.md): tokens.css es el único dueño de los colores
{
  const css = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const hex = t => (t.match(/#[0-9a-fA-F]{3,8}\b/g) || []).length
  assert.equal(hex(css('v4.css')), 0, 'v4.css: usa var(--token), no colores sueltos')
  assert.equal(hex(css('v5.css')), 0, 'v5.css: usa var(--token), no colores sueltos')
  assert.equal(hex(css('v6.css')), 0, 'v6.css: usa var(--token), no colores sueltos')
  // Trinquete: los archivos viejos solo pueden BAJAR de colores sueltos. Si bajas uno, baja aquí el número.
  const LEGACY = { 'app.css': 157, 'brote.css': 158, 'features.css': 51, 'index.css': 180 }
  for (const [f, max] of Object.entries(LEGACY)) assert.ok(hex(css(f)) <= max, `${f} subió de ${max} colores sueltos: usa tokens`)
  // Todo token usado existe: un var(--mal-escrito) en CSS falla en silencio.
  assert.equal(hex(css('v7.css')), 0)
  assert.equal(hex(css('v8.css')), 0)
  const all = ['v8.css', 'v7.css', 'tokens.css', 'v4.css', 'v5.css', 'v6.css', 'app.css', 'brote.css', 'features.css', 'index.css'].map(css).join('\n')
  const defined = new Set([...all.matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1]))
  const used = [...css('v8.css').matchAll(/var\((--[\w-]+)/g), ...css('v7.css').matchAll(/var\((--[\w-]+)/g), ...css('v4.css').matchAll(/var\((--[\w-]+)/g), ...css('v5.css').matchAll(/var\((--[\w-]+)/g), ...css('v6.css').matchAll(/var\((--[\w-]+)/g), ...css('tokens.css').matchAll(/var\((--[\w-]+)/g)].map(m => m[1])
  const missing = [...new Set(used.filter(t => !defined.has(t) && t !== '--p'))]
  assert.deepEqual(missing, [], 'tokens usados que no existen')
  // El nombre se escribe igual en todos lados: bambú, en minúscula y con acento.
  const shell = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8') + fs.readFileSync(path.join(__dirname, '../public/manifest.webmanifest'), 'utf8')
  assert.ok(!/\bbambu\b/.test(shell.replace(/bambu-/g, '')), 'index.html o manifest dicen "bambu" sin acento')
}
ok('marca predecible: v4 sin colores sueltos, trinquete en CSS viejo, tokens existentes y el nombre siempre bambú')

// Biblia católica completa y legible sin señal (bible.ts + public/biblia/bll)
{
  const B = moduleOf('bible')
  assert.equal(B.BOOKS.length, 73); assert.equal(B.TOTAL_CHAPTERS, 1328)
  assert.ok(B.BOOKS.every((b, i) => b.id === i + 1), 'BOOKS[id - 1] debe ser el libro id')
  assert.equal(B.book(27).chapters, 14)                                   // Daniel católico
  assert.equal(new Set(B.CANON).size, 73); assert.equal(new Set(B.ROUTE).size, 73)
  assert.equal(B.CANON[B.CANON.indexOf(16) + 1], 67)                       // Tobías va después de Nehemías
  assert.equal(B.CANON[B.CANON.indexOf(25) + 1], 73)                       // Baruc después de Lamentaciones
  assert.deepEqual(B.nextAfter(67, 14, 'canonico'), { book: 68, chapter: 1 })
  assert.deepEqual(B.nextAfter(43, 3, 'ruta'), { book: 43, chapter: 4 })
  assert.equal(B.nextAfter(66, 22, 'canonico'), null)
  // Un capítulo de Tobías no se pierde al guardarse ni al viajar por la nube.
  const tob = normalizeData({ ...EMPTY_DATA, bible: [{ id: '67:3', book: 67, chapter: 3, day: '2026-11-16' }], reading: [{ id: 'r', day: '2026-11-16', minutes: 10, note: '', bible: [{ book: 70, from: 1, to: 2 }] }] })
  assert.equal(tob.bible.length, 1); assert.equal(tob.reading[0].bible[0].book, 70)
  assert.equal(applyRecords({ ...EMPTY_DATA }, toRecords(tob)).bible[0].book, 67)
  assert.equal(normalizeData({ ...EMPTY_DATA, bible: [{ id: '74:1', book: 74, chapter: 1, day: '2026-11-16' }] }).bible.length, 0)
  // Cada archivo de texto existe y trae exactamente los capítulos que espera el seguimiento.
  const dir = path.join(__dirname, '../public/biblia/bll')
  for (const b of B.BOOKS) {
    const t = JSON.parse(fs.readFileSync(path.join(dir, `${b.id}.json`), 'utf8'))
    assert.equal(t.id, b.id); assert.equal(t.capitulos.length, b.chapters, `${b.name}: capítulos`)
    assert.ok(t.capitulos.every(c => c.length > 0 && c.every(([n, v]) => n > 0 && v.length > 0)), `${b.name}: capítulo vacío`)
  }
  assert.match(JSON.parse(fs.readFileSync(path.join(dir, 'indice.json'), 'utf8')).licencia, /Dominio público/)
}
ok('Biblia católica: 73 libros en su orden, Tobías sobrevive al guardarse y el texto cuadra capítulo por capítulo')

// Comida: registro, motor por edad y apretar tuercas
{
  const N = moduleOf('nutrition'), F = moduleOf('foods'), H = moduleOf('habitCoach'), V = moduleOf('pageVerses')
  const { modulesOf } = moduleOf('model')
  const day = '2026-11-22'
  const egg2 = F.itemOf(F.foodById('huevo'), 2), tort = F.itemOf(F.foodById('tortilla'), 3), apple = F.itemOf(F.foodById('manzana'), 1), chicken = F.itemOf(F.foodById('pollo'), 1)
  assert.equal(egg2.kcal, 144); assert.equal(egg2.protein, 12.6)
  const meals = [
    { id: 'm1', day, at: 1, slot: 'desayuno', items: [egg2, tort] },
    { id: 'm2', day, at: 2, slot: 'comida', items: [chicken, apple, F.itemOf(F.foodById('ensalada'), 1)] },
    { id: 'm3', day, at: 3, slot: 'colacion', items: [F.itemOf(F.foodById('refresco'), 1)] },
  ]
  const base = normalizeData({ ...EMPTY_DATA, meals })
  assert.equal(base.meals.length, 3, 'las comidas sobreviven a la limpieza')
  const t = N.dayTotals(base, day)
  assert.equal(t.proteinMeals, 2, 'huevo con tortilla (17 g) y pollo cuentan; el refresco no')
  assert.equal(t.produce, 2); assert.equal(t.sweets, 1); assert.equal(t.kcal, 144 + 195 + 165 + 95 + 15 + 140)
  assert.equal(N.proteinMealsOn(base, day), 2)
  assert.equal(N.proteinMealsOn(normalizeData({ ...EMPTY_DATA, checkins: [{ id: day, day, proteinMeals: 3 }] }), day), 3, 'sin comidas registradas vale el check-in')
  // Viaja a la nube y regresa igual
  const rows = diffRecords(EMPTY_DATA, base)
  assert.equal(rows.filter(r => r.collection === 'meal').length, 3)
  assert.deepEqual(applyRecords(EMPTY_DATA, rows).meals, base.meals)
  assert.equal(normalizeData({ ...EMPTY_DATA, meals: [{ id: 'x', day, items: [] }] }).meals.length, 0, 'comida vacía no entra')
  // Módulo: perfiles viejos lo ven encendido
  assert.equal(modulesOf(normalizeData({ ...EMPTY_DATA, settings: { modules: { reading: true, bible: true, training: true, focus: true } } }).settings).food, true)
  // Menor de edad: modo crecimiento, sin calorías
  const kid = normalizeData({ ...EMPTY_DATA, meals, settings: { age: 13 }, body: [{ day, weightKg: 50, heightCm: 160 }] })
  const kp = N.planFor(kid, Date.parse(`${day}T20:00:00`))
  assert.equal(kp.mode, 'crecimiento'); assert.equal('kcal' in kp, false, 'un menor no recibe meta de calorías')
  assert.equal(kp.perMealProtein, 15)
  // Comió de menos ayer con fútbol: se le avisa que coma más
  const y = '2026-11-21'
  const hungry = normalizeData({ ...kid, meals: [1, 2, 3].map(i => ({ id: 'h' + i, day: y, at: i, slot: 'comida', items: [F.itemOf(F.foodById('manzana'), 1)] })), activities: [{ id: 'f', day: y, kind: 'football', minutes: 60 }] })
  assert.equal(N.planFor(hungry, Date.parse(`${day}T09:00:00`)).fuel, 'bajo')
  const fed = normalizeData({ ...hungry, meals: [1, 2, 3, 4].map(i => ({ id: 'g' + i, day: y, at: i, slot: 'comida', items: [F.itemOf(F.foodById('torta'), 1), F.itemOf(F.foodById('leche'), 1)] })) })
  assert.equal(N.planFor(fed, Date.parse(`${day}T09:00:00`)).fuel, 'bien')
  // Adulto: fase por cintura y estatura, no por somatotipo
  assert.equal(N.decidePhase('musculo', 0.53, 3).phase, 'definir')
  assert.equal(N.decidePhase('musculo', 0.52, 0).phase, 'recomponer')
  assert.equal(N.decidePhase('musculo', 0.43, 2).phase, 'ganar')
  assert.equal(N.decidePhase('definir', 0.40, 2).phase, 'mantener')
  assert.equal(N.decidePhase('ambos', 0.47, 0.5).phase, 'recomponer')
  const adultBody = [{ day, weightKg: 80, heightCm: 180, waistCm: 95 }]
  const ap = N.planFor(normalizeData({ ...EMPTY_DATA, settings: { age: 30, nutrition: { sex: 'h', goal: 'definir', trainingYears: 3 } }, body: adultBody }), Date.parse(`${day}T12:00:00`))
  assert.equal(ap.mode, 'adulto'); assert.equal(ap.phase, 'definir'); assert.equal(ap.protein, 176)
  assert.ok(ap.kcal < ap.tdee.value && ap.kcal >= 1780, `déficit con piso: ${ap.kcal} vs ${ap.tdee.value}`)
  assert.deepEqual(N.planFor(normalizeData({ ...EMPTY_DATA, settings: { age: 30 } }), Date.now()).missing, ['sexo', 'estatura', 'peso', 'meta'])
  // Calibra con tu cuerpo: 21 días comiendo 2500 y bajando 0.05 kg al día = gasto ~2885
  const cal = { ...EMPTY_DATA, settings: { age: 30, nutrition: { sex: 'h', goal: 'ambos', trainingYears: 3 } }, meals: [], body: [] }
  for (let i = 1; i <= 21; i++) {
    const d = N.shiftDay(day, -i)
    cal.meals.push({ id: 'c' + i, day: d, at: i, slot: 'comida', items: [{ name: 'A', qty: 1, unit: 'x', kcal: 1250, protein: 40, group: 'platillo' }] }, { id: 'd' + i, day: d, at: i + 100, slot: 'cena', items: [{ name: 'B', qty: 1, unit: 'x', kcal: 1250, protein: 40, group: 'platillo' }] })
    cal.body.push({ day: d, weightKg: 80 + 0.05 * i, heightCm: 180 })
  }
  const tdee = N.tdeeOf(normalizeData(cal), day, 2400)
  assert.equal(tdee.source, 'tu-cuerpo'); assert.ok(Math.abs(tdee.value - 2885) < 5, `gasto ${tdee.value}`)
  assert.equal(N.tdeeOf(normalizeData({ ...cal, meals: cal.meals.slice(0, 10) }), day, 2400).source, 'formula', 'con 5 días registrados manda la fórmula')
  // Apretar tuercas
  const habits = [{ id: 'bible', label: 'Biblia', mark: 'B' }, { id: 'english', label: 'Inglés', mark: 'I' }]
  const allDays = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [N.shiftDay(day, -i), ['bible', 'english']]))
  let habData = normalizeData({ ...EMPTY_DATA, settings: { habits }, habits: allDays })
  const done = (h, d) => (habData.habits[d] ?? []).includes(h.id)
  const now = Date.parse(`${day}T12:00:00`)
  const advice = H.habitAdvice(habData, done, now)
  assert.equal(advice.kind, 'add'); assert.equal(advice.idea.id, 'proteina-desayuno', 'con Comida encendida y buen sueño, va lo de comida')
  const accepted = H.acceptIdea(habData, advice.idea, now)
  assert.ok(accepted.settings.habits.some(h => h.id === advice.idea.id))
  assert.equal(H.habitAdvice(normalizeData(accepted), done, now), null, 'recién aceptado: espera dos semanas')
  const skipped = normalizeData(H.skipIdea(habData, advice.idea.id, now))
  assert.equal(H.habitAdvice(skipped, done, now), null)
  const later = normalizeData({ ...habData, settings: { ...habData.settings, habitSuggest: { lastDay: N.shiftDay(day, -15), skipped: [advice.idea.id] } } })
  assert.equal(H.habitAdvice(later, done, now).kind, 'add')
  assert.notEqual(H.habitAdvice(later, done, now).idea.id, advice.idea.id, 'lo que dijiste que no, no vuelve')
  habData = normalizeData({ ...EMPTY_DATA, settings: { habits }, habits: Object.fromEntries(Object.keys(allDays).slice(0, 4).map(d => [d, ['bible']]).concat([[N.shiftDay(day, -19), []]])) })
  assert.equal(H.habitAdvice(habData, done, now).kind, 'tighten', 'si vas flojo no agrega: afianza')
  assert.equal(H.habitAdvice(habData, done, now).weakest.id, 'english')
  // v13 Hábitos atómicos: de 50 a 75% Brote ya no se queda callado; te pide afianzar.
  const doneDe = data => (h, d) => (data.habits[d] ?? []).includes(h.id)
  const medio = normalizeData({ ...EMPTY_DATA, settings: { habits }, habits: Object.fromEntries(Array.from({ length: 20 }, (_, i) => [N.shiftDay(day, -i), i % 5 < 3 ? ['bible', 'english'] : []])) })
  const a60 = H.habitAdvice(medio, doneDe(medio), now)
  assert.ok(a60 && a60.adherence > 0.5 && a60.adherence < 0.75, `adherencia ${a60?.adherence}`)
  assert.equal(a60.kind, 'tighten')
  // Cada idea trae identidad (cap. 2) y versión de dos minutos (cap. 13), sin puntuación prohibida.
  H.HABIT_IDEAS.forEach(i => { assert.ok(i.soy.length > 5 && i.dos.length > 10, i.id); assert.doesNotMatch(i.soy + i.dos + i.cue + i.why, /—|\.\.\.|…/) })
  // Sin el módulo de Lectura no propone el libro en la almohada.
  const todasMenos = H.HABIT_IDEAS.filter(i => i.id !== 'libro-almohada').map(i => i.id)
  const soloLibro = lee => normalizeData({ ...EMPTY_DATA, settings: { habits, modules: { reading: lee, bible: true, training: true, focus: true, food: true }, habitSuggest: { lastDay: N.shiftDay(day, -15), skipped: todasMenos } }, habits: allDays })
  assert.equal(H.habitAdvice(soloLibro(true), doneDe(soloLibro(true)), now)?.idea?.id, 'libro-almohada')
  assert.equal(H.habitAdvice(soloLibro(false), doneDe(soloLibro(false)), now), null, 'sin Lectura no propone el libro')
  // La tarjeta tiene entrada: Hoy la pinta (antes vivía en TodayPage, que ya no se muestra y nadie la veía).
  assert.match(fs.readFileSync(path.join(__dirname, '../src/HoyLista.tsx'), 'utf8'), /<BroteHabito /)
  // Versículos: 4 por página, texto real, sin puntuación prohibida
  for (const [page, list] of Object.entries(V.PAGE_VERSES)) {
    assert.equal(list.length, 4, page)
    list.forEach(v => { assert.ok(v.text.length > 20 && v.text.length < 400); assert.doesNotMatch(v.text, /—|\.\.\.|…/) })
  }
}
{
  // El héroe pide la comida justo después de comer, solo a quien ya usa Comida
  const day = '2026-11-22', N = moduleOf('nutrition')
  const item = { name: 'Huevo', qty: 2, unit: 'pieza', kcal: 144, protein: 12.6, group: 'proteina' }
  const reader = { settings: { modules: { reading: true, bible: true, training: false, focus: false, food: true } }, reading: [{ id: 'r', day, minutes: 10, seconds: 600, note: '', title: 'Libro' }], checkins: [{ id: day, day, capacity: 60 }] }
  const used = normalizeData({ ...EMPTY_DATA, ...reader, meals: [{ id: 'y', day: N.shiftDay(day, -1), at: 1, slot: 'comida', items: [item] }] })
  assert.equal(nextStep(used, Date.parse(day + 'T15:00:00')).id, 'meal')
  assert.equal(nextStep(normalizeData({ ...used, meals: [...used.meals, { id: 't', day, at: 2, slot: 'comida', items: [item] }] }), Date.parse(day + 'T15:00:00')).id === 'meal', false, 'ya registrada, no insiste')
  assert.notEqual(nextStep(normalizeData({ ...EMPTY_DATA, ...reader }), Date.parse(day + 'T15:00:00')).id, 'meal', 'sin adoptar Comida no estorba')
}
ok('comida: totales, nube, modo crecimiento sin calorías, fase por cintura, gasto calibrado con tu cuerpo, apretar tuercas y versículos')


// Versión de Kiki: rutina propia, subir solo, cama, candado de redes y jardín
{
  const R = moduleOf('rutina'), J = moduleOf('jardin')
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'K', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, modules: { reading: false, bible: false, training: true, focus: true, food: false }, habits: [{ id: 'agua', label: 'Tomar agua', mark: 'A' }], train: R.kikiWeek() } })
  assert.equal(base.settings.train.week.length, 7)
  assert.equal(base.settings.train.week[2].items[0].when, 'before')
  const rt = R.routineFor(base, wed)
  assert.equal(rt.title, 'Espalda, bíceps y antebrazo')
  const steps = R.stepsOf(rt)
  assert.equal(steps[0].item.name, 'Muscle up')
  assert.equal(steps.at(-1).item.name, 'Chin ups')
  assert.equal(steps.filter(x => x.item.name === 'Dominadas').length, 5)
  assert.equal(steps.filter(x => x.item.name === 'Curl de toalla superior').length, 3)
  const pull = rt.items.find(i => i.name === 'Curl de toalla superior')
  let d = base
  for (let k = 0; k < 3; k++) d = R.logSet(d, '2026-11-02', pull, 15, at('2026-11-02', 18) + k)
  for (let k = 0; k < 3; k++) d = R.logSet(d, '2026-11-03', pull, 15, at('2026-11-03', 18) + k)
  assert.equal(R.bumpFor(d, rt, pull, wed), 16)
  assert.equal(R.bumpFor(R.undoLast(d, '2026-11-03', pull.name), rt, pull, wed), null)
  const short = R.logSet(R.undoLast(d, '2026-11-03', pull.name), '2026-11-03', pull, 12)
  assert.equal(R.bumpFor(short, rt, pull, wed), null)
  const quiet = { ...d, settings: { ...d.settings, train: R.quietBump(d.settings.train, pull.name, '2026-11-03') } }
  { const qr = R.routineFor(quiet, wed); assert.equal(R.bumpFor(quiet, qr, qr.items.find(i => i.name === pull.name), wed), null) }
  const bumped = R.applyBump(d.settings.train, pull.name, 16)
  assert.equal(bumped.week[2].items.find(i => i.name === pull.name).target, 16)
  assert.equal(bumped.week[5].items.find(i => i.name === pull.name).target, 16)
  const hold = rt.items.find(i => i.kind === 'seconds')
  assert.equal(R.logSet(base, wed, hold, 28).sets[0].seconds, 28)
  assert.equal(R.lockActive(base, wed, '18:59'), false)
  assert.equal(R.lockActive(base, wed, '19:00'), true)
  assert.equal(R.lockActive(R.logSet(base, wed, pull, 15), wed, '20:00'), false)
  assert.equal(R.lockActive({ ...base, settings: { ...base.settings, train: { ...base.settings.train, lock: false } } }, wed, '20:00'), false)
  const late = nfcServerAction(base, { tag: 'pause', app: 'instagram', outcome: { kind: 'pase', minutes: 10 } }, at(wed, 20), wed, '20:00')
  assert.equal(late.locked, true)
  assert.equal(late.next, base)
  const early = nfcServerAction(base, { tag: 'pause', app: 'instagram', outcome: { kind: 'pase', minutes: 10 } }, at(wed, 12), wed, '12:00')
  assert.equal(early.locked, undefined)
  assert.equal(parseNfc('?nfc=cama&k=x').tag, 'cama')
  const bed = nfcServerAction(base, { tag: 'cama' }, at(wed, 7), wed, '06:42')
  assert.equal(bed.title, 'Cama tendida a las 06:42')
  assert.ok(bed.next.settings.habits.some(h => h.id === 'cama'))
  assert.deepEqual(bed.next.habits[wed], ['cama'])
  assert.equal(J.wakeOn(bed.next, wed), '06:42')
  assert.equal(nfcServerAction(bed.next, { tag: 'cama' }, at(wed, 8), wed, '07:10').title, 'Tu cama ya estaba')
  assert.equal(J.wakeOn(nfcServerAction(bed.next, { tag: 'cama' }, at(wed, 8), wed, '07:10').next, wed), '06:42')
  const empty = J.dayScore(base, wed)
  assert.equal(empty.total, 2)
  assert.equal(empty.pct, 0)
  const agua = { ...base, habits: { [wed]: ['agua'] } }
  assert.equal(J.dayScore(agua, wed).pct, 0.5)
  assert.equal(J.stage(0), 0); assert.equal(J.stage(0.5), 2); assert.equal(J.stage(0.9), 3); assert.equal(J.stage(1), 4)
  let full = agua
  for (const st of R.stepsOf(rt)) full = R.logSet(full, wed, st.item, st.item.target)
  assert.equal(J.dayScore(full, wed).pct, 1)
  assert.equal(R.nextStep(full, wed, rt), null)
  const streakData = { ...base, habits: { '2026-11-02': ['agua'], '2026-11-03': ['agua'], [wed]: ['agua'] }, settings: { ...base.settings, modules: { reading: false, bible: false, training: false, focus: true, food: false } } }
  const gs = J.gardenStats(streakData, wed)
  assert.equal(gs.current, 3)
  assert.equal(gs.perfect, 3)
  assert.equal(J.gardenWeeks(wed, 2)[1][0], '2026-11-02')
  assert.equal(J.habitFrequency(streakData, { id: 'agua', label: 'Tomar agua', mark: 'A' }, wed, 7).marks.filter(Boolean).length, 3)
  ok('kiki: rutina en circuito, subir solo tras 2 sesiones completas, cama con hora, candado de redes y jardín con racha')
}

{
  const X = moduleOf('xp'), R = moduleOf('rutina')
  assert.deepEqual(X.levelOf(0), { level: 1, into: 0, need: 100, pct: 0 })
  assert.equal(X.levelOf(100).level, 2)
  assert.equal(X.levelOf(249).level, 2)
  assert.equal(X.levelOf(250).level, 3)
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'K', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, habits: [{ id: 'agua', label: 'Tomar agua', mark: 'A' }, { id: 'cama', label: 'Tender la cama', mark: 'T' }], train: R.kikiWeek() } })
  assert.equal(X.xpOn(base, wed), 0)
  const one = { ...base, habits: { [wed]: ['agua'] } }
  assert.equal(X.xpOn(one, wed), 10)
  const set = R.logSet(one, wed, R.routineFor(one, wed).items[1], 5)
  assert.equal(X.xpOn(set, wed), 12)
  assert.equal(X.totalXp(set, wed), 12)
  // 6-dic: sin "¡Buenos días!": la portada y el paso ya lo dicen; tres veces en una pantalla se amontonaba.
  assert.equal(X.broteLine(base, at(wed, 8)).text, 'Tiende tu cama y toca la etiqueta. Así arranca el día.')
  assert.equal(X.broteLine(base, at(wed, 20)).mood, 'susto')
  assert.equal(X.broteLine(base, at(wed, 14)).text, 'Hoy toca espalda, bíceps y antebrazo. Antes de las 19:00.')
  ok('kiki: XP por objetivo y serie, niveles que crecen y Brote según cómo vas')
}

{
  const L = moduleOf('lectura'), J = moduleOf('jardin'), X = moduleOf('xp')
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'K', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, modules: { reading: true, bible: false, training: false, focus: true, food: false }, habits: [] } })
  assert.equal(J.dayScore(base, wed).total, 1)
  assert.equal(L.readOn(base, wed), false)
  const read = L.logReading(base, wed, { minutes: 20, book: 'Hábitos atómicos', pageTo: 40, mode: 'manual' })
  assert.equal(L.readOn(read, wed), true)
  assert.equal(read.works.length, 1)
  assert.equal(read.works[0].currentPage, 40)
  assert.equal(J.dayScore(read, wed).pct, 1)
  assert.equal(X.xpOn(read, wed), 10 + 20)
  const again = L.logReading(read, wed, { minutes: 10, book: 'hábitos atómicos', mode: 'manual' })
  assert.equal(again.works.length, 1)
  assert.equal(L.readingStats(again, wed).todayMinutes, 30)
  assert.equal(L.readingStats(again, wed).perBook[0].minutes, 30)
  const running = L.startReading(base, wed, 'Dune', 20, at(wed, 20))
  assert.equal(L.timerOf(running), 20)
  const stopped = L.stopReading(running, at(wed, 20) + 21 * 60000)
  assert.equal(stopped.activeReading, null)
  assert.equal(stopped.reading[0].minutes, 21)
  assert.equal(stopped.works[0].title, 'Dune')
  assert.equal(L.stopReading(running, at(wed, 20) + 10000).reading.length, 0)
  ok('kiki: leíste con libro, páginas y minutos; cronómetro y timer que guardan solos; cuenta en tu día y da XP')
}

{
  const R = moduleOf('rutina')
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'K', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, modules: { reading: false, bible: false, training: true, focus: true, food: false }, habits: [], train: R.kikiWeek() } })
  const mon = '2026-11-03'
  const legs = R.routineFor(base, mon)
  assert.equal(legs.title, 'Piernas y abdomen')
  const names = legs.items.map(i => i.name)
  assert.ok(names.indexOf('Pistol squat asistida') === names.indexOf('Wall sit') - 1)
  assert.equal(legs.items.find(i => i.name === 'Sentadillas').target, 15)
  const pistol = legs.items.find(i => i.name === 'Pistol squat asistida')
  assert.equal(pistol.sides, true)
  assert.equal(R.setsNeeded(legs, pistol), 6)
  const ps = R.stepsOf(legs).filter(s => s.item.name === pistol.name)
  assert.deepEqual(ps.map(s => [s.round, s.side]), [[1, 1], [1, 2], [2, 1], [2, 2], [3, 1], [3, 2]])
  assert.equal(R.label(pistol), '5 reps por lado')
  let d = base
  for (const st of R.stepsOf(legs)) { if (st.item.name === pistol.name) break; d = R.logSet(d, mon, st.item, st.item.target) }
  assert.equal(R.nextStep(d, mon, legs).side, 1)
  d = R.logSet(d, mon, pistol, 5)
  const n2 = R.nextStep(d, mon, legs)
  assert.equal(n2.item.name, pistol.name); assert.equal(n2.side, 2)
  d = R.logSet(d, mon, pistol, 5)
  assert.equal(R.nextStep(d, mon, legs).item.name, 'Wall sit')
  assert.equal(normalizeData(d).settings.train.week[1].items.find(i => i.name === pistol.name).sides, true)
  ok('kiki: ejercicios por lado (izquierdo y derecho por ronda), pistol squat antes del wall sit y 15 sentadillas')
}

{
  const M = moduleOf('manana')
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'Kiki', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, habits: [{ id: 'dormir', label: 'Dormir a mi hora', mark: 'D' }, { id: 'pantallas', label: 'Sin pantallas antes de dormir', mark: 'P' }, { id: 'agua', label: 'Tomar agua', mark: 'A' }] } })
  const set = normalizeData(M.setupMorning(base))
  assert.equal(set.settings.morningSetup, true)
  assert.deepEqual(M.morningHabits(set).map(h => h.id), ['dormir', 'pantallas', 'cama', 'tel-hora'])
  assert.deepEqual(M.morningHabits(set).map(M.morningQuestion), ['¿Dormiste a tu hora?', '¿Dejaste las pantallas antes de dormir?', '¿Tendiste tu cama?', '¿Esperaste una hora antes de usar el teléfono?'])
  assert.equal(set.settings.habits.find(h => h.id === 'agua').when, undefined)
  assert.equal(M.setupMorning(set).settings.habits.length, 5)
  ok('kiki: mañana con dormir, pantallas, cama y una hora sin teléfono, en ese orden y sin duplicar')
}

{
  const J = moduleOf('jardin'), Li = moduleOf('libre'), X = moduleOf('xp')
  const off = { reading: false, bible: false, training: false, focus: true, food: false }
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'K', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, modules: off, habits: [{ id: 'agua', label: 'Tomar agua', mark: 'A' }], train: moduleOf('rutina').kikiWeek() } })
  const withDays = days => ({ ...base, habits: Object.fromEntries(days.map(d => [d, ['agua']])) })
  const one = withDays(['2026-11-02', '2026-11-04'])
  const s1 = J.gardenStats(one, '2026-11-05')
  assert.equal(s1.current, 2)
  assert.deepEqual(s1.frozen, ['2026-11-03'])
  assert.equal(s1.freezeWeek, '2026-11-03')
  const two = withDays(['2026-11-02', '2026-11-05'])
  assert.equal(J.gardenStats(two, '2026-11-06').current, 1)
  const cross = withDays(['2026-11-08', '2026-11-10'])
  assert.equal(J.gardenStats(cross, '2026-11-10').current, 2)
  const mk2 = (id, day, reps, ex = 'Lagartijas', seconds) => ({ id, day, at: Date.parse(`${day}T18:00:00`), exercise: ex, ...(seconds ? { seconds } : { reps }) })
  const sets = [mk2('a', '2026-10-27', 12), mk2('b', '2026-10-28', 15), mk2('c', '2026-10-29', 14), mk2('d', '2026-10-29', 40, 'Plancha', 40), mk2('e', '2026-10-30', 0, 'Caminar')].map(x => x.exercise === 'Caminar' ? { ...x, reps: 1, note: 'hecho' } : x)
  const t = { ...base, sets }
  const rec = Li.records(t)
  assert.equal(rec.get('Lagartijas').best, 15)
  assert.equal(rec.get('Lagartijas').sets, 3)
  assert.equal(rec.get('Plancha').kind, 'seconds')
  assert.equal(rec.has('Caminar'), false)
  const ch = Li.weeklyChallenge(t, '2026-11-04')
  const catLag = moduleOf('rutina').CATALOG.find(c => c[0] === 'Lagartijas')[2]
  assert.equal(ch.name, 'Lagartijas'); assert.equal(ch.target, catLag); assert.equal(ch.doneDay, null)
  const conCam = { ...t, sets: [...sets, { ...mk2('k', '2026-10-28', 20), note: 'camara' }] }
  assert.equal(Li.weeklyChallenge(conCam, '2026-11-04').target, 22)
  assert.equal(Li.weeklyChallenge({ ...t, sets: [...sets, mk2('f', '2026-11-04', 16)] }, '2026-11-05').doneDay, null)
  const done = { ...t, sets: [...sets, { ...mk2('f', '2026-11-04', Math.max(16, catLag)), note: 'camara' }] }
  assert.equal(Li.records(done, undefined, true).get('Lagartijas').best, Math.max(16, catLag)); assert.equal(Li.records(done, undefined, true).get('Lagartijas').sets, 1); assert.equal(Li.records(t, undefined, true).size, 0)
  assert.equal(Li.weeklyChallenge(done, '2026-11-05').doneDay, '2026-11-04')
  assert.equal(Li.challengeXpOn(done, '2026-11-04'), 50)
  assert.equal(X.xpOn(done, '2026-11-04') - X.xpOn({ ...done, sets }, '2026-11-04'), 2 + 50)
  assert.equal(Li.weeklyChallenge(base, '2026-11-04'), null)
  ok('kiki: comodín de racha (1 por semana, no suma), récords por ejercicio y reto semanal con +50 XP que solo se cumple con la cámara')
}

{
  const C = moduleOf('cardio'), J = moduleOf('jardin'), X = moduleOf('xp'), R = moduleOf('rutina')
  const off = { reading: false, bible: false, training: false, focus: true, food: false }
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'K', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, modules: off, habits: [], walkDaily: true, train: { ...R.kikiWeek(), week: R.kikiWeek().week.map(rt => rt && { ...rt, items: [...rt.items, { id: 'w', name: 'Caminar 30 a 60 min', kind: 'free', target: 0, when: 'after' }] }) } } })
  assert.equal(J.dayScore(base, wed).total, 1)
  const w20 = C.logCardio(base, wed, 'caminar', 20, 1.6)
  assert.equal(C.walkDone(w20, wed), false)
  const w35 = normalizeData(C.logCardio(w20, wed, 'caminar', 15))
  assert.equal(C.walkMinutes(w35, wed), 35)
  assert.equal(J.dayScore(w35, wed).pct, 1)
  const bike = normalizeData(C.logCardio(w35, wed, 'bici', 40, 12.345))
  assert.equal(bike.activities.find(a => a.sport === 'bici').km, 12.35)
  assert.equal(C.cardioXpOn(bike, wed), 20)
  const st = C.cardioStats(bike, '2026-11-02', wed)
  assert.equal(st.caminar.minutes, 35); assert.equal(st.caminar.km, 1.6); assert.equal(st.bici.bestKm, 12.35)
  const moved = C.removeWalkFromRoutine(base)
  assert.ok(moved.settings.train.week.every(rt => !rt || rt.items.every(i => !/caminar/i.test(i.name))))
  assert.equal(moved.settings.cardioSetup, true)
  ok('kiki: caminar obligatorio de 30 min, correr y bici con km, XP y sin caminar doble en la rutina')
}

{
  const A = moduleOf('aventura'), Li = moduleOf('libre')
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'K', onboardingComplete: true } })
  let d = base
  assert.equal(A.adventure(d).current, 0)
  d = A.attack(d, wed, 0, 'Lagartijas', 'reps', 15, at(wed, 18))
  assert.equal(A.adventure(d).battles[0].dealt, 15)
  d = A.attack(d, wed, 0, 'Sentadillas', 'reps', 15, at(wed, 18) + 1)
  assert.equal(A.adventure(d).battles[0].dealt, 45)
  assert.equal(A.adventure(d).battles[0].defeatedDay, wed)
  assert.equal(A.adventure(d).current, 1)
  assert.equal(A.adventureXpOn(d, wed), 20)
  d = A.attack(d, wed, 1, 'Plancha', 'seconds', 40, at(wed, 18) + 2)
  assert.equal(A.adventure(d).battles[1].dealt, 20)
  assert.equal(normalizeData(d).sets.filter(s => s.note?.startsWith('aventura:')).length, 3)
  assert.equal(Li.records(d).get('Sentadillas').best, 15)
  ok('kiki: modo aventura con vida, debilidad x2, holds a mitad, monstruo vencido da XP y abre el siguiente')
}
{
  const av = moduleOf('aventura'); const ru = moduleOf('rutina'); const md = moduleOf('model')
  const base = { ...md.EMPTY_DATA, settings: { ...md.EMPTY_DATA.settings, train: ru.kikiWeek() } }
  const rt = base.settings.train.week.find(r => r && r.items.some(i => i.name === 'Wall sit'))
  const wall = rt.items.find(i => i.name === 'Wall sit')
  const d1 = av.attack(base, '2026-11-24', 0, 'Wall sit', 'seconds', 30, 1)
  assert.equal(ru.doneCount(d1, '2026-11-24', wall), 0)
  const d2 = ru.logSet(d1, '2026-11-24', wall, 30, 2)
  assert.equal(ru.doneCount(d2, '2026-11-24', wall), 1)
  ok('aventura no cuenta como serie de la rutina')
}
{
  const A = moduleOf('aventura'), C = moduleOf('cardio'), md = moduleOf('model')
  const base = md.normalizeData({ ...md.EMPTY_DATA, profile: { name: 'K', onboardingComplete: true } })
  assert.equal(A.rollDodge(0, 20, () => 0.99), 0)
  const seq = [0, 0.5]; let k = 0
  const dodged = A.rollDodge(0, 20, () => seq[k++])
  assert.ok(dodged >= 1 && dodged < 20)
  assert.ok(A.dodgeChance(9) > A.dodgeChance(0))
  let d = A.attack(base, '2026-11-24', 0, 'Sentadillas', 'reps', 10, 1, 3)
  d = md.normalizeData(d)
  assert.equal(A.adventure(d).battles[0].dealt, 17)
  assert.equal(A.adventure(d).battles[0].dodged, 3)
  d = A.attack(d, '2026-11-24', 0, 'Sentadillas', 'reps', 12, 2)
  assert.equal(A.adventure(d).battles[0].defeatedDay, '2026-11-24')
  assert.ok(A.MONSTERS.every(m => m.name && m.title && m.scene))
  const walk = md.normalizeData(C.logCardio(base, '2026-11-24', 'caminar', undefined, 2.5))
  assert.equal(walk.activities[0].minutes, undefined)
  assert.equal(C.walkDone(walk, '2026-11-24'), true)
  assert.equal(C.walkLabel(walk, '2026-11-24'), '2.5 km')
  const half = C.logCardio(base, '2026-11-24', 'caminar', 15)
  assert.equal(C.walkProgress(half, '2026-11-24'), 0.5)
  ok('kiki: monstruos que esquivan y caminata por tiempo o distancia')
}
{
  const md = moduleOf('model'), Mz = moduleOf('mazmorra'), T = moduleOf('temporada'), Al = moduleOf('album'), Mu = moduleOf('musculos'), Li = moduleOf('libre'), C = moduleOf('cardio'), X = moduleOf('xp'), R = moduleOf('rutina')
  const day = '2026-11-24'
  const base = md.normalizeData({ ...md.EMPTY_DATA, profile: { name: 'K', onboardingComplete: true }, settings: { ...md.EMPTY_DATA.settings, train: R.kikiWeek() } })
  const dg = Mz.dungeonOf(base, day)
  assert.equal(dg.rooms.length, 4)
  assert.deepEqual(Mz.dungeonOf(base, day).rooms.map(r => r.name), dg.rooms.map(r => r.name))
  assert.notDeepEqual(Mz.dungeonOf(base, '2026-11-25').rooms.map(r => r.name + r.target), dg.rooms.map(r => r.name + r.target).concat('x'))
  let d = base
  dg.rooms.forEach((r, k) => { d = Mz.clearRoom(d, day, k, r.name, r.kind, r.target, 10 + k) })
  d = md.normalizeData(d)
  assert.equal(Mz.dungeonOf(d, day).cleared, true)
  assert.equal(Mz.dungeonXpOn(d, day), Mz.DUNGEON_XP)
  const sts = d.settings.train.week.find(Boolean)
  assert.ok(sts.items.every(it => R.doneCount(d, day, it) === 0))
  const s0 = T.season(base, day)
  assert.equal(s0.name, 'Día de Muertos'); assert.equal(s0.daysLeft, 7); assert.equal(s0.monsters.length, 4)
  let e = T.seasonAttack(base, day, 0, 'Sentadillas', 'reps', 30, Date.parse('2026-11-24T18:00:00'))
  e = md.normalizeData(e)
  assert.equal(T.season(e, day).battles[0].defeatedDay, day)
  assert.equal(T.seasonXpOn(e, day), 30)
  assert.equal(T.season(e, '2026-12-01').current, 0)
  assert.equal(T.seasonInfo('2026-12').name, 'Posadas sin fin')
  const cards = Al.album(e, day)
  assert.ok(cards.find(c => c.id === 'tmp-2026-11-0').earned)
  assert.ok(cards.find(c => c.id === 'primera').earned)
  assert.ok(!cards.find(c => c.id === 'muscleup').earned)
  assert.ok(cards.filter(c => c.kind === 'Monstruos').length === 10)
  const mu = Mu.muscleStats(e, day, 'semana')
  assert.equal(mu.Piernas.sets, 1); assert.equal(mu.Piernas.reps, 30); assert.equal(mu.Piernas.level, 3)
  assert.equal(mu.Espalda.lastDay, null); assert.equal(mu.Espalda.level, 0)
  assert.ok(!('recovery' in mu.Piernas))
  assert.equal(Mu.muscleOf('Dominadas raras', 'Míos'), 'Espalda')
  assert.match(Mu.bodyAdvice(mu), /Lo que más entrenas: piernas \(1 serie\)/)
  const g = md.normalizeData({ ...base, sets: [{ id: 'g1', day: '2026-11-20', at: 1, exercise: 'Lagartijas', reps: 12 }, { id: 'g2', day: '2026-11-22', at: 2, exercise: 'Lagartijas', reps: 10 }] })
  assert.deepEqual(Li.ghostOf(g, 'Lagartijas', day), { value: 10, day: '2026-11-22', kind: 'reps' })
  assert.match(Li.ghostLine(12, Li.ghostOf(g, 'Lagartijas', day)), /ganaste a tu fantasma por 2/)
  const w = C.logCardio(base, '2026-11-22', 'correr', undefined, 3)
  assert.deepEqual(C.cardioGhost(w, 'correr', 'km', day), { value: 3, day: '2026-11-22' })
  assert.equal(C.cardioGhost(w, 'correr', 'minutes', day), null)
  assert.ok(Li.FAMOUS['Avanzados'].every(n => Li.exerciseList(base).some(x => x.name === n)))
  assert.ok(X.xpOn(d, day) >= Mz.DUNGEON_XP)
  ok('kiki: mazmorra, temporadas, álbum, músculos, fantasma y famosos')
}
{
  // El selector de versión lo usan las dos versiones y /kiki/ no carga bambu.css: el componente trae su propio CSS,
  // sin colores sueltos y solo con tokens que existen en las dos (20-dic: en /kiki/ salía sin estilo).
  const leer = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')
  assert.match(leer('src/CambiarVersion.tsx'), /import '\.\/cambiarVersion\.css'/, 'el selector carga su CSS')
  const cv = leer('src/cambiarVersion.css').replace(/\/\*[\s\S]*?\*\//g, '')
  assert.match(cv, /\.cv-opciones button \{/)
  assert.equal((cv.match(/#[0-9a-fA-F]{3,8}\b/g) || []).length, 0, 'solo tokens')
  assert.doesNotMatch(leer('src/bambu.css'), /\.cv-opciones/, 'una sola copia de las reglas')
  const tokens = ['src/tokens.css', 'kiki/src/tokens.css'].map(leer)
  for (const [, v] of cv.matchAll(/var\((--[\w-]+)/g)) tokens.forEach((t, i) => assert.ok(t.includes(v + ':'), `${v} no existe en ${['la de Gael', 'la de Ricardo'][i]}`))
  ok('selector de versión: trae su CSS y se ve igual en las dos versiones')
}
{
  const md = moduleOf('model'), J = moduleOf('jefe'), A = moduleOf('aventura'), C = moduleOf('cardio'), X = moduleOf('xp'), Al = moduleOf('album')
  const mon = '2026-11-23', tue = '2026-11-24'
  const base = md.normalizeData({ ...md.EMPTY_DATA, profile: { name: 'K', onboardingComplete: true }, settings: { ...md.EMPTY_DATA.settings, walkDaily: true, habits: [] } })
  const sets = n => Array.from({ length: n }, (_, k) => ({ id: `s${k}`, day: mon, at: Date.parse(`${mon}T10:00:00`) + k, exercise: 'Lagartijas', reps: 10 }))
  let d = md.normalizeData({ ...base, sets: sets(10) })
  assert.equal(J.dayHit(d, mon).training, 15)
  assert.equal(J.dayHit(d, mon).armor, true)
  d = md.normalizeData(C.logCardio(d, mon, 'caminar', 30))
  assert.equal(J.dayHit(d, mon).total, 10 * J.HIT.set + J.HIT.walk)
  const wb = J.weeklyBoss(d, tue)
  assert.equal(wb.monday, mon); assert.equal(wb.monster.hp, 300); assert.equal(wb.dealt, 45); assert.equal(wb.defeatedDay, null)
  const big = md.normalizeData({ ...d, sets: Array.from({ length: 90 }, (_, k) => ({ id: `b${k}`, day: tue, at: Date.parse(`${tue}T10:00:00`) + k, exercise: 'Sentadillas', reps: 10 })) })
  const big2 = md.normalizeData(C.logCardio(big, tue, 'caminar', 30))
  assert.equal(J.weeklyBoss(big2, tue).defeatedDay, tue)
  assert.equal(J.bossXpOn(big2, tue), J.BOSS_XP)
  assert.ok(Al.album(big2, tue).find(c => c.id === 'jefe1').earned)
  let g = A.attack(base, tue, 0, 'Sentadillas', 'reps', 15, 1, 0)
  assert.equal(A.adventure(g).battles[0].defeatedDay, null)
  g = md.normalizeData(A.attack(g, tue, 0, 'Sentadillas', 'reps', 5, 2, 0))
  assert.equal(A.adventure(g).battles[0].dealt, 40)
  assert.equal(A.adventure(g).battles[0].defeatedDay, tue)
  assert.ok(A.rollDodge(9, 20, () => 0.25) > 0)
  assert.equal(A.rollDodge(0, 20, () => 0.12), 0)
  assert.equal(md.normalizeData({ ...base, settings: { ...base.settings, gear: ['botas'] } }).settings.gear, undefined)
  ok('kiki: jefe de la semana con tus hábitos')
}

const fmt = moduleOf('nubeFormato')
for (const t of ['2026-11-24T18:22:31.123456Z', '2026-01-01T00:00:00.000001Z', '1970-01-01T00:00:00.000000Z']) assert.equal(fmt.microsToTs(fmt.tsToMicros(t)), t)
assert.equal(fmt.tsToMicros('2026-11-24T18:22:31Z'), Date.parse('2026-11-24T18:22:31Z') * 1000)
assert.equal(fmt.tsToMicros('2026-11-24T18:22:31.5Z') - fmt.tsToMicros('2026-11-24T18:22:31Z'), 500000)
assert.equal(fmt.docId('set', 'a/b c').includes('/'), false)
const rowIn = { collection: 'set', id: 's1', payload: { id: 's1', reps: 12, exercise: 'Lagartijas' }, deleted: false, clientUpdatedAt: 1764000000123 }
const back = fmt.rowOf({ name: 'x', fields: { ...fmt.recordFields(rowIn), s: { timestampValue: '2026-11-24T18:22:31.000010Z' } } })
assert.deepEqual(back.row, rowIn)
assert.equal(back.s, fmt.tsToMicros('2026-11-24T18:22:31.000010Z'))
assert.equal(fmt.rowOf({ name: 'x', fields: { c: { stringValue: 'set' } } }), null)
assert.deepEqual(fmt.fieldsOf(fmt.encode({ a: 1, b: 1.5, c: 'x', d: { e: [true] }, f: undefined }).mapValue.fields), { a: 1, b: 1.5, c: 'x', d: { e: [true] } })
assert.equal(fmt.authError('400 INVALID_ARGUMENT EMAIL_EXISTS'), 'Ese correo ya tiene cuenta. Entra con tu contraseña.')
assert.equal(fmt.authError('400 INVALID_LOGIN_CREDENTIALS'), 'El correo o la contraseña no son correctos.')
assert.match(fmt.authError('algo raro'), /señal/)
ok('nube: horas al microsegundo, registros ida y vuelta, errores de cuenta en español')

const { buildPerfil, boards, ranking, perfilOf } = moduleOf('perfil')
const pday = '2026-11-25'
const pbase = normalizeData({ ...EMPTY_DATA, profile: { name: 'Kiki', onboardingComplete: true }, sets: [
  { id: 'a', day: pday, exercise: 'Lagartijas', reps: 20, at: Date.parse(`${pday}T10:00:00`), note: 'camara' },
  { id: 'b', day: pday, exercise: 'Lagartijas', reps: 25, at: Date.parse(`${pday}T10:05:00`), note: 'camara' },
  { id: 'b2', day: pday, exercise: 'Lagartijas', reps: 60, at: Date.parse(`${pday}T10:06:00`) },
  { id: 'c', day: pday, exercise: 'Plancha', seconds: 90, at: Date.parse(`${pday}T10:10:00`), note: 'camara' },
  { id: 'd', day: pday, exercise: 'Sentadillas', reps: 40, at: Date.parse(`${pday}T10:15:00`), note: 'aventura:0' },
  { id: 'e', day: pday, exercise: 'Remo raro', reps: 99, at: Date.parse(`${pday}T10:20:00`), note: 'camara' },
] })
assert.equal(buildPerfil(pbase, 'u1', pday), null)
const withT = normalizeData({ ...pbase, settings: { ...pbase.settings, tablas: { apodo: 'Kiki', avatar: 3 } } })
assert.deepEqual(withT.settings.tablas, { apodo: 'Kiki', avatar: 3 })
assert.equal(normalizeData({ ...pbase, settings: { ...pbase.settings, tablas: { apodo: '', avatar: 3 } } }).settings.tablas, undefined)
const mine = buildPerfil(withT, 'u1', pday)
assert.equal(mine.apodo, 'Kiki')
assert.equal(mine.records.Lagartijas, 25)
assert.equal(mine.records.Plancha, 90)
assert.equal(mine.records.Sentadillas, undefined)
assert.equal('Remo raro' in mine.records, false)
assert.equal(mine.repsSemana, 20 + 25 + 99)
assert.equal(mine.seriesSemana, 4)
const bs = boards(pday)
const repsBoard = bs.find(b => b.id === 'reps')
assert.equal(repsBoard.value({ ...mine, semanaDe: '2026-11-17' }), 0)
const lag = bs.find(b => b.id === 'r:Lagartijas')
const ranks = ranking([mine, { ...mine, uid: 'u2', apodo: 'Ana', records: { Lagartijas: 30 } }, { ...mine, uid: 'u3', apodo: 'Beto', records: { Lagartijas: 25 } }, { ...mine, uid: 'u4', apodo: 'Cero', records: {} }], lag)
assert.deepEqual(ranks.map(r => [r.perfil.apodo, r.place]), [['Ana', 1], ['Beto', 2], ['Kiki', 2]])
assert.equal(perfilOf('x', { apodo: '' }), null)
assert.deepEqual(perfilOf('x', { apodo: 'Ana', xp: -5, records: { Lagartijas: 30, Hack: 999 } }).records, { Lagartijas: 30 })
assert.equal(perfilOf('x', { apodo: 'Ana', xp: -5 }).xp, 0)
ok('tablas: perfil con récords fijos, la aventura no infla la semana, empates comparten lugar')
const { relacion, buscar, codigoDe } = moduleOf('perfil')
const amigosData = normalizeData({ ...withT, settings: { ...withT.settings, amigos: ['uAnaXXXX01', 'uAnaXXXX01', 'u1', 'mal/id', 'corto'] } })
assert.deepEqual(amigosData.settings.amigos, ['uAnaXXXX01', 'u1'].filter(x => x.length >= 6))
const yo = buildPerfil(amigosData, 'u1', pday)
assert.deepEqual(yo.siguiendo, ['uAnaXXXX01'])
assert.ok(yo.xpSemana > 0)
assert.equal(normalizeData({ ...withT, settings: { ...withT.settings, amigos: [] } }).settings.amigos, undefined)
const ana = { ...yo, uid: 'uAnaXXXX01', apodo: 'Ána Fit', siguiendo: ['u1'] }
const beto = { ...yo, uid: 'uBetoYYYY2', apodo: 'Beto', siguiendo: [] }
const caro = { ...yo, uid: 'uCaroZZZZ3', apodo: 'Caro', siguiendo: ['u1'] }
assert.equal(relacion(yo, ana), 'amigos')
assert.equal(relacion({ ...yo, siguiendo: ['uBetoYYYY2'] }, beto), 'agregado')
assert.equal(relacion(yo, caro), 'teAgrego')
assert.equal(relacion(yo, beto), 'nada')
assert.deepEqual(buscar([yo, ana, beto], 'ana', 'u1').map(p => p.apodo), ['Ána Fit'])
assert.deepEqual(buscar([yo, ana, beto], codigoDe('uBetoYYYY2').toLowerCase(), 'u1').map(p => p.apodo), ['Beto'])
assert.deepEqual(buscar([yo, ana], 'kiki', 'u1'), [])
assert.equal(codigoDe('uBetoYYYY2'), 'uBetoYYY')
assert.deepEqual(perfilOf('x', { apodo: 'Ana', siguiendo: ['a', 3, 'b'] }).siguiendo, ['a', 'b'])
assert.ok(boards(pday).some(b => b.id === 'xpSemana' && b.value({ ...yo, semanaDe: '2020-01-06' }) === 0))
ok('amigos: lista limpia, relación mutua, buscar por apodo o código y XP de la semana')
const priv = { uid: 'uPrivAAAA9', siguiendo: [], privada: true }
assert.equal(relacion({ uid: 'u1', siguiendo: ['uPrivAAAA9'] }, priv, { visible: false, pendiente: true }), 'pendiente')
assert.equal(relacion({ uid: 'u1', siguiendo: ['uPrivAAAA9'] }, priv, { visible: false, pendiente: false }), 'nada')
assert.equal(relacion({ uid: 'u1', siguiendo: ['uPrivAAAA9'] }, { ...priv, siguiendo: ['u1'] }, { visible: true }), 'amigos')
assert.equal(relacion({ uid: 'u1', siguiendo: [] }, { ...priv, siguiendo: ['u1'] }, { visible: false }), 'teAgrego')
const privData = normalizeData({ ...withT, settings: { ...withT.settings, tablas: { apodo: 'Kiki', avatar: 3, privada: true }, aprobados: ['uAnaXXXX01', 'u1'] } })
assert.equal(privData.settings.tablas.privada, true)
const privP = buildPerfil(privData, 'u1', pday)
assert.equal(privP.publica, false)
assert.deepEqual(privP.aprobados, ['uAnaXXXX01'])
assert.equal(buildPerfil(withT, 'u1', pday).publica, true)
assert.deepEqual(buildPerfil(withT, 'u1', pday).aprobados, [])
const { dirOf } = moduleOf('perfil')
assert.deepEqual(dirOf(privP), { uid: 'u1', apodo: 'Kiki', avatar: 3, nivel: privP.nivel, privada: true, siguiendo: [] })
ok('privacidad: cuenta privada pide solicitud, pendiente o rechazada, y solo los aprobados ven tus números')

const { fusionar, faltantes, resumenLocal } = moduleOf('fusion')
const cuentaNueva = normalizeData({ ...EMPTY_DATA, profile: { name: 'K', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, tablas: { apodo: 'Kiki', avatar: 1, privada: false }, amigos: ['uAnaXXXX01'] }, sets: [{ id: 'n1', day: pday, exercise: 'Plancha', seconds: 30, at: 1 }], habits: { [pday]: ['cama'] } })
const viejo = normalizeData({ ...EMPTY_DATA, profile: { name: 'Kiki real', onboardingComplete: true, north: 'Fuerte' }, settings: { ...EMPTY_DATA.settings, age: 30 }, sets: [{ id: 'v1', day: '2026-11-01', exercise: 'Lagartijas', reps: 20, at: 1 }, { id: 'n1', day: pday, exercise: 'Plancha', seconds: 99, at: 1 }], habits: { [pday]: ['tel-hora'], '2026-11-01': ['cama'] } })
assert.equal(faltantes(cuentaNueva, viejo), 3)
const juntos = fusionar(cuentaNueva, viejo)
assert.deepEqual(juntos.sets.map(x => x.id).sort(), ['n1', 'v1'])
assert.equal(juntos.sets.find(x => x.id === 'n1').seconds, 30)
assert.deepEqual(juntos.habits[pday].sort(), ['cama', 'tel-hora'])
assert.deepEqual(juntos.habits['2026-11-01'], ['cama'])
assert.equal(juntos.profile.name, 'Kiki real')
assert.equal(juntos.settings.age, 30)
assert.deepEqual(juntos.settings.tablas, { apodo: 'Kiki', avatar: 1, privada: false })
assert.deepEqual(juntos.settings.amigos, ['uAnaXXXX01'])
assert.equal(faltantes(juntos, viejo), 0)
assert.equal(resumenLocal(viejo).series, 2)
ok('datos de antes: se suben sin duplicar ni pisar lo de la cuenta, y conservan tu perfil social')

{
  const { pasoMedida, nuevoConteo, medir, angulo, esCamara, valorDe, patronDe } = moduleOf('conteo')
  const run = (ej, frames) => frames.reduce((c, [m, t]) => pasoMedida(c, m, t), nuevoConteo(ej))
  const M = (ang, extra = {}) => ({ visto: true, postura: true, recto: true, ang, ...extra })
  const ciclo = (t0, angs, paso = 150, extra = {}) => angs.map((a, i) => [M(a, extra), t0 + i * paso])
  const buena = [170, 130, 80, 80, 130, 170, 170]
  const tres = [...ciclo(0, buena), ...ciclo(2000, buena), ...ciclo(4000, buena)]
  assert.equal(run('Lagartijas', tres).reps, 3)
  const media = run('Lagartijas', ciclo(0, [170, 130, 110, 110, 130, 170, 170]))
  assert.equal(media.reps, 0); assert.equal(media.aviso, 'baja'); assert.ok(media.ultimaProf > 0.5 && media.ultimaProf < 1)
  const rapida = run('Lagartijas', ciclo(0, buena, 50))
  assert.equal(rapida.reps, 0); assert.equal(rapida.aviso, 'rapido')
  const chueca = run('Lagartijas', [[M(170), 0], [M(130, { recto: false }), 150], [M(80, { recto: false }), 300], [M(80), 450], [M(130), 600], [M(170), 750], [M(170), 900]])
  assert.equal(chueca.reps, 0); assert.equal(chueca.aviso, 'recto')
  const parado = run('Lagartijas', ciclo(0, buena, 150, { postura: false }))
  assert.equal(parado.reps, 0); assert.equal(parado.aviso, 'posicion')
  const oculto = run('Lagartijas', [[M(170), 0], [null, 150], [{ visto: false, postura: false, recto: false, ang: 80 }, 300], [M(170), 450]])
  assert.equal(oculto.reps, 0)
  assert.equal(run('Sentadillas', [...ciclo(0, [175, 140, 90, 90, 90, 140, 175, 175]), ...ciclo(2000, [175, 140, 90, 90, 90, 140, 175, 175])]).reps, 2)
  const plancha = run('Plancha', Array.from({ length: 126 }, (_, i) => [M(170, { recto: i < 100 }), i * 200]))
  assert.equal(plancha.segundos, 20); assert.equal(valorDe(plancha), 20)
  assert.equal(run('Plancha', [[M(170), 0], [M(170), 10000]]).segundos, 0)
  const sube = [[M(170), 0], [M(160), 200], [M(140), 400], [M(120), 600], [M(100), 800], [M(85, { arriba: true }), 1000], [M(120), 1300], [M(170), 1600], [M(170), 1800]]
  assert.equal(run('Dominadas', sube).reps, 1)
  assert.equal(run('Dominadas', [...sube, ...sube.map(([m, t]) => [m, t + 2000])]).reps, 2)
  const sinBarbilla = run('Dominadas', [[M(170), 0], [M(140), 300], [M(100), 600], [M(85), 900], [M(120), 1200], [M(170), 1500], [M(170), 1700]])
  assert.equal(sinBarbilla.reps, 0); assert.equal(sinBarbilla.aviso, 'sube')
  const P = (x, y, z = 0) => ({ x, y, z, v: 1 })
  const cuerpo = (o) => { const pts = Array.from({ length: 33 }, () => P(0.5, 0.5)); for (const [i, p] of Object.entries(o)) pts[i] = p; return { img: pts, mundo: pts } }
  const lado = (h, co, mu, ca, ro, to) => cuerpo({ 0: P(h.x - 0.1, h.y - 0.05), 11: h, 12: h, 13: co, 14: co, 15: mu, 16: mu, 23: ca, 24: ca, 25: ro, 26: ro, 27: to, 28: to })
  assert.equal(Math.round(angulo(P(0, 0), P(0, 0.25), P(0.25, 0.25))), 90)
  const arriba = medir('empuje', lado(P(0, 0), P(0, 0.25), P(0, 0.5), P(0.5, 0), P(0.9, 0.02), P(1.3, 0.04)))
  assert.ok(arriba.visto && arriba.postura && arriba.recto && arriba.ang > 175)
  const abajo = medir('empuje', lado(P(0, 0), P(0, 0.25), P(0.25, 0.25), P(0.5, 0), P(0.9, 0.02), P(1.3, 0.04)))
  assert.ok(abajo.postura && Math.round(abajo.ang) === 90)
  const dePie = medir('empuje', lado(P(0, 0), P(0, 0.25), P(0.25, 0.25), P(0, 0.5), P(0, 0.9), P(0, 1.3)))
  assert.equal(dePie.postura, false)
  const panza = medir('empuje', lado(P(0, 0), P(0, 0.25), P(0, 0.5), P(0.5, 0.3), P(0.9, 0.02), P(1.3, 0.04)))
  assert.equal(panza.recto, false)
  const borroso = lado(P(0, 0), P(0, 0.25), P(0, 0.5), P(0.5, 0), P(0.9, 0.02), P(1.3, 0.04)); borroso.img = borroso.img.map(p => ({ ...p, v: 0.2 }))
  assert.equal(medir('empuje', borroso).visto, false)
  const sentado = medir('sentadilla', lado(P(0, 0), P(0, 0.25), P(0, 0.5), P(0, 0.5), P(0.4, 0.5), P(0.4, 0.9)))
  assert.ok(sentado.postura && Math.round(sentado.ang) === 90)
  assert.ok(esCamara('Lagartijas') && esCamara('Plancha') && esCamara('Russian twist') && esCamara('Crunches') && !esCamara('Correr 5 km o bici') && !esCamara('Caminar 30 a 60 min') && !esCamara('Lagartijas', 'free'))
  assert.deepEqual(['Lagartijas diamante', 'Fondos en banco', 'Sentadilla búlgara', 'Chin ups', 'Plancha lateral', 'Wall sit', 'Colgarse de la barra', 'L sit', 'Handstand libre'].map(n => patronDe(n)), ['empuje', 'fondo', 'sentadilla', 'dominada', 'lateral', 'wallsit', 'colgado', 'lsit', 'parado'])
  assert.equal(nuevoConteo('Lagartijas explosivas').min, 350)
  assert.deepEqual(['Pike push ups', 'Handstand push up', 'Dominadas australianas', 'Toes to bar', 'Jumping jacks', 'Burpees', 'Hollow hold'].map(n => patronDe(n)), ['pike', 'hspu', 'remo', 'elevacion', 'saltos', 'burpee', 'hollow'])
  assert.equal(nuevoConteo('Toes to bar').abajo, 70)
  assert.deepEqual(['Lagartijas up', 'Lagartijas down', 'Lagartijas con toque de hombro', 'Muscle up', 'Remo con toalla en barra', 'Parado de cabeza'].map(n => patronDe(n)), ['empuje', 'empuje', 'empuje', 'dominada', 'remo', 'parado'])
  const R = (r) => ({ visto: true, postura: true, recto: true, ang: 170, r })
  const frente = (rs, t0 = 0) => rs.map((r, i) => [R(r), t0 + i * 150])
  assert.equal(run('Lagartijas', frente([1.4, 1.4, 1.0, 0.6, 0.6, 0.6, 1.0, 1.4, 1.4])).reps, 1)
  assert.equal(run('Lagartijas', [...frente([1.4, 1.4, 1.0, 0.6, 0.6, 0.6, 1.0, 1.4, 1.4]), ...frente([1.4, 1.0, 0.6, 0.6, 0.6, 1.0, 1.4, 1.4], 2000)]).reps, 2)
  const mediaFrente = run('Lagartijas', frente([1.4, 1.4, 1.0, 1.0, 1.0, 1.4, 1.4]))
  assert.equal(mediaFrente.reps, 0); assert.equal(mediaFrente.aviso, 'baja')
  assert.equal(run('Jumping jacks', ciclo(0, [165, 165, 100, 40, 40, 100, 165, 165], 120)).reps, 1)
  assert.equal(run('Burpees', ciclo(0, [175, 175, 120, 40, 20, 20, 40, 120, 175, 175], 300)).reps, 1)
  assert.equal(run('Burpees', ciclo(0, [175, 175, 120, 40, 20, 20, 40, 120, 175, 175], 100)).aviso, 'rapido')
  const plano = (o) => { const pts = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.9, z: 0, v: 0 })); for (const [i, p] of Object.entries(o)) pts[i] = p; return { img: pts, mundo: pts, aspecto: 1 } }
  const planchaFrente = medir('plancha', plano({ 0: P(0.5, 0.48), 11: P(0.35, 0.5), 12: P(0.65, 0.5), 13: P(0.35, 0.65), 14: P(0.65, 0.65), 15: P(0.4, 0.7), 16: P(0.6, 0.7) }))
  assert.ok(planchaFrente.visto && planchaFrente.postura)
  assert.equal(medir('plancha', plano({ 0: P(0.5, 0.3), 11: P(0.35, 0.5), 12: P(0.65, 0.5), 13: P(0.35, 0.65), 14: P(0.65, 0.65), 15: P(0.4, 0.7), 16: P(0.6, 0.7) })).postura, false)
  const empujeFrente = medir('empuje', plano({ 0: P(0.5, 0.4), 11: P(0.35, 0.5), 12: P(0.65, 0.5), 13: P(0.33, 0.62), 14: P(0.67, 0.62), 15: P(0.32, 0.75), 16: P(0.68, 0.75) }))
  assert.ok(empujeFrente.visto && Math.abs(empujeFrente.r - 0.25 / 0.3) < 0.01)
  const H = (hy) => ({ visto: true, postura: true, recto: true, ang: 180, hy, esc: 0.3 })
  const hombros = (ys, t0 = 0) => ys.map((y, i) => [H(y), t0 + i * 150])
  assert.equal(run('Lagartijas', hombros([0.4, 0.4, 0.5, 0.64, 0.64, 0.64, 0.5, 0.4, 0.4])).reps, 1)
  assert.equal(run('Lagartijas', [...hombros([0.4, 0.4, 0.5, 0.64, 0.64, 0.64, 0.5, 0.4, 0.4]), ...hombros([0.4, 0.5, 0.64, 0.64, 0.64, 0.5, 0.4, 0.4], 2000), ...hombros([0.4, 0.5, 0.64, 0.64, 0.64, 0.5, 0.4, 0.4], 4000)]).reps, 3)
  const mediaH = run('Lagartijas', hombros([0.4, 0.4, 0.48, 0.52, 0.52, 0.48, 0.4, 0.4]))
  assert.equal(mediaH.reps, 0); assert.equal(mediaH.aviso, 'baja')
  assert.equal(run('Lagartijas', hombros([0.4, 0.4, 0.5, 0.64, 0.64, 0.64, 0.5, 0.4, 0.4]).map(([m, t]) => [m, t / 4])).aviso, 'rapido')
  const sinManos = medir('empuje', plano({ 0: P(0.5, 0.42), 11: P(0.35, 0.5), 12: P(0.65, 0.5) }))
  assert.ok(sinManos.visto && sinManos.postura && sinManos.hy === 0.5 && Math.abs(sinManos.esc - 0.3) < 1e-9)
  assert.equal(medir('empuje', plano({ 0: P(0.5, 0.42), 11: P(0.35, 0.5), 12: P(0.65, 0.5), 23: P(0.4, 0.9), 24: P(0.6, 0.9) })).postura, false)
  const pike = medir('pike', lado(P(0, 0.5), P(0.1, 0.65), P(0.2, 0.8), P(0.4, 0.2), P(0.7, 0.5), P(0.9, 0.8)))
  assert.ok(pike.postura)
  assert.equal(medir('pike', lado(P(0, 0), P(0, 0.25), P(0, 0.5), P(0.5, 0), P(0.9, 0.02), P(1.3, 0.04))).postura, false)
  const hspu = medir('hspu', lado(P(0, 0.5), P(0.05, 0.7), P(0, 0.9), P(0, 0), P(0, -0.2), P(0, -0.5)))
  assert.ok(hspu.postura)
  const jack = medir('saltos', lado(P(0, 0), P(0.1, -0.2), P(0.1, -0.45), P(0, 0.5), P(0, 0.9), P(0, 1.3)))
  assert.ok(jack.postura && jack.ang < 60)
  const pared = medir('wallsit', lado(P(0, 0), P(0, 0.25), P(0, 0.5), P(0, 0.5), P(0.45, 0.5), P(0.45, 0.95)))
  assert.ok(pared.postura && Math.round(pared.ang) === 90)
  assert.equal(medir('wallsit', lado(P(0, 0), P(0, 0.25), P(0, 0.5), P(0, 0.5), P(0, 0.95), P(0, 1.4))).postura, false)
  const colgado = medir('colgado', lado(P(0, 0), P(0, -0.25), P(0, -0.5), P(0, 0.5), P(0, 0.9), P(0, 1.3)))
  assert.ok(colgado.postura && colgado.recto)
  const cabeza = medir('parado', lado(P(0, 0.5), P(0, 0.75), P(0, 0.9), P(0, 0), P(0, -0.2), P(0, -0.5)))
  assert.ok(cabeza.postura && cabeza.recto)
  const lateral = medir('lateral', lado(P(0, 0), P(0, 0.25), P(0, 0.5), P(0.5, 0.15), P(0.85, 0.27), P(1.2, 0.4)))
  assert.ok(lateral.postura && lateral.recto)
  const barbilla = medir('dominada', lado(P(0, 0), P(0.25, 0), P(0.25, -0.02), P(0, 0.5), P(0, 0.9), P(0, 1.3)))
  assert.ok(barbilla.postura && barbilla.arriba && Math.round(barbilla.ang) === 90)
  const lateralCuenta = run('Plancha lateral', Array.from({ length: 51 }, (_, i) => [M(170), i * 200]))
  assert.equal(lateralCuenta.segundos, 10)
  assert.equal(run('Lagartijas', ciclo(0, buena).slice(0, 4)).prof, 1); assert.equal(run('Lagartijas', ciclo(0, buena)).prof, 0)
}
{
  const C = moduleOf('conteo')
  const { pasoMedida, nuevoConteo, medir, patronDe, tipoDe, opcionesDe, esGeneral, CAMARA, CAMARA_GRUPOS } = C
  const nombres = ['Lagartijas abiertas', 'Lagartijas arqueras', 'Lagartijas inclinadas', 'Dominadas arqueras', 'Sentadilla sumo', 'Tuck planche', 'Planche', 'Cuervo', 'Front lever tuck', 'Back lever', 'Bandera humana', 'Crunches', 'Russian twist', 'Aguante isométrico de abs', 'Planche lean', 'Elevaciones de talones', 'Pseudo planche push ups', 'Handstand toque de hombros', 'Burpees suaves sin lagartija', 'Dragon flag', 'Elevaciones de piernas colgado', 'Correr 5 km o bici']
  assert.deepEqual(nombres.map(n => patronDe(n)), ['empuje', 'empuje', 'empuje', 'dominada', 'sentadilla', 'planche', 'planche', 'planche', 'lever', 'lever', 'bandera', 'generico', 'generico', 'quieto', 'plancha', 'generico', 'empuje', 'generico', 'burpee', 'generico', 'elevacion', null])
  assert.equal(patronDe('Plancha', 'reps'), 'generico')
  assert.equal(patronDe('Lagartijas', 'seconds'), 'quieto')
  assert.equal(patronDe('Mi ejercicio raro', 'seconds'), 'quieto')
  assert.equal(patronDe('Mi ejercicio raro'), 'generico')
  assert.equal(patronDe('Subidas de talones en wall sit', 'reps'), 'generico')
  assert.equal(tipoDe('Tuck planche'), 'seconds'); assert.equal(tipoDe('Lagartijas diamante'), 'reps')
  assert.ok(esGeneral('Crunches') && !esGeneral('Lagartijas'))
  assert.deepEqual(opcionesDe('Lagartijas inclinadas'), { inclinado: true, rodillas: false, doblado: false, estirados: false, tuck: false })
  assert.equal(opcionesDe('Cuervo').doblado, true)
  assert.ok(CAMARA.length >= 50 && CAMARA_GRUPOS.length === 7)
  assert.ok(CAMARA.every(e => tipoDe(e.name) === e.kind), 'cada ejercicio de la lista se mide como reps o segundos según su tipo')
  assert.ok(moduleOf('rutina').CATALOG.filter(c => c[1] !== 'free').every(([n, k]) => patronDe(n, k) !== null), 'todo el catálogo se puede medir con cámara')
  const P = (x, y, z = 0) => ({ x, y, z, v: 1 })
  const cuerpo = (o) => { const pts = Array.from({ length: 33 }, () => P(0.5, 0.5)); for (const [i, p] of Object.entries(o)) pts[i] = p; return { img: pts, mundo: pts } }
  const lado = (h, co, mu, ca, ro, to) => cuerpo({ 0: P(h.x - 0.1, h.y - 0.05), 11: h, 12: h, 13: co, 14: co, 15: mu, 16: mu, 23: ca, 24: ca, 25: ro, 26: ro, 27: to, 28: to, 31: P(to.x + 0.05, to.y), 32: P(to.x + 0.05, to.y) })
  const planche = medir('planche', lado(P(0.4, 0.5), P(0.4, 0.6), P(0.4, 0.7), P(0.7, 0.5), P(0.9, 0.5), P(1.1, 0.5)))
  assert.ok(planche.visto && planche.postura && planche.recto)
  assert.equal(medir('planche', lado(P(0.4, 0.5), P(0.4, 0.6), P(0.4, 0.7), P(0.7, 0.5), P(0.9, 0.6), P(1.1, 0.72))).postura, false, 'pies en el piso no cuenta')
  assert.equal(medir('planche', lado(P(0.4, 0.5), P(0.5, 0.6), P(0.4, 0.7), P(0.7, 0.5), P(0.9, 0.5), P(1.1, 0.5))).recto, false, 'brazos doblados no cuenta')
  assert.equal(medir('planche', lado(P(0.4, 0.5), P(0.5, 0.6), P(0.4, 0.7), P(0.7, 0.45), P(0.6, 0.4), P(0.7, 0.45)), opcionesDe('Cuervo')).recto, true)
  const lever = medir('lever', lado(P(0.4, 0.5), P(0.4, 0.4), P(0.4, 0.3), P(0.7, 0.52), P(0.9, 0.52), P(1.1, 0.52)))
  assert.ok(lever.postura && lever.recto)
  assert.equal(medir('lever', lado(P(0.4, 0.5), P(0.4, 0.4), P(0.4, 0.3), P(0.45, 0.8), P(0.45, 1.0), P(0.45, 1.2))).postura, false, 'colgado vertical no es lever')
  const flag = lado(P(0.4, 0.5), P(0.35, 0.4), P(0.3, 0.3), P(0.7, 0.5), P(0.9, 0.5), P(1.1, 0.5)); flag.img[14] = flag.mundo[14] = P(0.38, 0.58); flag.img[16] = flag.mundo[16] = P(0.36, 0.66)
  const bandera = medir('bandera', flag)
  assert.ok(bandera.postura && bandera.recto)
  const g = medir('generico', lado(P(0, 0), P(0, 0.25), P(0.25, 0.25), P(0, 0.5), P(0, 0.9), P(0, 1.3)))
  assert.equal(g.canales.length, 12); assert.equal(Math.round(g.canales[0]), 90)
  assert.ok(medir('quieto', lado(P(0, 0), P(0, 0.25), P(0.25, 0.25), P(0, 0.5), P(0, 0.9), P(0, 1.3))).pts.length === 26)
  const G = a => ({ visto: true, postura: true, recto: true, ang: 180, canales: [a, a, 170, 170, 150, 150, 30, 30, 100, 100, 0, 0] })
  const curl = (t0, angs = [170, 150, 120, 90, 60, 40, 40, 60, 90, 120, 150, 170, 170], dt = 100) => angs.map((a, i) => [G(a), t0 + i * dt])
  const run = (ej, frames, kind) => frames.reduce((c, [m, t]) => pasoMedida(c, m, t), nuevoConteo(ej, kind))
  assert.equal(run('Curl de toalla superior', [...curl(0), ...curl(1500), ...curl(3000)]).reps, 3)
  const mediaG = run('Curl de toalla superior', [...curl(0), ...curl(1500), ...curl(3000, [170, 140, 100, 100, 100, 140, 170, 170])])
  assert.equal(mediaG.reps, 2); assert.equal(mediaG.aviso, 'baja')
  assert.equal(run('Curl de toalla superior', Array.from({ length: 60 }, (_, i) => [G(i % 2 ? 166 : 174), i * 100])).reps, 0, 'temblar no cuenta')
  assert.equal(run('Curl de toalla superior', [...curl(0), ...curl(1500, [170, 40, 40, 170, 170], 60)]).aviso, 'rapido')
  assert.equal(run('Curl de toalla superior', [[null, 0], [{ visto: false, postura: false, recto: false, ang: 0 }, 100]]).aviso, 'acomodate')
  const Q = (dx) => ({ visto: true, postura: true, recto: true, ang: 180, pts: Array.from({ length: 26 }, (_, i) => i % 2 ? 0.5 : 0.3 + dx), esc: 0.3 })
  const quieto = run('Aguante isométrico de abs', Array.from({ length: 31 }, (_, i) => [Q(0), i * 200]), 'seconds')
  assert.ok(quieto.segundos >= 4 && quieto.segundos <= 5, String(quieto.segundos))
  const moviendo = run('Aguante isométrico de abs', Array.from({ length: 31 }, (_, i) => [Q(i * 0.02), i * 200]), 'seconds')
  assert.equal(moviendo.segundos, 0)
  assert.equal(moviendo.aviso, 'posicion')
}
{
  const C = moduleOf('conteo')
  const P = (x, y, v = 1) => ({ x, y, z: 0, v })
  const cuerpo = (o) => { const pts = Array.from({ length: 33 }, () => P(0.5, 0.5, 0)); for (const [i, p] of Object.entries(o)) pts[i] = p; return { img: pts, mundo: pts, aspecto: 1 } }
  const ambos = (i, p) => ({ [i]: p, [i + 1]: p })
  const forma = (sh, el, wr, hp, kn, an, extra = {}) => cuerpo({ 0: P(sh.x - 0.06, sh.y - 0.02), ...ambos(11, sh), ...ambos(13, el), ...ambos(15, wr), ...ambos(23, hp), ...ambos(25, kn), ...ambos(27, an), ...ambos(29, P(an.x + 0.02, an.y)), ...ambos(31, P(an.x + 0.04, an.y)), ...extra })
  const codos = forma(P(0.3, 0.6), P(0.3, 0.75), P(0.45, 0.75), P(0.6, 0.62), P(0.75, 0.66), P(0.9, 0.7))
  const m1 = C.medir('plancha', codos, C.opcionesDe('Plancha'))
  assert.ok(m1.postura && m1.recto, 'plancha en codos cuenta')
  const acostado = forma(P(0.3, 0.74), P(0.38, 0.76), P(0.45, 0.76), P(0.6, 0.75), P(0.75, 0.75), P(0.9, 0.76))
  assert.equal(C.medir('plancha', acostado, C.opcionesDe('Plancha')).postura, false, 'acostado en el piso no cuenta')
  const rodillas = forma(P(0.3, 0.6), P(0.3, 0.75), P(0.45, 0.75), P(0.55, 0.65), P(0.68, 0.75), P(0.85, 0.75))
  assert.equal(C.medir('plancha', rodillas, C.opcionesDe('Plancha')).recto, false, 'con las rodillas en el piso no cuenta')
  const alta = forma(P(0.3, 0.5), P(0.3, 0.62), P(0.3, 0.75), P(0.6, 0.58), P(0.75, 0.64), P(0.9, 0.7))
  assert.ok(C.medir('plancha', alta, C.opcionesDe('Plancha con brazos estirados')).postura, 'plancha con brazos estirados cuenta')
  assert.equal(C.medir('plancha', codos, C.opcionesDe('Plancha con brazos estirados')).postura, false, 'en codos no vale como brazos estirados')
  const vale = (m) => m.visto && m.postura && m.recto
  const esfinge = forma(P(0.3, 0.6), P(0.3, 0.75), P(0.45, 0.76), P(0.6, 0.72), P(0.75, 0.74), P(0.9, 0.75))
  assert.equal(vale(C.medir('plancha', esfinge, C.opcionesDe('Plancha'))), false, 'con la cadera en el piso no cuenta')
  const hincado = forma(P(0.3, 0.6), P(0.3, 0.75), P(0.45, 0.75), P(0.6, 0.68), P(0.8, 0.745), P(0.97, 0.73))
  assert.equal(vale(C.medir('plancha', hincado, C.opcionesDe('Plancha'))), false, 'apoyado en las rodillas no cuenta aunque el muslo quede casi recto')
  const altaHincado = forma(P(0.3, 0.5), P(0.3, 0.62), P(0.3, 0.75), P(0.6, 0.62), P(0.78, 0.745), P(0.95, 0.72))
  assert.equal(vale(C.medir('plancha', altaHincado, C.opcionesDe('Plancha con brazos estirados'))), false, 'brazos estirados con las rodillas en el piso no cuenta')
  const caida = forma(P(0.3, 0.5), P(0.3, 0.62), P(0.3, 0.75), P(0.6, 0.71), P(0.75, 0.72), P(0.9, 0.73))
  assert.equal(vale(C.medir('plancha', caida, C.opcionesDe('Plancha con brazos estirados'))), false, 'con la cadera caída no cuenta')
  const frente = (o, hondo = {}) => { const pts = Array.from({ length: 33 }, () => P(0.5, 0.95, 0)); for (const [i, p] of Object.entries(o)) pts[i] = p; const mundo = pts.map((p, i) => i in hondo ? { ...p, z: hondo[i] } : p); return { img: pts, mundo, aspecto: 1 } }
  const cara = { 0: P(0.5, 0.45), 11: P(0.35, 0.4), 12: P(0.65, 0.4), 13: P(0.36, 0.6), 14: P(0.64, 0.6) }
  assert.ok(vale(C.medir('plancha', frente({ ...cara, 15: P(0.42, 0.63), 16: P(0.58, 0.63) }), C.opcionesDe('Plancha'))), 'de frente en codos cuenta')
  assert.ok(vale(C.medir('plancha', frente({ ...cara, 15: P(0.42, 0.63), 16: P(0.58, 0.63), 23: P(0.4, 0.55), 24: P(0.6, 0.55) }, { 23: 0.5, 24: 0.5 }), C.opcionesDe('Plancha'))), 'de frente con la cadera atrás de los hombros cuenta')
  assert.equal(C.medir('plancha', frente({ ...cara, 15: P(0.37, 0.8), 16: P(0.63, 0.8) }), C.opcionesDe('Plancha')).postura, false, 'de pie o sentado con los brazos colgando no cuenta')
  assert.equal(C.medir('plancha', frente({ ...cara, 15: P(0.42, 0.63), 16: P(0.58, 0.63), 23: P(0.4, 0.8), 24: P(0.6, 0.8) }), C.opcionesDe('Plancha')).postura, false, 'sentado de frente con la cadera abajo no cuenta')
  assert.equal(C.medir('plancha', frente({ ...cara, 13: P(0.36, 0.6), 14: P(0.64, 0.6), 15: P(0.37, 0.8), 16: P(0.63, 0.8), 23: P(0.4, 0.8), 24: P(0.6, 0.8) }), C.opcionesDe('Plancha con brazos estirados')).postura, false, 'de pie con los brazos estirados abajo no cuenta')
  assert.equal(C.opcionesDe('Plancha con brazos estirados').estirados, true)
  assert.ok(C.CAMARA.some(e => e.name === 'Plancha con brazos estirados' && e.kind === 'seconds'))
  assert.match(C.comoDe('Plancha con brazos estirados', 'plancha'), /Brazos estirados/)
  const enPiso = forma(P(0.4, 0.55), P(0.4, 0.65), P(0.4, 0.75), P(0.6, 0.5), P(0.55, 0.45), P(0.62, 0.75))
  const base = C.calibrar(C.nuevoConteo('Tuck planche'), enPiso).base
  assert.ok(base && Math.abs(base.pie - 0.75) < 1e-9 && base.largo > 0.1, 'mide el piso al terminar la cuenta')
  assert.equal(C.medir('planche', enPiso, C.opcionesDe('Tuck planche'), base).postura, false, 'pies en el piso con rodillas arriba no cuenta')
  const arriba = forma(P(0.4, 0.55), P(0.4, 0.65), P(0.4, 0.75), P(0.6, 0.52), P(0.55, 0.5), P(0.62, 0.6))
  assert.ok(C.medir('planche', arriba, C.opcionesDe('Tuck planche'), base).postura, 'con los pies despegados sí cuenta')
  const sinPies = cuerpo({ 0: P(0.34, 0.53), ...ambos(11, P(0.4, 0.55)), ...ambos(13, P(0.4, 0.65)), ...ambos(15, P(0.4, 0.75)), ...ambos(23, P(0.6, 0.5)), ...ambos(25, P(0.55, 0.45)) })
  assert.equal(C.medir('planche', sinPies, C.opcionesDe('Tuck planche')).postura, false, 'si no ve los pies no cuenta')
  assert.ok(C.esSkill('planche') && C.esSkill('lever') && !C.esSkill('plancha'))
}
ok('aguantes: plancha en codos y con brazos estirados por separado, acostado, con la cadera o las rodillas en el piso o sentado de frente no cuenta, tuck planche mide el piso y solo cuenta con los pies despegados')

{
  const C = moduleOf('conteo')
  const P = (x, y, v = 1) => ({ x, y, z: 0, v })
  const arma = (o) => { const pts = Array.from({ length: 33 }, () => P(0.5, 0.95, 0)); for (const [i, p] of Object.entries(o)) pts[i] = p; return { img: pts, mundo: pts, aspecto: 1 } }
  const ambos = (i, p) => ({ [i]: p, [i + 1]: p })
  const Y = (m) => 0.8 - m * 0.35
  const lado = (cadera, rodilla, tobillo = 0.09) => arma({ 0: P(0.24, Y(0.32)), ...ambos(11, P(0.3, Y(0.3))), ...ambos(13, P(0.3, Y(0.04))), ...ambos(15, P(0.18, Y(0.03))), ...ambos(23, P(0.475, Y(cadera))), ...ambos(25, P(0.65, Y(rodilla))), ...ambos(27, P(0.8075, Y(tobillo))), ...ambos(29, P(0.82, Y(tobillo))), ...ambos(31, P(0.84, Y(0.02))) })
  const gira = (c, g) => { const r = g * Math.PI / 180, f = (p) => ({ ...p, x: 0.5 + (p.x - 0.5) * Math.cos(r) - (p.y - 0.75) * Math.sin(r), y: 0.75 + (p.x - 0.5) * Math.sin(r) + (p.y - 0.75) * Math.cos(r) }); return { ...c, img: c.img.map(f), mundo: c.mundo.map(f) } }
  const vale = (m) => m.visto && m.postura && m.recto
  const op = C.opcionesDe('Plancha')
  const recta = lado(0.228, 0.155), baja = lado(0.17, 0.13), esfinge = lado(0.11, 0.05, 0.06), hincado = lado(0.175, 0.05, 0.06)
  for (const g of [0, -15, 15]) {
    assert.ok(vale(C.medir('plancha', gira(recta, g), op)), `plancha recta de lado cuenta con el teléfono a ${g} grados`)
    assert.ok(vale(C.medir('plancha', gira(baja, g), op)), `cadera un poco baja pero recta cuenta a ${g} grados`)
    assert.equal(C.medir('plancha', gira(esfinge, g), op).falla, 'cadera', `esfinge no cuenta y pide subir la cadera a ${g} grados`)
    assert.equal(C.medir('plancha', gira(hincado, g), op).falla, 'rodillas', `rodillas en el piso no cuenta y pide despegarlas a ${g} grados`)
  }
  assert.equal(C.medir('plancha', lado(0.45, 0.25), op).falla, 'alta', 'cadera muy alta pide bajarla')
  const corre = (ej, cuadros) => cuadros.reduce((c, f, i) => C.paso(c, f, i * 200), C.nuevoConteo(ej, 'seconds'))
  const orilla = lado(0.1326, 0.155)
  assert.equal(vale(C.medir('plancha', orilla, op)), false, 'cadera en la orilla no arranca el tiempo')
  assert.ok(vale(C.medir('plancha', orilla, op, undefined, true)), 'pero si ya estabas en plancha no la pausa')
  const sigue = corre('Plancha', [...Array(10).fill(recta), ...Array(25).fill(orilla)])
  assert.ok(sigue.segundos >= 6 && sigue.aviso === null, `ya adentro, temblar en la orilla no pausa (${sigue.segundos} s)`)
  assert.equal(corre('Plancha', Array(25).fill(orilla)).segundos, 0)
  const cae = corre('Plancha', [...Array(10).fill(recta), ...Array(10).fill(esfinge)])
  assert.equal(cae.aviso, 'cadera', 'si bajas la cadera al piso se pausa y lo dice')
  assert.match(C.AVISOS_AGUANTE.cadera, /Sube la cadera/); assert.match(C.AVISOS_AGUANTE.rodillas, /rodillas/); assert.match(C.AVISOS_AGUANTE.pies, /pies/); assert.match(C.AVISOS_AGUANTE.extiende, /brazos/)
  const cara = { 0: P(0.5, 0.45), 11: P(0.35, 0.4), 12: P(0.65, 0.4), 13: P(0.36, 0.6), 14: P(0.64, 0.6), 15: P(0.42, 0.63), 16: P(0.58, 0.63) }
  const piernas = (rod, tob) => ({ 23: P(0.42, 0.53), 24: P(0.58, 0.53), 25: P(0.45, rod), 26: P(0.55, rod), 27: P(0.47, tob), 28: P(0.53, tob) })
  const deFrente = arma({ ...cara, ...piernas(0.57, 0.61) })
  assert.ok(vale(C.medir('plancha', deFrente, op)), 'de frente con cadera y piernas a la vista cuenta (antes la medía como si fuera de lado)')
  assert.equal(C.medir('plancha', arma({ ...cara, ...piernas(0.62, 0.61) }), op).falla, 'rodillas', 'de frente con las rodillas abajo de los tobillos no cuenta')
  assert.equal(C.medir('plancha', arma({ 0: P(0.5, 0.6), 11: P(0.35, 0.58), 12: P(0.65, 0.58), 13: P(0.36, 0.62), 14: P(0.64, 0.62), 15: P(0.42, 0.63), 16: P(0.58, 0.63) }), op).falla, 'cadera', 'de frente acostado en el piso no cuenta')
  const parejo = arma({ ...cara, ...piernas(0.61, 0.61) })
  assert.equal(vale(C.medir('plancha', parejo, op)), false)
  const frenteSigue = corre('Plancha', [...Array(10).fill(deFrente), ...Array(15).fill(parejo)])
  assert.ok(frenteSigue.segundos >= 4 && frenteSigue.aviso === null, 'de frente, ya adentro, una rodilla mal vista no pausa')

  const tuck = (o = {}) => arma({ 0: P(0.34, 0.53), ...ambos(11, P(0.4, 0.55)), ...ambos(13, P(0.4, 0.65)), ...ambos(15, P(0.4, 0.75)), ...ambos(23, P(0.6, 0.4)), ...ambos(25, P(0.55, 0.42)), ...ambos(27, P(0.62, 0.55)), ...ambos(29, P(0.64, 0.55)), ...ambos(31, P(0.66, 0.6)), ...o })
  const opT = C.opcionesDe('Tuck planche')
  assert.equal(opT.tuck, true); assert.equal(C.opcionesDe('Planche').tuck, false)
  assert.ok(vale(C.medir('planche', tuck(), opT)), 'tuck planche con la cadera más alta que los hombros cuenta')
  assert.equal(C.medir('planche', tuck(), C.opcionesDe('Planche')).postura, false, 'en planche completa sí se pide el cuerpo horizontal')
  assert.ok(vale(C.medir('planche', tuck({ 14: P(0.48, 0.65, 0.6), 12: P(0.4, 0.55, 0.6), 16: P(0.4, 0.75, 0.6) }), opT)), 'el brazo de atrás mal visto no la tumba')
  assert.equal(C.medir('planche', tuck({ ...ambos(13, P(0.47, 0.65)) }), opT).falla, 'extiende', 'brazos doblados pide estirarlos')
  const plano = arma({ 0: P(0.34, 0.53), ...ambos(11, P(0.4, 0.55)), ...ambos(13, P(0.4, 0.65)), ...ambos(15, P(0.4, 0.75)), ...ambos(23, P(0.6, 0.5)), ...ambos(25, P(0.55, 0.45)), ...ambos(27, P(0.62, 0.75)), ...ambos(29, P(0.64, 0.75)), ...ambos(31, P(0.66, 0.76)) })
  const baseT = C.calibrar(C.nuevoConteo('Tuck planche'), plano).base
  assert.ok(Math.abs(baseT.pie - 0.75) < 1e-9, 'el piso se mide con tobillos y talones, no con la punta')
  const puntas = tuck({ ...ambos(27, P(0.62, 0.62)), ...ambos(29, P(0.64, 0.62)), ...ambos(31, P(0.66, 0.74)) })
  assert.ok(vale(C.medir('planche', puntas, opT, baseT)), 'con las puntas colgando hacia el piso cuenta')
  assert.equal(C.medir('planche', plano, opT, baseT).falla, 'pies', 'con los pies en el piso pide despegarlos')
  const oculto = (f) => ({ ...f, img: f.img.map((p, i) => [27, 28, 29, 30, 31, 32].includes(i) ? { ...p, v: 0.1 } : p) })
  assert.equal(C.medir('planche', oculto(tuck()), opT).postura, false, 'sin ver los pies no arranca')
  const tSigue = [...Array(10).fill(tuck()), ...Array(10).fill(oculto(tuck()))].reduce((c, f, i) => C.paso(c, f, i * 200), C.calibrar(C.nuevoConteo('Tuck planche'), plano))
  assert.ok(tSigue.segundos >= 3 && tSigue.aviso === null, 'si ya estabas arriba y se tapan los pies, sigue contando')
}
ok('plancha y tuck planche: de frente con las piernas a la vista ya no se mide como de lado, de lado se mide contra el piso aunque el teléfono esté chueco, ya adentro tolera la orilla, avisos que dicen qué falla (cadera, rodillas, pies, brazos), tuck con la cadera alta, brazo de atrás mal visto y puntas colgando')

{
  const duolingo = ['58cc02', '46a302', '89e219', '7ac70c', '79e02a']
  const archivos = ['src/tokens.css', 'src/lib/widget.ts', 'src/bambu.css', 'src/duo.css', 'index.html'].map(f => path.join(__dirname, '..', f)).filter(f => fs.existsSync(f))
  for (const f of archivos) { const t = fs.readFileSync(f, 'utf8').toLowerCase(); for (const h of duolingo) assert.ok(!t.includes('#' + h), `${path.basename(f)} todavía trae el verde #${h} de Duolingo`) }
  const tokens = fs.readFileSync(path.join(__dirname, '../src/tokens.css'), 'utf8')
  assert.match(tokens, /--d-green: #37cb69/, 'el verde es el de la paleta de Gael')
}
ok('verde propio: ningún verde de Duolingo en la paleta ni en el widget, verde de la paleta de Gael')

{
  const A = moduleOf('armar')
  const R = moduleOf('rutina')
  const nombres = (w) => w.flatMap(rt => rt ? rt.items.map(i => i.name) : [])
  const puede = (equipo) => (n) => { const o = A.OPCIONES.find(x => x.name === n); return o && o.equipo.every(e => e === 'nada' || equipo.includes(e)) }
  const casa = A.armarSemana({ equipo: ['nada'], dias: 3, minutos: 30, nivel: 'empiezo' })
  assert.deepEqual(casa.map(rt => rt ? rt.title : null), ['Torso', null, 'Pierna y core', null, 'Cuerpo completo', null, null], '3 días: torso, pierna y cuerpo completo con descanso entre medio')
  assert.ok(nombres(casa).every(puede(['nada'])), 'solo con el piso no pone nada que necesite equipo')
  assert.ok(casa.every(rt => !rt || (rt.items.length >= 3 && rt.items.length <= 5 && rt.rounds === 3)), '30 minutos: hasta 5 ejercicios y 3 rondas')
  assert.ok(casa.every(rt => !rt || new Set(rt.items.map(i => i.name)).size === rt.items.length), 'ningún ejercicio se repite el mismo día')
  const barra = A.armarSemana({ equipo: ['nada', 'barra', 'silla'], dias: 4, minutos: 45, nivel: 'entreno' })
  assert.ok(nombres(barra).some(n => /Dominada|Chin ups|australianas/.test(n)), 'con barra entra un jalón de barra')
  assert.ok(nombres(barra).every(puede(['nada', 'barra', 'silla'])))
  assert.deepEqual(barra.map(rt => !!rt), [true, true, false, true, true, false, false])
  assert.ok(barra.every(rt => !rt || rt.items.length <= 7))
  assert.notDeepEqual(barra[0].items.map(i => i.name), barra[3].items.map(i => i.name), 'el segundo día de torso varía los ejercicios')
  const corto = A.armarSemana({ equipo: ['nada'], dias: 2, minutos: 15, nivel: 'empiezo' })
  assert.deepEqual(corto.map(rt => !!rt), [true, false, false, true, false, false, false])
  assert.ok(corto.every(rt => !rt || (rt.items.length <= 3 && rt.rounds === 2)), '15 minutos: 3 ejercicios y 2 rondas')
  assert.equal(A.armarSemana({ equipo: ['nada'], dias: 6, minutos: 30, nivel: 'empiezo' }).filter(Boolean).length, 6)
  const empuje = (nivel) => A.armarSemana({ equipo: ['nada', 'silla', 'pared'], dias: 3, minutos: 30, nivel })[0].items[0]
  const nivelDe = (n) => A.OPCIONES.find(o => o.name === n).level
  assert.ok(nivelDe(empuje('avanzado').name) > nivelDe(empuje('empiezo').name), 'avanzado pone una versión más difícil que principiante')
  const cambios = A.cambiosPara('Lagartija normal', ['nada'], 'reps')
  assert.ok(cambios.some(c => c.opcion.name === 'Lagartija con rodillas' && c.etiqueta === 'Más fácil'))
  assert.ok(cambios.some(c => c.opcion.name === 'Lagartija diamante' && c.etiqueta === 'Más difícil'))
  assert.ok(cambios.every(c => puede(['nada'])(c.opcion.name)), 'solo ofrece cambios que puedes hacer con tu equipo')
  assert.ok(A.cambiosPara('Muscle up', ['nada'], 'reps').length > 0, 'un ejercicio propio también se puede cambiar')
  const plan = { deadline: '19:00', lock: false, restSeconds: 60, week: casa }
  const cambiado = A.cambiarEnSemana(plan, casa[0].items[0].name, A.OPCIONES.find(o => o.name === 'Lagartija normal'))
  assert.ok(nombres(cambiado.week).includes('Lagartija normal') && !nombres(cambiado.week).includes(casa[0].items[0].name), 'se cambia en todos los días')
  assert.equal(cambiado.week[0].items[0].id, casa[0].items[0].id, 'conserva su lugar en la rutina')
  const sinNada = casa[0].items.reduce((p, it) => A.quitarDeSemana(p, it.name), plan)
  assert.equal(sinNada.week[0], null, 'si quitas todos los de un día, queda de descanso')
  assert.deepEqual(A.semanaVacia().week, [null, null, null, null, null, null, null])
  assert.equal(A.semanaVacia().lock, false, 'una cuenta nueva no arranca con las redes bloqueadas')
  assert.ok(nombres(casa).every(n => R.label({ name: n, kind: 'reps', target: 1 })), 'cada ejercicio armado se muestra en la rutina')
}
ok('rutina armada por Bambú: días, tiempo, nivel y equipo, sin repetir ejercicios, cambiar por uno más fácil o más difícil en todos los días, quitar y cuenta nueva sin rutina ni candado')

{
  const A = moduleOf('armar')
  const L = moduleOf('lectura')
  const rt = { title: 'Torso', rounds: 3, items: [{ id: 'w', name: 'Muscle up', kind: 'reps', target: 2, when: 'before' }, ...['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(id => ({ id, name: `Ej ${id}`, kind: 'reps', target: 10 })), { id: 'z', name: 'Colgarse', kind: 'seconds', target: 30, when: 'after' }] }
  const quince = A.recortar(rt, 15), treinta = A.recortar(rt, 30)
  assert.deepEqual(quince.items.map(i => i.id), ['a', 'b', 'c'], '15 min: los 3 primeros del circuito, sin los de antes y al final')
  assert.equal(quince.rounds, 2)
  assert.deepEqual(treinta.items.map(i => i.id), ['a', 'b', 'c', 'd', 'e'])
  assert.equal(treinta.rounds, 3)
  assert.equal(A.recortar(rt, 0), rt, 'completa no cambia nada')
  assert.ok(A.minutosDe(quince, 60) < A.minutosDe(treinta, 60) && A.minutosDe(treinta, 60) < A.minutosDe(rt, 60))
  assert.ok(A.minutosDe(quince, 60) >= 8 && A.minutosDe(quince, 60) <= 16, String(A.minutosDe(quince, 60)))
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'K', onboardingComplete: true } })
  const dia = '2026-11-26'
  const leida = L.markBible(base, dia, [{ book: 1, chapter: 1 }, { book: 1, chapter: 2 }])
  assert.equal(leida.bible.filter(m => m.day === dia).length, 2, 'marca los capítulos de la Biblia de hoy')
  assert.equal(leida.reading.at(-1).title, L.BIBLIA)
  const parcial = L.markBible(base, dia, [{ book: 43, chapter: 3 }], '1 al 16')
  assert.equal(parcial.bible[0].verses, '1 al 16', 'con versículos queda como lectura parcial')
  assert.equal(L.markBible(base, dia, []), base)
}
ok('sesión de 15 o 30 minutos sobre tu propia rutina y Biblia en el registro rápido (capítulos y versículos)')



ok('cámara para todo: variantes (diamante, arqueras, abiertas, inclinadas…), planche, lever y bandera con postura, cualquier otro ejercicio aprende su recorrido y los aguantes cuentan solo quieto')

ok('cámara: medidor de profundidad, media repetición vale cero, ritmo y cuerpo recto; lagartijas de frente por caída de hombros; plancha de frente y con tolerancia; 17 familias con variantes; dominadas con la barbilla arriba')

{
  const mi = moduleOf('minutos')
  const { logSet } = moduleOf('rutina')
  const day = '2026-11-25'
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'x', onboardingComplete: true }, settings: { minLibres: 0 } })
  const record = mi.conCamara(base, day, 'Lagartijas', 'reps', 40, 500)
  assert.equal(record.sets.at(-1).note, 'camara')
  assert.equal(mi.ganados(record, day), 20, 'cualquier ejercicio con cámara da minutos (rutina, Libre, retos)')
  assert.equal(moduleOf('libre').records(record, undefined, true).get('Lagartijas').best, 40)
  let d = mi.conCamara(base, day, 'Lagartijas', 'reps', 11, 1000, true)
  assert.equal(d.sets.at(-1).note, 'redes'); assert.equal(d.sets.at(-1).reps, 11)
  assert.equal(mi.ganados(d, day), 5)
  assert.equal(moduleOf('libre').records(d, undefined, true).get('Lagartijas').best, 11, 'lo de Redes también cuenta como récord con cámara')
  d = mi.conCamara(d, day, 'Lagartijas', 'reps', 1, 2000, true)
  assert.equal(mi.ganados(d, day), 6)
  d = mi.conCamara(d, day, 'Dominadas', 'reps', 3, 3000, true)
  d = mi.conCamara(d, day, 'Plancha', 'seconds', 45, 4000, true)
  assert.equal(d.sets.at(-1).seconds, 45)
  assert.equal(mi.ganados(d, day), 14)
  d = mi.conCamara(d, day, 'Sentadillas', 'reps', 80, 4500)
  assert.equal(mi.ganados(d, day), 34, 'la cámara fuera de Redes también suma')
  d = logSet(d, day, { id: 'x', name: 'Lagartijas', kind: 'reps', target: 10 }, 50)
  assert.equal(mi.ganados(d, day), 34, 'lo anotado a mano no da minutos')
  d = { ...d, activities: [...d.activities, mi.paseActivity(day, 'instagram', 10)] }
  assert.equal(mi.gastados(d, day), 10); assert.equal(mi.saldo(d, day), 24)
  d = normalizeData(d)
  assert.equal(mi.saldo(d, day), 24)
  assert.equal(mi.saldo(d, '2026-11-26'), 0)
  assert.deepEqual(mi.semanaMinutos(d, '2026-11-26'), { ganados: 34, gastados: 10 })
  d = { ...d, activities: [...d.activities, mi.paseActivity(day, 'tiktok', 30)] }
  assert.equal(mi.saldo(d, day), 0)
  const libre = normalizeData({ ...d, settings: { ...d.settings, minLibres: undefined } })
  assert.equal(mi.libresDe(libre), 60, 'una hora libre al día por defecto')
  assert.equal(mi.saldo(libre, day), 54); assert.equal(mi.saldo(libre, '2026-11-26'), 60, 'la hora libre vuelve cada día')
  assert.equal(mi.saldo(normalizeData({ ...d, settings: { ...d.settings, minLibres: 90 } }), '2026-11-26'), 90)
  assert.equal(normalizeData({ ...d, settings: { ...d.settings, minLibres: 999 } }).settings.minLibres, undefined, 'minutos libres raros se ignoran')
  assert.deepEqual(mi.siguienteMinuto('Lagartijas', 5), { min: 2, faltan: 1 })
  assert.deepEqual(mi.siguienteMinuto('Sentadillas', 5), { min: 1, faltan: 3 })
  assert.deepEqual(mi.siguienteMinuto('Plancha', 25), { min: 1, faltan: 15 })
  assert.deepEqual(['Lagartijas', 'Sentadillas', 'Dominadas', 'Plancha'].map(n => mi.faltan(n, 5)), [10, 20, 3, 100])
  assert.equal(mi.tasaTexto('Dominadas'), '1 dominada = 2 min')
  assert.equal(mi.tasaTexto('Plancha'), '20 s de plancha = 1 min')
  assert.equal(mi.tasaTexto('Sentadillas'), '4 sentadillas = 1 min')
  assert.equal(mi.tasaTexto('Chin ups'), '1 chin up = 2 min')
  assert.equal(mi.minutosDe('Lagartijas diamante', 4), 2)
  assert.equal(mi.minutosDe('Correr 5 km o bici', 10), 0)
  assert.equal(mi.minutosDe('Russian twist', 8), 2)
  assert.equal(mi.minutosDe('Lagartijas arqueras', 2), 2)
  assert.equal(mi.minutosDe('Lagartijas en rodillas', 4), 1)
  assert.equal(mi.minutosDe('Fondos en banco', 4), 1)
  assert.equal(mi.minutosDe('Dominadas arqueras', 1), 4)
  assert.equal(mi.minutosDe('Tuck planche', 10), 2)
  assert.equal(mi.minutosDe('Front lever', 5), 1)
  assert.equal(mi.tasaCorta('Lagartijas arqueras'), '1 rep = 1 min')
  assert.deepEqual(['Lagartijas arqueras', 'Elevaciones de piernas colgado', 'Toes to bar', 'Pseudo planche push ups', 'Lagartijas a una mano'].map(n => mi.tasaTexto(n).split(' = ')[0]), ['1 lagartija arquera', '1 elevación de piernas colgado', '1 toes to bar', '1 pseudo planche push up', '1 lagartija a una mano'])
  assert.equal(mi.minutosDe('L sit', 30), 3)
  assert.equal(mi.minutosDe('Jumping jacks', 12), 2)
  assert.equal(mi.minutosDe('Burpees', 3), 3)
  assert.equal(mi.minutosDe('Handstand push up', 2), 4)
  const ms = Date.UTC(2026, 10, 25, 3, 7, 9)
  const txt = mi.hastaTexto(ms)
  assert.match(txt, /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/)
  assert.equal(new Date(txt.replace(' ', 'T')).getTime(), ms, 'hora local del teléfono, sin zona')
  const llave = mi.nuevaLlave()
  assert.match(llave, /^[A-Za-z0-9]{18}$/)
  assert.equal(normalizeData({ ...base, settings: { ...base.settings, candado: { llave } } }).settings.candado.llave, llave)
  assert.equal(normalizeData({ ...base, settings: { ...base.settings, candado: { llave: 'mala llave' } } }).settings.candado, undefined)
}
{
  const R = moduleOf('rutina')
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'K', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, train: { week: [null, { title: 'Espalda', rounds: 3, items: [
    { id: 'a', name: 'Dominadas lentas', kind: 'reps', target: 5, rounds: 5 }, { id: 'b', name: 'Chin ups lentas', kind: 'reps', target: 5 }, { id: 'c', name: 'Curl de toalla inferior', kind: 'reps', target: 15 }, { id: 'd', name: 'Muscle up', kind: 'reps', target: 2 }] }, null, null, null, null, null], deadline: '19:00', lock: true, restSeconds: 60 } } })
  const hecho = normalizeData(R.ajustarRutina2611(base))
  assert.deepEqual(hecho.settings.train.week[1].items.map(i => [i.name, i.target]), [['Dominadas', 7], ['Chin ups', 7], ['Curl de toalla inferior', 20], ['Muscle up', 2]])
  assert.equal(hecho.settings.train.week[1].items[0].rounds, 5)
  assert.equal(hecho.settings.rutina2611, true)
  const nueva = R.kikiWeek().week.flatMap(r => r ? r.items : [])
  assert.ok(nueva.some(i => i.name === 'Dominadas' && i.target === 7) && nueva.some(i => i.name === 'Chin ups' && i.target === 7) && nueva.some(i => i.name === 'Curl de toalla inferior' && i.target === 20))
  assert.ok(!nueva.some(i => /lentas$/.test(i.name) && /^(Dominadas|Chin ups)/.test(i.name)))
  const conToques = normalizeData({ ...EMPTY_DATA, profile: { name: 'K', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, train: { week: [{ title: 'Empuje', rounds: 3, items: [{ id: 't', name: 'Handstand toque de hombros', kind: 'reps', target: 3, quiet: '2026-11-20' }, { id: 'f', name: 'Fondos', kind: 'reps', target: 10 }] }, null, null, { title: 'Empuje B', rounds: 3, items: [{ id: 't2', name: 'Handstand toque de hombros', kind: 'reps', target: 3 }] }, null, null, null] } } })
  const toques = normalizeData(R.toquesA7(conToques))
  assert.deepEqual(toques.settings.train.week.flatMap(r => r ? r.items.map(i => [i.name, i.target]) : []), [['Handstand toque de hombros', 7], ['Fondos', 10], ['Handstand toque de hombros', 7]], 'toque de hombros pasa de 3 a 7 en todos los días')
  assert.equal(toques.settings.train.week[0].rounds, 3, 'las series no cambian')
  assert.equal(toques.settings.toques2611, true)
  assert.equal(R.label(toques.settings.train.week[0].items[0]), '7 reps')
  assert.ok(nueva.filter(i => i.name === 'Handstand toque de hombros').every(i => i.target === 7) && nueva.some(i => i.name === 'Handstand toque de hombros'), 'la rutina nueva ya trae 7')
  const conHspu = normalizeData({ ...EMPTY_DATA, profile: { name: 'K', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, train: { week: [null, null, null, { title: 'Empuje B', rounds: 3, items: [{ id: 'h', name: 'Handstand push up con pared', kind: 'reps', target: 5 }, { id: 'p', name: 'Pike push ups', kind: 'reps', target: 5 }] }, null, null, null] } } })
  const hspu = normalizeData(R.hspuA3(conHspu))
  assert.deepEqual(hspu.settings.train.week[3].items.map(i => [i.name, i.target]), [['Handstand push up con pared', 3], ['Pike push ups', 5]], 'handstand push up pasa de 5 a 3 y lo demás no cambia')
  assert.equal(hspu.settings.hspu2611, true)
  const empujeB = normalizeData({ ...EMPTY_DATA, profile: { name: 'K', onboardingComplete: true }, sets: [{ id: 's1', day: '2026-11-24', exercise: 'Parado de cabeza', seconds: 20, at: 1 }], settings: { ...EMPTY_DATA.settings, train: { week: [null, null, null, { title: 'Empuje B', rounds: 3, items: [{ id: 'h', name: 'Handstand push up con pared', kind: 'reps', target: 5 }, { id: 'c', name: 'Parado de cabeza', kind: 'seconds', target: 20 }, { id: 'p', name: 'Pike push ups', kind: 'reps', target: 5 }] }, null, null, null] } } })
  const sinEllos = normalizeData(R.quitar2611(R.hspuA3(empujeB)))
  assert.deepEqual(sinEllos.settings.train.week[3].items.map(i => [i.id, i.name]), [['p', 'Pike push ups']], 'quita parado de cabeza y handstand push up de tu rutina y deja lo demás')
  assert.equal(sinEllos.settings.quitar2611, true)
  assert.equal(sinEllos.sets.length, 1, 'tu historial de esos ejercicios no se borra')
  assert.ok(!nueva.some(i => R.QUITADOS_2611.includes(i.name)), 'la rutina nueva ya no los trae')
  assert.ok(R.CATALOG.some(c => c[0] === 'Parado de cabeza') && R.CATALOG.some(c => c[0] === 'Handstand push up con pared'), 'siguen en la lista por si los quieres agregar después')
}
ok('rutina de Kiki: dominadas y chin ups normales a 7, curl de toalla inferior a 20, una sola vez')

{
  const R = moduleOf('rutina')
  const plan = R.kikiWeek()
  assert.equal(plan.week[2].rounds, 3)
  assert.equal(plan.week[2].items.find(i => i.name === 'Dominadas').rounds, 5)
  const cuatro = { ...plan, week: plan.week.map((rt, i) => rt && i === 2 ? { ...rt, rounds: 4, items: rt.items.map(it => /^(Dominadas|Chin ups)$/.test(it.name) ? { ...it, rounds: 4 } : it) } : rt) }
  const d0 = normalizeData({ ...EMPTY_DATA, profile: { name: 'K', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, train: cuatro, rondas2611: true } })
  const d1 = normalizeData(R.deshacerRondas2611(d0))
  assert.equal(d1.settings.train.week[2].rounds, 3)
  assert.deepEqual(d1.settings.train.week[2].items.filter(i => /^(Dominadas|Chin ups)$/.test(i.name)).map(i => i.rounds), [5, 5])
  assert.equal(d1.settings.rondas2611, undefined)
  assert.deepEqual(d1.settings.train.week[5], plan.week[5])
}
ok('miércoles regresa a 3 rondas con dominadas y chin ups en 5')

ok('minutos de redes: una hora libre al día (se cambia en Ajustes), cualquier ejercicio con cámara suma (2 lagartijas = 1 min, 1 dominada = 2), lo anotado a mano no, los pases restan y se reinicia cada noche')

{
  const D = moduleOf('duelos')
  const R = moduleOf('retos')
  const H = 3600000, ahora = Date.parse('2026-11-25T20:00:00Z')
  const base = { id: 'x', de: 'ana', participantes: ['ana', 'beto', 'caro'], tipo: 'reps', ejercicio: 'Lagartijas', marcas: { ana: 23 }, creado: ahora - H, movido: ahora - H, version: '' }
  assert.equal(R.estadoReto(base, 'beto', ahora), 'te-toca')
  assert.equal(R.estadoReto(base, 'ana', ahora), 'esperando')
  assert.equal(R.estadoReto({ ...base, creado: ahora - 49 * H }, 'beto', ahora), 'vencido')
  assert.equal(R.estadoReto({ ...base, creado: ahora - 49 * H }, 'ana', ahora), 'terminado', 'al vencer, quien ya jugó ve el resultado')
  const listo = { ...base, marcas: { ana: 23, beto: 30, caro: 23 } }
  assert.equal(R.estadoReto(listo, 'caro', ahora), 'terminado')
  assert.deepEqual(R.lugares(listo).map(x => [x.uid, x.lugar]), [['beto', 1], ['ana', 2], ['caro', 2]])
  assert.deepEqual(R.lugarDe(listo, 'ana'), { lugar: 2, de: 3, empate: true })
  assert.deepEqual(R.aVencer(base), { uid: 'ana', valor: 23 })
  assert.equal(R.valorTexto({ tipo: 'aguante', ejercicio: 'Plancha' }, 130), '2:10')
  assert.equal(R.valorTexto({ tipo: 'cindy', ejercicio: 'Cindy' }, 382), '12 rondas + 22')
  const viejo = { ...listo, id: 'v', creado: ahora - 10 * 24 * H, movido: ahora - 9 * 24 * H }
  assert.deepEqual(R.visibles([base, listo, viejo], 'ana', [], ahora).map(d => d.id), ['x', 'x'])
  assert.deepEqual(R.visibles([base, { ...listo, id: 'y' }], 'ana', ['y'], ahora).map(d => d.id), ['x'])
  assert.deepEqual(R.marcador([listo, viejo, base], 'beto', ahora - 7 * 24 * H, ahora), { ganados: 1, perdidos: 0, empates: 0 })
  assert.deepEqual(R.marcador([listo], 'ana', 0, ahora), { ganados: 0, perdidos: 1, empates: 0 })
  assert.deepEqual(R.marcador([{ ...listo, marcas: { ana: 30, beto: 30, caro: 1 } }], 'ana', 0, ahora), { ganados: 0, perdidos: 0, empates: 1 })
  const C = moduleOf('conteo')
  assert.ok(R.TIPOS.find(t => t.tipo === 'reps').ejercicios.every(e => C.esCamara(e) && !C.esAguante(C.patronDe(e))))
  assert.ok(R.TIPOS.find(t => t.tipo === 'aguante').ejercicios.every(e => C.esAguante(C.patronDe(e))))
  assert.equal(R.tipoDeReto('raro'), 'reps')
  let r = { fase: 'espera', t: 0 }
  let p = D.pasoReloj(r, 1000, false, 60)
  assert.deepEqual([p.r.fase, p.mostrar, p.evento], ['espera', null, null])
  p = D.pasoReloj(r, 1000, true, 60); r = p.r
  assert.deepEqual([r.fase, p.mostrar], ['cuenta', -3])
  assert.equal(D.pasoReloj(r, 2100, false, 60).mostrar, -2)
  assert.equal(D.pasoReloj(r, 3500, false, 60).mostrar, -1)
  p = D.pasoReloj(r, 4000, false, 60); r = p.r
  assert.deepEqual([r.fase, p.mostrar, p.evento], ['duelo', 60, 'empieza'])
  assert.equal(D.pasoReloj(r, 4999, false, 60).mostrar, 60)
  assert.equal(D.pasoReloj(r, 34000, false, 60).mostrar, 30)
  assert.equal(D.pasoReloj(r, 63999, true, 60).mostrar, 1)
  p = D.pasoReloj(r, 64000, true, 60)
  assert.deepEqual([p.r.fase, p.evento], ['fin', 'acaba'])
  assert.equal(D.pasoReloj(p.r, 99999, true, 60).evento, null)
}
{
  const S = moduleOf('semana')
  const M = moduleOf('minutos')
  const lunes = '2026-11-23', hoy = '2026-11-25'
  let d = normalizeData({ ...EMPTY_DATA, profile: { name: 'K', onboardingComplete: true } })
  d = M.conCamara(d, '2026-11-18', 'Lagartijas', 'reps', 20, Date.parse('2026-11-18T18:00:00'))
  d = M.conCamara(d, lunes, 'Lagartijas', 'reps', 24, Date.parse('2026-11-23T18:00:00'), true)
  d = M.conCamara(d, hoy, 'Lagartijas', 'reps', 18, Date.parse('2026-11-25T18:00:00'), true)
  d = M.conCamara(d, hoy, 'Plancha', 'seconds', 75, Date.parse('2026-11-25T18:05:00'))
  d = moduleOf('rutina').logSet(d, hoy, { id: 'libre', name: 'Sentadillas', kind: 'reps', target: 10 }, 99, Date.parse('2026-11-25T18:10:00'))
  d = { ...d, activities: [...d.activities, M.paseActivity(hoy, 'instagram', 10)] }
  const s = S.resumenSemana(d, hoy)
  assert.equal(s.desde, lunes)
  assert.equal(s.reps, 42, 'solo cámara y solo esta semana')
  assert.equal(s.segundos, 75)
  assert.equal(s.dias, 2)
  assert.equal(s.series, 3)
  assert.deepEqual(s.top.map(t => [t.name, t.valor]), [['Lagartijas', 42], ['Plancha', 75]])
  assert.deepEqual(s.nuevos.map(r => [r.name, r.best, r.antes]), [['Plancha', 75, 0], ['Lagartijas', 24, 20]].sort((a, b) => (b[1] - b[2]) / Math.max(1, b[2]) - (a[1] - a[2]) / Math.max(1, a[2])))
  assert.equal(s.ganados, 12 + 12, 'la plancha con cámara fuera de Redes también da minutos')
  assert.equal(s.usados, 10)
  assert.equal(S.rangoTexto(lunes, hoy), '23 al 25 nov')
  assert.equal(S.rangoTexto('2026-11-30', '2026-12-02'), '30 nov al 2 dic')
  assert.equal(S.tiempoTexto(75), '1:15')
}
ok('resumen de la semana: solo cámara, desde el lunes, récords nuevos contra lo de antes, minutos ganados y usados')

{
  const W = moduleOf('widget')
  const M = moduleOf('minutos')
  const R = moduleOf('rutina')
  const hoy = '2026-11-25'
  let d = normalizeData({ ...EMPTY_DATA, profile: { name: 'K', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, train: R.kikiWeek() } })
  d = M.conCamara(d, hoy, 'Lagartijas', 'reps', 20, Date.parse('2026-11-25T10:00:00'), true)
  const e = W.estadoWidget(d, hoy)
  assert.equal(e.dia, hoy); assert.equal(e.minutos, 70, '60 libres + 10 ganados'); assert.equal(e.meta, 50); assert.ok(e.xpHoy > 0)
  assert.match(e.rutina, /^(Rutina \d+\/\d+|Rutina lista|Descanso)$/)
  assert.deepEqual(W.estadoParaAvisos(d, hoy), { ultimo: hoy, hecho: e.xpHoy >= 50, racha: e.racha })
  assert.equal(W.estadoParaAvisos(d, '2026-11-26').ultimo, hoy, 'guarda el último día con actividad, no lo borra al día siguiente')
  assert.equal(W.estadoParaAvisos(normalizeData({ ...EMPTY_DATA }), hoy).ultimo, '')
  const js = W.scriptWidget('https://x.test/w?key=1')
  assert.ok(js.includes('const URL = "https://x.test/w?key=1"') && js.includes('Script.setWidget(w)') && !/innerHTML|eval\(/.test(js))
  assert.ok(js.includes('config.widgetFamily') && js.includes('accessoryRectangular') && js.includes('presentMedium'), 'un diseño por tamaño')
  assert.deepEqual(W.ESTILOS_WIDGET.map(e => e.id), ['bosque', 'brote', 'logo'], 'tres diseños para elegir')
  assert.equal(W.estadoWidget(d, hoy, 3).retos, 3, 'el widget sabe cuántos retos tienes pendientes')
  {
    class C { constructor(h) { this.h = h } static white() { return new C('#fff') } static clear() { return new C('') } }
    const font = s => ({ s })
    const Font = { heavyRoundedSystemFont: font, semiboldRoundedSystemFont: font }
    class Nodo { constructor() { this.k = [] } addText(x) { const t = { x, centerAlignText() {}, rightAlignText() {}, leftAlignText() {} }; this.k.push(t); return t } addStack() { const n = new Nodo(); this.k.push(n); return n } addSpacer() {} addImage(i) { const n = { i }; this.k.push(n); return n } layoutHorizontally() {} layoutVertically() {} centerAlignContent() {} topAlignContent() {} bottomAlignContent() {} setPadding() {} }
    class LW extends Nodo { presentSmall() {} presentMedium() {} }
    class DC { addPath() {} setFillColor() {} fillPath() {} getImage() { return {} } }
    class P { addRoundedRect() {} }
    const textos = n => n.k.flatMap(x => x.x !== undefined ? [x.x] : x.k ? textos(x) : [])
    const dia = new Date(), hoyLocal = dia.getFullYear() + '-' + String(dia.getMonth() + 1).padStart(2, '0') + '-' + String(dia.getDate()).padStart(2, '0')
    for (const estilo of ['bosque', 'brote', 'logo']) for (const fam of ['small', 'medium', 'large', 'accessoryRectangular', 'accessoryInline', 'accessoryCircular']) {
      let w
      const datos = { fields: { dia: { stringValue: hoyLocal }, racha: { integerValue: '12' }, nivel: { integerValue: '5' }, minutos: { integerValue: '63' }, retos: { integerValue: '2' }, xpHoy: { integerValue: '20' }, meta: { integerValue: '50' }, rutina: { stringValue: 'Rutina 1/9' } } }
      const fn = new Function('Color', 'Font', 'Size', 'Rect', 'Path', 'DrawContext', 'ListWidget', 'Request', 'Script', 'config', 'LinearGradient', 'Point', `return (async () => {\n${W.scriptWidget('https://x.test/w', estilo)}\n})()`)
      fn(C, Font, class { constructor(a, b) { this.w = a; this.h = b } }, class {}, P, DC, LW, class { loadJSON() { return Promise.resolve(datos) } loadImage() { return Promise.resolve({}) } }, { setWidget(x) { w = x }, complete() {} }, { widgetFamily: fam, runsInApp: false }, class {}, class {})
        .then(() => { assert.ok(w && textos(w).some(t => /63/.test(t)), `el widget ${estilo} ${fam} enseña tus minutos de redes`); if (/^(small|medium|large)$/.test(fam) && estilo !== 'logo') assert.ok(textos(w).some(t => /reto/.test(t) || /⚔️/.test(t)), `el widget ${estilo} ${fam} avisa de retos`) })
    }
  }
  assert.equal(normalizeData({ ...d, settings: { ...d.settings, widget: { llave: 'corta' }, avisos: { hora: '25:00' } } }).settings.widget, undefined)
  assert.deepEqual(normalizeData({ ...d, settings: { ...d.settings, widget: { llave: 'WidgetLlaveSecreta12' }, avisos: { hora: '19:00' } } }).settings.avisos, { hora: '19:00' })
}
ok('widget y avisos: racha, XP de hoy, minutos y rutina; el aviso sabe si ya entrenaste hoy; llaves y horas se validan')

{
  const W = moduleOf('wod')
  const c = W.wodDe(' cindy ')
  assert.equal(c.seg, 1200); assert.equal(W.porRonda(c), 30)
  assert.deepEqual(c.partes.map(p => [p.ej, p.reps, moduleOf('conteo').patronDe(p.ej)]), [['Dominadas', 5, 'dominada'], ['Lagartijas', 10, 'empuje'], ['Sentadillas', 15, 'sentadilla']])
  let v = { i: 0, rondas: 0 }
  const vistas = []
  for (let k = 0; k < 7; k++) { v = W.siguiente(c, v.i, v.rondas); vistas.push(`${v.rondas}:${v.i}`) }
  assert.deepEqual(vistas, ['0:1', '0:2', '1:0', '1:1', '1:2', '2:0', '2:1'])
  assert.equal(W.totalWod(c, 12, 2, 7), 12 * 30 + 15 + 7)
  assert.equal(W.totalWod(c, 0, 0, 99), 5, 'no cuenta de más en un tramo')
  assert.equal(W.wodTexto(c, 382), '12 rondas + 22')
  assert.equal(W.wodTexto(c, 30), '1 ronda')
  assert.equal(W.mmss(1195), '19:55')
  assert.ok(moduleOf('rutina').CATALOG.some(x => x[0] === 'Cindy' && x[3] === 'WOD'))
}

{
  const Mo = moduleOf('modo')
  const W = moduleOf('widget')
  const M = moduleOf('minutos')
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'K', onboardingComplete: true } })
  assert.equal(base.settings.modo, undefined)
  assert.equal(Mo.modoDe(base.settings), 'habitos')
  assert.equal(normalizeData({ ...base, settings: { ...base.settings, modo: 'raro' } }).settings.modo, undefined)
  const comp = normalizeData({ ...base, settings: { ...base.settings, modo: 'competir' } })
  assert.equal(comp.settings.modo, 'competir'); assert.ok(Mo.esCompetir(comp.settings))
  assert.deepEqual([...Mo.OCULTAS_EN_COMPETIR], ['Hoy', 'Historial'])
  assert.equal(Mo.inicioDe(base.settings, ['Entrenar', 'Amigos']), 'Hoy')
  assert.equal(Mo.inicioDe(comp.settings, ['Tareas', 'Entrenar', 'Amigos']), 'Entrenar')
  assert.equal(Mo.inicioDe(comp.settings, ['Tareas', 'Amigos']), 'Amigos')
  let d = M.conCamara(comp, '2026-11-25', 'Lagartijas', 'reps', 20, Date.parse('2026-11-25T10:00:00'))
  assert.equal(W.estadoParaAvisos(d, '2026-11-25').racha, 0, 'en modo competir no hay avisos de racha')
  assert.equal(W.estadoParaAvisos(d, '2026-11-25').ultimo, '2026-11-25')
}
ok('modo competir: se guarda, esconde Hoy y Jardín, empieza en Entrenar o Amigos y no manda avisos de racha')

{
  const L = moduleOf('legal')
  assert.equal(L.legalListo(), false, 'sin datos del responsable no se publica')
  assert.equal(L.legalListo({ nombre: 'X', domicilio: 'Y', correo: 'z@x.mx' }), true)
  const aviso = L.avisoPrivacidad(), term = L.terminos()
  const todo = JSON.stringify(aviso) + JSON.stringify(term)
  assert.ok(/Secretaría Anticorrupción y Buen Gobierno/.test(todo) && !/INAI/.test(todo), 'autoridad nueva, sin INAI')
  assert.ok(/rectificarlos, cancelarlos u oponerte/.test(todo) && /consentimiento expreso/.test(todo) && /nunca se guarda ni se envía/.test(todo))
  assert.ok(/sustituye a un profesional de la salud/.test(todo) && /Ley Federal de Protección al Consumidor/.test(todo))
  assert.ok(/Por completar/.test(todo))
  assert.match(L.AVISO_CORTO(), /No vendemos tus datos/)
  const d = normalizeData({ ...EMPTY_DATA, settings: { ...EMPTY_DATA.settings, legal: { version: L.VERSION_LEGAL, fecha: '2026-11-26T12:00:00.000Z', salud: true } } })
  assert.deepEqual(d.settings.legal, { version: L.VERSION_LEGAL, fecha: '2026-11-26T12:00:00.000Z', salud: true })
  assert.equal(normalizeData({ ...EMPTY_DATA, settings: { ...EMPTY_DATA.settings, legal: { version: 'x', fecha: 'y' } } }).settings.legal, undefined)
}
ok('legales: aviso de privacidad con autoridad nueva, ARCO y datos de salud con consentimiento expreso; términos con aviso de salud; no se publican sin los datos del responsable')

ok('Cindy: 20 min de 5 dominadas, 10 lagartijas y 15 sentadillas; cambia sola de ejercicio y el puntaje sale en rondas + repeticiones')


{
  const F = moduleOf('felicitar')
  const ahora = Date.parse('2026-11-25T20:00:00Z')
  const r = (id, marcas, ps = ['ana', 'beto', 'caro']) => ({ id, de: 'ana', participantes: ps, tipo: 'aguante', ejercicio: 'Plancha', marcas, creado: ahora - 3600000, movido: ahora, version: '' })
  const gane = r('g', { ana: 130, beto: 100, caro: 90 }), empate = r('e', { ana: 100, beto: 100, caro: 90 }), perdi = r('p', { ana: 50, beto: 100, caro: 90 }), abierto = r('a', { ana: 130 }), solo = r('s', { ana: 130 }, ['ana'])
  assert.deepEqual(F.porFelicitar([gane, empate, perdi, abierto, solo], 'ana', [], ahora).map(x => x.id), ['g'])
  assert.deepEqual(F.porFelicitar([gane], 'ana', ['g'], ahora), [], 'solo una vez por reto')
  assert.equal(F.textoFelicitar(gane, 'ana'), 'Plancha: 2:10. Le ganaste a 2 personas.')
}
ok('felicitación al ganar: solo retos terminados que ganaste sin empate, una vez cada uno')

ok('retos de 2 a 10: te toca, esperando, vence a las 48 h, lugares con empates, aguantar más y Cindy, cuenta 3-2-1 y corta a los 60 s exactos')

{
  const R = moduleOf('retos')
  const M = 60000, ahora = Date.parse('2026-11-30T20:00:00Z')
  const nombre = id => ({ ana: 'Ana', beto: 'Beto', caro: 'Caro' })[id] ?? 'Un amigo'
  const nuevo = { id: 'n', de: 'ana', participantes: ['ana', 'beto', 'caro'], tipo: 'reps', ejercicio: 'Lagartijas', marcas: { ana: 23 }, marcado: { ana: ahora - 5 * M }, creado: ahora - 5 * M, movido: ahora - 5 * M, version: '' }
  const av = (r, uid) => R.avisosReto([r], uid, nombre, ahora)
  assert.deepEqual(av(nuevo, 'beto'), [{ kind: 'reto', key: 'reto:n', url: '/?ir=retos', title: 'Ana te retó', body: 'Más repeticiones en Lagartijas, a vencer 23. Tienes 2 días.' }])
  assert.deepEqual(av(nuevo, 'ana'), [], 'quien reta no se avisa a sí mismo')
  assert.deepEqual(av(nuevo, 'dani'), [], 'quien no está en el reto no se entera')
  assert.deepEqual(av({ ...nuevo, creado: ahora - 40 * M }, 'beto'), [], 'fuera de la ventana ya no se avisa')
  const supera = { ...nuevo, marcas: { ana: 23, beto: 30 }, marcado: { ana: ahora - 20 * M, beto: ahora - 2 * M } }
  assert.deepEqual(av(supera, 'ana'), [{ kind: 'reto', key: 'reto:n:beto', url: '/?ir=retos', title: 'Beto te superó', body: '30 contra tu 23 en Lagartijas.' }])
  assert.deepEqual(av(supera, 'beto'), [], 'quien va ganando no recibe aviso')
  const tarde = { ...supera, marcas: { ana: 23, beto: 30, caro: 25 }, marcado: { ana: ahora - 20 * M, beto: ahora - 10 * M, caro: ahora - M } }
  assert.deepEqual(av(tarde, 'caro'), [], 'si marcaste después y perdiste, ya lo viste en la pantalla')
  assert.deepEqual(av(tarde, 'ana').map(x => x.key), ['reto:n:caro'], 'te avisa del último que te pasó')
  assert.deepEqual(av({ ...supera, marcado: {} }, 'ana'), [], 'las filas de antes del 30-nov no avisan de más')
  assert.deepEqual(av({ ...supera, marcado: { ana: ahora - 50 * M, beto: ahora - 40 * M } }, 'ana'), [], 'lo viejo no se vuelve a avisar')
  const plancha = { ...supera, tipo: 'aguante', ejercicio: 'Plancha', marcas: { ana: 80, beto: 95 } }
  assert.equal(av(plancha, 'ana')[0].body, '1:35 contra tu 1:20 en Plancha.')
  assert.equal(av({ ...nuevo, tipo: 'cindy', ejercicio: 'Cindy', marcas: { ana: 382 } }, 'caro')[0].body, 'Cindy, a vencer 12 rondas + 22. Tienes 2 días.')
  for (const n of [...av(nuevo, 'beto'), ...av(supera, 'ana'), ...av(plancha, 'ana')]) assert.doesNotMatch(n.title + n.body, /—| - |\.\.\.|\w\/\w/, 'avisos sin guiones, barras ni puntos suspensivos')
  const fila = R.retoDesdeFila({ id: 'f', de: 'ana', participantes: ['ana', 'beto'], tipo: 'raro', ejercicio: 'Lagartijas', marcas: { ana: 20, beto: 'x' }, marcado: { ana: 1700000000000 }, creado: '2026-11-30T19:00:00Z', movido: '2026-11-30T19:30:00Z' })
  assert.deepEqual([fila.tipo, fila.marcas, fila.marcado, fila.creado], ['reps', { ana: 20 }, { ana: 1700000000000 }, Date.parse('2026-11-30T19:00:00Z')])
  assert.deepEqual(R.retoDesdeFila({ ...fila, marcas: null, marcado: undefined, participantes: null, creado: '', movido: '' }).marcado, {}, 'fila vieja sin marcado')
  const srv = fs.readFileSync(path.join(__dirname, '../supabase/functions/bambu-remind/index.ts'), 'utf8')
  assert.match(srv, /settings\.reminders\.on \? avisosReto\(/, 'el cron manda avisos de retos solo con los avisos prendidos')
  assert.match(srv, /if \(!toca && !deRetos\.length\) continue/, 'el paso barato del cron no se salta los retos')
  assert.match(fs.readFileSync(path.join(__dirname, '../supabase/functions/_shared/core.js'), 'utf8'), /function avisosReto\(/, 'core.js trae avisosReto: corre pnpm build:remind')
  // Issue #15: Retos estaba muerto en producción. Pedía settings.tablas y settings.amigos, que Amigos (Supabase) nunca llena.
  const dir = [{ uid: 'yo', siguiendo: [] }, { uid: 'kiki-uuid-con-guiones', siguiendo: ['yo'] }, { uid: 'beto', siguiendo: [] }]
  assert.deepEqual(R.amigosDeReto(dir, 'yo').map(d => d.uid), ['kiki-uuid-con-guiones'], 'para retar: solo amistades aceptadas del directorio, no las pendientes ni tú')
  assert.equal(R.queReto({ tipo: 'aguante', ejercicio: 'Plancha' }), 'Plancha, aguantar más')
  assert.equal(R.queReto({ tipo: 'cindy', ejercicio: 'Cindy' }), 'Cindy')
  const duelos = fs.readFileSync(path.join(__dirname, '../src/Duelos.tsx'), 'utf8')
  assert.doesNotMatch(duelos, /settings\.(tablas|amigos|aprobados)/, 'Retos no depende del perfil viejo de Tablas ni de settings.amigos')
  assert.match(duelos, /amigosDeReto\(dir, uid\)/, 'Retos saca a tus amigos del directorio del servidor')
  assert.match(fs.readFileSync(path.join(__dirname, '../src/MiRutina.tsx'), 'utf8'), /\{retoAviso\}[\s\S]*<TrainingPage[\s\S]*\{retoAviso\}\s*\{subBar\}/, 'Rutina (coach y rutina propia) avisa arriba cuando te retaron')
  assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '../src/App.tsx'), 'utf8'), /useFelicitar\([^)]*settings\.tablas/, 'la felicitación al ganar no pide el perfil viejo')
}
ok('avisos de retos: te retaron, o alguien te superó después de tu marca (no si tú marcaste después), una vez por rival y solo con avisos prendidos')

// Bug de las 6 pm (28-nov): el servidor vive en UTC y el coach sacaba "hoy" de Date.now(); desde las 18:00 de México
// creía que ya era mañana. Se simula con un usuario 6 h detrás del reloj real, como México contra el servidor.
{
  const Ru = moduleOf('rutina'), Rm = moduleOf('reminders'), N = moduleOf('nfcActions')
  const dia = '2026-11-24', pared = new Date(`${dia}T19:35:00`).getTime(), real = pared + 6 * 3600000
  const coachData = normalizeData({ ...EMPTY_DATA, profile: { name: 'Gael', onboardingComplete: true },
    settings: { ...EMPTY_DATA.settings, footballDays: [], reminders: { on: true, checkin: '', read: '', train: '19:30', wake: '06:30', photos: false } } })
  assert.ok(Ru.usesCoach(coachData))
  const plan = Ru.coachRoutine(coachData, dia, pared)
  assert.ok(plan && /^(Torso|Pierna)$/.test(plan.title), 'ese martes el coach tiene sesión')
  assert.equal(Ru.paredDe(dia, '19:35', real), pared, 'la hora de pared sale del día y el reloj del usuario')
  assert.equal(Ru.enPared(coachData, 0), coachData, 'en el teléfono no se toca nada')
  assert.deepEqual(Ru.enPared({ ...coachData, sets: [{ id: 's', day: dia, at: real, exercise: 'x', reps: 1 }] }, pared - real).sets[0].at, pared)
  const notas = Rm.dueNotes(coachData, pared, real)
  assert.deepEqual(notas.filter(n => n.kind === 'train').map(n => n.title), [`Hoy toca ${plan.title}`], 'el aviso de entrenar sale después de las 6 pm con el plan del coach')
  assert.equal(N.nfcServerAction(coachData, { tag: 'training' }, real, dia, '19:35').title, `Hoy: ${plan.title}`, 'la etiqueta del piso dice el plan después de las 6 pm')
  assert.equal(N.trainingAction(coachData, pared, dia).title, `Hoy: ${plan.title}`, 'en el teléfono (sin reloj aparte) da lo mismo')
}
ok('servidor después de las 6 pm: el coach decide con la hora de pared del usuario (aviso de entrenar y etiqueta del piso)')

// Issue #6 (decisión de Gael, 1-dic): la flama cuenta días con al menos un círculo cerrado por algo que hiciste.
// Antes pedía el 80% de todo el día: con 220 días seguidos leyendo, marcaba 0.
{
  const J = moduleOf('jardin'), Ru = moduleOf('rutina')
  const dias = Array.from({ length: 10 }, (_, i) => `2026-11-${String(10 + i).padStart(2, '0')}`), hoy = dias[9]
  const mods = { reading: true, bible: false, training: true, focus: true, food: false }
  const lector = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true },
    settings: { ...EMPTY_DATA.settings, footballDays: [], habits: [{ id: 'agua', label: 'Tomar agua', mark: 'A' }], modules: mods },
    reading: dias.map((day, i) => ({ id: 'r' + i, day, minutes: 20, note: '' })) })
  assert.ok(dias.every(d => J.dayScore(lector, d).pct < J.GOOD), 'con la regla vieja ningún día llegaba al 80%')
  assert.equal(J.gardenStats(lector, hoy).current, 10, 'leer diario prende la flama diario')
  const sinLeerUnDia = { ...lector, reading: lector.reading.filter(r => r.day !== dias[5]) }
  assert.deepEqual([J.rachaOn(sinLeerUnDia, dias[5]), J.gardenStats(sinLeerUnDia, hoy).current], [false, 9], 'un día sin nada lo cubre el comodín y no suma')
  const nada = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, footballDays: [], modules: mods } })
  assert.ok(Ru.usesCoach(nada) && !J.rachaOn(nada, dias[2]), 'descansar sin hacer nada no prende la flama (Cuerpo cerrado por descanso no suma)')
  const serie = (id, day) => ({ id, day, at: Date.parse(`${day}T18:00:00`), exercise: 'Lagartijas', reps: 10 })
  assert.ok(J.rachaOn({ ...nada, sets: [serie('s', dias[2])] }, dias[2]), 'con el coach, entrenar un día pasado cuenta aunque no se guarde su plan')
  const propia = normalizeData({ ...nada, settings: { ...nada.settings, train: Ru.seedWeek() } })
  const dia = dias.find(d => Ru.routineFor(propia, d))
  const rt = Ru.routineFor(propia, dia)
  let completa = propia
  for (const st of Ru.stepsOf(rt)) completa = Ru.logSet(completa, dia, st.item, st.item.target)
  const media = Ru.logSet(propia, dia, Ru.stepsOf(rt)[0].item, Ru.stepsOf(rt)[0].item.target)
  assert.deepEqual([J.rachaOn(completa, dia), J.rachaOn(media, dia)], [true, false], 'rutina propia: cuenta completa, no a medias')
  const top = fs.readFileSync(path.join(__dirname, '../src/DuoTop.tsx'), 'utf8')
  assert.match(top, /const lit = rachaOn\(data, today\)/, 'la flama de arriba se prende con la misma regla que la racha')
  assert.doesNotMatch(top, /Cumple el 80%|no llegas al 80%/, 'la hoja de la racha ya no habla del 80% (el XP del día al 80% sí sigue)')
  assert.match(fs.readFileSync(path.join(__dirname, '../src/lib/xp.ts'), 'utf8'), /!rachaOn\(data, today\) && hour >= 18/, 'Brote avisa "cuida tu racha" con la misma regla')
}
ok('racha (issue #6): un círculo cerrado por algo que hiciste; leer diario cuenta, descansar sin nada no, el coach cuenta series pasadas')

async function versionChecks() {
  const V = moduleOf('version')
  assert.ok(V.faltaArchivo(new TypeError('Failed to fetch dynamically imported module: https://x/assets/MiRutina-a.js')))
  assert.ok(V.faltaArchivo(new TypeError('Importing a module script failed.')))
  assert.ok(V.faltaArchivo('error loading dynamically imported module'))
  assert.equal(V.faltaArchivo(new TypeError("Cannot read properties of undefined (reading 'x')")), false)
  const ss = new Map(), idas = []
  const antes = { window: global.window, sessionStorage: global.sessionStorage, navigator: Object.getOwnPropertyDescriptor(global, 'navigator') }
  global.sessionStorage = { getItem: k => ss.has(k) ? ss.get(k) : null, setItem: (k, v) => ss.set(k, String(v)) }
  global.window = { location: { href: 'https://tuagentedeia.com/bambu/?ir=retos', replace: u => idas.push(u) }, history: { state: null, replaceState: (_s, _t, u) => idas.push('limpia ' + u) } }
  Object.defineProperty(global, 'navigator', { value: { onLine: true }, configurable: true })
  assert.equal(V.recargarPorVersion(1_000_000), true)
  assert.match(idas[0], /\?ir=retos&v=/)
  assert.equal(V.recargarPorVersion(1_030_000), false, 'no se recarga dos veces seguidas')
  assert.equal(V.recargarPorVersion(1_030_000, true), true, 'el botón Reintentar sí recarga')
  assert.equal(V.recargarPorVersion(2_000_000), true)
  navigator.onLine = false
  assert.equal(V.recargarPorVersion(9_000_000), false, 'sin señal no recarga')
  navigator.onLine = true
  ss.clear()
  let colgada = false
  V.siFaltaArchivo(new TypeError('Importing a module script failed.')).then(() => { colgada = true }, () => { colgada = true })
  await assert.rejects(V.siFaltaArchivo(new Error('otra cosa')), /otra cosa/)
  await new Promise(r => setTimeout(r, 20))
  assert.equal(colgada, false, 'mientras recarga no enseña la pantalla de error')
  window.location.href = 'https://tuagentedeia.com/bambu/?v=abc'
  V.quitarMarcaVersion()
  assert.equal(idas.at(-1), 'limpia /bambu/')
  global.window = antes.window; global.sessionStorage = antes.sessionStorage
  if (antes.navigator) Object.defineProperty(global, 'navigator', antes.navigator); else delete global.navigator
  ok('versión nueva: si faltan los archivos de una versión vieja recarga sola una vez (no sin señal ni en bucle), Reintentar recarga y la marca ?v= se limpia')
}

{
  const { anillosDe, cerrados } = moduleOf('anillos')
  const { logReading } = moduleOf('lectura')
  const day = '2026-11-25'
  const base = { ...EMPTY_DATA, settings: { ...EMPTY_DATA.settings, walkDaily: false, modules: { reading: true, bible: true, training: false, focus: true, food: false }, habits: [{ id: 'agua', label: 'Agua', mark: 'A' }] } }
  let a = anillosDe(base, day)
  assert.equal(a.cuerpo, 1, 'sin rutina ni caminata hoy, descansar cierra Cuerpo')
  assert.equal(a.mente, 0)
  assert.equal(a.alma, 0)
  assert.equal(cerrados(a), 1)
  const leido = logReading(base, day, { minutes: 10, mode: 'manual' })
  assert.equal(anillosDe(leido, day).mente, 1, 'leer cierra Mente')
  const conHabito = { ...leido, habits: { [day]: ['agua'] } }
  assert.equal(anillosDe(conHabito, day).alma, 1, 'v11.1: la Biblia ya no es un paso aparte, el hábito cierra Alma')
  const conBiblia = { ...conHabito, bible: [{ id: 'b1', book: 43, chapter: 1, day }] }
  assert.equal(anillosDe(conBiblia, day).alma, 1)
  const usaNoche = { ...conBiblia, checkins: [{ id: '2026-11-24', day: '2026-11-24', given: 80 }] }
  assert.equal(anillosDe(usaNoche, day).alma, 0.5, 'quien ya usa la Noche: falta contestarla hoy')
  assert.equal(anillosDe({ ...usaNoche, checkins: [...usaNoche.checkins, { id: day, day, given: 90 }] }, day).alma, 1)
  assert.equal(cerrados(anillosDe({ ...usaNoche, checkins: [...usaNoche.checkins, { id: day, day, given: 90 }] }, day)), 3)
  const sinLectura = { ...base, settings: { ...base.settings, modules: { ...base.settings.modules, reading: false } } }
  assert.equal(anillosDe(sinLectura, day).mente, null, 'sin módulo de lectura ni tareas, Mente no aplica')
}
ok('anillos: Cuerpo, Mente y Alma promedian solo lo que aplica hoy; descansar cierra Cuerpo; la Noche solo cuenta para quien la usa')
{
  const R = moduleOf('rutina')
  const plan = R.seedWeek()
  assert.equal(plan.lock, false, 'quien empieza no arranca con redes bloqueadas')
  assert.deepEqual(plan.week.map(rt => !!rt), [true, false, true, false, true, false, false], 'tres días no seguidos')
  const nombres = new Set(R.CATALOG.map(c => c[0]))
  plan.week.flatMap(rt => rt ? rt.items : []).forEach(i => assert.ok(nombres.has(i.name), `${i.name} está en el catálogo (la cámara lo reconoce)`))
  assert.ok(!plan.week.flatMap(rt => rt ? rt.items : []).some(i => /Muscle up|Dominadas$|Planche|Handstand/.test(i.name)), 'nada avanzado de inicio')
  assert.equal(R.kikiWeek().week.filter(Boolean).length, 7)
}
{
  const R = moduleOf('rutina'); const C = moduleOf('coach')
  const now = new Date('2026-11-25T10:00:00').getTime(), today = '2026-11-25'
  const d = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, age: 13, footballDays: [] } })
  assert.equal(R.usesCoach(d), true, 'sin rutina propia manda el coach')
  const plan = C.todayPlan(d, now)
  const rt = R.coachRoutine(d, today, now)
  if (plan.kind === 'torso' || plan.kind === 'pierna') {
    assert.equal(rt.title, plan.kind === 'torso' ? 'Torso' : 'Pierna')
    assert.deepEqual(rt.items.map(i => i.name), plan.items.map(i => i.exercise.id), 'los items llevan el id con el que el coach guarda las series')
    const first = plan.items[0]
    const conSeries = { ...d, sets: Array.from({ length: first.sets }, (_, k) => ({ id: `s${k}`, day: today, at: now + k, exercise: first.exercise.id, reps: 8 })) }
    assert.equal(R.routineProgress(conSeries, today, R.coachRoutine(conSeries, today, now)).done, first.sets, 'las series del coach cuentan en el avance de Hoy')
  } else assert.equal(rt, null)
  assert.equal(R.coachRoutine(d, '2026-11-24', now), null, 'un día pasado sin series no inventa rutina')
  const kiki = { ...d, settings: { ...d.settings, train: R.kikiWeek() } }
  assert.equal(R.usesCoach(kiki), false)
  assert.equal(R.routineFor(kiki, today).title, R.kikiWeek().week[2].title, 'con rutina propia manda la rutina')
}
ok('coach original: sin rutina propia, Hoy y los anillos siguen al coach (torso y pierna) y sus series cuentan; con rutina propia manda la rutina')
ok('rutina de inicio: 3 días, 2 rondas, sin candado, todo del catálogo; la de Kiki queda como plantilla')
{
  const vite = fs.readFileSync(path.join(__dirname, '../vite.config.ts'), 'utf8')
  const meta = [...vite.split('export const CSP = [')[1].split("].join")[0].matchAll(/"([^"]+)"/g)].map(m => m[1])
  const vercel = JSON.parse(fs.readFileSync(path.join(__dirname, '../vercel.json'), 'utf8')).headers[0].headers
  const header = vercel.find(h => h.key === 'Content-Security-Policy').value.split('; ')
  meta.forEach(d => assert.ok(header.includes(d), `vercel.json lleva la misma regla que la meta: ${d}`))
  assert.ok(meta.some(d => d.includes("'wasm-unsafe-eval'")), 'MediaPipe necesita WebAssembly')
  assert.ok(meta.some(d => d.startsWith('connect-src') && d.includes('supabase.co')), 'la nube es Supabase')
  assert.ok(!meta.join(' ').includes('firestore'), 'ya no hay Firebase')
  assert.match(vercel.find(h => h.key === 'Permissions-Policy').value, /camera=\(self\)/, 'la cámara que cuenta necesita permiso')
}
ok('csp unica: la meta y la cabecera de Vercel coinciden, con WebAssembly, Supabase, Google y cámara')
{
  const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')
  const DUO = ['#58cc02', '#46a302', '#1cb0f6', '#1899d6', '#ffc800', '#ff4b4b', '#ce82ff', '#ff9600']
  for (const f of ['tokens.css', 'duo.css', 'bambu.css', 'lib/widget.ts']) DUO.forEach(h => assert.ok(!src(f).toLowerCase().includes(h), `${f} no usa el color de Duolingo ${h}`))
  assert.equal((src('bambu.css').replace(/\/\*[\s\S]*?\*\//g, '').match(/#[0-9a-fA-F]{3,8}/g) || []).length, 0, 'bambu.css solo usa tokens')
  assert.match(src('main.tsx'), /import '\.\/duo\.css'\r?\nimport '\.\/bambu\.css'/, 'la capa Bambú carga al final')
  for (const f of ['AjustesSimple.tsx', 'ShareCard.tsx', 'CamaraReps.tsx']) assert.ok(!src(f).includes('tuagentedeia'), `${f} no manda ni anuncia otro dominio`)
  assert.ok(!src('AjustesSimple.tsx').includes('postMessage'), 'Ajustes no envía tus datos a otra ventana')
}
ok('identidad v10: paleta propia (sin hex de Duolingo), capa Bambú solo con tokens y ningún dato sale a otro dominio')

require('./social-edge.cjs')(moduleOf).then(() => ok('v9 Edge real: 404 uniforme, lectura mínima, sin caché y errores privados')).then(() => require('./share-auth.cjs')()).then(() => audioChecks()).then(() => syncChecks()).then(() => versionChecks()).then(() => finPrivadoChecks()).then(() => otrasLigasChecks()).then(() => registroChecks()).then(() => dosVersionesChecks()).then(() => console.log(`PASS ${passed.length} grupos:\n - ${passed.join('\n - ')}`)).catch(error => { console.error(error); process.exit(1) })

// NFC preserves elapsed time immediately, and a repeated finish cannot duplicate it.
{
  const activeReading = { id: 'reading:nfc-regression', day: today, startedAt: 1000, title: '', location: '' }
  const result = nfcServerAction({ ...EMPTY_DATA, activeReading }, { tag: 'reading' }, 601000, today)
  assert.equal(result.next.reading.length, 1)
  assert.equal(result.next.reading[0].seconds, 600)
  assert.equal(result.next.reading[0].id, activeReading.id)
  const repeated = nfcServerAction(result.next, { tag: 'reading' }, 611000, today)
  assert.equal(repeated.next.reading.length, 1)
  assert.equal(repeated.next.reading[0].seconds, 600)
}

// Paused overnight NFC sessions retain original day and cannot duplicate on repeated scans.
{
  const activeReading = { id: 'reading:overnight', day: '2026-11-09', startedAt: 1000, pausedAt: 301000, title: 'Libro', location: '' }
  let next = nfcServerAction({ ...EMPTY_DATA, activeReading }, { tag: 'reading' }, 601000, '2026-11-10').next
  assert.equal(next.reading[0].seconds, 300)
  assert.equal(next.reading[0].day, '2026-11-09')
  for (let i = 0; i < 20; i++) next = nfcServerAction(next, { tag: 'reading' }, 602000 + i * 1000, '2026-11-10').next
  assert.equal(next.reading.length, 1)
  assert.equal(next.reading[0].seconds, 300)
}

async function audioChecks() {
  const { createAudioEngine } = moduleOf('audioEngine')
  const events = {}, attributes = {}
  let pauses = 0, plays = 0
  const fake = { volume: 1, src: '', loop: false, setAttribute: (k, v) => attributes[k] = v, removeAttribute: k => delete fake[k], addEventListener: (name, fn) => events[name] = fn,
    play: async () => { plays++; events.playing() }, pause: () => { pauses++; events.pause() } }
  const engine = createAudioEngine(() => fake)
  const unsubscribe = engine.subscribe(() => {})
  await engine.play()
  assert.equal(fake.loop, true); assert.ok('playsinline' in attributes)
  assert.ok(fake.src.startsWith('blob:'))
  unsubscribe() // simulate useSyncExternalStore cleanup when a panel unmounts
  assert.equal(engine.getSnapshot().playing, true, 'unmount never stops the module engine')
  assert.equal(pauses, 0, 'unmount must not pause the element')
  events.pause()
  assert.equal(engine.getSnapshot().interrupted, true)
  assert.equal(plays, 1, 'no automatic retry loop during interruptions')
  await engine.play()
  engine.pause()
  assert.equal(engine.getSnapshot().interrupted, false)
  assert.equal(engine.getSnapshot().playing, false)
  engine.setTimer(15)
  assert.ok(engine.getSnapshot().deadline > Date.now())
  engine.stop()
  assert.equal(engine.getSnapshot().started, false)
  assert.equal(engine.getSnapshot().deadline, 0)
  for (const beat of [6, 10, 14]) {
    const wav = binauralWav(beat, 'brown'), v = new DataView(wav)
    for (let c = 0; c < 2; c++) {
      const first = v.getInt16(44 + c * 2, true), last = v.getInt16(wav.byteLength - 4 + c * 2, true)
      assert.ok(Math.abs(first - last) < 250, 'brown noise seam remains continuous')
    }
  }
  // El ruido no se apaga en la costura: nivel junto al corte parecido al de la mitad del bucle.
  {
    const brown = new DataView(binauralWav(10, 'brown')), pure = new DataView(binauralWav(10))
    const frames = 44100 * LOOP_SECONDS, w = 4410
    const rms = (from, to) => { let s = 0; for (let i = from; i < to; i++) { const d = brown.getInt16(44 + i * 4, true) - pure.getInt16(44 + i * 4, true); s += d * d }; return Math.sqrt(s / (to - from)) }
    const edge = 882, seam = Math.min(rms(0, edge), rms(frames - edge, frames)), mid = rms(frames / 2 - w * 10, frames / 2)
    assert.ok(seam > mid * .3, `ruido junto a la costura ${seam.toFixed(0)} contra ${mid.toFixed(0)} a la mitad`)
  }
  // iPhone: audio.volume siempre vale 1. El volumen se hornea en el WAV y el deslizador lo regenera.
  {
    const ev = {}
    const ios = { src: '', loop: false, currentTime: 0, setAttribute: () => {}, removeAttribute: () => {}, addEventListener: (n, fn) => ev[n] = fn,
      play: async () => { ev.playing() }, pause: () => { ev.pause() } }
    Object.defineProperty(ios, 'volume', { get: () => 1, set: () => {} })
    const e2 = createAudioEngine(() => ios)
    await e2.play()
    const before = ios.src
    e2.setVolume(15)
    await new Promise(r => setTimeout(r, 400))
    assert.notEqual(ios.src, before, 'en iPhone el volumen regenera el sonido')
    assert.equal(e2.getSnapshot().playing, true)
    e2.stop()
  }
  ok('audio singleton: unmount, user pause, interruption, timer, brown-noise seam and iPhone volume')
}

// v7: dynamic rest, conservative static dose and photographs with traceable licenses.
{
  const S = moduleOf('stretch'), science = moduleOf('science').EVIDENCE
  const index = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/estiramientos/indice.json'), 'utf8'))
  for (const when of ['manana', 'noche']) {
    for (const move of S.ROUTINES[when].moves) {
      assert.equal(move.kind, when === 'manana' ? 'dynamic' : 'static')
      assert.ok(move.seconds >= 10 && move.seconds <= 30)
      assert.ok(science.some(e => e.id === move.evidence))
      assert.ok(move.muscle && move.why)
      for (const img of index[move.photo].images) {
        assert.equal(img.license, 'Unlicense'); assert.ok(img.source.startsWith('https://'))
        const bytes = fs.readFileSync(path.join(__dirname, '../public/estiramientos', img.file))
        assert.equal(bytes[0], 255); assert.equal(bytes[1], 216)
      }
    }
  }
  for (const loaded of [[], ['pecho'], ['cuadriceps'], ['isquios']]) {
    for (const next of [[], ['hombros'], ['pantorrillas']]) {
      const m = S.restMobility(loaded, next)
      assert.equal(m.kind, 'dynamic', 'rest suggestion must never be static')
      assert.ok(m.seconds >= 20 && m.seconds <= 30)
      assert.ok(index[m.photo])
    }
  }
  assert.equal(S.ROUTINES.noche.rounds, 2)
  ok('v7 stretch: dose, dynamic rest, evidence and real photo files')
}

// v7 food: manufacturer portions, safe habits and adult-only UI gates.
{
  const F = moduleOf('foods'), N = moduleOf('nutrition'), C = moduleOf('foodCheckin')
  assert.equal(new Set(F.FOODS.map(f => f.id)).size, F.FOODS.length)
  assert.equal(F.foodById('wild-mini').protein, 10.3)
  assert.equal(F.foodById('wild-mini').kcal, 115)
  assert.equal(F.foodById('yoplait-natural').protein, 7.3)
  assert.equal(F.foodById('yoplait-fresa').kcal, Math.round(78 * 1.45))
  assert.equal(F.foodById('empanada-elote').estimated, true)
  for (const hunger of ['normal', 'often', 'little']) for (const breakfast of ['yes', 'sometimes', 'no']) for (const energy of ['good', 'low', 'rest']) {
    const advice = C.foodCheckinAdvice({ hunger, breakfast, energy }).join(' ')
    assert.doesNotMatch(advice, /kcal|calor|IMC|percentil|techo|bajar de peso|subir de peso/)
    if (energy === 'low' || hunger === 'little') assert.match(advice, /pediatra/)
  }
  for (const age of [5, 13, 17]) for (const goal of ['definir', 'musculo', 'ambos', 'salud']) {
    const d = normalizeData({ ...EMPTY_DATA, settings: { age, nutrition: { sex: 'h', goal } }, body: [{ day: '2026-11-22', weightKg: 50, heightCm: 160, waistCm: 90 }] })
    const p = N.planFor(d)
    assert.equal(p.mode, 'crecimiento')
    for (const key of ['kcal', 'phase', 'rate', 'tdee']) assert.equal(key in p, false, 'minor must not receive weight or calorie targets')
  }
  const page = fs.readFileSync(path.join(__dirname, '../src/FoodPage.tsx'), 'utf8')
  assert.ok(page.includes('{!growth && <Method />}'), 'adult method must be hidden for minors')
  // Decisión de Gael 23-nov: menores ven un PISO de energía (nunca techo ni déficit).
  assert.ok(Math.abs(N.eerTeen('h', 13, 45, 160, 1.26) - 2643.1) < 0.5, 'EER IOM 2005 contra el cálculo a mano')
  assert.ok(Math.abs(N.eerTeen('m', 13, 45, 160, 1.31) - 2307.1) < 0.5, 'EER IOM 2005 mujer')
  for (const goal of ['definir', 'musculo', 'ambos', 'salud', undefined]) {
    const flat = [0, 7, 14, 21, 27].map(k => ({ day: N.shiftDay('2026-11-22', -k), weightKg: 45, heightCm: 160 }))
    const d = normalizeData({ ...EMPTY_DATA, settings: { age: 13, footballDays: [1, 3, 5], nutrition: { sex: 'h', goal } }, body: flat })
    const f = N.planFor(d, Date.parse('2026-11-22T12:00:00')).floor
    assert.ok(f && f.kcal >= f.eer && f.extra >= 0, 'el piso nunca baja del gasto')
    assert.equal(f.extra, goal === 'musculo' || goal === 'ambos' ? 450 : 0, 'sin subir en 4 semanas, el extra crece; nunca para bajar')
    assert.doesNotMatch(f.why, /bajar|déficit|pasaste|exceso|demasiad/)
  }
  const metas = page.slice(page.indexOf('function Metas'), page.indexOf('export function FoodPage'))
  assert.ok(metas.includes('Peso (kg)') && metas.includes('Estatura (cm)') && !/growth && <label>Peso|growth && <label>Estatura/.test(metas), 'un menor registra peso y estatura')
  assert.ok(page.includes('<Metas data={data} commit={commit} growth={growth} plan={plan} />'))
  const mensajeMenor = page.slice(page.indexOf(': growth ? (t.kcal'), page.indexOf('\n', page.indexOf(': growth ? (t.kcal')))
  assert.ok(mensajeMenor.includes('piso'))
  assert.doesNotMatch(mensajeMenor, /pasaste|Te quedan|exceso/, 'pasar el piso nunca es malo')
  const logger = fs.readFileSync(path.join(__dirname, '../src/FoodLogger.tsx'), 'utf8')
  const item = { name: 'Label protein only', qty: 1, unit: 'portion', kcal: 0, protein: 12, group: 'proteina' }
  const data = normalizeData({ ...EMPTY_DATA, settings: { age: 13 }, body: [{ day: '2026-11-22', weightKg: 50, heightCm: 160 }], meals: [1,2,3].map(i => ({ id: String(i), day: '2026-11-21', at: i, slot: 'comida', items: [item] })) })
  assert.equal(N.planFor(data, Date.parse('2026-11-22T12:00:00')).fuel, 'sin-datos', 'unknown energy is not undereating')
  ok('v7 food: labels, habits, incomplete entries and minor protections')
}

// Pausa antes de las apps (Atajos de iOS): enlace, servidor, nota que sobrevive al limpiador, fricción.
{
  const P = moduleOf('pause'), day = '2026-11-23'
  assert.deepEqual(parseNfc('?nfc=pause&app=Instagram&k=x'), { tag: 'pause', app: 'instagram' })
  assert.deepEqual(parseNfc('?nfc=pause&app=tiktok&o=p10').outcome, { kind: 'pase', minutes: 10 })
  assert.equal(parseNfc('?nfc=pause&app=tiktok&o=p99').outcome, undefined, 'minutos raros no anotan nada')
  assert.equal(parseNfc('?nfc=pause&app=<script>').app, 'script')
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true } })
  assert.equal(nfcServerAction(base, parseNfc('?nfc=pause&app=instagram'), 1, day).next, base, 'sin decisión no escribe')
  const r1 = nfcServerAction(base, parseNfc('?nfc=pause&app=instagram&o=r'), 1, day)
  const r2 = nfcServerAction(r1.next, parseNfc('?nfc=pause&app=instagram&o=p5'), 2, day)
  assert.deepEqual(P.pauseStats(r2.next, day), { total: 2, resisted: 1 })
  assert.match(r2.text, /1 de 2 veces/)
  // La nota viaja por registros y vuelve igual (el servidor limpia con el mismo modelo).
  const back = applyRecords(EMPTY_DATA, diffRecords(base, r2.next, 10))
  assert.deepEqual(P.pauseStats(normalizeData(back), day), { total: 2, resisted: 1 }, 'la pausa sobrevive al viaje por la nube')
  assert.deepEqual([0, 1, 2, 5, 9].map(P.breathSeconds), [5, 8, 11, 20, 20], 'la respiración crece y topa en 20 s')
  assert.match(P.passShortcutUrl(P.pauseApp('instagram'), 10), /^shortcuts:\/\/run-shortcut\?name=Bamb%C3%BA%20Pase&input=text&text=10%7Cinstagram%3A%2F%2F$/)
  ok('pausa antes de las apps: enlace, servidor, nube y fricción')
}

// Registro abierto: la cuenta con correo se crea sin código, y si trae uno viaja para saber quién invitó.
// Las dos versiones en la misma app: comparten cuenta y base, y ninguna puede borrar ni desordenar lo de la otra.
async function dosVersionesChecks() {
  const raiz = f => path.join(__dirname, '..', f), leer = f => fs.readFileSync(raiz(f), 'utf8')
  const antes = { window: global.window, localStorage: global.localStorage, indexedDB: global.indexedDB }
  const caja = new Map()
  const almacen = { getItem: k => caja.get(k) ?? null, setItem: (k, v) => void caja.set(k, String(v)), removeItem: k => void caja.delete(k), key: i => [...caja.keys()][i] ?? null, get length() { return caja.size } }
  const suelto = name => { const e = {}; new Function('require', 'exports', ts.transpileModule(leer(`src/lib/${name}.ts`), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(ref => suelto(ref.replace('./', '')), e); return e }
  const en = (pathname, fn) => { const visitas = []; global.window = { localStorage: almacen, setTimeout, location: { pathname, search: '', hash: '', assign: u => visitas.push(u), replace: u => visitas.push(u) } }; global.localStorage = almacen; return fn(visitas) }
  try {
    // Ajustes: cada versión sube solo lo que cambió y conserva lo que no conoce.
    const P = moduleOf('puente')
    const nube = new Map()
    const remoto = {
      pull: async () => ({ cursor: 1, rows: [...nube.values()].map(r => structuredClone(r)) }),
      push: async rows => rows.forEach(r => { const ya = nube.get(r.id); if (!ya || r.clientUpdatedAt >= ya.clientUpdatedAt) nube.set(r.id, structuredClone(r)) }),
    }
    const leerNube = async () => [...nube.values()].filter(r => r.collection === 'meta')
    const fila = (value, t) => ({ collection: 'meta', id: 'settings', payload: { value }, deleted: false, clientUpdatedAt: t })
    const lado = (mias, conoce, prefijo) => { const d = P.dosVersiones({ mias, limpiar: v => Object.fromEntries(Object.entries(v).filter(([k]) => conoce.includes(k))), prefijo }); return { d, r: d.conPuente('u1', remoto, leerNube) } }
    const gael = lado([], ['meta', 'barra', 'modules', 'habits'], ''), kiki = lado(['garmin', 'cortas'], ['meta', 'modules', 'habits', 'garmin', 'cortas'], 'kiki:')
    const bajar = async l => { const { rows } = await l.r.pull(0); const s = rows.find(r => r.id === 'settings').payload.value; l.d.ajustesVistos('u1', rows, s); return s }
    await gael.r.push([fila({ meta: 100, barra: ['hoy', 'amigos'], modules: { training: true, food: false }, habits: ['leer'] }, 10)])
    const k1 = await bajar(kiki)
    assert.deepEqual(k1, { meta: 100, modules: { training: true, food: false }, habits: ['leer'] })
    await kiki.r.push([fila({ ...k1, meta: 120, garmin: true, modules: { training: true, food: true } }, 20)])
    assert.deepEqual(nube.get('settings').payload.value, { meta: 120, barra: ['hoy', 'amigos'], modules: { training: true, food: true }, habits: ['leer'] }, 'la de Ricardo no borra la barra de Gael ni sube ahí lo suyo')
    assert.deepEqual(nube.get('ajustesKiki').payload.value, { garmin: true }, 'lo propio va aparte')
    const g1 = await bajar(gael)
    assert.equal((await gael.r.pull(0)).rows.some(r => r.id === 'ajustesKiki'), false, 'lo ajeno no entra')
    await gael.r.push([fila({ ...g1, barra: ['hoy'] }, 30)])
    assert.deepEqual(await bajar(kiki), { meta: 120, modules: { training: true, food: true }, habits: ['leer'], garmin: true }, 'lo de Ricardo sigue ahí después de usar la de Gael')
    // Dos teléfonos: uno con ajustes viejos cambia UNA cosa y no regresa lo demás.
    const otro = lado([], ['meta', 'barra', 'modules', 'habits'], 'otro:')
    const o1 = await bajar(otro)
    await gael.r.push([fila({ ...(await bajar(gael)), meta: 150 }, 40)])
    await otro.r.push([fila({ ...o1, habits: ['leer', 'agua'] }, 50)])
    assert.deepEqual(nube.get('settings').payload.value, { meta: 150, barra: ['hoy'], modules: { training: true, food: true }, habits: ['leer', 'agua'] }, 'solo sube lo que cambió ahí')
    await otro.r.push([fila(Object.fromEntries(Object.entries(await bajar(otro)).filter(([k]) => k !== 'barra')), 60)])
    assert.equal('barra' in nube.get('settings').payload.value, false, 'quitar un ajuste sí lo quita')
    ok('dos versiones, ajustes: cada una sube solo lo que cambió y conserva lo que no conoce')

    // Cuál se abre: la elegida, sin ciclos y sin estorbar a la vuelta de Google ni al cambio de contraseña.
    const entrada = leer('public/entrada.js')
    const abrir = (pathname, guardada, resto = '') => { caja.clear(); if (guardada) caja.set('bambu.version', guardada); return en(pathname, v => { const [busca, marca] = resto.split('#'); global.window.location.search = busca; global.window.location.hash = marca ? '#' + marca : ''; new Function('window', entrada)(global.window); return v[0] ?? null }) }
    assert.equal(abrir('/', null), null); assert.equal(caja.get('bambu.version'), undefined, 'sin elegir todavía no se queda con ninguna: la app pregunta primero')
    assert.equal(abrir('/kiki/', null), null); assert.equal(caja.get('bambu.version'), undefined)
    assert.equal(abrir('/', 'kiki', '?ir=jardin'), '/kiki/?ir=jardin')
    assert.equal(abrir('/kiki/', 'gael', '?ir=hoy#x'), '/?ir=hoy#x')
    assert.equal(abrir('/', 'gael'), null); assert.equal(abrir('/kiki/', 'kiki'), null)
    assert.equal(abrir('/kiki', 'kiki'), '/kiki/'); assert.equal(abrir('/kikirico', 'gael'), null)
    assert.equal(abrir('/privacidad.html', 'kiki'), null, 'solo la portada cambia sola')
    for (const r of ['?code=abc', '#access_token=x', '?error=access_denied', '#type=recovery']) assert.equal(abrir('/', 'kiki', r), null, `no interrumpe ${r}`)
    caja.clear()
    await en('/', async visitas => {
      const C = suelto('cual'); let subio = 0
      C.alCambiarVersion(async () => { subio++; throw new Error('sin señal') }); C.anotarSeccion('Historial'); C.anotarSeccion('Ajustes')
      caja.set('kiki:bambu.avisos.ultimo', 'x'); caja.set('bambu.widget.ultimo', 'x')
      await C.cambiarA('gael'); assert.deepEqual(visitas, [], 'ya estás en esa')
      await C.cambiarA('kiki')
      assert.deepEqual([visitas, subio, [...caja]], [['/kiki/?ir=jardin'], 1, [['bambu.version', 'kiki']]], 'sube lo pendiente, recuerda la elegida y abre la misma sección aunque no haya señal')
      caja.clear(); assert.equal(C.elegida(), false, 'la primera vez pregunta cuál')
      C.quedarme(); assert.deepEqual([C.elegida(), caja.get('bambu.version')], [true, 'gael'], 'elegir la de aquí la recuerda sin moverte')
    })
    ok('dos versiones, entrada: abre la que elegiste, en la misma sección y sin ciclos')

    {
      // settings viaja entero: lo que guardó /kiki/ y esta versión no conoce no se borra al subir.
      const deKiki = { armado: { lugar: 'gym', dias: 3, minutos: 45, nivel: 'entreno' }, finanzasClave: 'abc', minLibres: 999, train: { week: [{ title: 'A', rounds: 3, items: [{ id: 'a', name: 'Sentadilla con barra', kind: 'reps', target: 8, kg: 40 }] }, null, null, null, null, null, null], deadline: '', lock: false, restSeconds: 90 } }
      const s = normalizeData({ ...EMPTY_DATA, settings: { ...JSON.parse('{"__proto__":{"x":1},"1mal":2,"llave con espacio":3}'), ...deKiki, grande: 'x'.repeat(20001) } }).settings
      assert.deepEqual([s.armado, s.finanzasClave, s.train.week[0].items[0].kg], [deKiki.armado, 'abc', 40], 'lo de la otra versión se conserva')
      assert.equal(s.minLibres, undefined, 'un ajuste que esta versión conoce se sigue limpiando aunque traiga basura')
      assert.deepEqual([Object.prototype.hasOwnProperty.call(s, '__proto__'), s['1mal'], s['llave con espacio'], s.grande, ({}).x], [false, undefined, undefined, undefined, undefined], 'llaves raras o gigantes no pasan')
      ok('dos versiones, ajustes: guardar aquí no borra lo que guardó la otra')
    }

    // Borrar la cuenta también limpia la copia de la otra versión, sin crearle una base vacía.
    const bases = { 'bambu-local-kiki': new Map([['current:u1', 1], ['sync:u1', 1], ['current:u2', 1]]) }
    const creadas = []
    global.indexedDB = { open(nombre) {
      const req = {}
      setTimeout(() => {
        if (!bases[nombre]) { let abortada = false; req.transaction = { abort() { abortada = true } }; req.onupgradeneeded?.(); if (abortada) req.onerror?.(); else { creadas.push(nombre); req.onsuccess?.() } return }
        req.result = { objectStoreNames: { contains: n => n === 'app' }, close() {}, transaction() { const tx = { objectStore: () => ({ delete: k => bases[nombre].delete(k) }) }; setTimeout(() => tx.oncomplete?.()); return tx } }
        req.onsuccess?.()
      })
      return req
    } }
    for (const k of ['bambu.app.v3.u1', 'bambu.sync.u1', 'bambu.ajustes.base.u1', 'bambu.tablas.ultimo.u1', 'bambu.sync.u2']) { caja.set(k, 'x'); caja.set('kiki:' + k, 'x') }
    await en('/', () => suelto('otraCopia').borrarLaOtra('u1'))
    assert.deepEqual([...bases['bambu-local-kiki'].keys()], ['current:u2'], 'solo lo de esa cuenta')
    assert.deepEqual([...caja.keys()].filter(k => /\.u\d$/.test(k)).sort(), ['bambu.sync.u2', 'kiki:bambu.sync.u2'], 'lo apuntado con esa cuenta, en las dos')
    await en('/kiki/', () => suelto('otraCopia').borrarLaOtra('u1'))
    assert.deepEqual(creadas, [], 'si la otra nunca se abrió aquí, no se crea nada')
    for (const f of ['src/App.tsx', 'kiki/src/App.tsx']) assert.match(leer(f), /clearAccountStorage\(userId\), borrarLaOtra\(userId\)/, f)
    ok('dos versiones, borrar cuenta: se va también la copia de la otra')
  } finally { for (const k of Object.keys(antes)) if (antes[k] === undefined) delete global[k]; else global[k] = antes[k] }

  // Lo que arma Vercel: /kiki/ con sus rutas antes que las de la app, sus archivos completos y sin service worker encimado.
  const vercel = JSON.parse(leer('vercel.json')), ruta = u => vercel.rewrites.find(r => new RegExp('^' + r.source + '$').test(u))?.destination ?? null
  assert.deepEqual(['/kiki/', '/kiki/amigos', '/', '/amigos', '/kiki/assets/x.js', '/assets/x.js'].map(ruta), ['/kiki/index.html', '/kiki/index.html', '/index.html', '/index.html', null, null])
  assert.ok(vercel.headers.some(h => h.source === '/kiki/assets/(.*)' && /immutable/.test(h.headers[0].value)))
  const ajeno = new RegExp(/const AJENO = \/(.+)\/\r?\n/.exec(leer('public/sw.js'))[1])
  assert.deepEqual(['/kiki', '/kiki/', '/kiki/assets/a.js', '/conoce-bambu/', '/', '/kikirico', '/assets/a.js'].map(u => ajeno.test(u)), [true, true, true, true, false, false, false])
  const faltan = JSON.parse(leer('kiki/compartidos.json')).filter(f => !fs.existsSync(raiz('public/' + f)))
  assert.deepEqual(faltan, [], 'la versión de Ricardo usa estos archivos de public/')
  assert.deepEqual(JSON.parse(leer('kiki/compartidos.json')).filter(f => fs.existsSync(raiz('kiki/public/' + f))), [], 'un archivo no puede ser compartido y propio')
  assert.match(leer('package.json'), /vite build && vite build -c kiki\/vite\.config\.ts/)
  // Los avisos: gana la última versión donde se prendieron.
  assert.match(leer('src/lib/push.ts'), /callarLaOtra\(client\)\.catch[\s\S]+from\('bambu_avisos'\)\.delete\(\)[\s\S]+getRegistration\('\/kiki\/'\)/)
  assert.match(leer('kiki/src/lib/avisos.ts'), /guardarAvisos\([\s\S]+callarLaOtra\(\)\.catch/)
  const r = require('node:child_process').spawnSync(process.execPath, [raiz('kiki/checks/features.cjs')], { encoding: 'utf8' })
  assert.equal(r.status, 0, `revisiones de la versión de Ricardo:\n${r.stderr}`)
  ok(`dos versiones, armado: rutas, archivos compartidos, avisos sin repetir y ${/PASS (\d+) grupos/.exec(r.stdout)?.[1]} grupos de la versión de Ricardo`)
}
async function registroChecks() {
  const altas = []
  const auth = { onAuthStateChange: () => undefined, signUp: async x => { altas.push(x); return { data: { session: {} }, error: null } } }
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src/lib/nube.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const nube = {}
  new Function('require', 'exports', code)(ref => ref === './supabase' ? { supabase: { auth }, cloudConfigured: false } : ref === './socialPendiente' ? {} : moduleOf(ref.replace('./', '')), nube)
  await nube.cuenta.crear('ana@example.test', 'doce-letras-ok', ' Ana ', '')
  await nube.cuenta.crear('beto@example.test', 'doce-letras-ok', 'Beto', ' abcd2345 ')
  assert.deepEqual(altas.map(a => a.options.data), [{ display_name: 'Ana' }, { display_name: 'Beto', invitation_code: 'ABCD2345' }])
  await assert.rejects(nube.cuenta.crear('caro@example.test', 'corta', 'Caro', ''), /12 caracteres/)
  ok('registro abierto: cuenta con correo sin código, y el código viaja si lo trae')
}
{
  // Sello de medido: cámara y reloj cuentan; lo escrito a mano, lo editado y lo que es solo para ti, no.
  const S = moduleOf('sello'), hoy = '2026-12-18'
  const set = (id, note, o = {}) => ({ id, day: hoy, at: 1, exercise: 'Lagartijas', reps: 10, ...(note ? { note } : {}), ...o })
  const act = (id, o = {}) => ({ id, day: hoy, kind: 'other', minutes: 30, deporte: 'correr', ...o })
  const datos = normalizeData({ ...EMPTY_DATA, sets: [set('a', 'camara'), set('b', 'redes'), set('c', 'camara-rutina'), set('d'), set('e', 'aventura:1'), set('f', 'camara', { day: '2026-12-01' })], activities: [act('reloj-1'), act('reloj-2', { editada: true }), act('x'), act('reloj-3', { privada: true })] })
  assert.deepEqual(datos.sets.map(S.selloSerie), ['camara', 'camara', 'camara', null, null, 'camara'])
  assert.deepEqual(datos.activities.map(S.selloActividad), ['garmin', null, null, 'garmin'])
  assert.deepEqual(S.medidoSemana(datos, hoy), { semana: '2026-12-14', medidas: 4, total: 7 })
  assert.deepEqual(S.medidoSemana({ ...datos, settings: { ...datos.settings, actividadPrivada: true } }, hoy), { semana: '2026-12-14', medidas: 3, total: 4 })
  assert.equal(S.textoMedido({ semana: '2026-12-14', medidas: 4, total: 7 }, hoy), '57% medido')
  assert.equal(S.pctMedido({ semana: '2026-12-07', medidas: 4, total: 7 }, hoy), null, 'lo de la semana pasada no presume hoy')
  assert.equal(S.leerMedido({ semana: '2026-12-14', medidas: '4', total: 7 }), undefined)
  // La rutina con cámara de la otra versión cuenta para récords y reps, pero no regala minutos de redes.
  const solo = normalizeData({ ...EMPTY_DATA, sets: [set('c', 'camara-rutina', { reps: 22 })] })
  assert.equal(moduleOf('libre').records(solo, undefined, true).get('Lagartijas')?.best, 22)
  assert.deepEqual(['camara-rutina', 'camara', 'redes'].map(n => moduleOf('minutos').ganados(normalizeData({ ...EMPTY_DATA, sets: [set('c', n, { reps: 50 })] }), hoy) > 0), [false, true, true])
  ok('sello de medido: cámara y reloj sí; a mano, editado, de juego y privado no')
}
// Google directo: el rechazo del trigger de invitación se traduce, otros errores no.
{
  const O = moduleOf('oauth')
  assert.equal(O.isInviteRejection('Database error saving new user'), true)
  assert.equal(O.isInviteRejection('Invalid nonce'), false)
  ok('google: rechazo por invitación reconocido')
}

// v10.1: registrar Biblia desde el registro rápido (capítulos y versículos sueltos).
{
  const { markBible, logReading, BIBLIA } = moduleOf('lectura')
  const day = '2026-11-26'
  let d = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true } })
  d = logReading(d, day, { minutes: 15, mode: 'manual' })
  d = markBible(d, day, [{ book: 43, chapter: 1 }, { book: 43, chapter: 2 }])
  assert.equal(d.reading.length, 1, 'los capítulos van en la lectura recién guardada, no en otra')
  assert.equal(d.reading[0].title, BIBLIA)
  assert.equal(d.bible.length, 2)
  assert.ok(d.bible.every(m => !m.verses))
  d = markBible(d, day, [{ book: 43, chapter: 3 }], '1 al 16')
  assert.equal(d.reading.length, 2, 'la lectura que ya tiene capítulos no se pisa')
  const parcial = d.bible.find(m => m.id === '43:3')
  assert.equal(parcial.verses, '1 al 16', 'un capítulo con versículos queda parcial')
  d = markBible(d, day, [{ book: 43, chapter: 1 }], '5')
  assert.ok(!d.bible.find(m => m.id === '43:1').verses, 'versículos no degradan un capítulo ya completo')
  assert.equal(markBible(d, day, []), d)
  // 6-dic: versículos subrayados (números) se SUMAN al capítulo y, con el total, lo completan.
  d = markBible(d, day, [{ book: 43, chapter: 4 }], '1-10', 54)
  d = markBible(d, '2026-11-27', [{ book: 43, chapter: 4 }], '11-20', 54)
  assert.equal(d.bible.find(m => m.id === '43:4').verses, '1-20', 'versículos de dos días se juntan')
  assert.equal(d.bible.find(m => m.id === '43:4').day, day, 'conserva el día en que empezó el capítulo')
  d = markBible(d, '2026-11-28', [{ book: 43, chapter: 4 }], '21-54', 54)
  assert.equal(d.bible.find(m => m.id === '43:4').verses, undefined, 'al subrayar el último tramo, el capítulo queda completo')
  console.log(' - biblia en el registro rápido: capítulos, versículos y sin pisar')
}

// v10.1: etiqueta de estiramiento. ~8 min que cambian cada día, solo posturas con foto, y el servidor la guarda.
{
  const S = moduleOf('stretch')
  const { nfcServerAction } = moduleOf('nfcActions')
  const { parseNfc } = moduleOf('nfc')
  const known = new Set([...S.ROUTINES.manana.moves, ...S.ROUTINES.noche.moves].map(m => m.name))
  const firmas = new Set()
  for (const when of ['manana', 'noche']) for (let d = 1; d <= 20; d++) {
    const day = `2026-12-${String(d).padStart(2, '0')}`
    const steps = S.variedSteps(when, day)
    const t = S.totalSeconds(steps)
    // 4-dic: unos 6 min en la mañana (movilidad) y 7 a 8 en la noche (sostenidos, lo principal dos veces).
    if (when === 'manana') assert.ok(t >= 330 && t <= 390, `mañana ${day}: ${t} s no son ~6 min`)
    else assert.ok(t >= 420 && t <= 520, `noche ${day}: ${t} s no son ~8 min`)
    assert.ok(steps.every(s => known.has(s.name)), 'solo posturas con foto y evidencia')
    assert.deepEqual(S.variedSteps(when, day).map(s => s.name), steps.map(s => s.name), 'el mismo día da la misma rutina')
    if (when === 'manana') assert.equal(steps[0].kind, 'dynamic', 'en la mañana arranca con movilidad')
    firmas.add(when + steps.map(s => s.name).join('|'))
  }
  assert.ok(firmas.size >= 8, `la rutina casi no cambia: ${firmas.size} distintas en 40 días`)
  assert.deepEqual(parseNfc('?nfc=estirar&k=x'), { tag: 'estirar' })
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true } })
  const day = '2026-12-01'
  const r = nfcServerAction(base, { tag: 'estirar', stretch: { when: 'noche', seconds: 470 } }, Date.now(), day)
  assert.equal(r.next.activities.length, 1)
  assert.ok(S.isStretch(r.next.activities[0]) && S.stretchWhen(r.next.activities[0]) === 'noche')
  assert.ok((r.next.habits[day] ?? []).includes('stretch'), 'tacha el hábito Estiramiento')
  assert.equal(nfcServerAction(base, { tag: 'estirar', stretch: { when: 'noche', seconds: 20 } }, Date.now(), day).next, base, 'menos de un minuto no cuenta')
  assert.equal(nfcServerAction(base, { tag: 'estirar' }, Date.now(), day).next, base)
  const twice = S.logStretch(r.next, 'manana', 300, day)
  assert.equal(twice.habits[day].filter(h => h === 'stretch').length, 1, 'el hábito no se duplica')
  console.log(' - etiqueta de estiramiento: 8 min variados, solo posturas conocidas, guarda y tacha')
}

// v10.2: bloque con varias tareas. Las palomeadas quedan hechas, las no hechas vuelven a pendientes, lo suelto va a la lista.
{
  const B = moduleOf('bloque')
  let d = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true }, tasks: [
    { id: 't1', text: 'Guion', status: 'pending', minutes: 25, level: 4, updatedAt: 1 },
    { id: 't2', text: 'Grabar', status: 'pending', minutes: 25, level: 2, updatedAt: 1 },
  ] })
  const t0 = Date.parse('2026-12-01T16:00:00')
  d = B.startBlock(d, [{ id: 't1', text: 'Guion' }, { id: 't2', text: 'Grabar' }, { text: 'Miniatura' }], 45, t0)
  assert.equal(d.activeFocus.task, 'Guion y 2 más')
  assert.equal(d.activeFocus.level, 4, 'el nivel del bloque es el de su tarea más importante')
  assert.deepEqual(d.activeFocus.taskIds, ['t1', 't2'])
  assert.equal(d.activeFocus.phase, 'active', 'sin ritual obligatorio')
  assert.equal(d.tasks.find(t => t.id === 't1').status, 'in_progress')
  d = B.toggleItem(d, 'tarea:t1')
  d = { ...d, activeFocus: { ...d.activeFocus, endedAt: t0 + 30 * 60000 } }
  d = B.closeBlock(d, { score: 5, leftoversToTasks: true }, t0 + 31 * 60000)
  assert.equal(d.activeFocus, null)
  assert.equal(d.tasks.find(t => t.id === 't1').status, 'done', 'palomeada queda hecha')
  assert.equal(d.tasks.find(t => t.id === 't2').status, 'pending', 'no hecha vuelve a pendientes')
  assert.ok(d.tasks.some(t => t.text === 'Miniatura' && t.status === 'pending'), 'lo suelto no hecho va a la lista')
  const f = d.focus.at(-1)
  assert.equal(f.minutes, 30)
  assert.equal(f.result, 'Terminé: Guion')
  assert.equal(B.startBlock(d, [{ text: '  ' }], 25), d, 'sin tareas no arranca')
  console.log(' - bloque con varias tareas: palomeadas hechas, no hechas a pendientes, sueltas a la lista')
}

// El 40% y el oro: un círculo es de oro solo si está cerrado Y hiciste su extra ese día. Puntos: 1 cerrado, 2 oro.
{
  const O = moduleOf('oro')
  const day = '2026-12-02'
  let d = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true } })
  d = { ...d, settings: { ...d.settings, modules: { reading: true, bible: false, training: false, focus: false, food: false } } }
  assert.equal(O.ofrecerOro(d, day), null, 'en descanso Cuerpo se cierra solo y no se pide extra')
  const conExtraMente = O.hacerExtra(d, 'mente', '10 minutos más de lectura', day)
  assert.equal(O.oroDe(conExtraMente, day).mente, false, 'un extra sin cerrar el círculo no da oro')
  d = { ...d, reading: [{ id: 'r1', day, minutes: 20, note: '', title: 'Libro' }] }
  assert.equal(O.ofrecerOro(d, day), 'mente', 'al cerrar Mente se ofrece su 40%')
  d = O.hacerExtra(d, 'mente', '10 minutos más de lectura', day)
  assert.equal(O.oroDe(d, day).mente, true)
  assert.equal(O.ofrecerOro(d, day), null)
  assert.equal(O.hacerExtra(d, 'mente', 'otra', day), d, 'un extra por círculo al día')
  assert.equal(O.oroDe(d, '2026-12-03').mente, false, 'el oro es del día, no se arrastra')
  const pts = O.puntosDia(d, day)
  assert.ok(pts >= 3, `cuerpo 1 + mente oro 2: ${pts}`)
  assert.ok(O.isExtra(d.activities.find(a => a.note.startsWith('Extra'))))
  assert.equal(O.extraRing({ kind: 'other', note: 'Extra: inventado: x' }), null)
  console.log(' - el 40% y el oro: solo cerrado + extra del día, uno por círculo, puntos 1 y 2')
}

// v10.2: tabla de la semana con amigos. Semana vieja cuenta cero, empates comparten lugar, dos ganadores.
{
  const T = moduleOf('tablaSemana')
  const hoy = '2026-12-03' // jueves; lunes = 2026-12-01... se calcula con mondayOf
  const lunes = moduleOf('libre').mondayOf(hoy)
  const pasado = moduleOf('jardin').shiftDay(lunes, -7)
  const r = T.tabla([
    { uid: 'yo', apodo: 'Gael', avatar: 0, racha: 5, semanaDe: lunes, puntos: 12, puntosPrev: 4, oros: 2 },
    { uid: 'r', apodo: 'Kiki', avatar: 0, racha: 9, semanaDe: lunes, puntos: 15, puntosPrev: 14, oros: 1 },
    { uid: 'v', apodo: 'Viejo', avatar: 0, racha: 0, semanaDe: pasado, puntos: 30, oros: 6 },
    { uid: 'e', apodo: 'Empate', avatar: 0, racha: 1, semanaDe: lunes, puntos: 12, puntosPrev: 12, oros: 2 },
  ], 'yo', hoy)
  assert.deepEqual(r.filas.map(f => f.uid), ['r', 'e', 'yo', 'v'], 'orden por puntos, luego oros, luego apodo')
  assert.equal(r.filas.find(f => f.uid === 'v').puntos, 0, 'quien no publicó esta semana arranca en cero el lunes')
  assert.equal(r.filas.find(f => f.uid === 'yo').lugar, r.filas.find(f => f.uid === 'e').lugar, 'empate comparte lugar')
  assert.equal(r.lider, 'r')
  assert.equal(r.mejoro, 'yo', 'el que más mejoró contra su semana pasada (+8) también gana')
  assert.ok(r.filas.find(f => f.uid === 'yo').yo)
  assert.equal(T.tabla([{ uid: 'yo', apodo: 'G', avatar: 0, racha: 0, semanaDe: lunes, puntos: 9 }], 'yo', hoy).lider, null, 'solo no hay líder')
  assert.equal(T.tabla([{ uid: 'x', apodo: 'X', avatar: 0, racha: 0, semanaDe: lunes, puntos: 999 }, { uid: 'yo', apodo: 'G', avatar: 0, racha: 0, semanaDe: lunes, puntos: 1 }], 'yo', hoy).filas[0].puntos, 42, 'nadie pasa de 42 a la semana')
  const d = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true } })
  const s = T.miSemana(d, hoy)
  assert.equal(s.semanaDe, lunes)
  assert.ok(s.puntos >= 0 && s.puntos <= 42)
  console.log(' - tabla de la semana: semana vieja en cero, empates, líder y el que más mejoró, tope 42')
}

// v10.2: pie de página. Alterna versículo y cita por día; sin módulo Biblia, solo citas; las citas llevan fuente y puntuación humana.
{
  const P = moduleOf('pieDePagina')
  const { PAGE_QUOTES } = moduleOf('pageQuotes')
  const dias = Array.from({ length: 14 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`)
  for (const page of ['Hoy', 'Entrenar', 'Comida', 'Tareas', 'Noche', 'Lectura', 'Amigos', 'Historial']) {
    const kinds = dias.map(d => P.pieDe(page, d, true).kind)
    assert.ok(kinds.includes('verso') && kinds.includes('cita'), `${page}: mezcla versículos y citas`)
    assert.ok(dias.every(d => P.pieDe(page, d, false).kind === 'cita'), `${page}: sin Biblia solo citas`)
    assert.deepEqual(P.pieDe(page, dias[3], true), P.pieDe(page, dias[3], true), 'mismo pie todo el día')
    assert.ok(new Set(dias.map(d => P.pieDe(page, d, true).text)).size >= 4, `${page}: rota`)
  }
  assert.equal(P.pieDe('Ajustes', dias[0], true), null)
  for (const list of Object.values(PAGE_QUOTES)) for (const q of list) {
    assert.ok(q.who && q.source, 'toda cita lleva autor y fuente')
    assert.ok(!/—| - |\.\.\.|…|\w\/\w/.test(q.text + q.source), `puntuación humana: ${q.text}`)
  }
  console.log(' - pie de página: alterna versículo y cita, sin Biblia solo citas, todas con fuente')
}
{
  const leer = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')
  const rutina = leer('src/MiRutina.tsx'), app = leer('src/App.tsx'), ob = leer('src/Onboarding.tsx'), sw = leer('public/avisos-sw.js'), main = leer('src/main.tsx')
  assert.doesNotMatch(rutina, /Recuperaci/, 'Recuperación ya no está en Mi rutina')
  assert.ok(/esKiki && /.test(app) && !/uid === '[A-Za-z0-9]{20,}'/.test(app), 'los ajustes de rutina de Kiki solo corren en su cuenta y sin uid a la vista')
  assert.ok(ob.includes("modules.food") && ob.includes("'edad'"), 'la edad solo se pregunta si eligen Comida')
  assert.ok(ob.includes('Prefiero no decirla') && ob.includes('sinEdad'), 'la edad es opcional')
  assert.equal(normalizeData({ ...EMPTY_DATA, settings: { sinEdad: true } }).settings.sinEdad, true, 'sin edad sobrevive a la limpieza')
  assert.equal(normalizeData({ ...EMPTY_DATA, settings: { sinEdad: 'x' } }).settings.sinEdad, undefined)
  assert.ok(fs.existsSync(path.join(__dirname, '../public/cuerpo/base.webp')) && !fs.existsSync(path.join(__dirname, '../public/cuerpo/base.png')), 'cuerpo en WebP')
  assert.ok(sw.includes("addEventListener('fetch'") && sw.includes('caches.open') && main.includes('serviceWorker'), 'funciona sin internet')
  const T = moduleOf('temporada')
  const nombres = JSON.stringify(T)
  assert.doesNotMatch(nombres, /Flojito|Gordito|Chiquito|ito"/, 'nombres serios en la temporada')
  const foto = leer('src/lib/fotosComida.ts')
  assert.ok(foto.includes('indexedDB') && !/fetch\(|firestore/i.test(foto), 'las fotos de comida no salen del teléfono')
  ok('tanda 26-nov: sin Recuperación, ajustes solo en la cuenta de Kiki, edad con Comida, cuerpo WebP, sin internet, nombres serios y fotos locales')
}

{
  const mi = moduleOf('minutos')
  const leer = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')
  const t = mi.hastaTexto(Date.parse('2026-11-26T21:35:07'))
  assert.equal(t, '2026-11-26 21:35:07', 'el pase va sin T ni zona: el lector de fechas de Atajos leía 2026-11-26T21:35:00-06:00 como las 12:00')
  const day = '2026-11-26'
  let d = normalizeData({ ...EMPTY_DATA, profile: { name: 'K', onboardingComplete: true }, settings: { minLibres: 0, candado: { llave: 'abcdefghijkmnpqrstu' } } })
  d = mi.conCamara(d, day, 'Lagartijas', 'reps', 20, 1000, true)
  const pase = mi.paseActivity(day, 'instagram', 5)
  d = { ...d, activities: [...d.activities, pase], settings: { ...d.settings, candado: { llave: 'abcdefghijkmnpqrstu', desde: 1000, hasta: 301000, pase: pase.id } } }
  d = normalizeData(d)
  assert.equal(d.settings.candado.hasta, 301000, 'el pase abierto sobrevive a la limpieza')
  assert.ok(/^pase:/.test(d.settings.candado.pase))
  assert.equal(mi.saldo(d, day), 5)
  assert.deepEqual(mi.paseAbierto(d, 2000), { desde: 1000, hasta: 301000, pase: pase.id })
  assert.equal(mi.paseAbierto(d, 400000), null)
  const devuelto = mi.devolverPase(d)
  assert.equal(mi.saldo(devuelto, day), 10, 'si el atajo te regresó, te devuelve los minutos')
  assert.deepEqual(devuelto.settings.candado, { llave: 'abcdefghijkmnpqrstu' })
  const e = { ...d, activities: [...d.activities, mi.emergenciaActivity(day, 'instagram'), mi.emergenciaActivity(day, 'tiktok')] }
  assert.equal(mi.saldo(e, day), 5, 'la emergencia no gasta tus minutos y no tiene límite')
  const r = mi.devolver2611({ ...d, activities: [...d.activities, mi.paseActivity('2026-11-25', 'instagram', 5)] })
  assert.equal(mi.saldo(r, day), 10, 'se devuelven los pases del 26-nov que el atajo no dejó usar')
  assert.equal(r.activities.filter(a => mi.paseMinutos(a) > 0).length, 1, 'los de otros días se quedan')
  assert.equal(normalizeData(r).settings.devolver2611, true)
  const cand = leer('src/Candado.tsx'), cam = leer('src/CamaraReps.tsx'), sw = leer('public/avisos-sw.js')
  assert.ok(cand.includes('Buscar ejercicio') && cand.includes('sinAcentos'), 'buscador de ejercicios sin acentos')
  assert.ok(cand.includes('Minutos libres cada día') && cand.includes('LIBRES_OPCIONES'), 'los minutos libres se cambian en Ajustes')
  assert.ok(cand.includes('{!data.settings.sinUsoImportante && <button') && cand.includes('role="switch"'), 'el botón de uso importante se prende o apaga en Ajustes')
  assert.equal(normalizeData({ ...EMPTY_DATA, settings: { sinUsoImportante: true } }).settings.sinUsoImportante, true)
  assert.ok(cand.includes('Devolverme los minutos') && cand.includes('{EMERGENCIA_MIN} min para uso importante') && !cand.includes('🚨'), 'el pase rápido no es rojo ni se llama emergencia')
  assert.ok(cand.includes('Probar mi atajo') && /guardarPase\(llave, hastaTexto\(Date\.now\(\) \+ 60000\)\)/.test(cand), 'probar el atajo abre 1 minuto sin gastar minutos')
  assert.ok(cam.includes('d-cam-gana') && cam.includes("'minuto'"), 'la cámara dice cuánto vas ganando')
  assert.ok(sw.includes('Promise.race') && sw.includes('1500'), 'con señal lenta abre lo guardado')
  ok('candado: hora del pase que entiende Atajos, devolver minutos si el atajo te regresa, emergencia de 10 min sin límite, tus minutos del 26-nov de vuelta, buscador y cuánto vas ganando')
}

{
  const D = moduleOf('deportes')
  const R = moduleOf('rutina')
  const day = '2026-11-26'
  const it = (name, kind = 'reps', target = 10) => ({ id: name, name, kind, target })
  const semana = R.seedWeek()
  const idx = R.weekIndex(day)
  semana.week[idx] = { day: idx, title: 'Cuerpo completo', rounds: 3, items: [it('Sentadillas'), it('Lagartijas'), it('Dominadas', 'reps', 5), it('Plancha', 'seconds', 30), it('Desplantes')] }
  let d = normalizeData({ ...EMPTY_DATA, profile: { name: 'K', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, train: semana } })
  assert.equal(R.routineFor(d, day).items.length, 5)
  assert.equal(D.buscarDeportes('futb').map(x => x.name).join(), 'Fútbol,Fútbol americano', 'buscador sin acentos')
  assert.ok(D.DEPORTES.length >= 25)
  assert.deepEqual([[30, 1], [45, 2], [60, 2], [90, 2], [60, 3], [120, 1]].map(([m, i]) => D.nivelDe(D.carga(m, i))), ['nada', 'rebaja', 'rebaja', 'descanso', 'descanso', 'descanso'])
  const fut = D.deportePorId('futbol')
  const conFut = (min, int, ajusta = true) => normalizeData({ ...d, activities: [...d.activities, D.deporteActivity(day, fut, '', min, int, ajusta)] })
  const rebaja = R.routineFor(conFut(45, 2), day)
  assert.deepEqual(rebaja.items.map(i => i.name), ['Lagartijas', 'Dominadas', 'Plancha'], 'fútbol moderado quita pierna')
  assert.equal(rebaja.rounds, 2, 'y baja a 2 rondas')
  assert.equal(R.routineFor(conFut(90, 2), day), null, 'fútbol fuerte: descanso, cuenta como entreno')
  assert.equal(R.lockActive({ ...conFut(90, 2), settings: { ...conFut(90, 2).settings, train: { ...semana, lock: true, deadline: '08:00' } } }, day, '20:00'), false, 'el deporte fuerte quita el candado de la hora de entrenar')
  assert.equal(R.routineFor(conFut(90, 3, false), day).items.length, 5, 'solo registrarlo no cambia la rutina')
  assert.equal(R.routineFor(conFut(30, 1), day).items.length, 5, 'algo ligero no cambia nada')
  const esc = normalizeData({ ...d, activities: [...d.activities, D.deporteActivity(day, D.deportePorId('escalar'), '', 60, 2, true)] })
  assert.deepEqual(R.routineFor(esc, day).items.map(i => i.name), ['Sentadillas', 'Lagartijas', 'Desplantes'], 'escalar quita jalón y abdomen')
  const otro = normalizeData({ ...d, activities: [...d.activities, D.deporteActivity(day, null, 'Paintball', 60, 2, true)] })
  assert.equal(D.nombreDeporte(otro.activities.at(-1)), 'Paintball')
  assert.equal(otro.activities.at(-1).deporte, 'otro')
  assert.equal(R.routineFor(otro, day).rounds, 2, 'un deporte que no conozco solo baja rondas')
  assert.equal(D.decision(D.ajusteDe(conFut(45, 2), day), semana.week[idx]), 'Te quito pierna y bajo a 2 rondas.')
  assert.equal(D.decision(D.ajusteDe(conFut(90, 2), day), semana.week[idx]), 'Hoy descansas: ya cumpliste tu entreno.')
  assert.equal(moduleOf('xp').xpOn(conFut(90, 2), day) - moduleOf('xp').xpOn(d, day), 40, 'el deporte fuerte da XP como una rutina y, desde el 4-dic, tacha Entrenar (+10) como ella')
  assert.equal(normalizeData({ ...d, activities: [{ id: 'x1', day, kind: 'other', deporte: 'NO VALE', sinAjuste: 'si' }] }).activities[0].deporte, undefined)
  ok('otros deportes: buscador, duración e intensidad deciden descanso, quitar músculos usados o nada; solo registrarlo no cambia la rutina; da XP y quita el candado de la hora')
}

{
  const mi = moduleOf('minutos')
  const day = '2026-11-26'
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'K', onboardingComplete: true }, settings: { minLibres: 30, candado: { llave: 'abcdefghijkmnpqrstu' } } })
  const pase = mi.paseActivity(day, 'instagram', 10)
  const t0 = Date.parse('2026-11-26T21:00:00')
  const d = normalizeData({ ...base, activities: [pase], settings: { ...base.settings, candado: { llave: 'abcdefghijkmnpqrstu', desde: t0, hasta: t0 + 600000, pase: pase.id } } })
  assert.equal(mi.saldo(d, day), 20)
  assert.equal(mi.sobranDe(d, t0 + 3 * 60000 + 20000), 6, 'a los 3 min 20 s sobran 6 completos')
  const fin = mi.terminarPase(d, t0 + 3 * 60000 + 20000)
  assert.equal(mi.saldo(fin, day), 26, 'ya terminé: te devuelve lo que sobró')
  assert.match(fin.activities[0].note, /· 4 min$/)
  assert.deepEqual(fin.settings.candado, { llave: 'abcdefghijkmnpqrstu' })
  assert.equal(mi.saldo(mi.terminarPase(d, t0 + 5000), day), 29, 'el minuto empezado cuenta como usado')
  assert.equal(mi.sobranDe(d, t0 + 700000), 0, 'ya vencido no devuelve nada')
  const urg = mi.emergenciaActivity(day, 'instagram')
  const e = normalizeData({ ...base, activities: [urg], settings: { ...base.settings, candado: { llave: 'abcdefghijkmnpqrstu', desde: t0, hasta: t0 + 600000, pase: urg.id } } })
  assert.equal(mi.sobranDe(e, t0 + 60000), 0, 'la emergencia no devuelve minutos')
  assert.equal(mi.terminarPase(e, t0 + 60000).activities.length, 1)
  ok('ya terminé: cierra el pase en la nube y devuelve los minutos completos que sobran')
}

// v11: despertador de lagartijas. Se apaga solo con la meta, una vez por día, e insiste cada 5 min una hora.
{
  const D = moduleOf('despertador')
  const { nfcServerAction } = moduleOf('nfcActions')
  const { parseNfc } = moduleOf('nfc')
  const R = moduleOf('reminders')
  const day = '2026-12-02'
  const base = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true }, settings: { ...EMPTY_DATA.settings, reminders: { ...EMPTY_DATA.settings.reminders, wake: '06:30' }, despertador: { on: true, reps: 10 } } })
  assert.deepEqual(D.despertadorDe(base), { on: true, reps: 10 })
  assert.deepEqual(D.despertadorDe(normalizeData({ ...base, settings: { ...base.settings, despertador: { on: true, reps: 7 } } })).reps, 10, 'reps raras vuelven a 10')
  assert.deepEqual(parseNfc('?nfc=despertar&k=x'), { tag: 'despertar' })
  assert.equal(nfcServerAction(base, { tag: 'despertar', wake: { reps: 9 } }, Date.now(), day, '06:41').next, base, '9 de 10 no apaga')
  assert.equal(nfcServerAction(base, { tag: 'despertar' }, Date.now(), day, '06:41').next, base, 'sin conteo no apaga')
  const r = nfcServerAction(base, { tag: 'despertar', wake: { reps: 12 } }, Date.now(), day, '06:41')
  assert.ok(D.despertoHoy(r.next, day))
  assert.ok(r.next.activities.some(a => a.note === 'Despertador: 12 lagartijas a las 06:41'))
  assert.ok(r.next.activities.some(a => a.id === `wake:${day}`), 'deja tu hora de despertar')
  assert.equal(D.logDespertar(r.next, day, 30, '07:00'), r.next, 'una vez por día')
  assert.equal(D.ranuraInsistir(base, day, '06:29'), null, 'antes de tu hora no insiste')
  assert.equal(D.ranuraInsistir(base, day, '06:30'), 0)
  assert.equal(D.ranuraInsistir(base, day, '06:46'), 3)
  assert.equal(D.ranuraInsistir(base, day, '07:30'), null, 'después de una hora ya no')
  assert.equal(D.ranuraInsistir(r.next, day, '06:46'), null, 'ya las hiciste')
  assert.equal(D.ranuraInsistir({ ...base, settings: { ...base.settings, despertador: { on: false, reps: 10 } } }, day, '06:46'), null, 'apagado no insiste')
  const at = h => new Date(`${day}T${h}:00`).getTime()
  const k1 = R.dueNotes(base, at('06:31')).find(n => n.kind === 'alarm'), k2 = R.dueNotes(base, at('06:36')).find(n => n.kind === 'alarm')
  assert.ok(k1 && k2 && k1.key !== k2.key, 'cada 5 min un aviso nuevo (llave distinta)')
  assert.equal(R.dueNotes(r.next, at('06:36')).find(n => n.kind === 'alarm'), undefined)
  ok('despertador: solo la meta lo apaga, una vez por día, deja la hora de despertar e insiste cada 5 min una hora')
}

// v11: catálogo grande de comida. Sin ids repetidos, valores físicamente posibles y se encuentra al buscar.
{
  const F = moduleOf('foods')
  assert.ok(F.FOODS.length >= 400, `el catálogo creció: ${F.FOODS.length}`)
  assert.equal(new Set(F.FOODS.map(x => x.id)).size, F.FOODS.length, 'ids únicos')
  for (const x of F.FOODS) {
    assert.ok(x.kcal >= 0 && x.kcal <= 1500, `${x.name}: ${x.kcal} kcal fuera de rango`)
    assert.ok(x.protein * 4 <= x.kcal * 1.05 + 2, `${x.name}: la proteína (${x.protein} g) da más calorías que el total (${x.kcal})`)
    assert.ok(!/—| - |\.\.\.|…|[a-záéíóú]\/[a-záéíóú]/i.test(x.name + x.unit), `puntuación humana: ${x.name}`)
  }
  for (const q of ['birria', 'torta ahogada', 'takis', 'tejuino', 'chilaquiles', 'big mac', 'proteina']) assert.ok(F.searchFoods(q).length > 0, `buscar "${q}"`)
  assert.equal(F.searchFoods('ahogada')[0].id, 'torta-ahogada')
  ok(`comida: ${F.FOODS.length} alimentos, sin ids repetidos, valores posibles y búsqueda de lo tapatío`)
}

// v11: bienvenida personalizada. Las metas encienden módulos y hábitos; el reporte es la cuenta honesta.
{
  const B = moduleOf('bienvenida')
  assert.deepEqual(B.modulosDe(['fuerte']), { training: true, reading: false, bible: false, focus: false, food: false })
  assert.equal(B.modulosDe(['dios']).bible, true)
  assert.equal(B.modulosDe(['dios']).reading, true, 'la Biblia vive en Lectura')
  assert.equal(B.modulosDe([]).training, true, 'sin metas, un arranque razonable')
  assert.ok(B.habitosDe(['dormir']).includes('pantallas'))
  assert.ok(B.habitosDe(['dios']).includes('oracion'))
  const r = B.reporteCel(3, 13)
  assert.equal(r.anos, Math.round(3 * 67 / 24 * 10) / 10, '3 h al día de los 13 a los 80')
  assert.equal(r.recuperas, Math.round(67 / 24 * 10) / 10)
  assert.equal(B.reporteCel(3, undefined).hasta, 65, 'sin edad se usa 15')
  assert.ok(!/—| - |\.\.\.|…/.test(B.compromiso('Gael') + B.METAS.map(m => m.label + m.text).join(' ') + B.HORAS_CEL.map(h => h.label).join(' ')), 'puntuación humana')
  ok('bienvenida: metas encienden módulos y hábitos, reporte con la cuenta honesta y compromiso con tu nombre')
}
// v11.1: la lectura del NFC no se duplica. Toque 1 empieza, toque 2 guarda (servidor), Terminar ACTUALIZA esa fila.
{
  const N = moduleOf('nfcActions'), Lx = moduleOf('lectura')
  const t0 = Date.parse('2026-11-27T07:00:00-06:00'), day = '2026-11-27'
  let d = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true } })
  d = N.nfcServerAction(d, { tag: 'reading' }, t0, day).next
  d = N.nfcServerAction(d, { tag: 'reading' }, t0 + 1527000, day).next
  assert.equal(d.reading.length, 1, 'el segundo toque guarda una')
  assert.ok(d.activeReading?.endedAt, 'queda detenida para completar detalles')
  d = Lx.stopReading(d, t0 + 1600000)
  assert.equal(d.reading.length, 1, 'Terminar no crea otra fila')
  assert.equal(d.reading[0].seconds, 1527)
  assert.equal(d.activeReading, null)
  // Capítulos de la Biblia después del cronómetro: se pegan a la misma lectura.
  d = Lx.markBible(d, day, [{ book: 42, chapter: 13 }])
  assert.equal(d.reading.length, 1)
  assert.equal(d.reading[0].bible.length, 1)
  // Datos que ya quedaron dobles: se juntan, conservando capítulos y libro de la copia.
  const a = { id: 'reading:a', day: '2026-11-26', minutes: 14, seconds: 870, note: '', title: 'La Biblia', captureMode: 'timer', source: 'bambu' }
  const b = { id: 'reading:b', day: '2026-11-26', minutes: 15, seconds: 870, note: '', title: 'La Biblia', captureMode: 'timer', source: 'bambu', bible: [{ book: 42, from: 12, to: 12 }], location: 'Lucas 12', workId: 'work:x' }
  const c = { id: 'reading:c', day: '2026-11-26', minutes: 10, seconds: 600, note: '', captureMode: 'timer', source: 'bambu' }
  const m = Lx.mergeDuplicateReadings({ ...d, reading: [a, b, c] })
  assert.deepEqual(m.reading.map(r => r.id), ['reading:a', 'reading:c'])
  assert.equal(m.reading[0].location, 'Lucas 12'); assert.equal(m.reading[0].workId, 'work:x'); assert.equal(m.reading[0].minutes, 15)
  assert.equal(Lx.mergeDuplicateReadings(m), m, 'sin dobles no cambia nada')
  console.log('PASA v11.1 lectura por NFC sin duplicados y limpieza de los viejos')
}

{
  const leer = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')
  const top = leer('src/DuoTop.tsx'), cand = leer('src/Candado.tsx')
  assert.ok(top.includes("'?candado=redes'") && top.includes('saldo(data, today)'), 'arriba se ven tus minutos de redes y abren el candado dentro de la app')
  assert.ok(cand.includes('Abrir mis redes') && cand.includes("new URL('?candado=redes', document.baseURI)"), 'en Redes se abre un pase sin pasar por Safari')
  ok('abrir mis redes desde la app de la pantalla de inicio: botón en Redes y minutos arriba')
}

{
  const leer = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')
  // Portado a Supabase: el cron de avisos lee candado.hasta de tus ajustes (ya no hay Firebase).
  const R = moduleOf('reminders'), M = moduleOf('minutos')
  const hasta = Date.parse('2026-11-27T18:00:00Z')
  const conPase = normalizeData({ ...EMPTY_DATA, settings: { ...EMPTY_DATA.settings, candado: { llave: 'x'.repeat(24), desde: hasta - 600000, hasta, pase: 'p1' } } })
  assert.equal(R.paseNote(conPase, hasta - 60000), null, 'antes de acabar no avisa')
  assert.equal(R.paseNote(conPase, hasta + 120000).key, `pase:${hasta}`, 'al acabar avisa, una sola llave por pase')
  assert.equal(R.paseNote(conPase, hasta + R.PASE_VENTANA_MS), null, 'pasada la ventana ya no')
  assert.ok(R.dueNotes(conPase, 0, hasta + 60000).some(n => n.kind === 'pase'), 'dueNotes lo incluye con la hora real')
  assert.equal(R.paseNote(M.terminarPase(conPase, hasta - 60000), hasta + 60000), null, 'Ya terminé lo cancela')
  assert.equal(R.paseNote(M.devolverPase(conPase), hasta + 60000), null, 'devolver lo cancela')
  const idx = fs.readFileSync(path.join(__dirname, '../supabase/functions/bambu-remind/index.ts'), 'utf8')
  assert.ok(/const toca = despierta \|\| paseRecien \|\|/.test(idx) && /dueNotes\(applyRecords\([^;]*\), now, real\)/.test(idx), 'el paso barato del cron no se salta el aviso del pase')
  ok('aviso al acabar el pase desde el cron de Supabase (y se cancela con Ya terminé o devolver)')
}

// v11.2: Tareas. El bloque muestra primero hoy y mañana; sapo único por día con bono; tablero semanal.
{
  const T = moduleOf('tareas'), X = moduleOf('xp')
  const today = '2026-11-27'
  const t = (id, dueDate, extra = {}) => ({ id, text: id, status: 'pending', minutes: 25, level: null, updatedAt: 1, ...(dueDate ? { dueDate } : {}), ...extra })
  let d = normalizeData({ ...EMPTY_DATA, tasks: [t('dic5', '2026-12-05'), t('sin'), t('hoy', today), t('manana', '2026-11-28'), t('atrasada', '2026-11-25'), t('hecha', today, { status: 'done', completedOn: today })] })
  const b = T.paraBloque(d, today)
  assert.deepEqual(b.cerca.map(x => x.id), ['atrasada', 'hoy', 'manana'], 'cerca: atrasadas, hoy y mañana; nada del 5 de diciembre')
  assert.deepEqual(b.despues.map(x => x.id), ['dic5', 'sin'])
  d = T.marcarSapo(d, 'dic5', today)
  assert.equal(T.sapoDe(d, today).id, 'dic5')
  assert.equal(d.tasks.find(x => x.id === 'dic5').dueDate, today, 'el sapo se trae a hoy')
  assert.equal(T.paraBloque(d, today).cerca[0].id, 'dic5', 'el sapo va primero en el bloque')
  d = T.marcarSapo(d, 'hoy', today)
  assert.deepEqual(d.tasks.filter(x => x.sapo === today).map(x => x.id), ['hoy'], 'un solo sapo por día')
  assert.equal(T.marcarSapo(d, 'hoy', today).tasks.some(x => x.sapo), false, 'tocarlo otra vez lo quita')
  assert.equal(normalizeData(d).tasks.find(x => x.id === 'hoy').sapo, today, 'el sapo sobrevive a la limpieza (nube)')
  const sinSapo = X.xpOn({ ...d, tasks: d.tasks.map(x => x.id === 'manana' ? { ...x, status: 'done', completedOn: today } : x) }, today)
  const conSapo = X.xpOn({ ...d, tasks: d.tasks.map(x => x.id === 'hoy' ? { ...x, status: 'done', completedOn: today } : x) }, today)
  assert.equal(conSapo - sinSapo, X.XP.sapo, 'comerte el sapo vale más')
  assert.equal(T.lunesDe('2026-11-27'), '2026-11-23'); assert.equal(T.lunesDe('2026-11-23'), '2026-11-23'); assert.equal(T.lunesDe('2026-11-29'), '2026-11-23')
  const s = T.semanaDe(d, '2026-11-23')
  assert.equal(s.dias.length, 7)
  assert.deepEqual(s.dias[4].tareas.map(x => x.id), ['hoy', 'dic5', 'hecha'], 'viernes: el sapo arriba, la hecha al final (dic5 se quedó hoy al ser sapo)')
  assert.deepEqual(s.sinFecha.map(x => x.id), ['sin'])
  const m = T.moverTarea(d, 'hoy', '2026-11-29')
  assert.equal(m.tasks.find(x => x.id === 'hoy').dueDate, '2026-11-29'); assert.equal(m.tasks.find(x => x.id === 'hoy').sapo, undefined, 'si mueves el sapo a otro día, deja de serlo')
  assert.equal(T.moverTarea(d, 'sin', undefined), d, 'mover al mismo lugar no cambia nada')
  assert.equal(T.moverTarea(d, 'manana', undefined).tasks.find(x => x.id === 'manana').dueDate, undefined, 'a sin fecha')
  ok('tareas: bloque con hoy y mañana primero, sapo único con bono y tablero de la semana')
}

// v11.3: los anillos dicen qué cuentan (Gael no distinguía Mente de Alma con un porcentaje).
{
  const A = moduleOf('anillos'), O = moduleOf('oro')
  const day = '2026-11-25'
  const base = normalizeData({ ...EMPTY_DATA, settings: { ...EMPTY_DATA.settings, walkDaily: false, modules: { reading: true, bible: false, training: false, focus: true, food: false }, habits: [{ id: 'agua', label: 'Agua', mark: 'A' }, { id: 'cama', label: 'Cama', mark: 'C' }] }, tasks: [{ id: 't1', text: 'a', status: 'done', completedOn: day, dueDate: day, minutes: 25, level: null, updatedAt: 1 }, { id: 't2', text: 'b', status: 'pending', dueDate: day, minutes: 25, level: null, updatedAt: 1 }], habits: { [day]: ['agua'] } })
  const d = A.detalleAnillos(base, day)
  assert.equal(d.cuerpo, 'descanso')
  assert.equal(d.mente, 'sin leer · 1 de 2 tareas')
  assert.equal(d.alma, '1 de 2 hábitos')
  assert.equal(O.RING_NAME.alma, 'Hábitos', 'el tercer anillo se llama por lo que mide')
  assert.ok(!Object.values(O.EXTRAS).flat().some(x => /Biblia/.test(x)), 'la Biblia ya no es un paso aparte')
  ok('anillos: cada uno dice qué cuenta y qué falta, y Alma ahora es Hábitos')
}

// v11.4: progresiones y diagnóstico. Si no sale ni una pica, primero se aprende la posición; se baja y se sube de escalón.
{
  const E = moduleOf('exercises'), C = moduleOf('coach'), G = moduleOf('diagnostico')
  const hombro = E.ladder('hombro').map(e => e.id)
  assert.deepEqual(hombro.slice(0, 3), ['pike-hold', 'pike-negative', 'pike'], 'antes de la pica: sostenida y negativa')
  assert.equal(E.nextInLadder('pike-hold').id, 'pike-negative', 'de segundos a repeticiones cuando no hay otro igual')
  assert.equal(E.nextInLadder('plank').id, 'hollow', 'la plancha sigue yendo a hollow (mismo tipo primero)')
  assert.equal(E.prevInLadder('pike').id, 'pike-negative')
  assert.equal(E.prevInLadder('pushup-knee', ['nada']), undefined, 'sin pared ni silla no hay escalón de abajo disponible')
  assert.equal(E.prevInLadder('pushup-knee', ['nada', 'pared']).id, 'pushup-wall')
  assert.deepEqual(E.pasoDe('pike'), { n: 3, total: E.ladder('hombro').length })
  for (const p of G.PRUEBAS) for (const o of p.opciones) assert.ok(E.exercise(o.id) && E.exercise(o.id).slot === p.slot, `${o.id} existe y es de ${p.slot}`)
  const day = '2026-11-27', now = Date.parse('2026-11-27T10:00:00-06:00')
  let d = normalizeData({ ...EMPTY_DATA, settings: { ...EMPTY_DATA.settings, equipment: ['nada'] } })
  d = G.aplicarDiagnostico(d, { empuje: 0, hombro: 0, pierna: 2 }, day, now)
  assert.equal(d.settings.diagnostico, day)
  assert.equal(C.currentForSlot(d, 'hombro').id, 'pike-hold', 'cero picas: arrancas sosteniendo la posición')
  assert.equal(C.currentForSlot(d, 'empuje').id, 'pushup-knee', 'sin silla, la inclinada baja a la que sí puedes (rodillas)')
  assert.equal(C.currentForSlot(d, 'pierna').id, 'lunge')
  assert.equal(G.escalonPara('row-backpack', ['nada']).id, 'row-backpack', 'espalda sin equipo: se queda el de tu respuesta, no queda vacío')
  assert.deepEqual(normalizeData(d).settings.escalones, d.settings.escalones, 'los escalones sobreviven a la limpieza (nube)')
  // Serie registrada después del diagnóstico: manda la serie.
  const conSerie = { ...d, sets: [{ id: 's1', day, exercise: 'pike', reps: 1, at: now + 1000 }] }
  assert.equal(C.currentForSlot(conSerie, 'hombro').id, 'pike')
  // "No me sale con técnica": bajar gana sobre la serie anterior.
  const bajado = G.bajarEscalon(conSerie, 'hombro', 'pike-negative', now + 2000)
  assert.equal(C.currentForSlot(bajado, 'hombro').id, 'pike-negative')
  // El coach sugiere bajar si la vez pasada no llegó ni a la mitad del mínimo.
  const ayer = { ...d, sets: [{ id: 'a', day: '2026-11-26', exercise: 'pike', reps: 1, at: now - 86400000 }, { id: 'b', day: '2026-11-26', exercise: 'pike', reps: 2, at: now - 86300000 }] }
  const pr = C.progression(ayer, E.exercise('pike'), 2, day)
  assert.equal(pr.verdict, 'bajar'); assert.equal(pr.prev.id, 'pike-negative')
  assert.ok(!/—| - |…|\.\.\./.test(pr.message + G.PRUEBAS.map(p => p.pregunta + p.como + p.opciones.map(o => o.label).join('')).join('')), 'puntuación humana')
  ok('progresiones y diagnóstico: escalones antes de la pica, arranque por respuesta y equipo, bajar gana, el coach sugiere bajar')
}

// v11.4: todo sonido que se ofrece existe en el motor (16 y 40 Hz tronaban con "Frecuencia no admitida").
{
  const { BINAURAL } = moduleOf('focusStats'), { AUDIO_PRESETS, binauralWav } = moduleOf('binaural')
  for (const b of BINAURAL) assert.ok(AUDIO_PRESETS.some(p => p.beat === b.hz), `${b.label}: ${b.hz} Hz no lo genera el motor`)
  for (const p of AUDIO_PRESETS) assert.ok(binauralWav(p.beat).byteLength > 1000, `${p.name} genera audio`)
  ok('sonido: cada modo ofrecido genera audio de verdad')
}

// Auditoría 28-nov: de noche "Te toca" no manda a contestar las preguntas de la mañana.
{
  const { nowIndex } = moduleOf('pasoAhora')
  const n = (kind, state = 'todo') => ({ kind, state })
  const dia = [n('manana'), n('walk'), n('read'), n('night')]
  assert.equal(nowIndex(dia, 9), 0, 'en la mañana va primero Buenos días')
  assert.equal(nowIndex(dia, 21), 1, 'de noche salta Buenos días')
  assert.equal(nowIndex([n('manana'), n('walk', 'done')], 21), 0, 'si es lo único pendiente, sí toca')
  assert.equal(nowIndex([n('manana', 'done'), n('walk', 'done')], 21), -1)
  ok('Hoy de noche: Te toca salta las preguntas de la mañana salvo que sean lo único')
}

// Auditoría 28-nov: puntuación humana en TODO texto del código, no solo en lo que sale en pantalla
// (estados de carga y celdas vacías usaban "…" y "—"). Los comentarios no cuentan.
{
  const dir = path.join(__dirname, '../src'), malos = []
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
    const p = path.join(d, e.name)
    if (e.isDirectory()) return walk(p)
    if (!/\.tsx?$/.test(e.name)) return
    fs.readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
      const code = line.replace(/\/\/.*$/, '').replace(/\/\*.*?\*\//g, '')
      if (/^\s*\*/.test(line)) return
      if (/…|['"`>]—|—['"`<]/.test(code)) malos.push(`${path.relative(dir, p)}:${i + 1}`)
    })
  })
  walk(dir)
  assert.deepEqual(malos, [], 'puntos suspensivos o guion largo en texto de la interfaz')
  ok('puntuación humana en todo el código: sin "…" ni "—" en textos')
}

// Auditoría 28-nov: una copia local cortada no deja la app en "cargando" para siempre.
{
  const { parseMirror } = moduleOf('storage')
  const warn = console.warn; console.warn = () => {}
  try {
    assert.equal(parseMirror('{"reading":[{"id":"r1","day":"2026-11-2').reading.length, 0, 'copia cortada cuenta como vacía')
    assert.equal(parseMirror(JSON.stringify({ ...EMPTY_DATA, savedAt: 5 })).savedAt, 5, 'copia sana se lee igual')
  } finally { console.warn = warn }
  ok('arranque: copia local ilegible cuenta como vacía y gana IndexedDB')
}
{
  // 20-dic: al abrir se limpiaba la copia de IndexedDB Y la del espejo solo para comparar savedAt. Ahora se limpia
  // solo la que gana. Tiene que dar EXACTAMENTE lo mismo que la forma vieja, también cuando algo truena.
  const { elegirAlAbrir, parseMirror } = moduleOf('storage')
  const M = moduleOf('model')
  const vieja = (saved, raw) => { const database = M.normalizeData(saved); const mirror = raw ? parseMirror(raw) : M.EMPTY_DATA; return (mirror.savedAt ?? 0) > (database.savedAt ?? 0) ? mirror : database }
  const corre = f => { try { return { ok: f() } } catch (e) { return { error: e.message } } }
  const base = (savedAt, extra = {}) => ({ ...EMPTY_DATA, savedAt, profile: { name: 'Gael', onboardingComplete: true }, reading: [{ id: 'r' + savedAt, day: '2026-12-01', minutes: 10, note: '' }], ...extra })
  const guardadas = [base(100), base(200), base(150), base(undefined), base(NaN), { version: 3, savedAt: 999 }, { savedAt: 300 }, base(100, { savedAt: '500' })]
  const espejos = [null, '', JSON.stringify(base(150)), JSON.stringify(base(100)), JSON.stringify(base(50)), '{"reading":[{"id":"r1","day":"2026-11-2', JSON.stringify({ version: 9, savedAt: 9999 }), '5', JSON.stringify(base(1e12)), 'null', JSON.stringify(base(150, { savedAt: NaN }))]
  const warn = console.warn; console.warn = () => {}
  let casos = 0
  try {
    for (const g of guardadas) for (const e of espejos) {
      const a = corre(() => vieja(g, e)), b = corre(() => elegirAlAbrir(g, e))
      assert.deepEqual(b, a, `guardada ${JSON.stringify(g).slice(0, 40)} con espejo ${String(e).slice(0, 40)}`)
      casos++
    }
  } finally { console.warn = warn }
  assert.equal(casos, guardadas.length * espejos.length)
  const src = fs.readFileSync(path.join(__dirname, '../src/lib/storage.ts'), 'utf8')
  assert.match(src, /if \(saved\) return \{ data: elegirAlAbrir\(saved, rawLocal\(\)\)/, 'loadAppData usa la elección de una sola limpieza')
  ok(`arranque con una sola limpieza: ${casos} combinaciones dan lo mismo que antes, errores incluidos`)
}

// v14: la barra de abajo de Ricardo (4 y Más, tú eliges cuántos) y Finanzas con el formato de Ricardo.
{
  const B = moduleOf('barra')
  const ids = ['Hoy', 'Entrenar', 'Tareas', 'Lectura', 'Comida', 'Finanzas', 'Historial']
  let r = B.repartirBarra(ids)
  assert.deepEqual(r.visibles, ['Hoy', 'Entrenar', 'Tareas', 'Lectura'], 'por defecto 4 a la vista')
  assert.deepEqual(r.enMas, ['Comida', 'Finanzas', 'Historial'], 'el resto en Más')
  r = B.repartirBarra(ids.slice(0, 5))
  assert.equal(r.enMas.length, 0, 'si solo sobra una sección se muestra directo, sin Más de un renglón')
  r = B.repartirBarra(ids, { n: 3, orden: ['Finanzas', 'Hoy', 'Fantasma'] })
  assert.deepEqual(r.visibles, ['Finanzas', 'Hoy', 'Entrenar'], 'respeta tu orden e ignora secciones que no existen')
  assert.deepEqual(B.subirEnBarra(ids, undefined, 'Lectura').slice(0, 4), ['Hoy', 'Entrenar', 'Lectura', 'Tareas'], 'subir cambia de lugar con el de arriba')
  assert.equal(B.repartirBarra(ids, { n: 99, orden: [] }).visibles.length, 6, 'nunca más de 6 íconos')
  ok('barra: 4 y Más por defecto, tu orden, nunca un Más de un renglón y tope de 6')
}
{
  const F = moduleOf('finanzas')
  const R = moduleOf('records')
  const hoy = '2026-11-30'
  let d = normalizeData({ ...EMPTY_DATA, profile: { name: 'x', onboardingComplete: true } })
  const mov = (monto, nota, day = hoy) => ({ tipo: 'gasto', monto, cuenta: '', categoria: 'Transporte', nota, day })
  d = F.guardarMov(d, mov(1200, 'Camión'))
  assert.equal(F.favoritos(d, hoy).length, 0, 'una sola vez todavía no es favorito')
  d = F.guardarMov(d, mov(1200, 'camión ', '2026-11-29'))
  d = F.guardarMov(d, mov(4500, 'Tacos'))
  const favs = F.favoritos(d, hoy)
  assert.equal(favs.length, 1, 'lo repetido dos veces se vuelve favorito')
  assert.equal(favs[0].monto, 1200)
  d = F.guardarMov(d, mov(1200, 'Camión', '2026-08-01'))
  assert.equal(F.favoritos(d, hoy)[0].veces, 2, 'lo de hace más de 60 días no cuenta')
  assert.equal(F.diasSinAnotar(d, hoy), 0)
  assert.equal(F.categoriasOrdenadas(d, 'gasto')[0], 'Transporte', 'la categoría que más usas va primero')
  // Ida y vuelta por la nube: las 5 colecciones nuevas sobreviven a records y a la limpieza.
  d = F.guardarCuenta(d, { nombre: 'Efectivo', tipo: 'efectivo', saldo: 50000 })
  d = F.guardarDeuda(d, { tipo: 'meDeben', quien: 'Ricardo', monto: 2000 })
  d = F.guardarMeta(d, { nombre: 'Tenis', objetivo: 150000, llevas: 0 })
  d = F.guardarFijo(d, { nombre: 'Celular', monto: 20000, cuenta: '', categoria: 'Suscripciones', dia: 5 })
  const filas = R.toRecords(d, 1)
  for (const c of ['cuenta', 'movimiento', 'fijo', 'ahorro', 'deuda']) assert.ok(filas.some(f => f.collection === c), `la colección ${c} sube a la nube`)
  const vuelta = normalizeData(R.applyRecords(EMPTY_DATA, filas))
  assert.equal(vuelta.movimientos.length, d.movimientos.length, 'los movimientos regresan completos')
  assert.equal(vuelta.cuentas[0].nombre, 'Efectivo')
  assert.equal(normalizeData({ ...d, settings: { ...d.settings, barra: { n: 9, orden: ['Hoy', '<script>'] } } }).settings.barra, undefined, 'barra inválida se descarta')
  assert.deepEqual(normalizeData({ ...d, settings: { ...d.settings, barra: { n: 5, orden: ['Hoy', '<script>', 'Finanzas'] } } }).settings.barra, { n: 5, orden: ['Hoy', 'Finanzas'] })
  ok('finanzas: favoritos que salen solos, categorías por uso y las 5 colecciones de Ricardo van y vuelven de la nube')
}
{
  // 22-dic-2026 · Finanzas al 100: pegar del banco, sumar en el teclado y el mes en CSV.
  const F = moduleOf('finanzas')
  for (const [t, c] of [['$1,234.56', 123456], ['MXN 450', 45000], ['1.234,56', 123456], ['Total: 89.90 pesos', 8990], ['45,5', 4550], ['12,000', 1200000], ['1.000.000', 100000000], ['$ 99', 9900]])
    assert.equal(F.montoDePegado(t), c, `pegar "${t}"`)
  assert.equal(F.montoDePegado('sin cifra'), null)
  assert.equal(F.montoDePegado('0'), null, 'cero no es monto')
  assert.equal(F.cuentaDeTexto('120+45'), 16500)
  assert.equal(F.cuentaDeTexto('120+45-10.5'), 15450)
  assert.equal(F.cuentaDeTexto('120+'), 12000, 'el signo al final no estorba')
  assert.equal(F.cuentaDeTexto('10-20'), null, 'un total negativo no se guarda')
  assert.equal(F.cuentaDeTexto('1.234'), null, 'tres decimales no')
  let x = F.guardarCuenta({ ...moduleOf('model').EMPTY_DATA }, { nombre: 'Banco', tipo: 'debito', saldo: 0 })
  x = F.guardarMov(x, { tipo: 'gasto', monto: 4550, cuenta: x.cuentas[0].id, categoria: 'Comida', nota: 'Tacos, con "salsa"', day: '2026-12-03' })
  x = F.guardarMov(x, { tipo: 'ingreso', monto: 10000, cuenta: x.cuentas[0].id, categoria: 'Domingo', day: '2026-12-01' })
  const csv = F.csvMes(x, '2026-12').split('\n')
  assert.equal(csv[0], 'fecha,tipo,categoria,nota,cuenta,monto')
  assert.equal(csv[1], '2026-12-01,ingreso,Domingo,,Banco,100.00', 'ordenado por fecha')
  assert.equal(csv[2], '2026-12-03,gasto,Comida,"Tacos, con ""salsa""",Banco,-45.50', 'comas y comillas escapadas, gasto en negativo')
  ok('finanzas al 100: pegar cantidades de cualquier formato, el teclado suma y resta, y el mes sale en CSV')
}
{
  // 24-dic-2026 · Caza de bugs. Cada bloque es un fallo reproducido en la versión anterior (ahí truena).
  const M = moduleOf('model'), F = moduleOf('finanzas'), T = moduleOf('tareas'), L = moduleOf('lectura'), N = moduleOf('nfcActions')
  const vacio = () => M.normalizeData({ ...M.EMPTY_DATA }), caso = (nombre, f) => { try { f() } catch (e) { if (!process.env.TODOS) throw e; console.log('FALLA ' + nombre); return } if (process.env.TODOS) console.log('pasa  ' + nombre) }
  const tarea = o => ({ id: 't', text: 'x', status: 'pending', minutes: 25, level: null, updatedAt: 1, notes: '', project: '', subtasks: [], ...o })
  caso('anillo Mente', () => {
    const A = moduleOf('anillos'), d = { ...vacio(), tasks: [tarea({ status: 'done', dueDate: '2026-12-24', completedOn: '2026-12-23' })] }
    assert.equal(A.detalleAnillos(d, '2026-12-24').mente, 'sin leer', 'la de hoy que hiciste ayer ya no se pide')
    const viva = { ...d, tasks: [tarea({ dueDate: '2026-12-24' })] }
    assert.equal(A.detalleAnillos(viva, '2026-12-24').mente, 'sin leer · 0 de 1 tarea', 'la pendiente sí, y en singular')
  })
  caso('tarea del 31', () => {
    let t = [tarea({ repite: 'mes', dueDate: '2027-01-31' })]; const fechas = []
    for (let i = 0; i < 4; i++) { const v = t.find(x => x.status === 'pending'); fechas.push(v.dueDate); t = T.completarTareas(t, [v.id], v.dueDate) }
    assert.deepEqual(fechas, ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30'])
    const feb = t.find(x => x.dueDate === '2027-02-28'), des = T.desmarcarTarea(T.completarTareas([t.find(x => x.id === 't'), { ...feb, status: 'pending', completedOn: undefined }], [feb.id], '2027-02-28'), feb.id)
    assert.equal(des.find(x => x.dueDate === '2027-03-31').status, 'archived', 'deshacer encuentra la misma siguiente vez')
  })
  const semanal = () => F.cobrarFijos({ ...vacio(), fijos: [{ id: 'f', nombre: 'Gym', monto: 5000, cuenta: '', categoria: 'Otros', dia: 1, cada: 'semana', at: Date.parse('2026-12-07T12:00:00') }] }, '2026-12-24')
  caso('fijo borrado no revive', () => {
    const m = semanal().movimientos.at(-1), g = F.guardarMov(semanal(), { ...m, day: '2026-12-22' }, m.id)
    assert.equal(F.fijosMes(g, '2026-12-24')[0].anotado, true, 'con otra fecha sigue siendo la misma vez')
    assert.equal(F.cobrarFijos(F.borrarMov(g, m.id), '2026-12-24').movimientos.length, 2, 'borrado se queda borrado')
  })
  caso('fijo con otro día', () => {
    const g = F.guardarFijo(semanal(), { nombre: 'Gym', monto: 5000, cuenta: '', categoria: 'Otros', dia: 3, cada: 'semana' }, 'f', Date.parse('2026-12-24T12:00:00'))
    assert.equal(F.cobrarFijos(g, '2026-12-24').movimientos.length, 3, 'no cobra semanas pasadas en el día nuevo')
    assert.equal(F.guardarFijo(semanal(), { nombre: 'Gym 2', monto: 5000, cuenta: '', categoria: 'Otros', dia: 1, cada: 'semana' }, 'f').fijos[0].at, Date.parse('2026-12-07T12:00:00'), 'cambiar solo el nombre no mueve nada')
  })
  caso('pegar con fecha', () => {
    for (const [t, c] of [['$450 24 dic', 45000], ['OXXO 150.00 24/12/2026', 15000], ['24/12/2026 OXXO $150.00', 15000], ['1 234.50', 123450], ['18:30 Uber 89', 8900]]) assert.equal(F.montoDePegado(t), c, t)
  })
  caso('csv de mover', () => {
    let d = { ...vacio(), cuentas: [{ id: 'a', nombre: 'Efectivo', tipo: 'efectivo', inicial: 0, orden: 0, at: 1 }, { id: 'b', nombre: 'Banco', tipo: 'debito', inicial: 0, orden: 1, at: 1 }] }
    d = F.guardarMov(d, { tipo: 'mover', monto: 10000, cuenta: 'a', destino: 'b', day: '2026-12-01' })
    assert.equal(F.csvMes(d, '2026-12').split('\n').slice(1).reduce((s, f) => s + Number(f.split(',').at(-1)), 0), 0, 'mover entre tus cuentas no crea dinero')
    assert.equal(F.aCentavosConSigno('-150.5'), -15050); assert.equal(F.aCentavosConSigno('150'), 15000); assert.equal(F.aCentavosConSigno('-'), null)
  })
  caso('buscar sin acentos', () => {
    const m = { id: 'm', tipo: 'gasto', monto: 120000, cuenta: '', categoria: 'Transporte', nota: 'Camión, a la escuela', day: '2026-12-01', at: 1 }
    for (const q of ['camion', 'CAMIÓN,', '1,200', '$1200', 'transp']) assert.ok(F.coincideMov(m, q), q)
    assert.ok(!F.coincideMov(m, 'tacos'))
  })
  const t0 = Date.parse('2026-12-24T18:00:00'), leyendo = { ...vacio(), activeReading: { id: 'r', day: '2026-12-24', startedAt: t0, title: '', location: '' } }
  caso('etiqueta: minutos', () => {
    const r = N.nfcServerAction(leyendo, { tag: 'reading' }, t0 + 462000, '2026-12-24', '18:07')
    assert.match(r.title, /8 min/); assert.equal(r.next.reading[0].minutes, 8, 'guarda lo mismo que dice')
  })
  caso('etiqueta: 12 segundos', () => {
    const r = N.nfcServerAction(leyendo, { tag: 'reading' }, t0 + 12000, '2026-12-24', '18:00')
    assert.equal(r.next.reading.length, 0, 'un toque de 12 segundos no cuenta para la racha'); assert.equal(r.next.activeReading, null)
  })
  caso('etiqueta: noche de madrugada', () => {
    const n = c => N.nfcServerAction(vacio(), { tag: 'night', night: { capacity: 60, given: 60 } }, t0, '2026-12-25', c).next.checkins[0].day
    assert.equal(n('00:30'), '2026-12-24', 'a las 12:30 cierras el 24'); assert.equal(n('22:00'), '2026-12-25')
  })
  caso('lectura de madrugada en la app', () => assert.equal(moduleOf('sesionLectura').freshReading(Date.parse('2027-03-10T00:30:00')).day, '2027-03-09'))
  caso('ultimas lecturas', () => {
    let d = vacio(); ['Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete'].forEach(book => { d = L.logReading(d, '2026-12-24', { minutes: 5, book, mode: 'manual' }) })
    assert.equal(L.readingStats(d, '2026-12-24').recent[0].book, 'Siete', 'la última que guardaste va primero')
  })
  caso('Biblia con nombre', () => {
    const d = L.markBible({ ...vacio(), reading: [{ id: 'r1', day: '2026-12-24', minutes: 10, seconds: 600, note: '', captureMode: 'timer', source: 'bambu', title: 'Lectura' }] }, '2026-12-24', [{ book: 40, chapter: 1 }])
    assert.equal(L.readingStats(d, '2026-12-24').perBook[0].title, 'La Biblia')
  })
  caso('minutos de Biblia', () => {
    const novela = L.logReading(vacio(), '2026-12-24', { minutes: 20, book: 'Novela', mode: 'manual' }), r = L.guardarBiblia(novela, '2026-12-24', 30, [{ book: 40, chapter: 1 }])
    assert.equal(r.pegada, false); assert.equal(L.readingStats(r.data, '2026-12-24').todayMinutes, 50, 'los 30 de Biblia se suman a los 20 de la novela')
    const crono = { ...vacio(), reading: [{ id: 'r1', day: '2026-12-24', minutes: 10, seconds: 600, note: '', captureMode: 'timer', source: 'bambu', title: 'Lectura' }] }, p = L.guardarBiblia(crono, '2026-12-24', 30, [{ book: 40, chapter: 1 }])
    assert.equal(p.pegada, true); assert.equal(p.data.reading.length, 1, 'la del cronómetro no se duplica')
  })
  caso('terminar capitulo', () => {
    const d = L.terminarCapitulo(vacio(), '2026-12-24', { book: 40, chapter: 1 }, 300)
    assert.equal(moduleOf('rachaLectura').rachaDe(d, '2026-12-24').actual, 1, '"Ya cuenta en tu racha" es cierto'); assert.equal(d.bible.length, 1)
    assert.equal(L.terminarCapitulo(vacio(), '2026-12-24', { book: 40, chapter: 1 }, 99999).reading[0].minutes, 45, 'el lector abierto toda la tarde no suma horas')
  })
  caso('seguir leyendo', () => {
    const S = moduleOf('readingSession'), s = S.finishReading({ id: 'r', day: '2026-12-24', startedAt: 0, title: '', location: '' }, 600000)
    assert.equal(S.readingSeconds(S.seguirLeyendo(s, 1800000), 1800000), 600, 'los 20 minutos en la pantalla de cierre no son lectura')
  })
  caso('volver al bloque', () => {
    const B = moduleOf('bloque'), d = { ...vacio(), activeFocus: { id: 'a', task: 'x', startedAt: 0, endedAt: 600000, phase: 'closing', level: 2 } }
    assert.equal(moduleOf('focusStats').activeSeconds(B.volverAlBloque(d, 1800000).activeFocus, 1800000), 600)
  })
  caso('sin Entrenar no hay bloqueo', () => {
    const R = moduleOf('rutina'), d = { ...vacio() }
    d.settings = { ...d.settings, modules: { ...M.ALL_MODULES, training: false }, train: R.kikiWeek(), reminders: { ...d.settings.reminders, on: true } }
    assert.equal(R.lockActive(d, '2026-12-24', '19:01'), false)
    assert.ok(!moduleOf('reminders').dueNotes(d, Date.parse('2026-12-24T19:01:00')).some(n => n.kind === 'trainLate'))
    assert.equal(R.lockActive({ ...d, settings: { ...d.settings, modules: M.ALL_MODULES } }, '2026-12-24', '19:01'), true, 'con Entrenar sigue bloqueando')
  })
  caso('service worker', () => {
    const sw = fs.readFileSync(path.join(__dirname, '../public/sw.js'), 'utf8')
    assert.match(sw, /response\.ok && [^\n]*index[^\n]*pathname\)/, 'solo la portada se guarda como la app')
  })
  ok('caza de bugs 24-dic: tareas, finanzas, lectura, etiquetas y enfoque dicen y guardan lo mismo')
}

{
  // 31-dic: bugs del celular reportados por Gael y los que salieron al abrir la app con datos como los suyos.
  const Ma = moduleOf('manana'), Mu = moduleOf('musculos'), X = moduleOf('xp'), F = moduleOf('finanzas'), L = moduleOf('libre'), { EXERCISES } = moduleOf('exercises')
  const dia = '2027-03-10'
  const con = (habits, extra = {}) => normalizeData({ ...EMPTY_DATA, ...extra, settings: { ...EMPTY_DATA.settings, morningSetup: true, habits } })
  assert.doesNotMatch(Ma.morningTitle(1, 1), /perfecta/, 'una pregunta no hace una mañana perfecta')
  assert.match(Ma.morningTitle(3, 3), /perfecta/)
  assert.equal(Ma.morningTitle(2, 3), '2 de 3 listos')
  const uno = con([{ id: 'p', label: 'Sin pantalla antes de dormir', mark: 'P', when: 'manana' }, { id: 's', label: 'Tender cama', mark: 'T', when: 'manana', archived: true }])
  assert.deepEqual(Ma.morningOptions(uno).map(o => [o.habit.id, o.on]), [['p', true], ['s', false], ['tel-hora', false]], 'lo archivado se puede volver a prender y no se duplica la cama')
  const dos = Ma.toggleMorning(uno, uno.settings.habits[1])
  assert.deepEqual(Ma.morningHabits(dos).map(h => h.id), ['p', 's'])
  assert.deepEqual(Ma.morningHabits(Ma.toggleMorning(dos, dos.settings.habits[1])).map(h => h.id), ['p'])
  assert.equal(Ma.morningHabits(Ma.toggleMorning(uno, Ma.PHONE_MORNING)).length, 2, 'una sugerencia nueva se agrega')
  // Archivar un hábito no te quita el XP que ya ganaste.
  const h = [{ id: 'a', label: 'Agua', mark: 'A' }, { id: 'b', label: 'Bici', mark: 'B' }, { id: 'c', label: 'Cama', mark: 'C' }]
  const marcas = { habits: { [dia]: ['a'] } }
  assert.equal(X.xpOn(con(h, marcas), dia), X.xpOn(con([{ ...h[0], archived: true }, h[1], h[2]], marcas), dia))
  // El coach guarda ids: cada uno cae en su músculo y se enseña con su nombre.
  const serie = (exercise, i) => ({ id: 's' + i, day: dia, at: i + 1, exercise, reps: 10 })
  const st = Mu.muscleStats(con([], { sets: ['row-backpack', 'row-backpack-1arm', 'single-bridge', 'calf-raise-single', 'neck-curl', 'pushup-diamond'].map(serie) }), dia, 'semana')
  assert.deepEqual([st.Espalda.sets, st.Piernas.sets, st.Brazos.sets, st.Pecho.sets], [2, 2, 0, 1])
  assert.ok(st.Espalda.top.every(x => !/^[a-z0-9-]+$/.test(x.name)), 'nombres, no ids')
  EXERCISES.filter(e => !e.muscles.cuello).forEach(e => assert.ok(Mu.muscleOf(e.id, 'Míos'), `${e.id} sin músculo`))
  assert.ok(!L.exerciseList(con([], { sets: [serie('row-backpack', 1)] })).some(e => e.name === 'row-backpack'), 'la lista de Libre no enseña ids')
  // Un fijo que todavía te pregunta "¿ya pasó?" no puede decir "ya está".
  const fijo = { id: 'f', nombre: 'Luz', monto: 100, dia: 5, categoria: 'Casa', cuenta: '', at: 1 }
  const cobrado = F.cobrarFijos(con([], { fijos: [fijo] }), dia, 1)
  assert.equal(F.fijosMes(cobrado, dia)[0].porConfirmar, true)
  assert.equal(F.fijosMes(F.confirmar(cobrado, cobrado.movimientos.at(-1).id), dia)[0].porConfirmar, false)
  ok('bugs del celular 31-dic: mañana honesta, XP que no se borra, músculos del coach y fijos por confirmar')
}
{
  // 22-dic-2026 · Gracias y Notas: dos colecciones nuevas que van y vuelven de la nube sin perder renglones.
  const M = moduleOf('model'), R = moduleOf('records'), G = moduleOf('gracias'), N = moduleOf('notas')
  let x = { ...M.EMPTY_DATA }
  x = G.guardarGracia(x, '2026-12-20', ['  Mi familia ', '', 'La salud'])
  assert.deepEqual(x.gracias[0].items, ['Mi familia', 'La salud'], 'vacíos fuera y orillas recortadas')
  const igual = G.guardarGracia(x, '2026-12-20', ['Mi familia', 'La salud'])
  assert.equal(igual, x, 'sin cambios no escribe (no sube a la nube de balde)')
  x = G.guardarGracia(x, '2026-12-21', ['Un amigo'])
  assert.equal(G.rachaGracias(x, '2026-12-22'), 2, 'hoy aún no cuenta y la racha no se rompe')
  x = G.guardarGracia(x, '2026-12-22', ['Hoy'])
  assert.equal(G.rachaGracias(x, '2026-12-22'), 3)
  assert.equal(G.rachaGracias(x, '2026-12-24'), 0, 'un día sin gracias la corta')
  assert.equal(G.guardarGracia(x, '2026-12-22', ['', ' ']).gracias.length, 2, 'sin renglones el día se borra')
  assert.equal(G.guardarGracia(x, '2026-12-23', Array(10).fill('a')).gracias.find(g => g.day === '2026-12-23').items.length, 7, 'tope de 7')
  assert.equal(G.recuerdoDe(x, '2026-12-27').cuando, 'Hace una semana')
  assert.equal(G.recuerdoDe(x, '2026-12-20'), null, 'sin días anteriores no hay recuerdo')
  let r = N.guardarNota(x, { titulo: '', texto: 'Ideas\nuno\n  dos  \n\n' })
  x = r.data
  const id = r.id
  assert.equal(x.notas[0].texto, 'Ideas\nuno\n  dos', 'conserva renglones y sangría, quita lo vacío del final')
  assert.equal(N.tituloDe(x.notas[0]), 'Ideas', 'sin título usa el primer renglón')
  assert.equal(N.guardarNota(x, { titulo: '', texto: 'Ideas\nuno\n  dos' }, id).data, x, 'igual no reescribe')
  x = N.guardarNota(x, { titulo: 'Escuela', texto: 'Examen de álgebra' }, undefined, 5).data
  x = N.fijarNota(x, id)
  assert.equal(N.buscarNotas(x)[0].id, id, 'la fijada va primero')
  assert.equal(N.buscarNotas(x, 'ALGEBRA').length, 1, 'busca sin acentos ni mayúsculas')
  assert.equal(N.guardarNota(x, { titulo: ' ', texto: ' ' }, id).data.notas.length, 1, 'vaciar una nota la borra')
  // Ida y vuelta por la nube y por el limpiador del modelo (el iPhone con copia vieja no la rompe).
  const filas = R.toRecords(x)
  assert.ok(filas.some(f => f.collection === 'gracia') && filas.some(f => f.collection === 'nota'))
  const vuelta = R.applyRecords(M.normalizeData({ ...M.EMPTY_DATA }), filas)
  assert.deepEqual(M.normalizeData(vuelta).notas.map(n => n.texto).sort(), x.notas.map(n => n.texto).sort())
  assert.equal(M.normalizeData(vuelta).gracias.length, 3)
  assert.equal(M.cleanNotaRow({ id: 'a', texto: '   ' }), null, 'nota vacía no entra')
  assert.equal(M.cleanGraciaRow({ id: 'x', day: 'mal', items: ['a'] }), null, 'día inválido no entra')
  const mig = fs.readFileSync(path.join(__dirname, '../supabase/migrations/20261222000000_bambu_gracias_notas.sql'), 'utf8')
  assert.match(mig, /'gracia', 'nota'/, 'la base acepta las dos colecciones')
  {
    // 22-dic (tarde): Gracias y Notas son extras opcionales. Sin decidir, se ven solo si ya escribiste algo.
    const M = moduleOf('model')
    const vacio = M.normalizeData({ ...M.EMPTY_DATA })
    assert.equal(M.extraOn(vacio, 'gracias'), false, 'alguien nuevo no ve Gracias hasta que la prende')
    assert.equal(M.extraOn(vacio, 'notas'), false)
    const conNota = { ...vacio, notas: [{ id: 'n', texto: 'x', at: 1, editada: 1 }] }
    assert.equal(M.extraOn(conNota, 'notas'), true, 'si ya escribiste notas no se te esconden')
    const apagada = M.normalizeData({ ...conNota, settings: { ...vacio.settings, modules: { ...M.ALL_MODULES, notas: false, gracias: true } } })
    assert.equal(M.extraOn(apagada, 'notas'), false, 'apagarla manda aunque tengas notas'); assert.equal(M.extraOn(apagada, 'gracias'), true)
    assert.equal(apagada.settings.modules.notas, false, 'el limpiador conserva la decisión')
    assert.ok(!('gracias' in M.normalizeData({ ...vacio, settings: { ...vacio.settings, modules: { ...M.ALL_MODULES, gracias: 'si' } } }).settings.modules), 'basura no se guarda como decisión')
    const kk = fs.readFileSync(path.join(__dirname, '../kiki/src/lib/model.ts'), 'utf8')
    assert.match(kk, /typeof m\.gracias === 'boolean'/, 'la versión de Ricardo no borra la decisión al guardar ajustes'); assert.match(kk, /typeof m\.notas === 'boolean'/)
    const app = fs.readFileSync(path.join(__dirname, '../src/App.tsx'), 'utf8')
    assert.match(app, /id === 'Gracias' \? extraOn\(data, 'gracias'\)/); assert.match(app, /id === 'Notas' \? extraOn\(data, 'notas'\)/)
  }
  ok('gracias y notas: renglones limpios, racha que no se rompe antes de tiempo, fijadas arriba, búsqueda sin acentos y van y vuelven de la nube')
}
{
  // 22-dic-2026 · Tu caña v2: cada tramo es un paso de hoy, hojas por racha, dorada al 80%, sin azar. Sin cueva ni esfera.
  const K = moduleOf('cana')
  const a = K.canaDe({ pasos: [1, 1, 0.5, 0, 0], ahora: 2, racha: 7, pct: 0.46 })
  assert.equal(a.tramos.length, 5, 'un tramo por paso'); assert.equal(a.hechos, 2); assert.equal(a.total, 5); assert.equal(a.encendidos, 2)
  assert.deepEqual(a.tramos.map(t => t.estado), ['ok', 'ok', 'sig', 'falta', 'falta'], 'hechos, el que te toca y lo que falta')
  assert.equal(a.tramos[2].lleno, 0.5, '"1 de 2" llena medio tramo')
  assert.equal(a.hojas.length, 2, 'una hoja cada 3 días de racha'); assert.equal(a.estado, 'viva')
  assert.deepEqual(K.canaDe({ pasos: [0, 1, 0], ahora: 0, racha: 0, pct: 0.3 }).tramos.map(t => t.estado), ['sig', 'ok', 'falta'], 'cada tramo es SU paso, en el orden del camino')
  const vacia = K.canaDe({ pasos: [], racha: 0, pct: 0 })
  assert.equal(vacia.tramos.length, 3, 'sin pasos se dibujan 3 tramos apagados'); assert.ok(vacia.tramos.every(t => t.estado === 'falta')); assert.equal(vacia.estado, 'dormida')
  const llena = K.canaDe({ pasos: Array(30).fill(1), racha: 400, pct: 0.85 })
  assert.equal(llena.tramos.length, 10, 'tope de 10 tramos'); assert.ok(llena.tramos.every(t => t.estado === 'ok')); assert.equal(llena.hojas.length, 6); assert.equal(llena.estado, 'dorada')
  const veinte = K.canaDe({ pasos: [...Array(6).fill(1), ...Array(14).fill(0)], racha: 0, pct: 0.3 })
  assert.equal(veinte.encendidos, 3, 'con 20 pasos cada tramo junta 2 y se enciende al completarlos')
  assert.equal(K.canaDe({ pasos: [7, -2], racha: 0, pct: 1 }).tramos[0].lleno, 1, 'valores fuera de rango no salen de la caña')
  assert.ok(llena.tramos.every(t => t.y > 0 && t.y + t.h <= K.LIENZO.h), 'diez tramos caben en el lienzo')
  assert.ok(llena.hojas.every(h => h.y > 0 && h.y < K.LIENZO.h))
  assert.equal(new Set(llena.hojas.map(h => h.y)).size, 3, 'las hojas se reparten en 3 nudos, no se enciman')
  assert.deepEqual(K.canaDe({ pasos: [1, 1, 0.5, 0, 0], ahora: 2, racha: 7, pct: 0.46 }), a, 'sin azar')
  assert.equal(K.canaDe({ pasos: [NaN], racha: NaN, pct: NaN }).luz, 0.25, 'datos rotos no la rompen')
  const hoy = fs.readFileSync(path.join(__dirname, '../src/HoyLista.tsx'), 'utf8')
  assert.ok(/<Cabecera[^>]*hoy-cab[\s\S]{0,300}<TuCana/.test(hoy), 'Tu caña vive dentro de la portada de Hoy (columna izquierda en compu)')
  assert.ok(!/pd-orbe|pd-rocas|pd-nebula/.test(fs.readFileSync(path.join(__dirname, '../src/bambu.css'), 'utf8')), 'sin cueva ni esfera')
  ok('tu caña: un tramo por paso de hoy, hojas por racha, dorada al 80%, en la portada de Hoy y sin azar')
}
{
  // 22-dic-2026 · Gimnasio: escalera propia por patrón, historial aparte de casa y se progresa con kilos.
  const E = moduleOf('exercises'), C = moduleOf('coach'), M = moduleOf('model')
  assert.ok(E.ladder('empuje').every(e => !e.gym), 'la escalera de casa no mezcla el gym')
  assert.ok(E.gymLadder('empuje').length >= 2 && E.gymLadder('empuje').every(e => e.gym && e.equipment.includes('gym')))
  for (const slot of ['empuje', 'hombro', 'jalon', 'aduccion', 'biceps', 'pierna', 'bisagra', 'pantorrilla', 'core']) assert.ok(E.gymLadder(slot).length, `el gym tiene ${slot}`)
  const base = M.normalizeData({ ...M.EMPTY_DATA, settings: { ...M.EMPTY_DATA.settings, age: 13, equipment: ['nada', 'pared'] } })
  const gym = { ...base, settings: { ...base.settings, equipment: ['nada', 'pared', 'gym'] } }
  assert.ok(!C.enGym(base) && C.enGym(gym))
  assert.ok(!C.currentForSlot(base, 'empuje').gym, 'en casa, ejercicio de casa')
  assert.equal(C.currentForSlot(gym, 'empuje').id, E.gymLadder('empuje')[0].id, 'en el gym arranca en lo más sencillo del gym')
  assert.equal(C.currentForSlot(gym, 'cuello_flex').gym, undefined, 'cuello no tiene gym: sigue el de casa')
  const ex = E.exercise('gym-db-press')
  const mk = (id, day, reps) => ({ id, day, at: Date.parse(day + 'T18:00:00'), exercise: 'gym-db-press', reps, loadKg: 12.5, rir: 1 })
  const tope = { ...gym, sets: [mk('a', '2026-12-01', 12), mk('b', '2026-12-01', 12)] }
  const p = C.progression(tope, ex, 2, '2026-12-05')
  assert.equal(p.verdict, 'subir'); assert.match(p.message, /2\.5 kg/); assert.equal(p.next, undefined, 'en el gym se suben kilos, no se cambia solo de ejercicio')
  assert.equal(C.currentForSlot(tope, 'empuje').id, 'gym-db-press', 'el gym recuerda su propio escalón')
  assert.ok(!C.currentForSlot({ ...tope, settings: base.settings }, 'empuje').gym, 'volver a casa no arrastra el del gym')
  assert.equal(E.nextInLadder('pike-hold').id, 'pike-negative')
  assert.ok(E.EXERCISES.filter(e => !e.gym).length >= 59, 'más escalones en casa')
  ok('gimnasio: escalera propia, historial aparte de casa, sube de kilos y los escalones nuevos de casa no rompen las escaleras')
}

// 4-dic-2026 · Deportes que cuentan: escalar carga espalda, bíceps y antebrazo; el coach lo deja descansar,
// el día fuerte ya fue tu sesión y cierra anillo y racha. Y el estiramiento cambia cada día y sigue lo que usaste.
{
  const D = moduleOf('deportes'), C = moduleOf('coach'), S = moduleOf('stretch'), A = moduleOf('anillos'), J = moduleOf('jardin')
  assert.equal(D.buscarDeportes('climbing')[0]?.id, 'escalar', 'climbing encuentra Escalar')
  assert.equal(D.buscarDeportes('rocódromo')[0]?.id, 'escalar', 'sin acentos y por alias')
  const day = '2026-12-08', ayer = '2026-12-07', at = h => new Date(`${day}T${h}:00:00`).getTime()
  const base = normalizeData({ ...EMPTY_DATA, settings: { ...EMPTY_DATA.settings, footballDays: [] } })
  const conDeporte = (d, min, int, id = 'escalar') => ({ ...base, activities: [D.deporteActivity(d, D.deportePorId(id), id, min, int, true)] })
  const escaloAyer = conDeporte(ayer, 90, 2)

  // Coach: sin deporte toca torso completo; después de escalar, torso sin jalones (espalda y bíceps descansan).
  assert.equal(C.todayPlan(base, at(10)).title, 'Hoy toca torso.')
  // Con las piernas frescas, después de escalar toca pierna, sin el agarre que el muro ya cargó.
  const pi = C.todayPlan(escaloAyer, at(10))
  assert.equal(pi.title, 'Hoy toca pierna y core.', 'escalar ayer: el coach se va a lo que está fresco')
  assert.ok(pi.items.every(it => it.exercise.muscles.antebrazo !== 1 && it.exercise.muscles.espalda !== 1), 'sin antebrazo ni espalda')
  // Si mañana hay fútbol (no toca pierna), torso sin jalones: espalda y bíceps descansan, empuje, hombro y cuello sí.
  const conFutMañana = d => ({ ...d, settings: { ...d.settings, footballDays: [C.weekday(C.shift(day, 1))] } })
  assert.equal(C.todayPlan(conFutMañana(base), at(10)).title, 'Hoy toca torso.')
  const p = C.todayPlan(conFutMañana(escaloAyer), at(10))
  assert.equal(p.title, 'Hoy toca torso sin jalones.', 'escalar ayer quita los jalones, no todo el día')
  assert.ok(p.items.length >= 2 && p.items.every(it => it.exercise.muscles.espalda !== 1 && it.exercise.muscles.biceps !== 1), 'nada que cargue espalda o bíceps')
  assert.ok(p.fuera?.length && /escalar/i.test(p.fuera[0].why), 'dice qué salió y por qué')
  assert.equal(C.todayPlan(conDeporte(ayer, 30, 1), at(10)).title, 'Hoy toca torso.', 'media hora suave no cambia el plan')
  const estados = C.muscleStates(escaloAyer, at(10))
  assert.ok(estados.find(s => s.id === 'antebrazo').weekSets > 0, 'el deporte suma series estimadas a la semana')
  assert.ok(C.efectoDeporte(conFutMañana(base), escaloAyer.activities[0], at(10)).includes('torso sin jalones'), 'la hoja dice lo que va a decidir el coach')
  assert.match(C.efectoDeporte(base, escaloAyer.activities[0], at(10)), /espalda, bíceps y antebrazo/)
  // El día que escalas en serio, eso fue tu sesión.
  const hoyFuerte = conDeporte(day, 90, 2)
  assert.match(C.todayPlan(hoyFuerte, at(20)).title, /^Hoy ya entrenaste: escalar/)
  assert.doesNotMatch(C.todayPlan(conDeporte(day, 30, 2), at(20)).title, /^Hoy ya entrenaste/, '30 min normal no es una sesión entera')
  // Anillo de Cuerpo, racha y semana.
  assert.equal(D.creditoDeporte(hoyFuerte, day), 1)
  assert.equal(A.anillosDe(hoyFuerte, day).cuerpo, 1, 'escalar cierra el anillo de Cuerpo')
  assert.equal(J.rachaOn(hoyFuerte, day), true, 'escalar no rompe la racha')
  assert.equal(J.rachaOn(base, day), false)
  assert.equal(C.weekSessions(hoyFuerte, day).deportes, 1)
  // Mi rutina: lo de ayer también ajusta hoy, solo si fue en serio.
  const aj = D.ajusteDe(escaloAyer, day)
  assert.equal(aj.nivel, 'rebaja'); assert.deepEqual(aj.ayer, ['Escalar']); assert.ok(aj.musculos.includes('Espalda'))
  assert.equal(D.ajusteDe(conDeporte(ayer, 30, 1), day), null, 'lo suave de ayer no toca la rutina de hoy')
  // Agujetas del día siguiente: solo los músculos de ese deporte, y una vez.
  const pregunta = D.agujetasPorPreguntar(escaloAyer, day)
  assert.ok(pregunta && pregunta.musculos.includes('antebrazo') && !pregunta.musculos.includes('cuadriceps'), 'escalar pregunta por brazos y espalda, no piernas')
  assert.match(pregunta.texto, /escalar 90 min/)
  assert.equal(D.agujetasPorPreguntar({ ...escaloAyer, checkins: [{ id: day, day, soreness: ['espalda'] }] }, day), null, 'si ya anotaste agujetas no vuelve a preguntar')
  assert.ok(D.agujetasPorPreguntar(conDeporte(ayer, 90, 2, 'futbol'), day).musculos.includes('cuadriceps'))

  // Estiramientos: cambian cada día y no repiten la mitad de lo de ayer.
  for (const w of ['manana', 'noche']) {
    let repetidas = 0, total = 0
    for (let d = 2; d <= 28; d++) {
      const hoy = new Set(S.planEstiramiento(w, `2026-12-${String(d).padStart(2, '0')}`).steps.map(s => s.name))
      const antes = new Set(S.planEstiramiento(w, `2026-12-${String(d - 1).padStart(2, '0')}`).steps.map(s => s.name))
      repetidas += [...hoy].filter(n => antes.has(n)).length; total += hoy.size
    }
    assert.ok(repetidas / total <= 0.35, `${w}: repite ${Math.round(repetidas / total * 100)}% de lo de ayer`)
  }
  assert.ok(S.ROUTINES.manana.moves.length >= 18 && S.ROUTINES.noche.moves.length >= 24, 'biblioteca amplia de posturas')
  assert.equal(new Set(S.TEMAS.map(t => t.id)).size, 7, 'un tema por día de la semana')
  // Lo que usaste sale primero: después de escalar, antebrazo o dorsal y el porqué en una frase.
  const noche = S.planEstiramiento('noche', day, escaloAyer)
  assert.ok(noche.enfoque.some(z => z === 'antebrazo' || z === 'dorsal'), 'después de escalar estira antebrazo o dorsal')
  assert.match(noche.motivo, /escalar/)
  assert.ok(noche.steps.some(s => s.zone === 'antebrazo'), 'el antebrazo del escalador entra en la noche')
  const sore = S.planEstiramiento('noche', day, { ...escaloAyer, checkins: [{ id: day, day, soreness: ['espalda'] }] })
  assert.ok(sore.steps.filter(s => s.zone === 'dorsal').every(s => s.suave) && sore.agujetas.includes('dorsal'), 'con agujetas va suave')
  assert.ok(moduleOf('science').EVIDENCE.some(e => e.id === 'climb-growth'), 'el aviso de dedos para escaladores que crecen tiene fuente')
  ok('deportes y estiramientos: escalar ayer da torso sin jalones, escalar fuerte hoy es tu sesión y cierra anillo y racha, y el estiramiento rota y sigue lo que usaste')
}

// 5-dic-2026 · Tu día de lectura termina a las 4 am. Gael leyó la Biblia de 12:05 a 12:12 am después de una comida
// familiar y la lectura cayó en el día nuevo: se le cerraron 143 días de racha. Lo de madrugada es de la noche de ayer.
{
  const RL = moduleOf('rachaLectura'), L = moduleOf('lectura')
  const { nfcServerAction } = moduleOf('nfcActions')
  assert.equal(RL.diaLecturaDe('2026-12-05', '00:12'), '2026-12-04', 'a las 12:12 am todavía es la noche del 4')
  assert.equal(RL.diaLecturaDe('2026-12-05', '03:59'), '2026-12-04')
  assert.equal(RL.diaLecturaDe('2026-12-05', '04:00'), '2026-12-05', 'a las 4 am empieza el día nuevo')
  assert.equal(RL.diaLecturaDe('2027-01-01', '01:00'), '2026-12-31', 'cruza de año')
  assert.equal(RL.diaLectura(new Date('2026-12-05T00:12:00').getTime()), '2026-12-04')
  assert.equal(RL.diaLectura(new Date('2026-12-05T12:00:00').getTime()), '2026-12-05')
  assert.equal(RL.esMadrugada(new Date('2026-12-05T00:30:00').getTime()), true)
  assert.equal(RL.esMadrugada(new Date('2026-12-05T09:00:00').getTime()), false)
  // La racha: 2, 3 y la lectura de madrugada guardada con el día de lectura siguen la racha; con el día de calendario se rompía.
  const dias = ['2026-12-02', '2026-12-03']
  assert.equal(RL.rachaLectura([...dias, RL.diaLectura(new Date('2026-12-05T00:12:00').getTime())], '2026-12-04').actual, 3, 'la lectura de las 12:12 am sigue la racha')
  assert.equal(RL.rachaLectura([...dias, '2026-12-05'], '2026-12-05').actual, 1, 'antes: el día de calendario la cortaba')
  // El cronómetro guarda con el día con que empezó: el que arrancó a las 12:05 am queda en el 4.
  const base = normalizeData({ ...EMPTY_DATA })
  const inicio = new Date('2026-12-05T00:05:00').getTime()
  const leyendo = L.startReading(base, RL.diaLectura(inicio), 'La Biblia', null, inicio)
  const guardada = L.stopReading(leyendo, inicio + 196000)
  assert.equal(guardada.reading[0].day, '2026-12-04'); assert.equal(guardada.reading[0].seconds, 196)
  // La etiqueta NFC en el servidor hace lo mismo con la hora de pared.
  const nfc = nfcServerAction(base, { tag: 'reading' }, inicio, '2026-12-05', '00:05')
  assert.equal(nfc.next.activeReading.day, '2026-12-04', 'la etiqueta de las 12:05 am también es de la noche de ayer')
  assert.equal(nfcServerAction(base, { tag: 'reading' }, inicio, '2026-12-05', '07:30').next.activeReading.day, '2026-12-05')
  ok('lectura: tu día termina a las 4 am; lo de madrugada sigue la racha de ayer en la app, el cronómetro y la etiqueta')
}

// 5-dic-2026 · Branding predecible: cada sección abre con la Cabecera de Bambú (d-hero campo). El dorado se gana y
// el verde sólido es LA acción: ninguna sección vuelve a abrir con una tarjeta amarilla o verde sólida propia.
{
  const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')
  for (const f of ['TareasSimple.tsx', 'FoodPage.tsx', 'FinanzasPage.tsx', 'Jardin.tsx', 'Night.tsx'])
    assert.match(src(f), /<(Cabecera|Heading)\b/, `${f} abre con la Cabecera de Bambú`)
  // 22-dic (fusión): Ajustes abre con el Perfil (avatar del rango, nombre y cuatro cifras), a la Duolingo.
  assert.match(src('AjustesSimple.tsx'), /<Perfil\b/, 'Ajustes abre con el Perfil')
  // La cifra del título va enorme y sola: "20 días leyendo" se parte en 20 y "días leyendo"; "Torso" no se toca.
  const re = new RegExp(src('ui.tsx').match(/const cifra = typeof title === 'string' \? \/(.+?)\/\.exec\(title\)/)[1])
  assert.deepEqual([...re.exec('20 días leyendo')].slice(1), ['20', 'días leyendo'])
  assert.deepEqual([...re.exec('140 kcal')].slice(1), ['140', 'kcal'])
  assert.deepEqual([...re.exec('$1,250.50')].slice(1), ['$1,250.50', undefined])
  assert.equal(re.exec('Torso'), null); assert.equal(re.exec('Capítulo 2'), null); assert.equal(re.exec('Buenas tardes'), null); assert.equal(re.exec('3er lugar'), null, 'no corta un título que solo empieza con número')
  for (const f of ['TareasSimple.tsx', 'FoodPage.tsx', 'MiRutina.tsx', 'TrainingPage.tsx', 'ReadingPage.tsx'])
    assert.doesNotMatch(src(f), /d-hero (gold|green|blue)\b|d-comida-hero/, `${f}: la cabecera no es dorada ni verde sólida`)
  assert.match(src('ui.tsx'), /className=\{`d-hero \$\{tono\} cabecera/, 'la Cabecera pinta d-hero con su tono (campo por defecto)')
  const css = fs.readFileSync(path.join(__dirname, '../src/bambu.css'), 'utf8')
  assert.match(css, /\.d-unit2\.today \.d-unit2-head \{ background: var\(--d-green-light\)/, 'la cabecera de Hoy usa el mismo molde campo')
  // El primer cuadro de Inicio se amontonaba: el detalle de anillos se parte por partes, no a la mitad de "escalar 90 min".
  assert.match(src('Anillos.tsx'), /split\(' · '\)/, 'el detalle de anillos va en partes')
  assert.match(css, /\.d-anillos-ley\.detalle small em \{[^}]*white-space: nowrap/, 'cada parte del detalle no se corta')
  ok('branding: cada sección abre con la Cabecera de Bambú, sin cabecera dorada ni verde sólida, y el detalle de Hoy no se amontona')
}

// 22-dic-2026 · Cambio de sección: la luz de ambiente se quedaba "cargando" cortada en seco (.page medía 62 px con
// "Cargando"). Ahora el cambio va en startTransition con el Suspense FUERA del Guard con key (un límite nuevo siempre
// enseña el fallback), la luz vive en .main y el tinte se desliza. En pantalla lo mide scripts/transicion_seccion.mjs.
{
  const app = fs.readFileSync(path.join(__dirname, '../src/App.tsx'), 'utf8')
  const css = fs.readFileSync(path.join(__dirname, '../src/bambu.css'), 'utf8')
  const cuerpo = nombre => app.slice(app.indexOf(`const ${nombre} = useCallback(`), app.indexOf('}, [])', app.indexOf(`const ${nombre} = useCallback(`)))
  assert.match(app, /const \[navPendiente, startNav\] = useTransition\(\)/, 'la navegación usa una transición')
  assert.match(cuerpo('go'), /startNav\(\(\) => \{[^}]*setSection\(next\)/, 'go cambia de sección dentro de la transición')
  assert.match(cuerpo('irTab'), /startNav\(\(\) => \{[^}]*setSection\(id\)/, 'la barra cambia de sección dentro de la transición')
  // 22-dic (mejoras): la barra marca a dónde vas desde el toque y cada pestaña recuerda dónde ibas.
  assert.match(app, /const marcada: Section = navPendiente && destino \? destino : page/, 'la barra marca el destino mientras carga')
  assert.match(app, /aria-label=\{n\.label\} onClick=\{\(\) => irTab\(n\.id\)\}/, 'la barra de abajo usa irTab')
  assert.match(cuerpo('irTab'), /if \(id === actual\) \{ window\.scrollTo\(\{ top: 0, behavior: 'smooth' \}\)/, 'tocar la pestaña activa sube')
  assert.match(cuerpo('irTab'), /scrollDe\.current\[actual\] = window\.scrollY/, 'guarda el lugar de la pestaña que dejas')
  assert.doesNotMatch(cuerpo('go'), /scrollPendiente\.current = \{ y: scrollDe/, 'navegar desde el contenido abre arriba, no donde ibas')
  assert.match(app, /<Suspense fallback=\{<Cargando \/>\}><Guard [^>]*key=\{`\$\{page\}:\$\{dia\}`\}>/, 'el Suspense envuelve al Guard con key, no al revés')
  assert.doesNotMatch(app.slice(app.indexOf('<div className="section-in">')), /^\s*<Suspense/m, 'ningún Suspense nuevo dentro de la sección')
  assert.match(app, /precargarSecciones\b[\s\S]*setTimeout\(precargarSecciones/, 'las secciones se precargan con la app abierta')
  assert.match(css, /@property --amb \{ syntax: '<color>'/, 'el tinte de ambiente es un color animable')
  assert.match(css, /:root \.d-shell \.main \{\s*min-height: 100dvh; transition: --amb/, 'la luz vive en .main de alto completo')
  assert.doesNotMatch(css, /\.page\[data-seccion\] \{\s*background: radial-gradient/, 'la luz ya no vive en .page')
  ok('cambio de sección: sin "Cargando" en medio, luz en .main y el tinte se desliza')
}

// 22-dic-2026 · Muebles de la Fusión, cada uno medido en pantalla antes de arreglarlo.
{
  const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')
  const css = src('bambu.css'), duo = src('duo.css')
  // Barra de arriba: el overflow hidden cortaba la tinta de la "B" de "Bambú firme"; el nombre va del color del rango.
  assert.match(css, /\.top \.d-stat\.lvl \.d-rank-name \{ display: inline; overflow: visible;/, 'el nombre del rango no recorta su primera letra')
  assert.match(duo, /\.d-stat\.lvl b \{ color: var\(--rk, var\(--d-purple\)\) !important; \}/, 'el nombre del rango va del color de su insignia')
  assert.match(src('DuoTop.tsx'), /className="d-stat lvl" style=\{\{ '--rk': `var\(--d-t\$\{rank\.tier\}\)` \}/, 'DuoTop pasa el color del rango')
  // "Te toca": sin el halo gris (cuadro fantasma) y el frijol recorta su banda de luz.
  assert.match(css, /\.d-step2\.now \.d-node2::after \{ display: none; \}/, 'sin halo detrás del frijol')
  assert.match(css, /\.d-step2\.now \.d-node2 \{ overflow: hidden; \}/, 'la luz del frijol no asoma por las esquinas')
  assert.match(css, /@media \(min-width: 701px\) \{ :root \.d-shell \.d-unit2 \{ --cana: \d+px; \} \}/, 'en compu la caña no flota al centro')
  // La cifra de la portada se ajusta a su largo y el ojo de Finanzas no la tapa.
  assert.match(src('ui.tsx'), /<b className="cab-num" style=\{\{ '--len': cifra\[1\]\.length \}/, 'Cabecera pasa el largo de la cifra')
  assert.match(css, /h1 \.cab-num \{ font-size: min\(76px, calc\(100cqi \/ \(var\(--len, 4\) \* \.5\)\)\); \}/, 'la cifra se encoge para caber')
  assert.match(css, /\.fin-tienes \.cab-arte \{ position: absolute;/, 'el ojo sube al renglón de Tienes')
  // "En qué se fue": v14.css volvía rejilla el li y el botón entero cabía en 30%.
  assert.match(css, /:root \.d-shell \.fin-barras li \{ display: block; \}/, 'la fila de categoría usa todo el ancho')
  // A 320: etiquetas de los datos en dos renglones con las cifras alineadas, Movimientos sin encimarse, "¿Cómo voy?" sin partirse.
  assert.match(css, /\.cab-datos > div \{ grid-row: span 3; grid-template-rows: subgrid;/, 'las tres columnas de datos comparten renglones')
  assert.match(css, /\.fin-mov > span:nth-child\(2\) > \* \{ min-width: 0;/, 'el nombre del movimiento no se mete en el monto')
  assert.match(css, /\.d-chart-controls \{ grid-template-columns: repeat\(auto-fit, minmax\(150px, 1fr\)\); \}/, 'los selectores de la gráfica se acomodan solos')
  // "Te toca" respira con scale (no transform) y se pausa al tocar.
  assert.match(css, /\.d-step2\.now \.d-node2 \{ animation: barro-respira /, '"Te toca" respira')
  assert.match(css, /@keyframes barro-respira \{ 0%, 100% \{ scale: 1; \}/, 'la respiración usa scale, no transform')
  assert.match(css, /\.d-step2\.now \.d-node2:active \{ animation: none; \}/, 'al tocar manda el apachurrón')
  ok('muebles: barra de arriba, "Te toca" sin halo, cifra que cabe y "En qué se fue" con aire')
}

// 5-dic-2026 · Más progresiones: la escalera de pierna llega a la pistol squat, cada escalón con foto real. Y el
// estiramiento a la mano: Hoy lo ofrece a su hora y Entrenar lo pone debajo del botón de la sesión.
{
  const E = moduleOf('exercises')
  const pierna = E.ladder('pierna').map(e => e.id)
  assert.deepEqual(pierna.slice(-3), ['pistol-box', 'pistol-assisted', 'pistol'], 'la escalera de pierna termina en la pistol squat')
  for (const id of pierna) {
    const img = E.imageOf(id)
    assert.ok(img, `${id} tiene foto`)
    for (const f of [img.start, img.end]) assert.ok(fs.statSync(path.join(__dirname, '../public', f)).size > 5000, `${f} existe y no es una foto rota`)
  }
  assert.equal(E.imageOf('pistol-box').start, 'ejercicios/pistol-0.jpg')
  assert.match(E.imageOf('pistol-assisted').similar, /puerta/, 'la foto con pesa explica la versión de casa')
  const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')
  // 6-dic: en Hoy estirar es un paso del camino (la tarjeta de arriba tapaba el camino), y abre el estiramiento.
  assert.match(src('HoyLista.tsx'), /stretchNode\(data, today, 'manana'\)[\s\S]*stretchNode\(data, today, 'noche'\)/, 'Hoy ofrece estirar a su hora')
  assert.match(src('HoyLista.tsx'), /n\.kind === 'stretch'\) openStretch\(/, 'el paso de estirar abre el estiramiento')
  assert.match(src('TrainingPage.tsx'), /<EstirarAhora data=\{data\} despues=/, 'Entrenar pone el estiramiento debajo de la sesión')
  ok('progresiones y estiramiento: la pierna llega a la pistol con foto real y estirar está en Hoy y en Entrenar')
}

// 5-dic-2026 · Finanzas en este teléfono: montos ocultos y candado de 4 números (huella con sal, nunca el código).
async function finPrivadoChecks() {
  const mem = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), _m: m } }
  const viejoLs = globalThis.localStorage, viejoSs = globalThis.sessionStorage
  globalThis.localStorage = mem(); globalThis.sessionStorage = mem()
  try {
    const P = moduleOf('finPrivado'), F = moduleOf('finanzas')
    assert.equal(F.pesos(12345), '$123.45')
    P.setMontosOcultos(true)
    assert.equal(F.pesos(12345), '$•••', 'con montos ocultos no sale la cifra')
    assert.equal(F.pesos(500, true), '+$•••'); assert.equal(F.pesos(-500), '-$•••')
    assert.equal(F.pesos(12345, false, true), '$123.45', 'el teclado de anotar sí enseña lo que escribes')
    P.setMontosOcultos(false)
    assert.equal(P.finanzasAbiertas(), true, 'sin candado se abre directo')
    assert.equal(await P.ponerCandado('12a4'), false, 'el código son 4 números')
    assert.equal(await P.ponerCandado('2468'), true)
    const guardado = globalThis.localStorage.getItem('bambu.fin.candado')
    assert.doesNotMatch(guardado, /2468/, 'el código nunca se guarda tal cual')
    P.cerrarFinanzas()
    assert.equal(P.finanzasAbiertas(), false, 'con candado y la sesión cerrada, pide el código')
    assert.equal(await P.abrirCandado('1111'), 'mal')
    assert.equal(await P.abrirCandado('2468'), 'ok'); assert.equal(P.finanzasAbiertas(), true)
    P.cerrarFinanzas()
    const t0 = 1800000000000
    for (let i = 0; i < 4; i++) assert.equal(await P.abrirCandado('0000', t0), 'mal')
    assert.equal(await P.abrirCandado('0000', t0), 'espera', 'al quinto intento mal toca esperar')
    assert.equal(await P.abrirCandado('2468', t0 + 1000), 'espera', 'mientras esperas ni el bueno entra')
    assert.equal(await P.abrirCandado('2468', t0 + P.ESPERA_MS + 1), 'ok', 'pasados 30 s el bueno entra')
    assert.equal(await P.quitarCandado('9999'), false, 'quitar pide el código actual')
    assert.equal(await P.quitarCandado(null), true, 'cerrar sesión lo quita sin código')
    assert.equal(P.tieneCandado(), false)
    ok('finanzas: montos ocultos como $•••, candado de 4 números con huella, espera tras 5 intentos y se quita al cerrar sesión')
  } finally { globalThis.localStorage = viejoLs; globalThis.sessionStorage = viejoSs }
}

// 5-dic-2026 · Ideas y bugs con RLS (cada quien lo suyo, sin update ni delete) y Amigos sin código.
{
  const sql = fs.readFileSync(path.join(__dirname, '../supabase/migrations/20261205000000_bambu_sugerencias.sql'), 'utf8')
  assert.match(sql, /enable row level security/); assert.match(sql, /force row level security/)
  assert.match(sql, /for insert to authenticated\s+with check \(user_id = auth\.uid\(\)\)/, 'solo insertas a tu nombre')
  assert.match(sql, /for select to authenticated\s+using \(user_id = auth\.uid\(\)\)/, 'solo lees lo tuyo')
  assert.doesNotMatch(sql, /for (update|delete|all)/, 'los usuarios no cambian ni borran sugerencias')
  assert.match(sql, /revoke all on table public\.bambu_sugerencias from anon/, 'sin sesión no se toca')
  assert.match(sql, /on delete cascade/, 'al borrar la cuenta se van sus sugerencias')
  assert.match(sql, />= 20/, 'tope diario')
  const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')
  assert.match(src('AjustesSimple.tsx'), /<Sugerencias onMessage=\{onMessage\} \/>/, 'Ajustes tiene Ideas y bugs')
  const am = src('AmigosSimple.tsx')
  assert.doesNotMatch(am, /Solo (con este código|te encuentran con tu código)/, 'Amigos ya no dice que solo te encuentran con código')
  assert.match(am, /if \(auto && perfil && perfil !== 'cargando'\) \{ setAuto\(false\); void buscar\(\) \}/, 'el link de un amigo lo busca solo')
  assert.match(am, /Mandar mi link/)
  ok('ideas y bugs con RLS de solo lo tuyo y tope diario; Amigos agrega por apodo o link, sin pedir código')
}

// 5-dic-2026 (tarde) · Otras ligas: portadas iguales, Amigos que compite, Comida a tu medida y el diagnóstico.
async function otrasLigasChecks() {
  const T = moduleOf('tablaSemana')
  const hoy = '2026-12-03'
  const lunes = moduleOf('libre').mondayOf(hoy)
  const pasado = moduleOf('jardin').shiftDay(lunes, -7)
  const fila = (uid, puntos, yo = false) => ({ uid, apodo: uid, avatar: 0, racha: 0, puntos, oros: 0, mejora: 0, yo, lugar: 0 })
  // Rival directo: al de arriba le faltan sus puntos menos los tuyos más uno (empatar no es pasar).
  assert.deepEqual(T.rivalDe([fila('kiki', 15), fila('ana', 12), fila('yo', 9, true)]), { tipo: 'alcanzar', apodo: 'ana', faltan: 4 }, 'el rival es el que tienes justo arriba')
  assert.deepEqual(T.rivalDe([fila('yo', 20, true), fila('kiki', 14)]), { tipo: 'ganando', apodo: 'kiki', ventaja: 6 })
  assert.deepEqual(T.rivalDe([fila('kiki', 10), fila('yo', 10, true)]), { tipo: 'empate', apodo: 'kiki' })
  assert.equal(T.rivalDe([fila('yo', 3, true)]), null, 'solo no hay rival')
  // Campeón de la semana pasada, con lo que cada quien publicó; empate arriba = nadie.
  const pub = (uid, semanaDe, puntos, puntosPrev) => ({ uid, apodo: uid, avatar: 0, racha: 0, semanaDe, puntos, puntosPrev })
  assert.equal(T.campeonPasado([pub('yo', lunes, 5, 30), pub('kiki', lunes, 9, 22)], hoy).uid, 'yo')
  assert.equal(T.campeonPasado([pub('yo', lunes, 5, 18), pub('kiki', pasado, 25)], hoy).uid, 'kiki', 'quien no ha publicado esta semana cuenta con su semana guardada')
  assert.equal(T.campeonPasado([pub('yo', lunes, 5, 20), pub('kiki', lunes, 9, 20)], hoy), null, 'empate arriba no corona a nadie')
  assert.equal(T.campeonPasado([pub('yo', lunes, 5, 60), pub('kiki', lunes, 0, 1)], hoy).puntos, 42, 'tope de 42')
  // Puntos de hoy: solo si lo publicado es de hoy, tope 6.
  assert.equal(T.puntosHoy({ hoy: { dia: hoy, puntos: 4 } }, hoy), 4)
  assert.equal(T.puntosHoy({ hoy: { dia: '2026-12-02', puntos: 4 } }, hoy), 0, 'lo de ayer no cuenta hoy')
  assert.equal(T.puntosHoy({ hoy: { dia: hoy, puntos: 99 } }, hoy), 6)
  // Chocar los cinco: huella corta sin uid, una por amigo al día, se vacía al cambiar de día, máximo 30.
  const h = await T.huellaChoque('uid-yo', 'uid-kiki', hoy)
  assert.match(h, /^[0-9a-f]{12}$/); assert.doesNotMatch(h, /uid/)
  assert.notEqual(h, await T.huellaChoque('uid-kiki', 'uid-yo', hoy), 'de mí para ti no es lo mismo que de ti para mí')
  let c = T.sumarChoque(undefined, h, hoy)
  assert.deepEqual(c, { dia: hoy, h: [h] })
  assert.equal(T.sumarChoque(c, h, hoy).h.length, 1, 'el mismo choque no se cuenta dos veces')
  assert.deepEqual(T.sumarChoque(c, 'otro', '2026-12-04'), { dia: '2026-12-04', h: ['otro'] }, 'día nuevo, lista nueva')
  for (let i = 0; i < 40; i++) c = T.sumarChoque(c, `h${i}`, hoy)
  assert.equal(c.h.length, 30)

  // Comida a tu medida: lo que más comes primero, lo tuyo se busca y va al plato sin ficha del catálogo.
  const U = moduleOf('tuyos')
  let d = normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true } })
  const meal = (id, day, slot, items, at = 1) => ({ id, day, at, slot, items })
  d = { ...d, meals: [
    meal('m1', hoy, 'desayuno', [{ name: 'Huevo', qty: 2, unit: 'pieza', kcal: 144, protein: 12.6, group: 'proteina', foodId: 'huevo' }, { name: 'Tortilla', qty: 2, unit: 'pieza', kcal: 140, protein: 4, group: 'cereal', foodId: 'tortilla' }], 1),
    meal('m2', hoy, 'comida', [{ name: 'Huevo', qty: 1, unit: 'pieza', kcal: 72, protein: 6.3, group: 'proteina', foodId: 'huevo' }, { name: 'Torta de la esquina', qty: 2, unit: 'porción', kcal: 900, protein: 40, group: 'platillo' }], 2),
    meal('m3', '2026-12-02', 'cena', [{ name: 'torta de la ESQUINA ', qty: 1, unit: 'porción', kcal: 450, protein: 20, group: 'platillo' }, { name: 'Plátano', qty: 1, unit: 'pieza', kcal: 105, protein: 1.3, group: 'fruta', foodId: 'platano' }], 3),
  ] }
  const mios = U.misAlimentos(d)
  assert.deepEqual(mios.slice(0, 2).map(x => x.name), ['Torta de la esquina', 'Huevo'], 'ordenado por veces (la torta 2, el huevo 2: gana la más reciente)')
  const torta = mios.find(x => x.tuyo)
  assert.equal(torta.kcal, 450, 'la porción tuya sale de dividir entre la cantidad')
  assert.equal(torta.veces, 2, 'mayúsculas y espacios no la duplican')
  assert.equal(mios.find(x => x.id === 'huevo').tuyo, false, 'lo del catálogo conserva su ficha')
  assert.deepEqual(U.buscarTuyos(mios, 'ésquina').map(x => x.name), ['Torta de la esquina'], 'se busca sin acentos')
  assert.equal(U.buscarTuyos(mios, 'huevo').length, 0, 'buscar tuyos no repite el catálogo')
  const it = U.itemTuyo(torta, 1.5)
  assert.equal(it.foodId, undefined); assert.equal(it.kcal, 675); assert.equal(it.protein, 30)
  const plato = U.platoDelDia(d, hoy)
  assert.equal(plato.rebanadas.reduce((s, r) => s + r.pct, 0), 100, 'las rebanadas suman 100')
  assert.equal(plato.rebanadas[0].clave, 'proteina', 'el plato se sirve en orden fijo: proteína primero')
  assert.ok(plato.rebanadas.find(r => r.clave === 'otros').pct > 50, 'la torta es más de la mitad del día')
  assert.deepEqual(plato.tiempos.map(t => t.ok), [true, true, false, false])
  assert.deepEqual(U.platoDelDia(d, '2026-11-01').rebanadas, [], 'día sin comida, plato vacío')
  const tercios = { ...d, meals: [meal('t', '2026-11-02', 'comida', [{ name: 'a', qty: 1, unit: 'x', kcal: 100, protein: 0, group: 'proteina' }, { name: 'b', qty: 1, unit: 'x', kcal: 100, protein: 0, group: 'cereal' }, { name: 'c', qty: 1, unit: 'x', kcal: 100, protein: 0, group: 'fruta' }])] }
  assert.equal(U.platoDelDia(tercios, '2026-11-02').rebanadas.reduce((s, r) => s + r.pct, 0), 100, 'tres tercios redondeados (33+33+33) se completan a 100')
  for (const r of plato.rebanadas) assert.match(r.color, /^var\(--d-[a-z0-9-]+\)$/, 'colores del plato solo con tokens')

  // Portadas: la semana de entreno cuenta días distintos y series de lunes a hoy.
  const Po = moduleOf('portada')
  const sets = [{ day: lunes }, { day: lunes }, { day: hoy }, { day: pasado }, { day: '2026-12-09' }]
  assert.deepEqual(Po.semanaEntreno({ ...d, sets }, hoy), { dias: 2, series: 3 })

  // Diagnóstico: errores locales (lo nuevo primero, sin repetir en 10 s, máximo 12) y revisión de datos.
  const mem = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) } }
  const viejoLs = globalThis.localStorage
  globalThis.localStorage = mem()
  try {
    const E = moduleOf('errores')
    E.anotarError('Lectura', new TypeError('x is undefined'), 1000)
    E.anotarError('Lectura', new TypeError('x is undefined'), 5000)
    assert.equal(E.erroresRecientes().length, 1, 'el mismo error en menos de 10 s cuenta una vez')
    E.anotarError('Lectura', new TypeError('x is undefined'), 20000)
    for (let i = 0; i < 20; i++) E.anotarError('Hoy', `fallo ${i}`, 30000 + i)
    const lista = E.erroresRecientes()
    assert.equal(lista.length, 12); assert.equal(lista[0].texto, 'fallo 19', 'lo más nuevo primero')
    assert.equal(E.textoDeError(new RangeError('a\n  b')), 'RangeError: a b')
    E.borrarErrores(); assert.equal(E.erroresRecientes().length, 0)
    globalThis.localStorage.setItem(E.ERRORES_KEY, '{roto'); assert.deepEqual(E.erroresRecientes(), [], 'basura en el almacenamiento no truena')
  } finally { globalThis.localStorage = viejoLs }
  const R = moduleOf('revisarDatos')
  const limpio = R.revisarDatos(normalizeData({ ...EMPTY_DATA, profile: { name: 'G', onboardingComplete: true } }), hoy)
  assert.equal(limpio.filter(x => x.nivel === 'ojo').length, 0, 'datos vacíos no dan alarmas')
  const sucio = { ...d, reading: [{ id: 'r', day: hoy, minutes: 10, note: '', title: 'L' }, { id: 'r', day: hoy, minutes: 5, note: '', title: 'L' }, { id: 'f', day: '2027-01-01', minutes: 5, note: '', title: 'L' }], meals: [...d.meals, meal('vacia', hoy, 'cena', [])] }
  const textos = R.revisarDatos(sucio, hoy).map(x => x.texto).join(' | ')
  assert.match(textos, /1 registro repetido/); assert.match(textos, /después de hoy/); assert.match(textos, /Comidas: 1 sin alimentos/)
  assert.ok(R.totalRegistros(sucio) >= 7)

  // El código: una portada en todas las secciones (Hoy lleva sus tres datos dentro de Tu caña), Comida sin "Lo de siempre" y sin calorías a un menor.
  const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')
  for (const f of ['FoodPage.tsx', 'FinanzasPage.tsx', 'TareasSimple.tsx', 'Jardin.tsx', 'AmigosSimple.tsx', 'MiRutina.tsx', 'RachaLectura.tsx']) assert.match(src(f), /datos=\{/, `${f} usa la portada con sus tres datos`)
  assert.doesNotMatch(src('FoodPage.tsx'), /Lo de siempre, en un toque/, 'el bloque repetido de Comida se fue (vive en Repetir)')
  const mc = src('MetaComida.tsx')
  assert.match(mc, /cifra: \{ valor: t\.kcal, unidad: 'kcal hoy' \}/, 'la cifra del festejo son tus kcal, también en crecimiento (Gael: es muy importante)')
  assert.doesNotMatch(mc, /text: `\$\{t\.kcal\} kcal/, 'las kcal van en la cifra, no repetidas en el texto')
  assert.match(src('ui.tsx'), /className="mm-rebanada"/, 'el plato se sirve por rebanadas')
  assert.match(src('AmigosSimple.tsx'), /chocarCinco\(uid, otro\)/); assert.match(src('App.tsx'), /onRetar=\{\(\) => \{ try \{ localStorage\.setItem\('bambu\.entreno\.modo', 'duelos'\)/)
  assert.match(src('App.tsx'), /anotarError\(/, 'App guarda los errores para el diagnóstico')
  ok('otras ligas: rival y campeón, chocar los cinco, tus alimentos y el plato, semana de entreno, errores y revisión de datos, portada en todas las secciones')
}

// 6-dic: Habilidades. Cada paso trae una imagen que existe, su meta se practica con reloj, se puede brincar de paso
// y el historial sale de las prácticas guardadas como actividad (sin tocar el modelo).
{
  const H = moduleOf('habilidades'), E = moduleOf('exercises')
  for (const h of H.HABILIDADES) for (const p of h.pasos) {
    const ref = E.imageOf(p.img)
    assert.ok(ref, `${h.nombre}, ${p.nombre}: la imagen ${p.img} no existe`)
    for (const f of [ref.start, ref.end]) assert.ok(fs.existsSync(path.join(__dirname, '../public', f)), `${h.nombre}, ${p.nombre}: falta ${f}`)
    const plan = H.planDe(p.meta)
    assert.ok(plan.veces >= 1 && plan.cuanto >= 1, `${p.nombre}: la meta "${p.meta}" no se lee`)
  }
  assert.deepEqual(H.planDe('3 series de 20 s'), { veces: 3, cuanto: 20, segundos: true, lado: '' })
  assert.deepEqual(H.planDe('3 series de 8 por pierna'), { veces: 3, cuanto: 8, segundos: false, lado: 'pierna' })
  assert.deepEqual(H.planDe('5 intentos'), { veces: 5, cuanto: 30, segundos: true, lado: '' })
  const pino = H.habilidad('pino')
  assert.deepEqual(H.ponerPaso({ lagartija: 2 }, pino, 9), { lagartija: 2, pino: 5 }, 'brincar de paso nunca se sale de la escalera')
  const acts = [{ day: '2026-12-01', note: H.notaPractica(pino, pino.pasos[0]) }, { day: '2026-12-05', note: H.notaPractica(pino, pino.pasos[1]) }, { day: '2026-12-06', note: 'Habilidad: Lagartija, Completa' }]
  assert.deepEqual(H.practicasDe(acts, pino), { veces: 2, ultima: '2026-12-05' })
  const hs = fs.readFileSync(path.join(__dirname, '../src/Habilidades.tsx'), 'utf8')
  assert.match(hs, /<MoveImage start=\{ref\.start\}/, 'la tarjeta del paso enseña su imagen')
  assert.match(hs, /plan\.segundos[\s\S]*<Practica iv=[\s\S]*<Series plan=/, 'aguantar va con reloj; repeticiones, por series')
  ok('habilidades: imagen en cada paso, práctica según la meta, brincar de paso e historial')
}

// 11-dic: notas, pasos y copiar. Una sesión de Claudio le dejó a Gael una tarea con nota que nunca vio: Bambú la
// guardaba y no la enseñaba. Toda pantalla con tareas enseña la nota, se edita sin romper la sincronización y se copia.
{
  const N = moduleOf('notaTarea'), R = moduleOf('records')
  const base = { id: 'a', text: 'Revisar doc', status: 'pending', minutes: 25, level: null, updatedAt: 1, notes: '', project: '', subtasks: [] }
  const d0 = { ...EMPTY_DATA, tasks: [base, { ...base, id: 'b' }] }
  const d1 = N.editarTarea(d0, 'a', { notes: 'Abre el doc  \n' }, 50)
  assert.equal(d1.tasks[0].notes, 'Abre el doc')
  assert.equal(d1.tasks[0].updatedAt, 50, 'updatedAt nuevo: gana en la otra compu')
  assert.notEqual(d1.tasks[0], d0.tasks[0], 'objeto nuevo: diffRecords lo sube')
  assert.equal(d1.tasks[1], d0.tasks[1], 'las demás tareas no se tocan')
  assert.equal(N.editarTarea(d1, 'a', { notes: 'Abre el doc' }, 60), d1, 'sin cambio no se escribe nada')
  assert.equal(N.editarTarea(d1, 'a', { text: '   ' }, 70), d1, 'un título vacío no se guarda')
  // Ida y vuelta: lo que sube un teléfono (diffRecords) es lo que aplica la compu (applyRecords).
  const filas = R.diffRecords(d0, d1, 50)
  assert.deepEqual(filas.map(f => `${f.collection}/${f.id}`), ['task/a'])
  assert.equal(R.applyRecords(d0, filas).tasks.find(t => t.id === 'a').notes, 'Abre el doc', 'la nota llega a la otra compu')
  let p = N.agregarPaso(d1, 'a', 'Leer sección 2', 80, 'p1')
  p = N.agregarPaso(p, 'a', 'Mandar dudas', 81, 'p2')
  p = N.alternarPaso(p, 'a', 'p1', 82)
  assert.equal(N.agregarPaso(p, 'a', '   ', 83), p, 'un paso vacío no se agrega')
  assert.equal(N.marcaDe(p.tasks[0]), 'Nota · 1 de 2 pasos')
  assert.equal(N.marcaDe(base), null, 'sin nota ni pasos no hay marca')
  assert.equal(N.marcaDe({ notes: '  ', subtasks: [{ id: 'x', text: 'y', done: false }] }), '0 de 1 paso')
  assert.equal(R.applyRecords(d0, R.diffRecords(d0, p, 90)).tasks[0].subtasks.length, 2, 'los pasos también viajan')
  assert.equal(N.quitarPaso(p, 'a', 'p2', 84).tasks[0].subtasks.length, 1)
  assert.equal(N.textoParaCopiar(p.tasks[0]), 'Revisar doc\n\nAbre el doc\n\n- [x] Leer sección 2\n- [ ] Mandar dudas')
  assert.equal(N.textoParaCopiar(base), 'Revisar doc')
  assert.equal(N.archivarTarea(d0, 'a', 5).tasks[0].status, 'archived', 'borrar archiva: el borrado también viaja')
  const nota = 'Link: https://example.com/doc?tab=2. Y www.bambu.mx, nunca javascript:alert(1) (ver https://es.wikipedia.org/wiki/Bambú_(planta)).'
  const tz = N.trozosDeNota(nota)
  assert.deepEqual(tz.filter(t => t.url).map(t => t.url), ['https://example.com/doc?tab=2', 'https://www.bambu.mx', 'https://es.wikipedia.org/wiki/Bambú_(planta)'])
  assert.equal(tz.map(t => t.texto).join(''), nota, 'partir en links no pierde ni una letra')
  const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')
  for (const f of ['TareasSimple.tsx', 'HoyLista.tsx', 'FocusSimple.tsx']) assert.match(src(f), /<NotaPlegable /, `${f} enseña la nota`)
  assert.match(src('TareaDetalle.tsx'), /<details className="tarea-nota">/, 'la nota viene cerrada')
  const run = src('FocusSimple.tsx').split('function Running')[1].split('function Closing')[0]
  assert.match(run, /<details className="d-card fb-card fb-lista">/, 'con el reloj corriendo, tu lista va en un cajón cerrado')
  assert.match(run, /<BotonCopiar /, 'copiar con el reloj corriendo')
  assert.match(src('FocusSimple.tsx').split('function Running')[0], /<BotonCopiar /, 'copiar al elegir')
  assert.doesNotMatch(run, /reward\(|playSound\(/, 'con el reloj corriendo, palomear no festeja ni suena')
  ok('tareas: nota y pasos se editan, viajan a la otra compu, se copian con links tocables y el foco tiene su cajón quieto')
}
{
  // Avisos de la versión de Ricardo: los arma el cron con la fila de bambu_avisos, no con el historial.
  const K = moduleOf('avisosKiki')
  const a = (h, m = 0) => new Date(2026, 11, 18, h, m).getTime()
  const fila = x => K.filaAvisos({ user_id: 'yo', hora: '19:00', ultimo: '2026-12-17', hecho: false, racha: 5, fijos: [], cobros: [], pagos: [], liga: {}, ...x })
  const solo = (f, ahora, lado = {}) => K.avisosKiki(f, { retos: [], solicitudes: [], amigos: [], nombre: id => ({ beto: 'Beto', caro: 'Caro' })[id] ?? 'Un amigo', ...lado }, ahora, ahora)
  const llaves = r => r.notas.map(n => n.key)
  assert.deepEqual(llaves(solo(fila(), a(18, 59))), [], 'antes de tu hora no suena')
  assert.deepEqual(llaves(solo(fila(), a(19, 0))), ['rec:2026-12-18'])
  assert.deepEqual(llaves(solo(fila(), a(19, 45))), [], 'pasados 45 minutos ya no')
  assert.deepEqual(llaves(solo(fila({ ultimo: '2026-12-18', hecho: true }), a(19, 5))), [], 'con la meta hecha no molesta')
  assert.match(solo(fila({ ultimo: '2026-12-18' }), a(19, 5)).notas[0].title, /Vas bien/)
  assert.deepEqual(llaves(solo(fila(), a(21, 10))), ['racha:2026-12-18'])
  assert.deepEqual(llaves(solo(fila({ ultimo: '2026-12-15' }), a(21, 10))), [], 'si la racha ya se perdió no hay nada en peligro')
  const dinero = fila({ hora: '12:00', fijos: ['2026-12-18'], cobros: ['2026-12-18'], pagos: ['2026-12-19'] })
  assert.deepEqual(llaves(solo(dinero, a(8, 59))), [], 'el dinero avisa desde las 9')
  assert.deepEqual(llaves(solo(dinero, a(9, 0))), ['fijo:2026-12-18', 'cobro:2026-12-18'])
  for (const h of [22, 23, 0, 3, 6]) assert.deepEqual(llaves(solo(fila({ hora: `${String(h).padStart(2, '0')}:00`, fijos: ['2026-12-18'] }), a(h, 5))), [], `a las ${h} nada suena`)
  const reto = x => ({ id: 'r1', de: 'beto', participantes: ['beto', 'yo'], tipo: 'reps', ejercicio: 'Lagartijas', marcas: { beto: 34 }, marcado: {}, creado: a(11), movido: a(11), ...x })
  const tuya = solo(fila(), a(12), { retos: [reto()] })
  assert.deepEqual([tuya.notas[0].key, tuya.notas[0].title, tuya.notas[0].url], ['reto:r1', '⚔️ Beto te retó', '/kiki/?ir=retos'])
  assert.match(tuya.notas[0].body, /A vencer: 34/)
  assert.match(solo(fila(), a(12), { retos: [reto({ marcas: { beto: 34, yo: 40 } })] }).notas[0].title, /ganaste/)
  assert.match(solo(fila(), a(12), { retos: [reto({ marcas: { beto: 34, yo: 20 } })] }).notas[0].title, /Quedaste 2/)
  assert.deepEqual(llaves(solo(fila(), a(12), { retos: [reto({ participantes: ['beto', 'caro'] })] })), [], 'un reto ajeno no avisa')
  assert.deepEqual(llaves(solo(fila(), a(12), { solicitudes: [{ de: 'caro', creado: a(10) }, { de: 'beto', creado: a(10) - 3 * 86400000 }] })), [`amistad:caro:${a(10)}`], 'solo solicitudes recientes')
  const semana = moduleOf('libre').mondayOf('2026-12-18'), p = (uid, xp, s = semana) => ({ uid, xp, semanaDe: s })
  const va = solo(fila(), a(12), { yo: p('yo', 300), amigos: [p('beto', 100), p('caro', 400)] })
  assert.deepEqual([llaves(va), va.liga], [[], { semana, detras: ['beto'] }], 'quien ya iba arriba no avisa')
  const pasa = solo(fila({ liga: va.liga }), a(13), { yo: p('yo', 300), amigos: [p('beto', 340), p('caro', 400)] })
  assert.deepEqual(llaves(pasa), ['liga:beto:2026-12-18'])
  assert.deepEqual(llaves(solo(fila({ liga: pasa.liga }), a(13, 5), { yo: p('yo', 300), amigos: [p('beto', 350)] })), [], 'no repite')
  assert.deepEqual(llaves(solo(fila({ liga: { semana: '2026-12-07', detras: ['beto'] } }), a(13), { yo: p('yo', 300), amigos: [p('beto', 340)] })), [], 'lo de la semana pasada no cuenta')
  const rara = K.filaAvisos({ user_id: 1, hora: 'x', racha: 'y', fijos: 'z', liga: [] })
  assert.deepEqual([rara.hora, rara.racha, rara.fijos, rara.liga.detras], ['19:00', 0, [], []])
  const idx = fs.readFileSync(path.join(__dirname, '../supabase/functions/bambu-remind/index.ts'), 'utf8')
  assert.match(idx, /if \(error\) \{ console\.error\('avisos', error\.message\); return new Map\(\) \}/, 'sin la tabla nueva, los avisos de siempre siguen saliendo')
  ok('avisos de la versión de Ricardo: hora, racha, dinero, retos, amistad y liga, cada uno una vez y nada de noche')
}
{
  // Lo que llega del reloj guarda sus segundos, su nota y si es solo para ti; y lo que es solo para ti no sale en el perfil.
  const M = moduleOf('model')
  const corrida = { id: 'reloj-1766066400123', day: '2026-12-18', kind: 'other', minutes: 31, seconds: 1874, sport: 'correr', km: 5.2, deporte: 'correr', nota: 'Con Beto', privada: true, editada: true }
  assert.deepEqual(M.cleanActivityRow(corrida), corrida)
  assert.deepEqual(M.cleanActivityRow({ ...corrida, seconds: -4, nota: ' ', privada: 'si', editada: 1 }), { id: corrida.id, day: corrida.day, kind: 'other', minutes: 31, sport: 'correr', km: 5.2, deporte: 'correr' })
  const con = (actividades, ajustes = {}) => moduleOf('perfil').buildPerfil(M.normalizeData({ ...EMPTY_DATA, settings: { ...EMPTY_DATA.settings, tablas: { apodo: 'Ana', avatar: 1 }, ...ajustes }, activities: actividades }), 'u1', '2026-12-18').kmSemana
  const publica = { ...corrida, id: 'a2', km: 3, privada: undefined }
  assert.equal(con([corrida, publica]), 3, 'la que es solo para ti no suma')
  assert.equal(con([publica], { actividadPrivada: true }), 0, 'con la cuenta en solo para mí no sale ningún km')
  ok('actividades del reloj: segundos, nota y solo para ti se guardan, y lo privado no sale en el perfil')
}
{
  // Jardín (issue #17): a 320 px la escena se dibuja a 0.8 y cada día tiene que medir 32 px o más para el dedo,
  // sin que la celda de una fila se meta en la de otra ni se salga de la escena.
  const src = fs.readFileSync(path.join(__dirname, '../src/Jardin.tsx'), 'utf8')
  const filas = [...src.match(/const ROWS = \[([^\n]*)\]/)[1].matchAll(/y: ([\d.]+), s: ([\d.]+), gap: ([\d.]+)/g)].map(m => m.slice(1).map(Number))
  const celda = Number(src.match(/const CELL_W = (\d+)/)[1])
  const alto = Number(src.match(/className="d-scene" viewBox="0 0 360 (\d+)"/)[1])
  const escala = 288 / 360
  assert.equal(filas.length, 4, 'cuatro semanas')
  filas.forEach(([y, , gap], i) => {
    assert.ok(gap * escala >= 32, `fila ${i}: ${gap * escala} px de alto`)
    if (i > 0) assert.ok(y - gap >= filas[i - 1][0], `fila ${i} se encima con la ${i - 1}`)
  })
  assert.ok(celda * escala >= 32 && celda <= 51 - 8, 'ancho: 32 px o más sin encimarse con la vecina')
  assert.ok(filas[3][0] <= alto, 'la última fila cabe en la escena')
  assert.match(src, /className="sc-hit" x=\{20 - CELL_W \/ 2 \/ row\.s\} y=\{48 - row\.gap \/ row\.s\} width=\{CELL_W \/ row\.s\} height=\{row\.gap \/ row\.s\}/, 'el área táctil es la celda entera')
  // La esquina redondeada es hueco: con rx de 8 un toque a 3 px de la esquina caía en el día de la fila de atrás.
  assert.ok(Number(src.match(/className="sc-hit"[^>]*rx=\{(\d+) \/ row\.s\}/)[1]) <= 4, 'esquinas casi rectas')
  ok('jardín: cada día mide 32 px o más a 320 y las celdas no se enciman')
}
