export type Cual = 'kiki' | 'gael'
export const CLAVE_VERSION = 'bambu.version'
export const RUTA: Record<Cual, string> = { gael: '/', kiki: '/kiki/' }
export const SOY: Cual = window.location.pathname.startsWith(RUTA.kiki) ? 'kiki' : 'gael'

export function elegida(): boolean {
  try { const v = window.localStorage.getItem(CLAVE_VERSION); return v === 'kiki' || v === 'gael' } catch { return true }
}
export function quedarme(): void { try { window.localStorage.setItem(CLAVE_VERSION, SOY) } catch { void 0 } }

const IR: Record<string, string> = { Hoy: 'hoy', Lectura: 'lectura', Entrenar: 'entrenar', Enfoque: 'enfoque', Tareas: 'tareas', Comida: 'comida', Finanzas: 'finanzas', Historial: 'jardin', Amigos: 'amigos', Noche: 'noche' }
let seccion = ''
let subir: (() => Promise<unknown>) | null = null

export const anotarSeccion = (s: string) => { if (s !== 'Ajustes') seccion = s }
export const alCambiarVersion = (f: (() => Promise<unknown>) | null) => { subir = f }

export async function cambiarA(cual: Cual): Promise<void> {
  if (cual === SOY) return
  if (subir) await Promise.race([subir().catch(() => undefined), new Promise(ok => window.setTimeout(ok, 4000))])
  try { window.localStorage.setItem(CLAVE_VERSION, cual) } catch { void 0 }
  for (const k of ['bambu.widget.ultimo', 'bambu.avisos.ultimo']) { try { window.localStorage.removeItem(k); window.localStorage.removeItem(`kiki:${k}`) } catch { void 0 } }
  const ir = IR[seccion]
  window.location.assign(`${RUTA[cual]}${ir ? `?ir=${ir}` : ''}`)
}
