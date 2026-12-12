/**
 * Lo que una tarea trae además de su título: la nota (de qué se trata, links) y los pasos.
 *
 * 11-dic-2026: otra sesión de Claudio le dejó a Gael una tarea con nota. Bambú la guardaba y la sincronizaba,
 * pero ninguna pantalla la enseñaba, así que llegó el día y Gael no sabía qué hacer. Aquí viven las piezas
 * puras: editar sin romper la sincronización, el texto para copiar, la marca de la fila y los links.
 *
 * Sincronización: diffRecords sube una tarea cuando su OBJETO cambia, y gana el cambio con la hora más nueva.
 * Por eso cada edición crea un objeto nuevo con updatedAt nuevo; si nada cambió, devuelve los mismos datos.
 */
import { makeId, type AppData } from './model'
import type { PersonalTask } from './personal'

export type Paso = { id: string; text: string; done: boolean }
export type Cambio = { text?: string; notes?: string; subtasks?: Paso[] }

const MAX_TEXTO = 200, MAX_NOTA = 4000, MAX_PASOS = 100

/** Cambia el texto, la nota o los pasos de una tarea. Un título vacío no se guarda (la tarea no puede quedar sin nombre). */
export function editarTarea(d: AppData, id: string, cambio: Cambio, now = Date.now()): AppData {
  let tocada = false
  const tasks = d.tasks.map(t => {
    if (t.id !== id) return t
    const text = cambio.text === undefined ? t.text : cambio.text.trim().slice(0, MAX_TEXTO) || t.text
    const notes = cambio.notes === undefined ? t.notes ?? '' : cambio.notes.replace(/\s+$/, '').slice(0, MAX_NOTA)
    const subtasks = cambio.subtasks === undefined ? t.subtasks : cambio.subtasks.slice(0, MAX_PASOS)
    if (text === t.text && notes === (t.notes ?? '') && subtasks === t.subtasks) return t
    tocada = true
    return { ...t, text, notes, subtasks, updatedAt: now }
  })
  return tocada ? { ...d, tasks } : d
}

export const pasosDe = (t: Pick<PersonalTask, 'subtasks'>): Paso[] => t.subtasks ?? []

export function alternarPaso(d: AppData, id: string, pasoId: string, now = Date.now()): AppData {
  const t = d.tasks.find(x => x.id === id)
  return t ? editarTarea(d, id, { subtasks: pasosDe(t).map(p => p.id === pasoId ? { ...p, done: !p.done } : p) }, now) : d
}

export function agregarPaso(d: AppData, id: string, texto: string, now = Date.now(), pasoId = `p-${makeId().slice(0, 10)}`): AppData {
  const t = d.tasks.find(x => x.id === id), limpio = texto.trim().slice(0, MAX_TEXTO)
  return t && limpio ? editarTarea(d, id, { subtasks: [...pasosDe(t), { id: pasoId, text: limpio, done: false }] }, now) : d
}

export function quitarPaso(d: AppData, id: string, pasoId: string, now = Date.now()): AppData {
  const t = d.tasks.find(x => x.id === id)
  return t ? editarTarea(d, id, { subtasks: pasosDe(t).filter(p => p.id !== pasoId) }, now) : d
}

/** Borrar es archivar: así el borrado también viaja a la otra compu. */
export function archivarTarea(d: AppData, id: string, now = Date.now()): AppData {
  return { ...d, tasks: d.tasks.map(t => t.id === id ? { ...t, status: 'archived' as const, updatedAt: now } : t) }
}

/** Título, nota y pasos, listo para pegar en un chat o un documento. */
export function textoParaCopiar(t: { text: string; notes?: string; subtasks?: Paso[] }): string {
  const partes = [t.text.trim()]
  const nota = (t.notes ?? '').trim()
  if (nota) partes.push(nota)
  const pasos = t.subtasks ?? []
  if (pasos.length) partes.push(pasos.map(p => `- [${p.done ? 'x' : ' '}] ${p.text}`).join('\n'))
  return partes.join('\n\n')
}

/** La marca chica de la fila: "Nota", "1 de 3 pasos" o las dos. Sin nota ni pasos no hay marca. */
export function marcaDe(t: Pick<PersonalTask, 'notes' | 'subtasks'>): string | null {
  const nota = !!(t.notes ?? '').trim()
  const pasos = pasosDe(t)
  const cuenta = pasos.length ? `${pasos.filter(p => p.done).length} de ${pasos.length} ${pasos.length === 1 ? 'paso' : 'pasos'}` : ''
  if (nota && cuenta) return `Nota · ${cuenta}`
  return nota ? 'Nota' : cuenta || null
}

export type Trozo = { texto: string; url?: string }
const LINK = /\b(?:https?:\/\/|www\.)[^\s<>"']+/gi
/** La puntuación pegada al final es de la frase, no del link ("abre https://x.com/doc."). */
const COLA = /[.,;:!?'"»)\]]+$/

/** Parte la nota en texto y links. Solo http, https y www.: nunca un esquema raro como javascript:. */
export function trozosDeNota(nota: string): Trozo[] {
  const out: Trozo[] = []
  let desde = 0
  for (const m of nota.matchAll(LINK)) {
    let link = m[0].replace(COLA, '')
    // Un paréntesis que el link abrió es suyo (es.wikipedia.org/wiki/Bambú_(planta)).
    const abre = (link.match(/\(/g) ?? []).length, cierra = (link.match(/\)/g) ?? []).length
    if (abre > cierra && m[0].slice(link.length).startsWith(')')) link += ')'
    if (link.length < 5) continue
    const inicio = m.index ?? 0
    if (inicio > desde) out.push({ texto: nota.slice(desde, inicio) })
    out.push({ texto: link, url: /^www\./i.test(link) ? `https://${link}` : link })
    desde = inicio + link.length
  }
  if (desde < nota.length) out.push({ texto: nota.slice(desde) })
  return out
}

/** Copia sin depender de seleccionar texto. Plan B para Safari viejo o sin permiso del portapapeles. */
export async function copiarTexto(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(texto); return true }
  } catch { /* sigue con el plan B */ }
  try {
    const area = document.createElement('textarea')
    area.value = texto
    area.setAttribute('readonly', '')
    area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'
    document.body.appendChild(area)
    area.select()
    area.setSelectionRange(0, texto.length)
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  } catch { return false }
}
