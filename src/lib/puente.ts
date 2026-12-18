/**
 * Los ajustes viven en UN registro (`meta/settings`) y cada versión conoce ajustes que la otra no. Sin esto, abrir una
 * borraría lo que solo entiende la otra. Al subir se manda nada más lo que cambió en este teléfono; lo que solo existe en
 * la versión de Ricardo se guarda aparte, en `meta/ajustesKiki`.
 */
import type { RecordRow } from './records'

type Obj = Record<string, unknown>
export type FilaMeta = { id: string; payload: Obj; deleted: boolean; clientUpdatedAt: number }
export const EXTRA_KIKI = 'ajustesKiki'
const POR_PARTES = new Set(['modules', 'reminders'])

const esObjeto = (v: unknown): v is Obj => v !== null && typeof v === 'object' && !Array.isArray(v)
function estable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(estable).join(',')}]`
  if (esObjeto(v)) return `{${Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => `${JSON.stringify(k)}:${estable(v[k])}`).join(',')}}`
  return JSON.stringify(v ?? null)
}
export const iguales = (a: unknown, b: unknown) => estable(a) === estable(b)

export function aplicarCambios(nube: Obj, antes: Obj | null, ahora: Obj): Obj {
  const out: Obj = { ...nube }
  const previo = antes ?? {}
  for (const k of new Set([...Object.keys(previo), ...Object.keys(ahora)])) {
    if (antes && iguales(previo[k], ahora[k])) continue
    if (POR_PARTES.has(k) && esObjeto(ahora[k]) && esObjeto(nube[k]) && esObjeto(previo[k])) { out[k] = aplicarCambios(nube[k], previo[k], ahora[k]); continue }
    if (ahora[k] === undefined) delete out[k]
    else out[k] = ahora[k]
  }
  return out
}

const valor = (f: FilaMeta | undefined): Obj => f && !f.deleted && esObjeto(f.payload.value) ? f.payload.value : {}

export function crearPuente<S extends object>(o: { mias: readonly string[]; limpiar: (v: unknown) => S; leerNube: () => Promise<FilaMeta[]>; leerBase: () => S | null; guardarBase: (s: S) => void }) {
  const mias = new Set(o.mias)
  return {
    vistos: (s: S) => o.guardarBase(s),
    async alSubir(rows: RecordRow[]): Promise<{ rows: RecordRow[]; listo: () => void }> {
      const fila = rows.find(r => r.collection === 'meta' && r.id === 'settings' && !r.deleted)
      const mio = fila?.payload.value
      if (!fila || !esObjeto(mio)) return { rows, listo: () => undefined }
      const nube = await o.leerNube()
      const s = nube.find(f => f.id === 'settings'), k = nube.find(f => f.id === EXTRA_KIKI)
      const antes = o.leerBase() as unknown as Obj | null
      const parte = (x: Obj | null, propias: boolean) => x && Object.fromEntries(Object.entries(x).filter(([c]) => mias.has(c) === propias))
      const cambios = (f: FilaMeta | undefined, propias: boolean) => aplicarCambios(valor(f), parte(antes, propias), parte(mio, propias)!)
      const salida = rows.filter(r => r !== fila)
      const nuevoS = cambios(s, false)
      if (!s || !iguales(nuevoS, valor(s))) salida.push({ ...fila, payload: { value: nuevoS }, clientUpdatedAt: Math.max(fila.clientUpdatedAt, (s?.clientUpdatedAt ?? 0) + 1) })
      if (mias.size) {
        const nuevoK = cambios(k, true)
        if (!iguales(nuevoK, valor(k))) salida.push({ ...fila, id: EXTRA_KIKI, payload: { value: nuevoK }, clientUpdatedAt: Math.max(fila.clientUpdatedAt, (k?.clientUpdatedAt ?? 0) + 1) })
      }
      return { rows: salida, listo: () => o.guardarBase(mio as unknown as S) }
    },
    async alBajar(rows: RecordRow[]): Promise<RecordRow[]> {
      const es = (id: string) => (r: RecordRow) => r.collection === 'meta' && r.id === id
      if (!mias.size) return rows.filter(r => !es(EXTRA_KIKI)(r))
      let s: FilaMeta | undefined = rows.find(es('settings')), k: FilaMeta | undefined = rows.find(es(EXTRA_KIKI))
      if (!s && !k) return rows
      if (!s || !k) { const nube = await o.leerNube(); s ??= nube.find(f => f.id === 'settings'); k ??= nube.find(f => f.id === EXTRA_KIKI) }
      const resto = rows.filter(r => !es('settings')(r) && !es(EXTRA_KIKI)(r))
      const junto = { ...valor(s), ...Object.fromEntries(Object.entries(valor(k)).filter(([c]) => mias.has(c))) }
      return [...resto, { collection: 'meta', id: 'settings', payload: { value: o.limpiar(junto) as unknown as Obj }, deleted: false, clientUpdatedAt: Math.max(s?.clientUpdatedAt ?? 0, k?.clientUpdatedAt ?? 0) }]
    },
  }
}

type Remoto = { pull: (cursor: number) => Promise<{ rows: RecordRow[]; cursor: number }>; push: (rows: RecordRow[]) => Promise<void> }
/** Lo mismo, ya conectado a la nube y con la última copia de los ajustes guardada en el teléfono. */
export function dosVersiones<S extends object>(o: { mias: readonly string[]; limpiar: (v: unknown) => S; prefijo: string }) {
  const clave = (uid: string) => `${o.prefijo}bambu.ajustes.base.${uid}`
  const memoria = new Map<string, S>()
  const leerBase = (uid: string): S | null => {
    const m = memoria.get(uid)
    if (m) return m
    try { return JSON.parse(localStorage.getItem(clave(uid)) ?? 'null') as S | null } catch { return null }
  }
  const guardarBase = (uid: string, s: S) => {
    memoria.set(uid, s)
    try { localStorage.setItem(clave(uid), JSON.stringify(s)) } catch { return }
  }
  return {
    ajustesVistos(uid: string, rows: RecordRow[] | null, s: S): void {
      if (!rows || rows.some(r => r.collection === 'meta' && r.id === 'settings')) guardarBase(uid, s)
    },
    conPuente(uid: string, base: Remoto, leerNube: () => Promise<FilaMeta[]>): Remoto {
      const p = crearPuente<S>({ mias: o.mias, limpiar: o.limpiar, leerNube, leerBase: () => leerBase(uid), guardarBase: s => guardarBase(uid, s) })
      return {
        async pull(cursor) {
          const r = await base.pull(cursor)
          return { cursor: r.cursor, rows: await p.alBajar(r.rows) }
        },
        async push(rows) {
          const { rows: van, listo } = await p.alSubir(rows)
          if (van.length) await base.push(van)
          listo()
        },
      }
    },
  }
}
