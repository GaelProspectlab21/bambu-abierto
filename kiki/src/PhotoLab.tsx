import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { compress, deletePhoto, listPhotos, savePhoto, type Photo, type Pose } from './lib/photos'
import { nombrePose, porMes, POSES, siguiente, turno } from './lib/fotos'
import { photoSummary } from './lib/photoSummary'
import { dateKey, makeId, type AppData } from './lib/model'
import { haptic } from './lib/haptic'
import { DuoIcon } from './DuoIcons'
import { Sheet } from './Sheet'
import { fmtDay } from './ui'

type Commit = (update: (d: AppData) => AppData) => void
const fecha = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })

function Silueta({ pose }: { pose: Pose }) {
  return <svg viewBox="0 0 80 150" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
    {pose === 'lado'
      ? <><circle cx="40" cy="20" r="12" /><path d="M52 20l5 3-5 2M34 36c-6 8-7 22-5 36l1 20 2 48M46 36c7 8 7 22 4 36l-2 20 1 48M32 140h14M40 44c4 12 5 24 4 38" /></>
      : <><circle cx="40" cy="20" r="12" /><path d="M31 36c-9 1-14 5-15 12l-4 36M49 36c9 1 14 5 15 12l4 36M25 50l4 30-3 60M55 50l-4 30 3 60M40 92l-4 48M40 92l4 48" />{pose === 'espalda' ? <path d="M40 42v36M32 52l-3 10M48 52l3 10" strokeWidth="3" /> : <path d="M36 19h.1M44 19h.1M36 24q4 3 8 0" strokeWidth="3" />}</>}
  </g></svg>
}

function AntesDespues({ antes, despues }: { antes: string; despues: string }) {
  const [pct, setPct] = useState(50)
  return <div className="d-ft-compara">
    <div className="d-ft-marco">
      <img src={despues} alt="La más nueva" /><img src={antes} alt="La de antes" style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }} />
      <i style={{ left: `${pct}%` }} aria-hidden="true" /><span>Antes</span><span>Ahora</span>
    </div>
    <input type="range" min="0" max="100" value={pct} aria-label="Deslizar entre la foto de antes y la de ahora" onChange={e => setPct(Number(e.target.value))} />
  </div>
}

