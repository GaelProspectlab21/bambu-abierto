/**
 * Lo que hace una etiqueta NFC cuando NO hay sesión en el navegador.
 *
 * Por qué existe: en iPhone una etiqueta solo puede abrir Safari, nunca la app instalada, y
 * Safari tiene su propia sesión (en modo privado, ninguna). Así que la etiqueta lleva una llave
 * tuya y el servidor hace la acción directo en tu cuenta; la app instalada la ve al sincronizar.
 *
 * Analogía: el control de la cochera. No necesitas entrar a la casa para abrir el portón: el
 * control ya trae su código. Si lo pierdes, cambias el código (rotar la llave en Ajustes).
 *
 * Función pura: recibe tus datos y devuelve los datos nuevos y el mensaje. La usa la función
 * bambu-nfc (empaquetada en core.js) y las pruebas.
 */
import { activeHabits, makeId, type AppData } from './model'
import { finishReading, LECTURA_MIN, minutosDeLectura, readingSeconds } from './readingSession'
import type { NfcAction } from './nfc'
import { verdict } from './measure'
import { pauseActivity, pauseApp, pauseStats } from './pause'
import { clockOf, enPared, lockActive, paredDe, routineFor } from './rutina'
import { WAKE_PREFIX } from './jardin'
import { logStretch } from './stretch'
import { diaLecturaDe } from './rachaLectura'
import { despertadorDe, despertoHoy, logDespertar } from './despertador'

export type NfcResult = { next: AppData; title: string; text: string; open?: boolean; locked?: boolean }
export const BED_HABIT = { id: 'cama', label: 'Tender la cama', mark: 'T' }

function minutesOf(hhmm: string): number { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m }

export function bedAction(data: AppData, day: string, clock: string): NfcResult {
  const habits = data.settings.habits
  const existing = habits.find(h => !h.archived && (h.id === BED_HABIT.id || /cama/i.test(h.label)))
  const habit = existing ?? BED_HABIT
  const settings = existing ? data.settings : { ...data.settings, habits: [BED_HABIT, ...habits.filter(h => h.id !== BED_HABIT.id)] }
  const marked = (data.habits[day] ?? []).includes(habit.id)
  const woke = data.activities.some(a => a.day === day && a.kind === 'other' && a.note?.startsWith(WAKE_PREFIX))
  if (marked && woke) return { next: data, title: 'Tu cama ya estaba', text: 'Ya la habías tachado hoy.' }
  const next: AppData = {
    ...data, settings,
    habits: marked ? data.habits : { ...data.habits, [day]: [...(data.habits[day] ?? []), habit.id] },
    activities: woke ? data.activities : [...data.activities, { id: `wake:${day}`, day, kind: 'other', note: `${WAKE_PREFIX} ${clock}` }],
  }
  const goal = data.settings.reminders.wake
  const diff = minutesOf(clock) - minutesOf(goal)
  const late = diff >= 60 ? `${Math.floor(diff / 60)} h${diff % 60 ? ` ${diff % 60} min` : ''}` : `${diff} min`
  const text = diff <= 0 ? `A tiempo. Tu meta era ${goal}.` : `${late} después de tu meta de ${goal}.`
  return { next, title: `Cama tendida a las ${clock}`, text }
}

export function trainingAction(data: AppData, now: number, day: string, clock = clockOf(now)): NfcResult {
  const w = data.activeWorkout && !data.activeWorkout.endedAt ? data.activeWorkout : null
  if (w && now - w.startedAt < SAME_TOUCH) return { next: data, title: 'Tu rutina ya empezó', text: 'Vuelve a tocar el piso al terminar.' }
  if (w) {
    const sets = data.sets.filter(s => s.day === day).length
    const min = Math.round((now - w.startedAt) / 60000)
    if (!sets) return { next: { ...data, activeWorkout: null }, title: 'Cerrada sin series', text: 'No registraste ninguna serie, así que hoy no cuenta como entreno.' }
    return { next: { ...data, activeWorkout: null }, title: `Rutina cerrada: ${sets} ${sets === 1 ? 'serie' : 'series'}`, text: `${min} min. Buen trabajo.` }
  }
  // El plan se decide en la hora de pared del usuario; lo que se guarda (startedAt) sigue en hora real.
  const pared = paredDe(day, clock, now)
  const rt = routineFor(enPared(data, pared - now), day, pared)
  return { next: { ...data, activeWorkout: { startedAt: now } }, open: true, title: rt ? `Hoy: ${rt.title}` : 'Rutina iniciada', text: 'Abre Bambú desde el ícono y registra cada serie.' }
}
/** iPhone a veces lee la etiqueta dos veces seguidas: lo de menos de 8 s se toma como el mismo toque. */
const SAME_TOUCH = 8000

/** De 12 a 4 am la noche que cierras es la de ayer, igual que en la app (Night.tsx) y en la lectura. */
export const diaNoche = diaLecturaDe

