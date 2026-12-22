/** Notas (22-dic): notas sueltas. Fijadas arriba, luego la última que editaste. */
import { makeId, type AppData, type Nota } from './model'

export function guardarNota(data: AppData, n: { titulo?: string; texto: string; fijada?: boolean }, id?: string, ahora = Date.now()): { data: AppData; id: string | null } {
  const titulo = (n.titulo ?? '').trim().slice(0, 120) || undefined
  const texto = n.texto.replace(/\r\n?/g, '\n').replace(/\s+$/, '').slice(0, 20000)
  const antes = id ? data.notas.find(x => x.id === id) : undefined
  if (!titulo && !texto.trim()) return { data: antes ? borrarNota(data, antes.id) : data, id: null }
  if (antes && antes.titulo === titulo && antes.texto === texto && !!antes.fijada === !!(n.fijada ?? antes.fijada)) return { data, id: antes.id }
  const nueva: Nota = { id: antes?.id ?? makeId(), titulo, texto, at: antes?.at ?? ahora, editada: ahora, fijada: (n.fijada ?? antes?.fijada) ? true : undefined }
  if (!nueva.titulo) delete nueva.titulo
  if (!nueva.fijada) delete nueva.fijada
  return { data: { ...data, notas: antes ? data.notas.map(x => x.id === antes.id ? nueva : x) : [nueva, ...data.notas] }, id: nueva.id }
}

export function borrarNota(data: AppData, id: string): AppData {
  return data.notas.some(n => n.id === id) ? { ...data, notas: data.notas.filter(n => n.id !== id) } : data
}

export function fijarNota(data: AppData, id: string): AppData {
  return { ...data, notas: data.notas.map(n => n.id === id ? (n.fijada ? (({ fijada: _f, ...r }) => r)(n) : { ...n, fijada: true }) : n) }
}

/** Busca en título y texto sin importar acentos ni mayúsculas. Fijadas primero, luego la más reciente. */
export function buscarNotas(data: AppData, q = ''): Nota[] {
  const plano = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const b = plano(q.trim())
  return data.notas.filter(n => !b || plano(`${n.titulo ?? ''}\n${n.texto}`).includes(b))
    .sort((a, c) => Number(!!c.fijada) - Number(!!a.fijada) || c.editada - a.editada)
}

/** Título para mostrar: el que pusiste o el primer renglón del texto. */
export function tituloDe(n: Nota): string {
  return n.titulo || n.texto.split('\n').find(l => l.trim())?.trim().slice(0, 80) || 'Nota'
}
