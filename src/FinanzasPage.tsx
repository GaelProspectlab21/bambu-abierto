import { useEffect, useMemo, useState, type MouseEvent } from 'react'
import { dateKey, type AppData, type CuentaTipo, type DeudaTipo, type Movimiento, type MovTipo } from './lib/model'
import {
  aCentavos, activas, categoriasOrdenadas, cobrarFijos, confirmar, borrarMov, cadaTexto, deudas, diasSinAnotar, favoritos, fijosMes,
  guardarCuenta, guardarDeuda, guardarFijo, guardarMeta, guardarMov, guardarPresupuestos, mesDe, mesMas, movimientosMes, nombreMes,
  pesos, porConfirmar, presupuestoMes, progresoMeta, quitarDeuda, quitarFijo, quitarMeta, resumenMes, saldoDe, totales, ultimosMeses,
  CATEGORIAS_GASTO, TIPO_CUENTA, type NuevoMov,
} from './lib/finanzas'
import { Sheet } from './Sheet'
import { DuoIcon } from './DuoIcons'
import { fmtDay } from './ui'
import { reward } from './juice'
import { haptic } from './lib/haptic'
import { playSound } from './lib/sounds'

type Commit = (update: (d: AppData) => AppData) => void
type Props = { data: AppData; commit: Commit; onMessage: (t: string, undo?: () => void) => void }
type Tab = 'dias' | 'resumen' | 'cuentas' | 'fijos'
type Forma = 'cuenta' | 'fijo' | 'deuda' | 'meta' | 'topes' | null

const ayer = (hoy: string) => dateKey(new Date(Date.parse(`${hoy}T12:00:00`) - 86400000))

/**
 * Finanzas (v14). Ricardo la inventó y a Gael le encantó; lo que pidió fue menos fricción para tenerla al
 * día. Ingeniería inversa de Money Manager: el resumen del mes arriba (entró, salió, quedó), anotar con
 * teclado propio en dos toques (monto, categoría y se guarda), lo de siempre en un toque (favoritos que se
 * aprenden solos), los fijos que preguntan "¿ya lo pagaste?" y la lista por día con su total.
 */
