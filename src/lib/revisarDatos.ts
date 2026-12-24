/**
 * 5-dic-2026 (tarde) · Diagnóstico de Ajustes: cuántos registros hay y qué se ve raro en tus datos.
 * Solo lee, nunca arregla solo (un "arreglo" automático que se equivoca borra historia). Lógica pura para
 * que features.cjs la pruebe con datos sembrados.
 */
import type { AppData } from './model'

const COLECCIONES = [
  ['reading', 'Lecturas'], ['bible', 'Capítulos de Biblia'], ['works', 'Libros'], ['tasks', 'Tareas'], ['focus', 'Bloques de enfoque'],
  ['sets', 'Series'], ['activities', 'Actividades'], ['checkins', 'Días con check-in'], ['body', 'Medidas'], ['meals', 'Comidas'],
  ['movimientos', 'Movimientos de dinero'], ['cuentas', 'Cuentas'], ['fijos', 'Fijos'], ['ahorros', 'Metas de ahorro'], ['deudas', 'Deudas'],
] as const

export type Conteo = { clave: string; nombre: string; n: number }
export type Hallazgo = { nivel: 'ojo' | 'info'; texto: string }

export function conteos(data: AppData): Conteo[] {
  const out: Conteo[] = COLECCIONES.map(([k, nombre]) => ({ clave: k, nombre, n: (data[k] as unknown[]).length }))
  out.push({ clave: 'habits', nombre: 'Días con hábitos', n: Object.keys(data.habits).length })
  return out
}

export const totalRegistros = (data: AppData) => conteos(data).reduce((s, c) => s + c.n, 0)

/** Lo que vale la pena revisar: ids repetidos, fechas en el futuro, cosas vacías o montos imposibles. */
export function revisarDatos(data: AppData, today: string): Hallazgo[] {
  const out: Hallazgo[] = []
  for (const [k, nombre] of COLECCIONES) {
    const lista = data[k] as { id?: string; day?: string }[]
    const ids = new Map<string, number>()
    for (const x of lista) if (x.id) ids.set(x.id, (ids.get(x.id) ?? 0) + 1)
    const rep = [...ids.values()].filter(n => n > 1).length
    if (rep) out.push({ nivel: 'ojo', texto: `${nombre}: ${rep} ${rep === 1 ? 'registro repetido' : 'registros repetidos'} con el mismo id.` })
    const futuro = lista.filter(x => typeof x.day === 'string' && x.day > today).length
    // Las tareas y los fijos pueden ir a futuro a propósito.
    if (futuro && k !== 'tasks' && k !== 'fijos') out.push({ nivel: 'ojo', texto: `${nombre}: ${futuro} con fecha después de hoy.` })
  }
  const comidasVacias = data.meals.filter(m => !m.items.length).length
  if (comidasVacias) out.push({ nivel: 'ojo', texto: `Comidas: ${comidasVacias} sin alimentos.` })
  const lecturasCero = data.reading.filter(r => !r.minutes && !(r.bible?.length)).length
  if (lecturasCero) out.push({ nivel: 'info', texto: `Lecturas: ${lecturasCero} de 0 minutos sin capítulos (no cuentan en la racha).` })
  const montosRaros = data.movimientos.filter(m => !Number.isSafeInteger(m.monto) || m.monto <= 0).length
  if (montosRaros) out.push({ nivel: 'ojo', texto: `Dinero: ${montosRaros} ${montosRaros === 1 ? 'movimiento' : 'movimientos'} con monto imposible.` })
  const huerfanos = data.movimientos.filter(m => m.cuenta && !data.cuentas.some(c => c.id === m.cuenta)).length
  if (huerfanos) out.push({ nivel: 'info', texto: `Dinero: ${huerfanos} ${huerfanos === 1 ? 'movimiento' : 'movimientos'} de una cuenta que ya no existe.` })
  if (data.activeReading?.startedAt && Date.now() - data.activeReading.startedAt > 12 * 3600000 && !data.activeReading.endedAt) out.push({ nivel: 'ojo', texto: 'Hay una lectura abierta desde hace más de 12 horas. Ciérrala o descártala en Lectura.' })
  if (data.activeFocus && typeof (data.activeFocus as { startedAt?: number }).startedAt === 'number' && Date.now() - (data.activeFocus as { startedAt: number }).startedAt > 12 * 3600000) out.push({ nivel: 'ojo', texto: 'Hay un bloque de enfoque abierto desde hace más de 12 horas.' })
  return out
}

export type Entorno = { version: string; datos: string; cuenta: string; conexion: string; sinSubir: number; ultimo: string; instalada: boolean; avisos: string; espacio: string; navegador: string }

/** El texto que se copia para mandárselo a Claudio o pegarlo en Ideas y bugs. Sin correo ni uid. */
export function textoDiagnostico(data: AppData, today: string, e: Entorno, errores: { at: number; donde: string; texto: string }[]): string {
  const h = revisarDatos(data, today)
  return [
    `Bambú diagnóstico ${today}`,
    `Versión ${e.version || 'local'} · datos ${e.datos} · ${e.instalada ? 'instalada' : 'en el navegador'}`,
    `Cuenta: ${e.cuenta} · conexión: ${e.conexion} · sin subir: ${e.sinSubir} · última vez: ${e.ultimo}`,
    `Avisos: ${e.avisos} · espacio: ${e.espacio}`,
    `Registros: ${conteos(data).filter(c => c.n).map(c => `${c.nombre} ${c.n}`).join(', ')}`,
    h.length ? `Revisar: ${h.map(x => x.texto).join(' ')}` : 'Revisar: nada raro.',
    errores.length ? `Errores: ${errores.slice(0, 5).map(x => `[${new Date(x.at).toISOString().slice(5, 16)} ${x.donde}] ${x.texto}`).join(' | ')}` : 'Errores: ninguno.',
    `Navegador: ${e.navegador}`,
  ].join('\n')
}
