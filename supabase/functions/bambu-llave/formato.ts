// Contrato mínimo que ya consumen Atajos, Scriptable y el reloj, sin datos de la cuenta.
const LLAVE = /^[A-Za-z0-9_-]{16,40}$/
const DEL_RELOJ = ['rt', 'hab', 'cu', 'r15', 'r30']
const TIPOS_RELOJ = ['serie', 'habito', 'gasto', 'deporte', 'corta']
export const TOPE_RELOJ = 2048

export function consultaLlave(url: string): { tipo: 'pase' | 'widget'; llave: string } | null {
  const p = new URL(url).searchParams
  const tipo = p.get('tipo'), llave = p.get('k') ?? ''
  if ((tipo !== 'pase' && tipo !== 'widget') || !LLAVE.test(llave)) return null
  return { tipo, llave }
}

export function salidaLlave(tipo: 'pase' | 'widget', row: Record<string, unknown>) {
  const fields: Record<string, { stringValue: string } | { integerValue: string } | { timestampValue: string }> = {}
  if (tipo === 'pase') {
    if (typeof row.hasta !== 'string' || !Number.isFinite(Date.parse(row.hasta))) return null
    fields.hasta = { stringValue: new Date(row.hasta).toISOString() }
  } else {
    const e = row.estado
    if (!e || typeof e !== 'object' || Array.isArray(e)) return null
    const estado = e as Record<string, unknown>
    for (const k of ['dia', 'rutina']) fields[k] = { stringValue: typeof estado[k] === 'string' ? estado[k] as string : '' }
    for (const k of ['racha', 'nivel', 'xpHoy', 'meta', 'minutos', 'retos']) {
      const n = estado[k]
      fields[k] = { integerValue: String(typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0) }
    }
    // Solo si la app los publicó: la rutina de hoy, los hábitos y las cuentas que enseña el reloj.
    for (const k of DEL_RELOJ) if (typeof estado[k] === 'string') fields[k] = { stringValue: estado[k] as string }
    if (typeof row.actualizado === 'string' && Number.isFinite(Date.parse(row.actualizado))) fields.s = { timestampValue: new Date(row.actualizado).toISOString() }
  }
  return { fields }
}

export type RegistroReloj = { p_llave: string; p_id: string; p_tipo: string; p_cantidad: number; p_nota: string; p_extra: string; p_dia: string; p_hora: string }
/** Lo que manda el reloj: {k, id, tipo, cantidad, nota, extra, dia, hora}. Todo lo que no cuadre se rechaza aquí y otra vez en la base. */
export function registroReloj(body: unknown): RegistroReloj | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null
  const b = body as Record<string, unknown>
  const texto = (v: unknown, max: number): string | null => v === undefined || v === null ? '' : typeof v === 'string' && v.length <= max && !v.includes('\u0000') ? v : null
  const { k, id, tipo, cantidad, dia, hora } = b
  const nota = texto(b.nota, 120), extra = texto(b.extra, 60)
  if (typeof k !== 'string' || !LLAVE.test(k)) return null
  if (typeof id !== 'string' || !/^\d{10,16}$/.test(id)) return null
  if (typeof tipo !== 'string' || !TIPOS_RELOJ.includes(tipo)) return null
  if (typeof cantidad !== 'number' || !Number.isInteger(cantidad) || cantidad < 0 || cantidad > 100000000) return null
  if (typeof dia !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dia) || typeof hora !== 'string' || !/^\d{2}:\d{2}$/.test(hora)) return null
  if (nota === null || extra === null) return null
  return { p_llave: k, p_id: id, p_tipo: tipo, p_cantidad: cantidad, p_nota: nota, p_extra: extra, p_dia: dia, p_hora: hora }
}
/** 200 y 400 le dicen al reloj que ya puede soltar ese registro; con lo demás lo guarda y reintenta. */
export const codigoReloj = (r: unknown): number => r === 'ok' || r === 'repetido' ? 200 : r === 'llave' ? 404 : r === 'lleno' ? 429 : 503