export function FinanzasPage({ data, commit, onMessage }: Props) {
  const hoy = dateKey()
  const [mes, setMes] = useState(mesDe(hoy))
  const [tab, setTab] = useState<Tab>('dias')
  const [anotar, setAnotar] = useState<{ tipo: MovTipo; editar?: Movimiento } | null>(null)
  const [forma, setForma] = useState<Forma>(null)

  useEffect(() => { if (cobrarFijos(data, hoy) !== data) commit(d => cobrarFijos(d, hoy)) }, [data.fijos, hoy]) // eslint-disable-line react-hooks/exhaustive-deps

  const res = useMemo(() => resumenMes(data, mes), [data, mes])
  const favs = useMemo(() => favoritos(data, hoy), [data, hoy])
  const pend = porConfirmar(data)
  const sin = diasSinAnotar(data, hoy)

  const guardar = (mov: NuevoMov, editarId?: string, el?: HTMLElement) => {
    let nuevoId = editarId
    commit(d => {
      const n = guardarMov(d, mov, editarId)
      if (!editarId) nuevoId = n.movimientos.find(m => !d.movimientos.includes(m))?.id
      return n
    })
    if (el) reward(el)
    haptic(); playSound('complete')
    const que = mov.tipo === 'mover' ? 'Movido' : mov.tipo === 'ingreso' ? 'Te entró' : 'Anotado'
    onMessage(`${que}: ${mov.nota || mov.categoria || ''} ${pesos(mov.monto)}`.replace(':  ', ': '), editarId ? undefined : () => { if (nuevoId) commit(d => borrarMov(d, nuevoId!)) })
  }

  return <section className="d-page fin">
    <header className="fin-cabeza crece">
      <div className="fin-mes">
        <button type="button" className="d-x" aria-label="Mes anterior" onClick={() => setMes(mesMas(mes, -1))}>‹</button>
        <h1>{nombreMes(mes)}</h1>
        <button type="button" className="d-x" aria-label="Mes siguiente" disabled={mes >= mesDe(hoy)} onClick={() => setMes(mesMas(mes, 1))}>›</button>
      </div>
      <div className="fin-tres">
        <div><small>Entró</small><b>{pesos(res.entro)}</b></div>
        <div><small>Salió</small><b>{pesos(res.salio)}</b></div>
        <div className={`fin-quedo ${res.quedo >= 0 ? 'bien' : ''}`}><small>Quedó</small><b>{pesos(res.quedo, true)}</b></div>
      </div>
    </header>

    {pend.length > 0 && <div className="d-card fin-confirmar crece">
      <h2>¿Ya {pend.length === 1 ? 'pasó este' : 'pasaron estos'}?</h2>
      {pend.slice(0, 5).map(m => <div key={m.id} className="fin-fila">
        <span><b>{m.nota || m.categoria}</b><small>{fmtDay(m.day)}</small></span>
        <span className="fin-monto">{pesos(m.monto)}</span>
        <button type="button" className="d-btn green" onClick={e => { commit(d => confirmar(d, m.id)); reward(e.currentTarget); haptic() }}>{m.tipo === 'ingreso' ? 'Sí llegó' : 'Sí'}</button>
        <button type="button" className="d-link" onClick={() => commit(d => borrarMov(d, m.id))}>No fue</button>
      </div>)}
    </div>}

    <div className="fin-rapido">
      <button type="button" className="d-btn green" onClick={() => setAnotar({ tipo: 'gasto' })}><DuoIcon name="mas" size={22} />Anotar gasto</button>
      <button type="button" className="d-btn white" onClick={() => setAnotar({ tipo: 'ingreso' })}>Me entró</button>
    </div>
    {favs.length > 0 && <div className="fin-favs" role="group" aria-label="Lo de siempre, de un toque">
      {favs.map(f => <button key={`${f.tipo}${f.categoria}${f.monto}${f.nota}`} type="button" className={`fin-fav ${f.tipo}`} onClick={(e: MouseEvent<HTMLButtonElement>) => guardar({ tipo: f.tipo, monto: f.monto, cuenta: f.cuenta, categoria: f.categoria, nota: f.nota, day: hoy }, undefined, e.currentTarget)}>
        <span>{f.nota || f.categoria}</span><b>{pesos(f.monto)}</b></button>)}
    </div>}
    {sin !== null && sin >= 2 && <p className="d-hint">Llevas {sin} días sin anotar. Diez segundos al día y siempre sabes cuánto tienes.</p>}
    {sin === null && <p className="d-hint">Anota lo primero que gastes hoy. Lo que repitas se vuelve un botón de un toque aquí arriba.</p>}

    <div className="d-mode four fin-tabs" role="tablist">
      {([['dias', 'Días'], ['resumen', 'Resumen'], ['cuentas', 'Cuentas'], ['fijos', 'Fijos y deudas']] as [Tab, string][]).map(([id, txt]) =>
        <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{txt}</button>)}
    </div>

    {tab === 'dias' && <Dias data={data} mes={mes} onEditar={m => setAnotar({ tipo: m.tipo, editar: m })} />}
    {tab === 'resumen' && <Resumen data={data} mes={mes} onTopes={() => setForma('topes')} />}
    {tab === 'cuentas' && <Cuentas data={data} hoy={hoy} commit={commit} onNueva={setForma} />}
    {tab === 'fijos' && <FijosDeudas data={data} hoy={hoy} commit={commit} onNueva={setForma} onAbonar={(id, tipo, quien, pendiente) => guardar({ tipo: tipo === 'meDeben' ? 'ingreso' : 'gasto', monto: pendiente, cuenta: activas(data)[0]?.id ?? '', categoria: 'Otros', nota: `${tipo === 'meDeben' ? 'Me pagó' : 'Le pagué a'} ${quien}`, day: hoy, deuda: id })} />}

    {anotar && <Anotar data={data} hoy={hoy} tipo={anotar.tipo} editar={anotar.editar} onClose={() => setAnotar(null)}
      onBorrar={anotar.editar ? () => { const id = anotar.editar!.id; commit(d => borrarMov(d, id)); setAnotar(null); onMessage('Borrado.') } : undefined}
      onGuardar={(mov, el) => { guardar(mov, anotar.editar?.id, el); setAnotar(null) }} />}
    {forma && <Formas forma={forma} data={data} commit={commit} onClose={() => setForma(null)} onMessage={onMessage} />}
  </section>
}

