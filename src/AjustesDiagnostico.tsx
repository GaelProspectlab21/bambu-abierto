import { useEffect, useState } from 'react'
import { dateKey, type AppData } from './lib/model'
import type { SyncStatus } from './lib/sync'
import { conteos, revisarDatos, textoDiagnostico, totalRegistros, type Entorno } from './lib/revisarDatos'
import { borrarErrores, erroresRecientes, type ErrorLocal } from './lib/errores'
import { Plegable } from './Plegable'
import { haptic } from './lib/haptic'
import { playSound } from './lib/sounds'

/** "hace 3 min", "hace 2 h", "nunca": cuándo se subió lo último a tu cuenta. */
export function hace(ms: number | null | undefined, ahora = Date.now()): string {
  if (!ms) return 'nunca'
  const s = Math.max(0, Math.round((ahora - ms) / 1000))
  if (s < 45) return 'hace un momento'
  if (s < 3600) return `hace ${Math.round(s / 60)} min`
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`
  return `hace ${Math.round(s / 86400)} d`
}

/** El nombre del archivo de la app (index-AbC123.js) dice qué versión corre: la parte del hash, corta. */
export const versionCorta = (v: string) => /^index-[\w-]+\.js$/.test(v) ? v.replace(/^index-|\.js$/g, '').slice(0, 8) : 'local'

type Props = { data: AppData; sync: SyncStatus | null; cloud: boolean; version: string; onSync: () => Promise<boolean>; onMessage: (t: string) => void }

/**
 * 5-dic-2026 (tarde) · Diagnóstico: lo que antes solo se veía con la consola de la compu, ahora en el iPhone.
 * Versión, nube, lo que falta por subir, tus registros, lo raro en tus datos, los últimos errores y las
 * reparaciones de un toque (sincronizar, buscar versión nueva, limpiar la caché sin tocar tus datos).
 */
export function AjustesDiagnostico({ data, sync, cloud, version, onSync, onMessage }: Props) {
  const today = dateKey()
  const [errores, setErrores] = useState<ErrorLocal[]>(erroresRecientes)
  const [espacio, setEspacio] = useState('sin medir')
  const [avisos] = useState(() => typeof Notification === 'undefined' ? 'no disponibles' : Notification.permission === 'granted' ? 'permitidos' : Notification.permission === 'denied' ? 'bloqueados' : 'sin pedir')
  const [ocupado, setOcupado] = useState('')
  useEffect(() => {
    void navigator.storage?.estimate?.().then(e => { if (e.usage !== undefined) setEspacio(`${(e.usage / 1048576).toFixed(1)} MB`) }).catch(() => undefined)
  }, [])
  const instalada = (() => { try { return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true } catch { return false } })()
  const hallazgos = revisarDatos(data, today)
  const lista = conteos(data).filter(c => c.n > 0)
  const entorno: Entorno = {
    version: versionCorta(version), datos: String(data.schemaRevision), cuenta: cloud ? 'con cuenta' : 'sin cuenta, solo este teléfono',
    conexion: navigator.onLine ? 'en línea' : 'sin señal', sinSubir: sync?.pending ?? 0, ultimo: hace(sync?.lastSyncAt), instalada, avisos, espacio,
    navegador: navigator.userAgent.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').slice(0, 120),
  }
  async function copiar() {
    const texto = textoDiagnostico(data, today, entorno, errores)
    try { await navigator.clipboard.writeText(texto); haptic(8); onMessage('Diagnóstico copiado. Pégalo en Ideas y bugs o mándaselo a Claudio.') } catch { onMessage('No se pudo copiar. Mantén presionado el texto para copiarlo.') }
  }
  async function sincronizar() {
    setOcupado('sync')
    const ok = await onSync().catch(() => false)
    setOcupado('')
    onMessage(ok ? 'Listo, tu cuenta está al día.' : cloud ? 'No se pudo subir ahora. Lo intenta solo cuando vuelva la señal.' : 'Sin cuenta no hay nube: todo vive en este teléfono.')
  }
  async function buscarVersion() {
    setOcupado('version')
    try {
      const reg = await navigator.serviceWorker?.getRegistration()
      if (!reg) { onMessage('Esta copia no tiene trabajador de fondo. Recarga para traer lo último.'); return }
      await reg.update()
      onMessage(reg.installing || reg.waiting ? 'Hay una versión nueva bajando. En unos segundos sale el aviso para estrenarla.' : 'Ya tienes la versión más nueva.')
    } catch { onMessage('No se pudo revisar. ¿Tienes señal?') } finally { setOcupado('') }
  }
  async function reparar() {
    if (!window.confirm('Se borra la copia guardada de la app (no tus datos) y se recarga. Úsalo si algo se ve viejo o raro.')) return
    setOcupado('reparar')
    try {
      const llaves = await caches.keys()
      await Promise.all(llaves.filter(k => k.startsWith('bambu-')).map(k => caches.delete(k)))
      const regs = await navigator.serviceWorker?.getRegistrations() ?? []
      await Promise.all(regs.filter(r => new URL(r.scope).pathname === '/').map(r => r.unregister()))
    } catch { /* aunque falle algo, recargar ya ayuda */ }
    window.location.reload()
  }
  const resumen = [`versión ${entorno.version}`, cloud ? (entorno.sinSubir ? `${entorno.sinSubir} sin subir` : 'nube al día') : 'sin cuenta', errores.length ? `${errores.length} ${errores.length === 1 ? 'error' : 'errores'}` : 'sin errores'].join(' · ')
  return <Plegable titulo="Diagnóstico" resumen={resumen} className="diag">
    <dl className="diag-tabla">
      <div><dt>Versión</dt><dd>{entorno.version} · datos {entorno.datos}</dd></div>
      <div><dt>Cuenta</dt><dd>{entorno.cuenta}</dd></div>
      <div><dt>Conexión</dt><dd>{entorno.conexion}</dd></div>
      {cloud && <div><dt>Nube</dt><dd>{entorno.sinSubir ? `${entorno.sinSubir} sin subir` : 'todo subido'} · {entorno.ultimo}{sync?.error ? ` · ${sync.error}` : ''}</dd></div>}
      <div><dt>App</dt><dd>{instalada ? 'instalada en tu pantalla' : 'abierta en el navegador'}</dd></div>
      <div><dt>Avisos</dt><dd>{avisos}</dd></div>
      <div><dt>Espacio</dt><dd>{espacio}</dd></div>
      <div><dt>Registros</dt><dd>{totalRegistros(data).toLocaleString('es-MX')}</dd></div>
    </dl>
    <details className="diag-mas"><summary>Qué hay en tus datos</summary>
      <ul className="diag-conteos">{lista.map(c => <li key={c.clave}><span>{c.nombre}</span><b>{c.n.toLocaleString('es-MX')}</b></li>)}</ul>
    </details>
    <h3 className="diag-sub">Revisión de tus datos</h3>
    {hallazgos.length ? <ul className="diag-hallazgos">{hallazgos.map(h => <li key={h.texto} className={h.nivel}>{h.texto}</li>)}</ul>
      : <p className="d-hint left">Nada raro: sin repetidos, sin fechas en el futuro, sin comidas vacías.</p>}
    <h3 className="diag-sub">Últimos errores</h3>
    {errores.length ? <>
      <ul className="diag-errores">{errores.map(e => <li key={`${e.at}${e.texto}`}><small>{new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(e.at)} · {e.donde}</small><code>{e.texto}</code></li>)}</ul>
      <button type="button" className="d-link" onClick={() => { borrarErrores(); setErrores([]); onMessage('Lista de errores vacía.') }}>Borrar la lista</button>
    </> : <p className="d-hint left">Ninguno en este teléfono. Si algo truena, aquí aparece con la hora y la pantalla.</p>}
    <div className="diag-botones">
      <button type="button" className="d-btn white wide" onClick={() => void copiar()}>Copiar diagnóstico</button>
      {cloud && <button type="button" className="d-btn white wide" disabled={ocupado === 'sync'} onClick={() => void sincronizar()}>{ocupado === 'sync' ? 'Sincronizando' : 'Sincronizar ahora'}</button>}
      <button type="button" className="d-btn white wide" disabled={ocupado === 'version'} onClick={() => void buscarVersion()}>{ocupado === 'version' ? 'Buscando' : 'Buscar versión nueva'}</button>
      <div className="diag-pruebas">
        <button type="button" className="d-btn white" onClick={() => { haptic([20, 40, 20]); onMessage('Si no vibró, tu teléfono no deja vibrar a las páginas (el iPhone no lo permite).') }}>Probar vibración</button>
        <button type="button" className="d-btn white" onClick={() => { playSound('complete'); onMessage('Si no sonó, revisa el silencio del iPhone y Sonido arriba.') }}>Probar sonido</button>
      </div>
      <button type="button" className="d-link fin-borrar" disabled={ocupado === 'reparar'} onClick={() => void reparar()}>Reparar la app (limpia la caché, no tus datos)</button>
    </div>
  </Plegable>
}
