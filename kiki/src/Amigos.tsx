import { localStorage } from './lib/almacen'
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { dateKey, type AppData } from './lib/model'
import { boards, buildPerfil, ranking, soloPuntos, type Dir } from './lib/perfil'
import { cuenta, cuentaActiva, pedirAmistad, setLocalOnly } from './lib/nube'
import { buscarPersonas, type Hallado } from './lib/buscarAmigos'
import { Avatar, FollowButton, Join, PerfilView, RankList, type Commit } from './Tablas'
import { alternar, relDe, responder, useSocial } from './useSocial'
import { Sheet } from './Sheet'
import { DuoIcon } from './DuoIcons'
import { esCompetir } from './lib/modo'
import { AMIGO_KEY, SEEN_KEY, avisos } from './amigosNuevos'
import type { SemanaAmigo } from './lib/tablaAmigos'

export { AMIGO_KEY }

const TablaPuntos = lazy(() => import('./TablaPuntos'))
const TablaSueno = lazy(() => import('./TablaSueno'))
const RetosCard = lazy(() => import('./Duelos').then(m => ({ default: m.RetosCard })))
const LIGA = ['puntos', 'xpSemana', 'reps', 'racha', 'sueno', 'xp'] as const
const LIGA_LABEL: Record<(typeof LIGA)[number], string> = { puntos: 'Puntos', xpSemana: 'XP semana', reps: 'Reps semana', racha: 'Racha', sueno: 'Sueño', xp: 'Nivel' }

function activo(ts?: string): string {
  if (!ts) return ''
  const days = Math.floor((Date.now() - Date.parse(ts)) / 86400000)
  return days <= 0 ? 'Activo hoy' : days === 1 ? 'Activo ayer' : `Hace ${days} días`
}

function Who({ d, sub, onOpen }: { d: Dir; sub: string; onOpen: () => void }) {
  return <button type="button" className="d-am-who" onClick={onOpen}>
    <Avatar n={d.avatar} size={46} />
    <span><b>{d.apodo}{d.privada && <DuoIcon name="candado" size={16} />}</b><small>{sub}</small></span>
  </button>
}