/** El teclado propio: el monto primero, luego tocas la categoría y se guarda. Dos toques. */
function Anotar({ data, hoy, tipo: tipo0, editar, onGuardar, onBorrar, onClose }: { data: AppData; hoy: string; tipo: MovTipo; editar?: Movimiento; onGuardar: (m: NuevoMov, el?: HTMLElement) => void; onBorrar?: () => void; onClose: () => void }) {
  const cuentas = activas(data)
  const ultima = [...data.movimientos].sort((a, b) => b.at - a.at).find(m => m.cuenta)?.cuenta ?? ''
  const [tipo, setTipo] = useState<MovTipo>(tipo0)
  const [txt, setTxt] = useState(editar ? String(editar.monto / 100) : '')
  const [cuenta, setCuenta] = useState(editar?.cuenta ?? (cuentas.some(c => c.id === ultima) ? ultima : ''))
  const [destino, setDestino] = useState(editar?.destino ?? '')
  const [day, setDay] = useState(editar?.day ?? hoy)
  const [nota, setNota] = useState(editar?.nota ?? '')
  const monto = aCentavos(txt) ?? 0
  const cats = categoriasOrdenadas(data, tipo === 'ingreso' ? 'ingreso' : 'gasto')
  const tecla = (k: string) => setTxt(t => {
    if (k === 'borrar') return t.slice(0, -1)
    if (k === '.') return t.includes('.') ? t : `${t || '0'}.`
    if (/\.\d\d$/.test(t) || t.replace('.', '').length >= 9) return t
    return t === '0' ? k : t + k
  })
  const listo = (categoria: string | undefined, el?: HTMLElement) => {
    if (monto <= 0) return
    onGuardar({ tipo, monto, cuenta: tipo === 'mover' ? cuenta : cuenta, destino: tipo === 'mover' ? destino : undefined, categoria, nota: nota.trim() || undefined, day }, el)
  }
  return <Sheet title={editar ? 'Cambiar movimiento' : tipo === 'ingreso' ? 'Me entró' : tipo === 'mover' ? 'Mover entre cuentas' : 'Anotar gasto'} onClose={onClose}>
    <div className="d-mode three" role="tablist">
      {(['gasto', 'ingreso', ...(cuentas.length >= 2 ? ['mover'] : [])] as MovTipo[]).map(t => <button key={t} type="button" role="tab" aria-selected={tipo === t} className={tipo === t ? 'on' : ''} onClick={() => setTipo(t)}>{t === 'gasto' ? 'Gasto' : t === 'ingreso' ? 'Ingreso' : 'Mover'}</button>)}
    </div>
    <output className={`fin-pantalla ${monto ? '' : 'vacio'}`} aria-live="polite">{monto ? pesos(monto) : '$0'}</output>
    <div className="fin-teclado">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'borrar'].map(k =>
      <button key={k} type="button" onClick={() => tecla(k)} aria-label={k === 'borrar' ? 'Borrar un número' : k === '.' ? 'Punto' : k}>{k === 'borrar' ? '⌫' : k}</button>)}</div>
    <div className="fin-donde">
      <span className="fin-chips">{[[hoy, 'Hoy'], [ayer(hoy), 'Ayer']].map(([d, t]) => <button key={d} type="button" className={day === d ? 'on' : ''} onClick={() => setDay(d)}>{t}</button>)}
        <label className={day !== hoy && day !== ayer(hoy) ? 'on' : ''}>Otro día<input type="date" max={hoy} value={day} onChange={e => e.target.value && setDay(e.target.value)} /></label></span>
      {cuentas.length > 0 && <select className="d-input" aria-label={tipo === 'mover' ? 'De qué cuenta' : 'Cuenta'} value={cuenta} onChange={e => setCuenta(e.target.value)}>
        {tipo !== 'mover' && <option value="">Sin cuenta</option>}{tipo === 'mover' && <option value="">De qué cuenta</option>}
        {cuentas.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select>}
    </div>
    <input className="d-input" maxLength={120} value={nota} onChange={e => setNota(e.target.value)} placeholder={tipo === 'ingreso' ? 'Nota, por ejemplo: pago de Juan' : 'Nota, por ejemplo: camión a la escuela'} aria-label="Nota" />
    {tipo === 'mover'
      ? <><select className="d-input" aria-label="A qué cuenta" value={destino} onChange={e => setDestino(e.target.value)}><option value="">A qué cuenta</option>{cuentas.filter(c => c.id !== cuenta).map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select>
        <button type="button" className="d-btn green wide" disabled={!monto || !cuenta || !destino} onClick={e => listo(undefined, e.currentTarget)}>Mover {monto ? pesos(monto) : ''}</button></>
      : <><p className="d-hint fin-ayuda">{monto ? 'Toca la categoría y queda guardado.' : 'Escribe cuánto fue.'}</p>
        <div className="fin-cats crece-nudos">{cats.map(c => <button key={c} type="button" disabled={!monto} className={editar?.categoria === c ? 'on' : ''} onClick={e => listo(c, e.currentTarget)}>{c}</button>)}</div></>}
    {onBorrar && <button type="button" className="d-link fin-borrar" onClick={onBorrar}>Borrar este movimiento</button>}
  </Sheet>
}

function Dias({ data, mes, onEditar }: { data: AppData; mes: string; onEditar: (m: Movimiento) => void }) {
  const movs = movimientosMes(data, mes).filter(m => !m.porConfirmar)
  const nombre = new Map(data.cuentas.map(c => [c.id, c.nombre]))
  const porDia = new Map<string, Movimiento[]>()
  for (const m of [...movs].sort((a, b) => b.day.localeCompare(a.day) || b.at - a.at)) porDia.set(m.day, [...(porDia.get(m.day) ?? []), m])
  if (!movs.length) return <p className="d-hint">Sin movimientos en {nombreMes(mes)}.</p>
  return <div className="fin-dias">{[...porDia.entries()].map(([day, lista]) => {
    const neto = lista.reduce((s, m) => s + (m.tipo === 'ingreso' ? m.monto : m.tipo === 'gasto' ? -m.monto : 0), 0)
    return <div key={day} className="d-card fin-dia">
      <div className="fin-dia-head"><h3>{fmtDay(day)}</h3><span className={neto >= 0 ? 'mas' : ''}>{pesos(neto, true)}</span></div>
      {lista.map(m => <button key={m.id} type="button" className="fin-mov" onClick={() => onEditar(m)} aria-label={`Cambiar ${m.nota || m.categoria || 'movimiento'}`}>
        <span><b>{m.tipo === 'mover' ? `${nombre.get(m.cuenta) ?? 'Cuenta'} a ${nombre.get(m.destino ?? '') ?? 'cuenta'}` : m.nota || m.categoria}</b>
          <small>{[m.nota ? m.categoria : '', nombre.get(m.cuenta)].filter(Boolean).join(' · ')}</small></span>
        <span className={`fin-monto ${m.tipo}`}>{m.tipo === 'ingreso' ? '+' : m.tipo === 'gasto' ? '' : ''}{pesos(m.monto)}</span>
      </button>)}
    </div>
  })}</div>
}

function Resumen({ data, mes, onTopes }: { data: AppData; mes: string; onTopes: () => void }) {
  const res = resumenMes(data, mes)
  const topes = presupuestoMes(data, mes)
  const meses = ultimosMeses(data, mes, 6)
  const max = Math.max(1, ...meses.flatMap(m => [m.entro, m.salio]))
  const mayor = Math.max(1, ...res.porCategoria.map(c => c.monto))
  return <>
    <div className="d-card">
      <h2>En qué se fue</h2>
      {res.porCategoria.length === 0 ? <p className="d-hint">Todavía no hay gastos este mes.</p>
        : <ul className="fin-barras">{res.porCategoria.map(c => <li key={c.categoria}><span>{c.categoria}</span><i style={{ width: `${Math.max(4, c.monto / mayor * 100)}%` }} /><b>{pesos(c.monto)}</b></li>)}</ul>}
    </div>
    <div className="d-card">
      <div className="d-card-head"><h2>Topes del mes</h2><button type="button" className="d-link" onClick={onTopes}>{topes.length ? 'Cambiar' : 'Poner topes'}</button></div>
      {topes.length === 0 ? <p className="d-hint">Ponle tope a lo que se te va, como salidas o compras, y aquí ves cuánto te queda.</p>
        : <ul className="fin-topes">{topes.map(t => <li key={t.categoria} className={t.estado}><span>{t.categoria}</span><span className="fin-pista"><i style={{ width: `${Math.min(100, t.pct)}%` }} /></span><small>{t.gastado > t.tope ? `${pesos(t.gastado - t.tope)} arriba` : `Quedan ${pesos(t.tope - t.gastado)}`}</small></li>)}</ul>}
    </div>
    <div className="d-card">
      <h2>Seis meses</h2>
      <div className="fin-meses" role="img" aria-label={meses.map(m => `${nombreMes(m.mes)}: entró ${pesos(m.entro)}, salió ${pesos(m.salio)}`).join('. ')}>
        {meses.map(m => <div key={m.mes}><span className="fin-col"><i className="entro" style={{ height: `${m.entro / max * 100}%` }} /><i className="salio" style={{ height: `${m.salio / max * 100}%` }} /></span><small>{nombreMes(m.mes).slice(0, 3)}</small></div>)}
      </div>
      <p className="fin-leyenda"><i className="entro" />Entró <i className="salio" />Salió</p>
    </div>
  </>
}

function Cuentas({ data, hoy, commit, onNueva }: { data: AppData; hoy: string; commit: Commit; onNueva: (f: Forma) => void }) {
  const t = totales(data)
  const cuentas = activas(data)
  return <>
    <div className="d-card">
      <div className="d-card-head"><h2>Tus cuentas</h2><button type="button" className="d-link" onClick={() => onNueva('cuenta')}>Agregar</button></div>
      {t.conSaldo > 0 && <div className="fin-tres chico"><div><small>Tienes</small><b>{pesos(t.tienes)}</b></div><div><small>Debes</small><b>{pesos(t.debes)}</b></div><div className={`fin-quedo ${t.neto >= 0 ? 'bien' : ''}`}><small>Neto</small><b>{pesos(t.neto)}</b></div></div>}
      {cuentas.length === 0 ? <p className="d-hint">Sin cuentas también funciona. Agrega una si quieres saber cuánto traes en efectivo o en la tarjeta.</p>
        : cuentas.map(c => <div key={c.id} className="fin-fila"><span><b>{c.nombre}</b><small>{TIPO_CUENTA[c.tipo].nombre}</small></span><span className="fin-monto">{c.sinSaldo ? 'sin saldo' : pesos(saldoDe(data, c))}</span></div>)}
    </div>
    <div className="d-card">
      <div className="d-card-head"><h2>Metas de ahorro</h2><button type="button" className="d-link" onClick={() => onNueva('meta')}>Nueva</button></div>
      {data.ahorros.length === 0 ? <p className="d-hint">Algo que quieras comprar o juntar. Te dice cuánto apartar al mes.</p>
        : data.ahorros.map(m => { const p = progresoMeta(data, m, hoy); return <div key={m.id} className="fin-meta">
          <div className="fin-fila"><span><b>{m.nombre}</b><small>{p.pct >= 100 ? 'Lo lograste' : `Faltan ${pesos(p.faltan)}${p.porMes ? `, ${pesos(p.porMes)} al mes` : ''}`}</small></span><button type="button" className="d-link" onClick={() => commit(d => quitarMeta(d, m.id))}>Quitar</button></div>
          <span className="fin-pista oro"><i style={{ width: `${Math.min(100, p.pct)}%` }} /></span></div> })}
    </div>
  </>
}

function FijosDeudas({ data, hoy, commit, onNueva, onAbonar }: { data: AppData; hoy: string; commit: Commit; onNueva: (f: Forma) => void; onAbonar: (id: string, tipo: DeudaTipo, quien: string, pendiente: number) => void }) {
  const fijos = fijosMes(data, hoy)
  const d = deudas(data)
  return <>
    <div className="d-card">
      <div className="d-card-head"><h2>Fijos</h2><button type="button" className="d-link" onClick={() => onNueva('fijo')}>Agregar</button></div>
      {fijos.length === 0 ? <p className="d-hint">Lo que pagas o te llega siempre igual: el celular, una suscripción, tu domingo. Se anota solo y te pregunta si ya pasó.</p>
        : fijos.map(f => <div key={f.fijo.id} className="fin-fila"><span><b>{f.fijo.nombre}</b><small>{cadaTexto(f.fijo)} · {f.anotado ? 'ya está' : f.saltado ? 'saltado' : fmtDay(f.day)}</small></span><span className="fin-monto">{pesos(f.fijo.monto)}</span><button type="button" className="d-link" onClick={() => commit(x => quitarFijo(x, f.fijo.id))}>Quitar</button></div>)}
    </div>
    <div className="d-card">
      <div className="d-card-head"><h2>Me deben y debo</h2><button type="button" className="d-link" onClick={() => onNueva('deuda')}>Agregar</button></div>
      {d.meDeben.length + d.debo.length === 0 ? <p className="d-hint">Anota quién te debe y a quién le debes. Cuando paguen, un toque y se salda.</p> : <>
        {(d.teDeben > 0 || d.debes > 0) && <div className="fin-tres chico"><div><small>Te deben</small><b>{pesos(d.teDeben)}</b></div><div><small>Debes</small><b>{pesos(d.debes)}</b></div></div>}
        {[...d.meDeben, ...d.debo].map(e => <div key={e.deuda.id} className="fin-fila">
          <span><b>{e.deuda.quien}</b><small>{e.deuda.tipo === 'meDeben' ? 'Te debe' : 'Le debes'}{e.pagado ? `, ya van ${pesos(e.pagado)}` : ''}</small></span>
          <span className="fin-monto">{pesos(e.pendiente)}</span>
          <button type="button" className="d-link" onClick={() => onAbonar(e.deuda.id, e.deuda.tipo, e.deuda.quien, e.pendiente)}>{e.deuda.tipo === 'meDeben' ? 'Ya pagó' : 'Ya pagué'}</button>
        </div>)}
        {d.saldadas.length > 0 && <details><summary>{d.saldadas.length === 1 ? 'Una saldada' : `${d.saldadas.length} saldadas`}</summary>{d.saldadas.map(e => <div key={e.deuda.id} className="fin-fila"><span><b>{e.deuda.quien}</b><small>Saldada</small></span><button type="button" className="d-link" onClick={() => commit(x => quitarDeuda(x, e.deuda.id))}>Quitar</button></div>)}</details>}
      </>}
    </div>
  </>
}

/** Las formas chicas: una pregunta por renglón, con lo más común ya escogido. */
function Formas({ forma, data, commit, onClose, onMessage }: { forma: Exclude<Forma, null>; data: AppData; commit: Commit; onClose: () => void; onMessage: (t: string) => void }) {
  const [nombre, setNombre] = useState('')
  const [monto, setMonto] = useState('')
  const [tipoCuenta, setTipoCuenta] = useState<CuentaTipo>('efectivo')
  const [tipoDeuda, setTipoDeuda] = useState<DeudaTipo>('meDeben')
  const [dia, setDia] = useState(String(new Date().getDate()))
  const [cat, setCat] = useState('Suscripciones')
  const [esIngreso, setEsIngreso] = useState(false)
  const [topes, setTopes] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(data.settings.presupuestos ?? {}).map(([k, v]) => [k, String(v / 100)])))
  const c = aCentavos(monto)
  const cerrar = (t: string) => { onMessage(t); onClose() }
  if (forma === 'topes') return <Sheet title="Topes del mes" onClose={onClose}>
    <p className="d-hint">Deja vacío lo que no quieras medir.</p>
    <div className="fin-topes-forma">{CATEGORIAS_GASTO.filter(k => k !== 'Otros').map(k => <label key={k} className="d-field">{k}<input className="d-input" inputMode="decimal" value={topes[k] ?? ''} onChange={e => setTopes({ ...topes, [k]: e.target.value })} placeholder="Sin tope" /></label>)}</div>
    <button type="button" className="d-btn green wide" onClick={() => { const limpio = Object.fromEntries(Object.entries(topes).map(([k, v]) => [k, aCentavos(v)]).filter((x): x is [string, number] => !!x[1])); commit(d => guardarPresupuestos(d, limpio)); cerrar('Topes guardados.') }}>Guardar topes</button>
  </Sheet>
  const titulo = { cuenta: 'Nueva cuenta', fijo: 'Nuevo fijo', deuda: 'Me deben o debo', meta: 'Nueva meta de ahorro' }[forma]
  const listo = forma === 'cuenta' ? !!nombre.trim() : !!nombre.trim() && !!c
  const guardar = () => {
    if (!listo) return
    if (forma === 'cuenta') commit(d => guardarCuenta(d, { nombre, tipo: tipoCuenta, saldo: monto.trim() ? aCentavos(monto) : null }))
    if (forma === 'fijo') commit(d => guardarFijo(d, { nombre, monto: c!, cuenta: activas(d)[0]?.id ?? '', categoria: esIngreso ? 'Domingo' : cat, dia: Math.max(1, Math.min(31, Number(dia) || 1)), ...(esIngreso ? { tipo: 'ingreso' as const } : {}) }))
    if (forma === 'deuda') commit(d => guardarDeuda(d, { tipo: tipoDeuda, quien: nombre, monto: c! }))
    if (forma === 'meta') commit(d => guardarMeta(d, { nombre, objetivo: c!, llevas: 0 }))
    cerrar('Guardado.')
  }
  return <Sheet title={titulo} onClose={onClose}>
    {forma === 'cuenta' && <div className="fin-chips">{(Object.keys(TIPO_CUENTA) as CuentaTipo[]).map(t => <button key={t} type="button" className={tipoCuenta === t ? 'on' : ''} onClick={() => setTipoCuenta(t)}>{TIPO_CUENTA[t].nombre}</button>)}</div>}
    {forma === 'deuda' && <div className="d-mode two" role="tablist"><button type="button" role="tab" aria-selected={tipoDeuda === 'meDeben'} className={tipoDeuda === 'meDeben' ? 'on' : ''} onClick={() => setTipoDeuda('meDeben')}>Me deben</button><button type="button" role="tab" aria-selected={tipoDeuda === 'debo'} className={tipoDeuda === 'debo' ? 'on' : ''} onClick={() => setTipoDeuda('debo')}>Debo</button></div>}
    {forma === 'fijo' && <div className="d-mode two" role="tablist"><button type="button" role="tab" aria-selected={!esIngreso} className={!esIngreso ? 'on' : ''} onClick={() => setEsIngreso(false)}>Lo pago</button><button type="button" role="tab" aria-selected={esIngreso} className={esIngreso ? 'on' : ''} onClick={() => setEsIngreso(true)}>Me llega</button></div>}
    <label className="d-field">{forma === 'deuda' ? 'Quién' : 'Nombre'}<input className="d-input" maxLength={forma === 'cuenta' ? 40 : 60} value={nombre} onChange={e => setNombre(e.target.value)} placeholder={forma === 'cuenta' ? 'Efectivo, tarjeta, alcancía' : forma === 'fijo' ? (esIngreso ? 'Mi domingo' : 'Celular') : forma === 'deuda' ? 'Nombre' : 'Unos tenis'} /></label>
    <label className="d-field">{forma === 'cuenta' ? 'Cuánto tiene hoy (opcional)' : forma === 'meta' ? 'Cuánto necesitas' : 'Cuánto'}<input className="d-input" inputMode="decimal" value={monto} onChange={e => setMonto(e.target.value)} placeholder="$0" /></label>
    {forma === 'fijo' && <>
      <label className="d-field">Qué día del mes<input className="d-input" inputMode="numeric" value={dia} onChange={e => setDia(e.target.value.replace(/\D/g, '').slice(0, 2))} /></label>
      {!esIngreso && <div className="fin-chips">{['Suscripciones', 'Casa y servicios', 'Transporte', 'Escuela', 'Otros'].map(k => <button key={k} type="button" className={cat === k ? 'on' : ''} onClick={() => setCat(k)}>{k}</button>)}</div>}
    </>}
    <button type="button" className="d-btn green wide" disabled={!listo} onClick={guardar}>Guardar</button>
  </Sheet>
}