export function PhotoLab({ data, commit, onMessage, bascula = false }: { data: AppData; commit: Commit; bascula?: boolean; onMessage: (t: string, undo?: () => void) => void }) {
  const [photos, setPhotos] = useState<Photo[] | null>(null), [busy, setBusy] = useState<Pose | null>(null), [error, setError] = useState('')
  const [open, setOpen] = useState<string | null>(null), [archivo, setArchivo] = useState(false), [mes, setMes] = useState<string | null>(null), [como, setComo] = useState(false)
  const [pose, setPose] = useState<Pose>('frente'), [desdeId, setDesde] = useState<string | null>(null)
  const urls = useRef(new Map<string, string>()), input = useRef<HTMLInputElement>(null), para = useRef<Pose>('frente')
  const today = dateKey()

  const refresh = useCallback(async () => {
    try { setPhotos(await listPhotos()) } catch { setPhotos([]); setError('Este navegador no deja guardar fotos aquí.') }
  }, [])
  useEffect(() => { void refresh() }, [refresh])
  useEffect(() => () => { urls.current.forEach(u => URL.revokeObjectURL(u)); urls.current.clear() }, [])
  const url = (p: Photo) => {
    let u = urls.current.get(p.id)
    if (!u) { u = URL.createObjectURL(p.blob); urls.current.set(p.id, u) }
    return u
  }
  const toma = (p: Pose) => { haptic(10); para.current = p; input.current?.click() }

  async function add(file: File | undefined) {
    if (!file) return
    const cual = para.current
    setBusy(cual); setError('')
    try {
      const { blob, w, h } = await compress(file)
      await savePhoto({ id: makeId(), day: today, pose: cual, blob, w, h, at: Date.now() })
      commit(d => ({ ...d, body: d.body.some(b => b.day === today) ? d.body.map(b => b.day === today ? { ...b, photos: true } : b) : [...d.body, { id: today, day: today, photos: true }] }))
      haptic([12, 30, 12]); setPose(cual)
      onMessage('Foto guardada en este aparato.')
      await refresh()
    } catch { setError('No se pudo guardar la foto. Prueba con otra.') } finally { setBusy(null); if (input.current) input.current.value = '' }
  }
  const cambia = async (p: Photo) => { try { await savePhoto(p); await refresh() } catch { setError('No se pudo guardar el cambio.') } }
  async function borra(p: Photo) {
    try { await deletePhoto(p.id); setOpen(null); await refresh(); onMessage('Foto borrada.', () => { void savePhoto(p).then(refresh) }) } catch { setError('No se pudo borrar la foto.') }
  }
  async function comparte(p: Photo) {
    const file = new File([p.blob], `bambu-${p.day}-${p.pose}.jpg`, { type: 'image/jpeg' })
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return }
    } catch { return }
    const a = document.createElement('a')
    a.href = url(p); a.download = file.name; a.click()
  }

  const todas = useMemo(() => photos ?? [], [photos]), lugares = turno(todas, today), prox = siguiente(todas, today), faltan = lugares.filter(l => l.toca).length
  const dePose = todas.filter(p => p.pose === pose), ahora = dePose[0], antes = dePose.find(p => p.id === desdeId && p.id !== ahora?.id) ?? dePose[dePose.length - 1]
  const comparables = POSES.filter(([p]) => todas.filter(f => f.pose === p).length > 1)
  const sel = todas.find(p => p.id === open) ?? null, i = sel ? todas.findIndex(p => p.id === sel.id) : -1
  useEffect(() => { if (comparables.length && !comparables.some(([p]) => p === pose)) setPose(comparables[0][0]) }, [comparables, pose])
  const meses = useMemo(() => porMes(todas), [todas]), k = meses.findIndex(m => m.mes === mes), actual = k < 0 ? null : meses[k]
  const otroMes = (m: string | undefined, t: string, s: string) => <button type="button" className="d-sn-ir" disabled={!m} aria-label={t} onClick={() => { if (m) { haptic(8); setMes(m) } }}>{s}</button>
  const ir = (p: Photo | undefined, t: string, s: string) => <button type="button" className="d-sn-ir" disabled={!p} aria-label={t} onClick={() => { if (p) { haptic(8); setOpen(p.id) } }}>{s}</button>

  return <>
    <input ref={input} className="visually-hidden" type="file" accept="image/*" aria-label="Elegir o tomar foto" tabIndex={-1} onChange={e => void add(e.target.files?.[0])} />
    <div className="d-card d-ft">
      <div className="d-ft-cabeza"><h2>Tus fotos</h2><button type="button" className="d-ft-como" aria-expanded={como} onClick={() => { haptic(8); setComo(!como) }}>¿Cómo tomarlas?</button></div>
      {como && <div className="d-ft-burbuja">
        <b>Cómo tomarlas</b><ol><li>Recarga el teléfono a la altura del pecho.</li><li>Pon el temporizador y da 3 pasos atrás.</li><li>Cuerpo completo, parado normal.</li></ol>
        <b>Consejos</b><ul><li>Siempre el mismo lugar y la misma luz.</li><li>En la mañana, antes de desayunar.</li><li>La misma ropa deportiva.</li></ul>
      </div>}
      <p className="d-ft-que">{prox ? <>Ya tienes las de este mes. Las siguientes, <b>{fmtDay(prox)}</b>.</> : faltan === 3 ? 'Una foto por ángulo, una vez al mes. Toca un cuadro para tomarla.' : <>Te {faltan === 1 ? 'falta 1 ángulo' : `faltan ${faltan} ángulos`} de este mes.</>}</p>
      <div className="d-ft-poses">{lugares.map(({ pose: p, ultima, toca }) => <button key={p} type="button" className={toca ? 'toca' : 'lista'} disabled={busy !== null || photos === null} onClick={() => toca ? toma(p) : setOpen(ultima!.id)} aria-label={toca ? `Tomar foto de ${nombrePose(p).toLowerCase()}` : `Ver tu foto de ${nombrePose(p).toLowerCase()}`}>
        <span className="d-ft-cuadro">{ultima && <img src={url(ultima)} alt="" />}{!ultima && <Silueta pose={p} />}<i aria-hidden="true">{busy === p ? '·' : toca ? '+' : '✓'}</i></span>
        <b>{nombrePose(p)}</b><small>{ultima ? fmtDay(ultima.day) : 'Sin foto'}</small>
      </button>)}</div>
      {error && <p role="alert" className="d-hint red">{error}</p>}
      {todas.length > 0 && <button type="button" className="d-btn green wide" onClick={() => { setMes(null); setArchivo(true) }}>Abrir fotos</button>}
      <p className="d-ft-privado"><DuoIcon name="candado" size={26} />Solo se guardan en este aparato. No se suben a internet ni las ven tus amigos.</p>
    </div>

    {comparables.length > 0 && ahora && antes && antes.id !== ahora.id && <div className="d-card d-ft">
      <h2>Antes y después</h2>
      {comparables.length > 1 && <div className="d-chips" role="group" aria-label="Ángulo">{comparables.map(([p, t]) => <button key={p} type="button" className={p === pose ? 'on' : ''} aria-pressed={p === pose} onClick={() => { haptic(8); setPose(p); setDesde(null) }}>{t}</button>)}</div>}
      <AntesDespues antes={url(antes)} despues={url(ahora)} />
      <p className="d-hint">Desliza para comparar</p>
      {dePose.length > 2 && <label className="d-field row">Comparar desde<select className="d-input" value={antes.id} onChange={e => setDesde(e.target.value)}>{dePose.slice(1).map(p => <option key={p.id} value={p.id}>{fecha(p.day)}</option>)}</select></label>}
      <div className="d-ft-datos">{photoSummary(data, antes.day, ahora.day).lines.filter(l => bascula || !/peso/i.test(l)).map(l => <p key={l}>{l}</p>)}</div>
    </div>}

    {archivo && !sel && !actual && <Sheet verde title="Tus fotos por mes" tall onClose={() => setArchivo(false)}>
      {!meses.length && <p className="d-hint">Todavía no hay fotos aquí.</p>}
      <ul className="d-ft-meses">{meses.map(m => <li key={m.mes}><button type="button" onClick={() => { haptic(8); setMes(m.mes) }}>
        <span className="d-ft-mini">{POSES.map(([p]) => { const x = m.fotos.find(y => y.pose === p); return x ? <img key={p} src={url(x)} alt="" loading="lazy" /> : <i key={p} aria-hidden="true"><Silueta pose={p} /></i> })}</span>
        <b>{m.titulo}</b><small>{m.fotos.length} {m.fotos.length === 1 ? 'foto' : 'fotos'}</small>
      </button></li>)}</ul>
    </Sheet>}

    {archivo && !sel && actual && <Sheet verde title="Tus fotos" tall onClose={() => { setMes(null); setArchivo(false) }}><div className="d-ft-archivo d-ft">
      <button type="button" className="d-link d-ft-volver" onClick={() => setMes(null)}>‹ Todos los meses</button>
      <nav className="d-ft-nav">{otroMes(meses[k + 1]?.mes, 'Mes anterior', '‹')}<b>{actual.titulo}</b>{otroMes(meses[k - 1]?.mes, 'Mes siguiente', '›')}</nav>
      <div className="d-ft-poses">{POSES.map(([p, t]) => { const x = actual.fotos.find(y => y.pose === p); return <button key={p} type="button" className={x ? 'lista' : ''} disabled={!x} onClick={() => x && setOpen(x.id)} aria-label={x ? `${t}, ${fecha(x.day)}` : `${t}, sin foto`}>
        <span className="d-ft-cuadro">{x ? <img src={url(x)} alt="" /> : <Silueta pose={p} />}</span><b>{t}</b><small>{x ? fmtDay(x.day) : 'Sin foto'}</small>
      </button> })}</div>
      {actual.fotos.length > new Set(actual.fotos.map(x => x.pose)).size && <section><h3>Más de este mes</h3><div className="d-ft-reja">{actual.fotos.filter((x, n) => actual.fotos.findIndex(y => y.pose === x.pose) !== n).map(p => <button key={p.id} type="button" onClick={() => setOpen(p.id)} aria-label={`${nombrePose(p.pose)}, ${fecha(p.day)}`}><img src={url(p)} alt="" loading="lazy" /><small>{nombrePose(p.pose)}, {Number(p.day.slice(8))}</small></button>)}</div></section>}
    </div></Sheet>}

    {sel && <Sheet verde title={nombrePose(sel.pose)} tall onClose={() => setOpen(null)}><div className="d-ft-una" key={sel.id}>
      <nav>{ir(todas[i + 1], 'Foto anterior', '‹')}<b>{fecha(sel.day)}</b>{ir(i > 0 ? todas[i - 1] : undefined, 'Foto siguiente', '›')}</nav>
      <img src={url(sel)} alt={`Foto de ${nombrePose(sel.pose).toLowerCase()} del ${fecha(sel.day)}`} />
      <label className="d-field">Nota<textarea className="d-input" rows={2} maxLength={500} placeholder="Cómo te sentías, qué estabas entrenando" defaultValue={sel.note ?? ''} onBlur={e => { const n = e.target.value.trim() || undefined; if (n !== sel.note) void cambia({ ...sel, note: n }) }} /></label>
      <label className="d-field row">Día<input className="d-input" type="date" max={today} value={sel.day} onChange={e => { const day = e.target.value; if (/^20\d{2}-\d{2}-\d{2}$/.test(day) && day <= today) void cambia({ ...sel, day }) }} /></label>
      <div className="d-field"><span>Ángulo</span><div className="d-chips">{POSES.map(([p, t]) => <button key={p} type="button" className={p === sel.pose ? 'on' : ''} aria-pressed={p === sel.pose} onClick={() => void cambia({ ...sel, pose: p })}>{t}</button>)}</div></div>
      <button type="button" className="d-btn green wide" onClick={() => void comparte(sel)}>Guardar una copia</button>
      <button type="button" className="d-btn white wide" onClick={() => { const p = sel.pose; setOpen(null); setArchivo(false); toma(p) }}>Tomar otra</button>
      <button type="button" className="d-link rojo" onClick={() => void borra(sel)}>Borrar esta foto</button>
    </div></Sheet>}
  </>
}
