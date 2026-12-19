import { useCallback, useEffect, useState } from 'react'
import { dateKey, type AppData } from './lib/model'
import { puntosDia } from './lib/oro'
import { reward } from './juice'
import { supabase } from './lib/supabase'
import { campeonPasado, miSemana, puntosHoy, rivalDe, tabla, type Publicado } from './lib/tablaSemana'
import { aceptarAmistad, buscarPorApodo, buscarPorCodigo, cancelarSolicitud, chocarCinco, miPerfil, pedirAmistad, pendientes, publicarMiSemana, quitarAmigo, semanaDeAmigos, teChoco, type MiPerfil, type Pendiente } from './lib/amigosNube'
import { AMIGO_KEY } from './Amigos'
import { haptic } from './lib/haptic'
import { DuoIcon } from './DuoIcons'
import { BroteArt } from './BroteArt'
import { Cabecera } from './ui'
import { SelloMedido } from './Sello'
import { medidoSemana, pctMedido } from './lib/sello'
import { frasesDe } from './lib/companion'

type Props = { data: AppData; onMessage: (t: string) => void; onRetar?: () => void }
const CHOCADOS_KEY = 'bambu.amigos.chocados'
/** A quién ya le chocaste los cinco hoy (en este teléfono), para no mandarlo dos veces. */
function leerChocados(): Set<string> { try { const v = JSON.parse(localStorage.getItem(CHOCADOS_KEY) ?? '{}') as { dia?: string; uids?: string[] }; return new Set(v.dia === dateKey() && Array.isArray(v.uids) ? v.uids : []) } catch { return new Set() } }

/**
 * Amigos en una pantalla: tu link, agregar por apodo (o código), solicitudes y la tabla de la semana.
 * Regla del juego: círculo cerrado 1 punto, de oro 2. Gana quien junte más; también gana quien más mejoró.
 */