export function nfcServerAction(data: AppData, action: NfcAction, now: number, day: string, clock = clockOf(now)): NfcResult {
  if (action.tag === 'cama') return bedAction(data, day, clock)
  if (action.tag === 'despertar') {
    if (despertoHoy(data, day)) return { next: data, title: 'Ya te levantaste', text: 'Tus lagartijas de hoy ya estaban.' }
    const meta = despertadorDe(data).reps, hechas = Math.round(action.wake?.reps ?? 0)
    if (hechas < meta) return { next: data, title: 'Todavía no', text: `Te ${meta - Math.max(0, hechas) === 1 ? 'falta 1 lagartija' : `faltan ${meta - Math.max(0, hechas)} lagartijas`} para apagarla.` }
    return { next: logDespertar(data, day, hechas, clock), title: `¡Arriba! ${hechas} lagartijas`, text: `A las ${clock}. Ya ganaste tu primer round del día.` }
  }
  if (action.tag === 'estirar') {
    const s = action.stretch
    if (!s || !(s.seconds >= 60)) return { next: data, title: 'Estiramiento sin guardar', text: 'Para que cuente, estira al menos un minuto.' }
    const min = Math.round(Math.min(s.seconds, 1800) / 60)
    return { next: logStretch(data, s.when, Math.min(s.seconds, 1800), day), title: 'Estiramiento guardado', text: `${min} min. Tu cuerpo te lo agradece.` }
  }
  if (action.tag === 'reading') {
    const s = data.activeReading
    if (s && s.endedAt) return { next: data, open: true, title: 'Tu lectura está detenida', text: 'Abre Bambú desde el ícono para completar los detalles de tu lectura.' }
    if (s) {
      if (now - s.startedAt < SAME_TOUCH) return { next: data, title: 'Tu lectura ya empezó', text: 'Vuelve a tocar la etiqueta cuando termines.' }
      const done = finishReading(s, now)
      const segundos = readingSeconds(done, now)
      // Igual que el botón Terminar de la app: menos de 30 segundos no es una lectura y no mueve tu racha.
      if (segundos < LECTURA_MIN) return { next: { ...data, activeReading: null }, title: 'Muy corta, no se guardó', text: 'Fueron menos de 30 segundos. Toca otra vez la etiqueta cuando empieces.' }
      const min = minutosDeLectura(segundos)
      return { next: { ...data, activeReading: done, reading: data.reading.some(r => r.id === done.id) ? data.reading : [...data.reading, { id: done.id, day: done.day, minutes: min, seconds: segundos, title: done.title || 'Lectura', note: done.note || '', captureMode: 'timer', source: 'bambu' }] }, open: true, title: `Lectura guardada: ${min} min`, text: 'Tu tiempo ya está registrado. Abre Bambú para añadir los capítulos y tu idea.' }
    }
    // 5-dic: con la etiqueta a las 12:30 am la lectura es de la noche de ayer, igual que en la app.
    return { next: { ...data, activeReading: { id: `reading:${makeId()}`, day: diaLecturaDe(day, clock), startedAt: now, title: '', location: '' } },
      title: 'Lectura iniciada', text: 'El cronómetro ya corre. Toca otra vez la etiqueta al terminar.' }
  }
  if (action.tag === 'training') return trainingAction(data, now, day, clock)
  if (action.tag === 'night') {
    const n = action.night
    if (!n) return { next: data, open: true, title: 'Tu reflexión de la noche', text: 'Ábrela desde el ícono de Bambú, en Más, Noche.' }
    const capacity = Math.max(0, Math.min(100, Math.round(n.capacity))), given = Math.max(0, Math.min(100, Math.round(n.given)))
    const noche = diaNoche(day, clock)
    const row = data.checkins.find(c => c.day === noche) ?? { id: noche, day: noche }
    const reflection = n.reflection?.trim().slice(0, 600) || undefined
    return { next: { ...data, checkins: [...data.checkins.filter(c => c.day !== noche), { ...row, id: noche, day: noche, capacity, given, ...(reflection ? { reflection } : {}) }] },
      title: `Noche registrada: ${given}% de ${capacity}%`, text: verdict(capacity, given).text }
  }
  if (action.tag === 'pause') {
    const app = pauseApp(action.app), outcome = action.outcome
    if (!outcome) return { next: data, title: 'Pausa', text: `Antes de ${app.name}, respira.`, locked: lockActive(data, day, clock) }
    if (outcome.kind === 'pase' && lockActive(data, day, clock)) {
      return { next: data, locked: true, title: 'Primero entrena', text: `Ya pasó tu hora límite y no has tocado el piso. Haz tu rutina y ${app.name} se abre solo.` }
    }
    const next = { ...data, activities: [...data.activities, pauseActivity(day, app, outcome)] }
    const s = pauseStats(next, day)
    const tally = `Hoy: ${s.resisted} de ${s.total} ${s.total === 1 ? 'vez' : 'veces'} elegiste otra cosa.`
    return outcome.kind === 'resistida'
      ? { next, title: 'Elegiste tu vida real', text: `${tally} Tu yo de la noche te lo agradece.` }
      : { next, title: `Pase de ${outcome.minutes} min`, text: `${tally} Entra con intención y sal cuando acabes.` }
  }
  if (action.tag === 'habit') {
    const habit = activeHabits(data.settings).find(h => h.id === action.habit)
    if (!habit) return { next: data, title: 'Hábito no encontrado', text: 'Esa etiqueta apunta a un hábito que ya no existe. Grábala de nuevo desde Ajustes.' }
    if ((data.habits[day] ?? []).includes(habit.id)) return { next: data, title: `${habit.label}: ya estaba`, text: 'Ya lo habías marcado hoy.' }
    return { next: { ...data, habits: { ...data.habits, [day]: [...(data.habits[day] ?? []), habit.id] } }, title: `Hecho: ${habit.label}`, text: 'Marcado en tu día.' }
  }
  const what = action.tag === 'focus' ? 'preparar tu bloque' : action.tag === 'checkin' ? 'tu check-in de la mañana' : 'registrar tu peso'
  return { next: data, open: true, title: 'Abre Bambú desde el ícono', text: `Para ${what} necesitas la app.` }
}