export function AmigosPage({ data, commit, onMessage }: { data: AppData; commit: Commit; onMessage: (t: string) => void }) {
  const uid = cuentaActiva ? cuenta.guardada()?.uid : undefined
  const today = dateKey()
  const t = data.settings.tablas
  const joined = !!t
  const { social, amigos, failed, reload } = useSocial(uid, !!uid && joined)
  const me = useMemo(() => uid ? buildPerfil(data, uid, today) : null, [data, uid, today])
  const [q, setQ] = useState('')
  const [liga, setLiga] = useState<(typeof LIGA)[number]>('puntos')
  const [vuelta, setVuelta] = useState(0)
  const yoTabla = useMemo(() => ({ apodo: me?.apodo ?? '', avatar: me?.avatar ?? 0 }), [me?.apodo, me?.avatar])
  const [open, setOpen] = useState<string | null>(null)
  const [edit, setEdit] = useState(false)
  const [busy, setBusy] = useState('')
  const [hallados, setHallados] = useState<Hallado[] | null>(null)
  const [pedidos, setPedidos] = useState<string[]>([])
  const [invite, setInvite] = useState(() => { try { return localStorage.getItem(AMIGO_KEY) ?? '' } catch { return '' } })

  useEffect(() => {
    if (!uid || !social) return
    try { localStorage.setItem(SEEN_KEY(uid), JSON.stringify(avisos(social, uid))) } catch { return }
  }, [social, uid])
  const [semanas, setSemanas] = useState<Record<string, SemanaAmigo>>({})
  useEffect(() => {
    if (!uid || !social || !social.perfiles.some(soloPuntos)) return
    let vivo = true
    import('./lib/tablaAmigos').then(async m => {
      const lista = await m.semanaDeAmigos()
      if (vivo) setSemanas(Object.fromEntries(lista.map(p => [p.uid, m.semanaDe(p)])))
    }).catch(() => undefined)
    return () => { vivo = false }
  }, [uid, social])
  const buscada = (q.trim() || invite).trim()
  useEffect(() => {
    if (!uid || !joined || buscada.length < 2) { setHallados(null); return }
    let vivo = true
    const timer = window.setTimeout(() => { buscarPersonas(buscada).then(r => { if (vivo) setHallados(r) }).catch(() => { if (vivo) setHallados([]) }) }, 350)
    return () => { vivo = false; window.clearTimeout(timer) }
  }, [uid, joined, buscada])

  if (!uid) return <section className="d-page">
    <div className="d-card d-am-empty">
      <DuoIcon name="amigos" size={64} />
      <h2>Compite con tus amigos</h2>
      <p className="d-hint">Necesitas una cuenta para agregar amigos y ver sus números. Ahorita todo vive solo en este teléfono.</p>
      <button type="button" className="d-btn green wide" onClick={() => { setLocalOnly(false); window.location.reload() }}>Crear cuenta o entrar</button>
    </div>
  </section>

  if (!joined || !me) return <section className="d-page">
    <div className="d-card">
      <div className="d-am-empty"><DuoIcon name="amigos" size={64} /><h2>Crea tu perfil</h2></div>
      <Join data={data} commit={commit} uid={uid} cta="Crear mi perfil" />
    </div>
  </section>

  const dirOf = (id: string) => social?.dir.find(d => d.uid === id)
  const others = (social?.dir ?? []).filter(d => d.uid !== uid)
  const visible = (id: string) => !!social?.perfiles.some(p => p.uid === id)
  async function act(d: Dir, fn: () => Promise<string>) {
    if (busy) return
    setBusy(d.uid)
    try { onMessage(await fn()) } catch { onMessage('No se pudo. Revisa tu señal.') } finally { setBusy(''); reload() }
  }
  const toggle = (d: Dir) => act(d, () => alternar(uid, amigos, d, social))
  const contestar = (d: Dir, si: boolean) => act(d, () => responder(uid, d, si))
  const code = social?.codigo ?? ''
  async function solicitar(h: Hallado) {
    if (busy || !uid) return
    setBusy(h.codigo)
    try { await pedirAmistad(uid, h.codigo); setPedidos(x => [...x, h.codigo]); onMessage(`Solicitud enviada a ${h.apodo}.`) } catch { onMessage('No se pudo. Revisa tu señal.') } finally { setBusy(''); reload() }
  }
  async function share() {
    if (!code) { onMessage('Tu código se está creando. Intenta en un momento.'); reload(); return }
    const url = `${window.location.origin}${window.location.pathname}?amigo=${code}`
    const text = `Compite conmigo en Bambú. Mi código es ${code}.`
    try {
      if (navigator.share) { await navigator.share({ title: 'Bambú', text, url }); return }
      await navigator.clipboard.writeText(`${text} ${url}`)
      onMessage('Enlace copiado. Mándalo por WhatsApp.')
    } catch { return }
  }

  const entrantes = (social?.entrantes ?? []).map(dirOf).filter((d): d is Dir => !!d)
  const friends = others.filter(d => amigos.includes(d.uid))
  const visibles = friends.filter(d => visible(d.uid))
  const invited = invite && !q.trim() ? hallados?.[0] : undefined
  const yaEs = (h: Hallado) => others.some(d => d.apodo === h.apodo && d.avatar === h.avatar && amigos.includes(d.uid))
  const board = boards(today).find(b => b.id === (liga === 'puntos' || liga === 'sueno' ? 'xpSemana' : liga))!
  const comparten = (social?.perfiles ?? []).filter(p => visibles.some(v => v.uid === p.uid) && (liga === 'racha' || !soloPuntos(p)))
  const callados = liga === 'puntos' || liga === 'racha' ? [] : visibles.filter(v => !comparten.some(p => p.uid === v.uid))
  const rows = ranking([...comparten, { ...me, racha: social?.miRacha ?? me.racha }], board)
  const openDir = open === uid ? { uid, apodo: me.apodo, avatar: me.avatar, nivel: me.nivel, privada: !me.publica, siguiendo: me.siguiendo } : open ? dirOf(open) : undefined
  const dropInvite = () => { try { localStorage.removeItem(AMIGO_KEY) } catch { return } setInvite('') }
  const row = (d: Dir, sub: string) => <div className="d-am-row" key={d.uid}>
    <Who d={d} sub={sub} onOpen={() => setOpen(d.uid)} />
    <FollowButton rel={relDe(uid, amigos, d, social)} privada={d.privada} onToggle={() => void toggle(d)} />
  </div>

  return <section className="d-page">
    <div className="d-am-me">
      <Avatar n={me.avatar} size={72} />
      <div className="d-am-me-info">
        <b>{me.apodo}</b>
        <span>{me.rango} · nivel {me.nivel}</span>
        {!esCompetir(data.settings) && <small><DuoIcon name="fuego" size={18} /> {me.racha} {me.racha === 1 ? 'día' : 'días'} de racha</small>}
        <small><DuoIcon name="rayo" size={18} /> {me.xpSemana.toLocaleString('es-MX')} XP esta semana</small>
      </div>
      <div className="d-am-code"><small>Tu código</small><b>{code || '…'}</b></div>
      <p className="d-am-priv on"><DuoIcon name="candado" size={22} />Solo te ve quien tú aceptas</p>
      <div className="d-row2 d-am-actions">
        <button type="button" className="d-btn green wide small" onClick={() => void share()}>Invitar</button>
        <button type="button" className="d-btn white wide small" onClick={() => setEdit(true)}>Editar</button>
      </div>
    </div>

    {invite && social && !q.trim() && hallados && <div className="d-card d-am-invite">
      {invited ? <>
        <div className="d-am-who static"><Avatar n={invited.avatar} size={52} /><span><b>{invited.apodo} te invitó</b><small>Mándale solicitud para competir</small></span></div>
        <div className="d-row2">
          {!yaEs(invited) && <button type="button" className="d-btn green wide small" onClick={() => { void solicitar(invited); dropInvite() }}>Solicitar</button>}
          <button type="button" className="d-btn white wide small" onClick={dropInvite}>{yaEs(invited) ? 'Listo' : 'Ahora no'}</button>
        </div>
      </> : <>
        <p className="d-hint left">No encontramos a nadie con el código {invite}. Puede que todavía no haya creado su perfil.</p>
        <button type="button" className="d-btn white wide small" onClick={dropInvite}>Cerrar</button>
      </>}
    </div>}

    {entrantes.length > 0 && <div className="d-card d-am-invite">
      <h2>Solicitudes {entrantes.length > 0 && <small className="d-am-count">{entrantes.length}</small>}</h2>
      {entrantes.map(d => <div className="d-am-req" key={d.uid}>
        <Who d={d} sub="Quiere ser tu amigo" onOpen={() => setOpen(d.uid)} />
        <div className="d-row2">
          <button type="button" className="d-btn green wide small" disabled={busy === d.uid} onClick={() => void contestar(d, true)}>Aceptar</button>
          <button type="button" className="d-btn white wide small" disabled={busy === d.uid} onClick={() => void contestar(d, false)}>Rechazar</button>
        </div>
      </div>)}
    </div>}

    <div className="d-card">
      <div className="d-am-title"><h2>Liga de amigos</h2><button type="button" className="d-link" onClick={() => { reload(); setVuelta(v => v + 1) }}>Actualizar</button></div>
      <div className="d-chips scroll">{LIGA.map(id => <button key={id} type="button" className={liga === id ? 'on' : ''} onClick={() => setLiga(id)}>{LIGA_LABEL[id]}</button>)}</div>
      {failed && <p className="d-hint">No se pudo cargar. Revisa tu señal.</p>}
      {!failed && !social && <p className="d-hint">Cargando…</p>}
      {social && (visibles.length && liga === 'puntos' ? <Suspense fallback={<p className="d-hint">Cargando…</p>}><TablaPuntos data={data} commit={commit} uid={uid} yo={yoTabla} vuelta={vuelta} onOpen={setOpen} /></Suspense> : visibles.length && liga === 'sueno' ? <Suspense fallback={<p className="d-hint">Cargando…</p>}><TablaSueno data={data} commit={commit} uid={uid} yo={yoTabla} vuelta={vuelta} onOpen={setOpen} onMessage={onMessage} /></Suspense> : visibles.length
        ? <><RankList rows={rows} uid={uid} unit={board.unit} onOpen={p => setOpen(p.uid)} />{callados.length > 0 && <p className="d-hint left">{callados.map(d => d.apodo).join(', ')} {callados.length === 1 ? 'usa' : 'usan'} la otra versión y aquí no {callados.length === 1 ? 'comparte' : 'comparten'} número. Compitan en Puntos.</p>}</>
        : <p className="d-hint left">Todavía no tienes amigos. Invita a alguien con tu código o búscalo aquí abajo.</p>)}
    </div>

    {social && visibles.length > 0 && <Suspense fallback={null}><RetosCard uid={uid} amigos={visibles.filter(d => relDe(uid, amigos, d, social) === 'amigos')} dirOf={dirOf} commit={commit} onMessage={onMessage} /></Suspense>}

    <div className="d-card">
      <h2>Agregar a un amigo</h2>
      <input className="d-input" value={q} onChange={e => setQ(e.target.value)} placeholder="Su apodo completo o su código" aria-label="Buscar por apodo o código" autoCapitalize="none" />
      {q.trim() ? hallados === null ? <p className="d-hint left">Buscando…</p>
        : hallados.length ? hallados.map(h => <div className="d-am-row" key={h.codigo}>
          <div className="d-am-who static"><Avatar n={h.avatar} size={46} /><span><b>{h.apodo}</b><small>{h.codigo}</small></span></div>
          {yaEs(h) ? <span className="d-hint">Ya está</span> : <button type="button" className="d-btn blue small d-follow" disabled={busy === h.codigo || pedidos.includes(h.codigo)} onClick={() => void solicitar(h)}>{pedidos.includes(h.codigo) ? 'Enviada' : 'Solicitar'}</button>}
        </div>) : <p className="d-hint left">No encontramos a nadie así. Escribe su apodo completo.</p>
        : <p className="d-hint left">Cuando acepte tu solicitud ya compiten.</p>}
    </div>

    <div className="d-card">
      <div className="d-am-title"><h2>Tus amigos</h2><small className="d-hint">{visibles.length}</small></div>
      {friends.length ? friends.map(d => row(d, relDe(uid, amigos, d, social) === 'pendiente' ? 'Solicitud enviada' : activo(d.actualizado) || (d.nivel > 0 ? `Nivel ${d.nivel}` : 'Amigo'))) : <p className="d-hint left">Todavía no tienes amigos. Búscalos arriba o invita con tu código.</p>}
    </div>

    {openDir && <Sheet title={openDir.uid === uid ? 'Mi perfil' : 'Perfil'} tall onClose={() => setOpen(null)}>
      <PerfilView p={openDir.uid === uid ? me : social?.perfiles.find(p => p.uid === openDir.uid) ?? null} dir={openDir} me={me} rel={relDe(uid, amigos, openDir, social)} semana={semanas[openDir.uid]} back="Cerrar" onBack={() => setOpen(null)} onToggle={() => void toggle(openDir)} />
    </Sheet>}
    {edit && <Sheet title="Mi perfil" onClose={() => setEdit(false)}><Join data={data} commit={d => { commit(d); setEdit(false); onMessage('Perfil guardado.') }} uid={uid} /></Sheet>}
  </section>
}