export function AmigosSimple({ data, onMessage, onRetar }: Props) {
  const [uid, setUid] = useState<string | null>(null)
  const [perfil, setPerfil] = useState<MiPerfil | 'cargando'>('cargando')
  const [lista, setLista] = useState<Publicado[]>([])
  const [pend, setPend] = useState<{ entrantes: Pendiente[]; salientes: Pendiente[] }>({ entrantes: [], salientes: [] })
  const [error, setError] = useState('')
  const [apodo, setApodo] = useState(data.settings.tablas?.apodo ?? data.profile.name ?? '')
  const [codigo, setCodigo] = useState(() => { try { return localStorage.getItem(AMIGO_KEY) ?? '' } catch { return '' } })
  const [hallados, setHallados] = useState<{ apodo: string; codigo: string }[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [choques, setChoques] = useState<{ uid: string; apodo: string }[]>([])
  const [chocados, setChocados] = useState<Set<string>>(leerChocados)

  const cargar = useCallback(async (id: string) => {
    setError('')
    try {
      const p = await miPerfil(id)
      setPerfil(p)
      if (!p) return
      await publicarMiSemana(data, id)
      const [l, pe] = await Promise.all([semanaDeAmigos(), pendientes(id)])
      setLista(l); setPend(pe)
      const me = await Promise.all(l.filter(x => x.uid !== id).map(async x => (await teChoco(x, id)) ? { uid: x.uid, apodo: x.apodo } : null))
      setChoques(me.filter((x): x is { uid: string; apodo: string } => !!x))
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
  async function chocar(otro: string, apodo: string, el: HTMLElement) {
    if (!uid || chocados.has(otro)) return
    const nuevos = new Set(chocados).add(otro)
    setChocados(nuevos)
    try { localStorage.setItem(CHOCADOS_KEY, JSON.stringify({ dia: dateKey(), uids: [...nuevos] })) } catch { /* sin almacenamiento */ }
    reward(el, '¡5!'); haptic([12, 30, 12])
    try { await chocarCinco(uid, otro); onMessage(`Le chocaste los cinco a ${apodo}. Lo ve cuando abra Amigos.`) } catch (e) { onMessage(e instanceof Error ? e.message : 'No se pudo mandar.') }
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

  const yo = miSemana(data)
  const misHoy = puntosDia(data, dateKey())
  // Tu fila siempre con lo de este teléfono (en vivo): lo publicado puede ir unos minutos atrás y la portada no cuadraba con la tabla.
  const viva = lista.map(p => p.uid === uid ? { ...p, semanaDe: yo.semanaDe, puntos: yo.puntos, puntosPrev: yo.puntosPrev, oros: yo.oros, hoy: { dia: dateKey(), puntos: misHoy }, medido: medidoSemana(data, dateKey()) } : p)
  const { filas, lider, mejoro } = tabla(viva, uid ?? '')
  const solo = filas.length <= 1
  const mia = filas.find(f => f.yo)
  const rival = rivalDe(filas)
  const campeon = campeonPasado(viva)
  const hoyDe = new Map(viva.map(p => [p.uid, puntosHoy(p)]))
  const podio = filas.slice(0, 3)
  const medidoDe = new Map(viva.map(p => [p.uid, pctMedido(p.medido, dateKey())]))
  return <section className="d-page am">
    <Cabecera eyebrow="Amigos · semana" title={solo ? 'Tu tabla' : mia?.lugar === 1 ? 'Vas primero' : `Vas en el lugar ${mia?.lugar ?? 1}`}
      text={solo ? 'Agrega a un amigo y empiezan a competir esta semana.' : rival?.tipo === 'alcanzar' ? `Te ${rival.faltan === 1 ? 'falta 1 punto' : `faltan ${rival.faltan} puntos`} para pasar a ${rival.apodo}.` : rival?.tipo === 'ganando' ? (rival.ventaja ? `Le llevas ${rival.ventaja} a ${rival.apodo}. No aflojes.` : `Vas primero con ${rival.apodo} pisándote los talones.`) : rival?.tipo === 'empate' ? `Empatado con ${rival.apodo}. El próximo círculo decide.` : 'Se reinicia el lunes.'}
      datos={[
        { label: 'Tu lugar', valor: solo ? 'solo' : `${mia?.lugar ?? 1}º`, unidad: solo ? 'por ahora' : `de ${filas.length}`, bien: mia?.lugar === 1 && !solo },
        { label: 'Puntos', valor: yo.puntos, unidad: yo.puntosPrev ? `antes ${yo.puntosPrev}` : 'esta semana', pct: Math.min(100, yo.puntos / 42 * 100) },
        { label: 'Hoy', valor: misHoy, unidad: `de 6 posibles`, pct: misHoy / 6 * 100, bien: misHoy >= 3 },
      ]}
      aside={<BroteArt mood={mia?.lugar === 1 && !solo ? 'orgulloso' : 'feliz'} size={104} />} frases={frasesDe(null, data)} />

    {choques.length > 0 && <div className="d-card am-choque crece">
      <span className="am-choque-mano" aria-hidden="true"><DuoIcon name="amigos" size={34} /></span>
      <p><b>{choques.map(c => c.apodo).join(' y ')}</b> te {choques.length === 1 ? 'chocó' : 'chocaron'} los cinco hoy.</p>
      {choques.filter(c => !chocados.has(c.uid)).slice(0, 1).map(c => <button key={c.uid} type="button" className="d-btn white" onClick={e => void chocar(c.uid, c.apodo, e.currentTarget)}>Chocársela</button>)}
    </div>}

    <div className="d-card am-card">
      <div className="am-head"><div className="fb-label">Tabla de la semana</div><small>se reinicia el lunes</small></div>
      {solo ? <>
        <p className="d-hint left">Así se ve cuando agregas a tus amigos. Mientras, llevas <b>{yo.puntos}</b> puntos esta semana.</p>
        <ol className="am-tabla fantasma" aria-hidden="true">{['Tú', 'Tu amigo', 'Otro amigo'].map((n, i) => <li key={n} className={i === 0 ? 'yo' : ''}><span className="am-lugar">{i + 1}</span><span className="am-nombre"><b>{n}</b><small>{i === 0 ? `${yo.puntos} pts` : '¿cuántos llevará?'}</small></span><span className="am-pts"><b>{i === 0 ? yo.puntos : '?'}</b><small>pts</small></span></li>)}</ol>
        <button type="button" className="d-btn green wide" onClick={() => void compartir(perfil.codigo)}><DuoIcon name="amigos" size={24} /> Invitar a un amigo</button>
      </> : <>
        {podio.length >= 2 && <div className={`am-podio n${podio.length}`} aria-label="Podio de la semana">{[podio[1], podio[0], podio[2]].filter(Boolean).map(f => <div key={f.uid} className={`am-escalon l${f.lugar} ${f.yo ? 'yo' : ''}`}>
          <span className="am-ini" aria-hidden="true">{(f.yo ? 'Tú' : f.apodo).charAt(0).toUpperCase()}</span>
          <b>{f.yo ? 'Tú' : f.apodo}</b>
          <span className="am-bloque"><strong>{f.puntos}</strong><small>pts</small></span>
        </div>)}</div>}
        <ol className="am-tabla">{filas.map(f => <li key={f.uid} className={f.yo ? 'yo' : ''}>
          <span className="am-lugar">{f.lugar}</span>
          <span className="am-nombre"><b>{f.yo ? 'Tú' : f.apodo}</b><small>{[f.uid === lider ? 'Va ganando' : '', f.uid === mejoro ? 'El que más mejoró' : '', (hoyDe.get(f.uid) ?? 0) > 0 || f.yo ? `hoy ${f.yo ? misHoy : hoyDe.get(f.uid)}` : '', f.oros ? `${f.oros} de oro` : '', f.racha ? `racha ${f.racha}` : ''].filter(Boolean).join(' · ')}</small><SelloMedido pct={medidoDe.get(f.uid) ?? null} /></span>
          <span className="am-pts"><b>{f.puntos}</b><small>pts</small></span>
          {!f.yo && <button type="button" className={`am-chocar ${chocados.has(f.uid) ? 'hecho' : ''}`} disabled={chocados.has(f.uid)} aria-label={chocados.has(f.uid) ? `Ya le chocaste los cinco a ${f.apodo}` : `Chocar los cinco con ${f.apodo}`} onClick={e => void chocar(f.uid, f.apodo, e.currentTarget)}><DuoIcon name="amigos" size={22} /></button>}
        </li>)}</ol>
      </>}
      <p className="d-hint left">Círculo cerrado 1 punto, de oro 2, máximo 6 al día. El botón junto a cada amigo le choca los cinco: lo ve al abrir Amigos. El % medido dice cuánto contó la cámara o el reloj Garmin.</p>
      {campeon && <p className="am-campeon"><DuoIcon name="trofeo" size={26} /><span>La semana pasada ganó <b>{campeon.uid === uid ? 'tú' : campeon.apodo}</b> con {campeon.puntos} puntos.</span></p>}
    </div>

    {!solo && onRetar && <div className="d-card am-card am-retar">
      <div className="fb-label">¿Les ganas en algo más?</div>
      <p className="d-hint left">Reta a tus amigos a más lagartijas o sentadillas en 60 segundos. Tienen 2 días para superarte.</p>
      <button type="button" className="d-btn white wide" onClick={onRetar}><DuoIcon name="trofeo" size={24} /> Crear un reto</button>
    </div>}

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

    {!solo && <div className="d-card am-card am-mio">
      <div className="fb-label">Que te agreguen</div>
      <button type="button" className="d-btn white wide" onClick={() => void compartir(perfil.codigo)}><DuoIcon name="amigos" size={24} /> Mandar mi link</button>
      <p className="d-hint left">Tu amigo abre el link y toca Mandar solicitud. También te encuentra si escribe tu apodo exacto: <b>{perfil.apodo}</b>. Si el link no abre, tu código es <b className="am-codigo-chico">{perfil.codigo}</b>.</p>
    </div>}
    {solo && <p className="d-hint left">También te encuentran con tu apodo exacto: <b>{perfil.apodo}</b>. Si el link no abre, tu código es <b className="am-codigo-chico">{perfil.codigo}</b>.</p>}
    {!solo && <details className="d-more am-quitar"><summary>Quitar a un amigo</summary>
      {filas.filter(f => !f.yo).map(f => <div key={f.uid} className="am-sol"><b>{f.apodo}</b><button type="button" className="d-link fin-borrar" onClick={() => void quitar(f.uid, f.apodo)}>Quitar</button></div>)}
    </details>}
    {error && <p className="d-hint">{error}</p>}
  </section>
}
