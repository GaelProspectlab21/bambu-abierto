import { useCallback, useEffect, useState } from 'react'
import type { AppData } from './lib/model'
import { supabase } from './lib/supabase'
import { tabla, miSemana, type Publicado } from './lib/tablaSemana'
import { aceptarAmistad, buscarPorApodo, buscarPorCodigo, cancelarSolicitud, miPerfil, pedirAmistad, pendientes, publicarMiSemana, quitarAmigo, semanaDeAmigos, type MiPerfil, type Pendiente } from './lib/amigosNube'
import { AMIGO_KEY } from './Amigos'
import { haptic } from './lib/haptic'
import { DuoIcon } from './DuoIcons'
import { BroteArt } from './BroteArt'
import { Cabecera } from './ui'

type Props = { data: AppData; onMessage: (t: string) => void }

/**
 * Amigos en una pantalla: tu link, agregar por apodo (o código), solicitudes y la tabla de la semana.
 * Regla del juego: círculo cerrado 1 punto, de oro 2. Gana quien junte más; también gana quien más mejoró.
 */
export function AmigosSimple({ data, onMessage }: Props) {
  const [uid, setUid] = useState<string | null>(null)
  const [perfil, setPerfil] = useState<MiPerfil | 'cargando'>('cargando')
  const [lista, setLista] = useState<Publicado[]>([])
  const [pend, setPend] = useState<{ entrantes: Pendiente[]; salientes: Pendiente[] }>({ entrantes: [], salientes: [] })
  const [error, setError] = useState('')
  const [apodo, setApodo] = useState(data.settings.tablas?.apodo ?? data.profile.name ?? '')
  const [codigo, setCodigo] = useState(() => { try { return localStorage.getItem(AMIGO_KEY) ?? '' } catch { return '' } })
  const [hallados, setHallados] = useState<{ apodo: string; codigo: string }[] | null>(null)
  const [busy, setBusy] = useState(false)

  const cargar = useCallback(async (id: string) => {
    setError('')
    try {
      const p = await miPerfil(id)
      setPerfil(p)
      if (!p) return
      await publicarMiSemana(data, id)
      const [l, pe] = await Promise.all([semanaDeAmigos(), pendientes(id)])
      setLista(l); setPend(pe)
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo cargar.') }
  }, [data])
  useEffect(() => { void supabase?.auth.getUser().then(({ data: u }) => { if (u.user) { setUid(u.user.id); void cargar(u.user.id) } }) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function crear() {
    if (!uid || !apodo.trim()) return
    setBusy(true)
    try { await publicarMiSemana(data, uid, apodo); await cargar(uid); onMessage('Listo. Ya te pueden encontrar por tu apodo.') } catch (e) { onMessage(e instanceof Error ? e.message : 'No se pudo.') }
    setBusy(false)
  }
  /** v12: un solo campo. Si parece código, busca el código; siempre busca también el apodo exacto. */
  async function buscar() {
    const q = codigo.trim()
    if (q.length < 2) { onMessage('Escribe su apodo completo o su código.'); return }
    setBusy(true)
    try {
      const esCodigo = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/.test(q.toUpperCase())
      const [porCodigo, porApodo] = await Promise.all([esCodigo ? buscarPorCodigo(q.toUpperCase()) : Promise.resolve(null), buscarPorApodo(q)])
      const lista = [...(porCodigo ? [{ apodo: porCodigo.apodo, codigo: q.toUpperCase() }] : []), ...porApodo.map(p => ({ apodo: p.apodo, codigo: p.codigo }))]
        .filter((x, i, all) => all.findIndex(y => y.codigo === x.codigo) === i)
      setHallados(lista)
      if (!lista.length) onMessage('No encontramos a nadie así. El apodo tiene que ir completo, o pídele su código.')
    } catch (e) { onMessage(e instanceof Error ? e.message : 'No se pudo buscar.') }
    setBusy(false)
  }
  // 5-dic: sin código. Si llegaste por el link de un amigo (?amigo=...), ya lo buscamos: solo tocas Mandar solicitud.
  const [auto, setAuto] = useState(() => codigo.trim().length > 0)
  useEffect(() => { if (auto && perfil && perfil !== 'cargando') { setAuto(false); void buscar() } }, [auto, perfil]) // eslint-disable-line react-hooks/exhaustive-deps
  async function pedir(a: { apodo: string; codigo: string }) {
    if (!uid) return
    setBusy(true)
    try {
      await pedirAmistad(uid, a.codigo)
      haptic([12, 30, 12])
      onMessage(`Solicitud enviada a ${a.apodo}. Cuando acepte, aparece en tu tabla.`)
      setCodigo(''); setHallados(null); try { localStorage.removeItem(AMIGO_KEY) } catch { /* sin almacenamiento */ }
      await cargar(uid)
    } catch (e) { onMessage(e instanceof Error ? e.message : 'No se pudo mandar.') }
    setBusy(false)
  }
  async function responder(p: Pendiente, si: boolean) {
    if (!uid) return
    try { if (si) await aceptarAmistad(p.uid); else await cancelarSolicitud(p.uid, uid); onMessage(si ? `¡Ya son amigos con ${p.apodo}!` : 'Solicitud rechazada.'); await cargar(uid) } catch (e) { onMessage(e instanceof Error ? e.message : 'No se pudo.') }
  }
  async function quitar(otro: string, nombre: string) {
    if (!uid || !window.confirm(`¿Quitar a ${nombre} de tus amigos?`)) return
    try { await quitarAmigo(uid, otro); onMessage(`Quitaste a ${nombre}.`); await cargar(uid) } catch (e) { onMessage(e instanceof Error ? e.message : 'No se pudo.') }
  }
  async function compartir(c: string) {
    const url = `${window.location.origin}/?amigo=${c}`
    const text = 'Agrégame en bambú. Abre el link y toca Mandar solicitud.'
    try { if (navigator.share) await navigator.share({ title: 'bambú', text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); onMessage('Copiado. Pégalo donde quieras.') } } catch { /* cancelado */ }
  }

  if (!supabase) return <section className="d-page"><div className="d-card am-card"><h2 className="fb-title">Amigos</h2><p className="d-hint left">Para tener amigos necesitas una cuenta. En modo sin cuenta todo vive solo en este teléfono.</p></div></section>
  if (perfil === 'cargando') return <section className="d-page"><div className="d-card am-card"><p className="d-hint">{error || 'Cargando tus amigos.'}</p>{error && uid && <button type="button" className="d-btn white" onClick={() => void cargar(uid)}>Reintentar</button>}</div></section>

  if (!perfil) return <section className="d-page">
    <div className="d-card am-card">
      <h2 className="fb-title">Crece con tus amigos</h2>
      <p className="am-rule">Cierra tus 3 círculos. Si te queda, hazlos de oro. Gana quien junte más círculos en la semana.</p>
      <p className="d-hint left">Tus amigos solo ven tu apodo, tus puntos y tu racha. Nunca lo que lees, tus tareas ni tu peso. Te encuentran con tu apodo exacto o con tu link, y nadie entra a tu tabla sin que aceptes.</p>
      <input className="d-input" value={apodo} maxLength={24} onChange={e => setApodo(e.target.value)} placeholder="Tu apodo" aria-label="Tu apodo" />
      <button type="button" className="d-btn green wide" disabled={!apodo.trim() || busy} onClick={() => void crear()}>Entrar con este apodo</button>
    </div>
  </section>

  const { filas, lider, mejoro } = tabla(lista, uid ?? '')
  const yo = miSemana(data)
  const solo = filas.length <= 1
  return <section className="d-page am">
    <Cabecera eyebrow="Amigos" title={solo ? 'Tu tabla' : `${filas.length} en tu tabla`} text={`Llevas ${yo.puntos} ${yo.puntos === 1 ? 'punto' : 'puntos'} esta semana`} aside={<BroteArt mood="feliz" size={96} />} />
    <div className="d-card am-card">
      <div className="fb-label">Tabla de la semana · se reinicia el lunes</div>
      {solo ? <p className="d-hint left">Agrega a un amigo con su apodo o tu link para empezar a competir. Mientras, llevas <b>{yo.puntos}</b> puntos esta semana.</p>
        : <ol className="am-tabla">{filas.map(f => <li key={f.uid} className={f.yo ? 'yo' : ''}>
          <span className="am-lugar">{f.lugar}</span>
          <span className="am-nombre"><b>{f.yo ? 'Tú' : f.apodo}</b><small>{[f.uid === lider ? 'Va ganando' : '', f.uid === mejoro ? 'El que más mejoró' : '', f.oros ? `${f.oros} de oro` : '', f.racha ? `racha ${f.racha}` : ''].filter(Boolean).join(' · ')}</small></span>
          <span className="am-pts"><b>{f.puntos}</b><small>pts</small></span>
          {!f.yo && <button type="button" className="d-x small" aria-label={`Quitar a ${f.apodo}`} onClick={() => void quitar(f.uid, f.apodo)}>×</button>}
        </li>)}</ol>}
      <p className="d-hint left">Círculo cerrado 1 punto. De oro 2. Máximo 6 al día.</p>
    </div>

    {pend.entrantes.length > 0 && <div className="d-card am-card">
      <div className="fb-label">Te quieren agregar</div>
      {pend.entrantes.map(p => <div key={p.uid} className="am-sol"><b>{p.apodo}</b><button type="button" className="d-btn green" onClick={() => void responder(p, true)}>Aceptar</button><button type="button" className="d-link" onClick={() => void responder(p, false)}>No</button></div>)}
    </div>}

    <div className="d-card am-card">
      <div className="fb-label">Agregar amigo</div>
      <div className="fb-add">
        <input className="d-input am-code" value={codigo} maxLength={24} autoCapitalize="none" autoCorrect="off" enterKeyHint="search" onKeyDown={e => { if (e.key === 'Enter') void buscar() }} onChange={e => { setCodigo(e.target.value); setHallados(null) }} placeholder="Su apodo o su código" aria-label="Apodo o código de tu amigo" />
        <button type="button" className="d-btn white" disabled={busy || codigo.trim().length < 2} onClick={() => void buscar()}>Buscar</button>
      </div>
      <p className="d-hint left">Escribe su apodo completo, tal como lo puso. Nadie ve una lista de todos.</p>
      {hallados?.map(h => <div key={h.codigo} className="am-sol"><b>{h.apodo}</b><button type="button" className="d-btn green" disabled={busy} onClick={() => void pedir(h)}>Mandar solicitud</button></div>)}
      {pend.salientes.map(p => <div key={p.uid} className="am-sol pend"><span>Esperando a <b>{p.apodo}</b></span><button type="button" className="d-link" onClick={() => uid && void cancelarSolicitud(uid, p.uid).then(() => cargar(uid))}>Cancelar</button></div>)}
    </div>

    <div className="d-card am-card am-mio">
      <div className="fb-label">Que te agreguen</div>
      <button type="button" className="d-btn white wide" onClick={() => void compartir(perfil.codigo)}><DuoIcon name="amigos" size={24} /> Mandar mi link</button>
      <p className="d-hint left">Tu amigo abre el link y toca Mandar solicitud. También te encuentra si escribe tu apodo exacto: <b>{perfil.apodo}</b>. Si el link no abre, tu código es <b className="am-codigo-chico">{perfil.codigo}</b>.</p>
    </div>
    {error && <p className="d-hint">{error}</p>}
  </section>
}
