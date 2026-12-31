import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { dateKey, type AppData, type CuentaTipo, type DeudaTipo, type MetaAhorro, type Movimiento, type MovTipo } from './lib/model'
import {
  aCentavos, aCentavosConSigno, coincideMov, activas, categoriasOrdenadas, cobrarFijos, confirmar, borrarMov, cadaTexto, deudas, diasSinAnotar, favoritos, fijosMes,
  guardarCuenta, guardarDeuda, guardarFijo, guardarMeta, guardarMov, guardarPresupuestos, mesDe, mesMas, movimientosMes, nombreMes,
  pesos, porConfirmar, presupuestoMes, progresoMeta, quitarCuenta, quitarDeuda, quitarFijo, quitarMeta, resumenMes, saldoDe, totales, ultimosMeses,
  CATEGORIAS_GASTO, TIPO_CUENTA, cuentaDeTexto, csvMes, montoDePegado, type NuevoMov,
} from './lib/finanzas'
import { Sheet } from './Sheet'
import { DuoIcon } from './DuoIcons'
import { Cabecera, fmtDay } from './ui'
import { PIN_OK, abrirCandado, cerrarFinanzas, esperaRestante, finanzasAbiertas, guardarOcultar, leerOcultar, ponerCandado, quitarCandado, setMontosOcultos, tieneCandado } from './lib/finPrivado'
import { reward } from './juice'
import { haptic } from './lib/haptic'
import { Plegable } from './Plegable'
import { playSound } from './lib/sounds'

type Commit = (update: (d: AppData) => AppData) => void
type Props = { data: AppData; commit: Commit; onMessage: (t: string, undo?: () => void) => void }
type FormaTipo = 'cuenta' | 'fijo' | 'deuda' | 'meta' | 'topes'
/** Qué hoja chica está abierta. Con id, la hoja edita ese registro (antes solo se podía crear o quitar). */
type Forma = { tipo: FormaTipo; id?: string } | null
type Abono = { id: string; tipo: DeudaTipo; quien: string; pendiente: number }

const ayer = (hoy: string) => dateKey(new Date(Date.parse(`${hoy}T12:00:00`) - 86400000))
/** Un color por categoría (tokens --d-m*), igual en la lista y en las barras: idea de Ricardo. */
const colorDe = (m: { tipo: MovTipo; categoria?: string }) => {
  if (m.tipo === 'ingreso') return 'var(--d-green)'
  const i = (CATEGORIAS_GASTO as readonly string[]).indexOf(m.categoria ?? 'Otros')
  return m.tipo === 'mover' || i < 0 || m.categoria === 'Otros' ? 'var(--d-m9)' : `var(--d-m${i % 9})`
}
const pinta = (c: string) => ({ '--c': c }) as CSSProperties

/**
 * Finanzas (1-dic). El orden es el de Ricardo: una sola página que abre con cuánto tienes. La mecánica es
 * la de la v14 (ingeniería inversa de Money Manager): teclado propio de dos toques, lo de siempre en un
 * toque y los fijos que preguntan "¿ya pasó?". Arriba lo de diario (cuánto tienes, anotar, tu meta, el
 * mes y sus movimientos); abajo lo que se toca poco (fijos, deudas, cuentas y seis meses).
 */
/** 5-dic: Finanzas con candado abre primero el código; sin candado (o ya abierto en esta sesión) va directo. */
export function FinanzasPage(props: Props) {
  const [abierta, setAbierta] = useState(finanzasAbiertas)
  return abierta ? <FinanzasContenido {...props} onCerrar={() => { cerrarFinanzas(); setAbierta(finanzasAbiertas()) }} /> : <CandadoFinanzas onAbrir={() => setAbierta(true)} />
}

/** Ojo abierto o tachado, en la cabecera: un toque oculta o muestra todas las cifras. */
const Ojo = ({ tachado }: { tachado: boolean }) => <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
  <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />{tachado && <path d="M4 4l16 16" />}</svg>

function CandadoFinanzas({ onAbrir }: { onAbrir: () => void }) {
  const [pin, setPin] = useState('')
  const [nota, setNota] = useState('')
  const [olvido, setOlvido] = useState(false)
  async function probar(v: string) {
    setPin(v)
    if (!PIN_OK.test(v)) return
    const r = await abrirCandado(v)
    if (r === 'ok') { haptic(12); onAbrir(); return }
    haptic([20, 40, 20]); setPin('')
    setNota(r === 'espera' ? `Muchos intentos. Espera ${esperaRestante()} segundos.` : 'Ese no es. Inténtalo otra vez.')
  }
  return <section className="d-page fin fin-candado">
    <Cabecera eyebrow="Finanzas" title="Con candado" text="Escribe tu código de 4 números." aside={<DuoIcon name="candado" size={60} />} />
    <div className="d-card fin-candado-card">
      <input className="d-input fin-pin" type="password" inputMode="numeric" autoComplete="off" pattern="[0-9]*" maxLength={4} autoFocus value={pin} aria-label="Tu código de 4 números" onChange={e => void probar(e.target.value.replace(/\D/g, '').slice(0, 4))} />
      {nota && <p className="d-hint" role="alert">{nota}</p>}
      <button type="button" className="d-link" onClick={() => setOlvido(!olvido)}>Lo olvidé</button>
      {olvido && <p className="d-hint left">Sin atajo, a propósito. Cierra sesión en Ajustes y vuelve a entrar: el candado de este teléfono se quita y tus datos siguen en tu cuenta.</p>}
    </div>
  </section>
}

function FinanzasContenido({ data, commit, onMessage, onCerrar }: Props & { onCerrar: () => void }) {
  const hoy = dateKey()
  // Ocultar montos: preferencia de este teléfono. pesos() la lee mientras Finanzas está abierta.
  const [ocultar, setOcultarEstado] = useState(leerOcultar)
  setMontosOcultos(ocultar)
  useEffect(() => () => setMontosOcultos(false), [])
  const setOcultar = (v: boolean) => { guardarOcultar(v); setMontosOcultos(v); setOcultarEstado(v) }
  const [mes, setMes] = useState(mesDe(hoy))
  const [anotar, setAnotar] = useState<{ tipo: MovTipo; editar?: Movimiento } | null>(null)
  const [forma, setForma] = useState<Forma>(null)
  const [apartar, setApartar] = useState<MetaAhorro | null>(null)
  const [abono, setAbono] = useState<Abono | null>(null)
  const [filtro, setFiltro] = useState<string | null>(null)

  useEffect(() => { if (cobrarFijos(data, hoy) !== data) commit(d => cobrarFijos(d, hoy)) }, [data.fijos, hoy]) // eslint-disable-line react-hooks/exhaustive-deps

  const t = useMemo(() => totales(data), [data])
  const esteMes = useMemo(() => resumenMes(data, mesDe(hoy)), [data, hoy])
  const favs = useMemo(() => favoritos(data, hoy), [data, hoy])
  const conSaldo = activas(data).filter(c => !c.sinSaldo && c.tipo !== 'credito')
  const pend = porConfirmar(data)
  const sin = diasSinAnotar(data, hoy)
  const salioHoy = data.movimientos.reduce((s, m) => s + (m.tipo === 'gasto' && m.day === hoy && !m.porConfirmar ? m.monto : 0), 0)
  const mesCorto = nombreMes(mesDe(hoy)).split(' ')[0].toLowerCase()

  const guardar = (mov: NuevoMov, editarId?: string, el?: HTMLElement) => {
    let nuevoId = editarId
    const antes = editarId ? data.movimientos.find(m => m.id === editarId) : undefined
    commit(d => {
      const n = guardarMov(d, mov, editarId)
      if (!editarId) nuevoId = n.movimientos.find(m => !d.movimientos.includes(m))?.id
      return n
    })
    if (el) reward(el)
    haptic(); playSound('complete')
    const que = editarId ? 'Cambiado' : mov.tipo === 'mover' ? 'Movido' : mov.tipo === 'ingreso' ? 'Te entró' : 'Anotado'
    onMessage(`${que}: ${mov.nota || mov.categoria || ''} ${pesos(mov.monto)}`.replace(':  ', ': '),
      antes ? () => commit(d => ({ ...d, movimientos: d.movimientos.map(m => m.id === antes.id ? antes : m) }))
        : () => { if (nuevoId) commit(d => borrarMov(d, nuevoId!)) })
  }
  /** Borrar con deshacer: el movimiento regresa idéntico (mismo id), así la nube no ve un registro nuevo. */
  const borrar = (m: Movimiento) => {
    commit(d => borrarMov(d, m.id))
    haptic(10)
    onMessage(`Borrado: ${m.nota || m.categoria || 'movimiento'} ${pesos(m.monto)}`, () => commit(d => d.movimientos.some(x => x.id === m.id) ? d : ({ ...d, movimientos: [...d.movimientos, m] })))
  }

  return <section className="d-page fin">
    <Cabecera className="fin-tienes crece" eyebrow={t.conSaldo > 0 ? 'Tienes' : 'Este mes salió'}
      title={pesos(t.conSaldo > 0 ? t.tienes : esteMes.salio)}
      text={t.conSaldo === 0 ? 'Agrega una cuenta abajo y aquí ves cuánto tienes.'
        : t.debes > 0 ? `Debes ${pesos(t.debes)} de tarjeta`
          : conSaldo.length === 1 ? `En ${conSaldo[0].nombre}` : `Entre ${conSaldo.length} cuentas`}
      datos={[
        { label: 'Entró', valor: pesos(esteMes.entro), unidad: `en ${mesCorto}`, bien: esteMes.entro > 0 },
        { label: 'Salió', valor: pesos(esteMes.salio), unidad: `en ${mesCorto}` },
        esteMes.entro > 0 ? { label: 'Te quedó', valor: pesos(esteMes.quedo, true), unidad: esteMes.quedo >= 0 ? 'vas bien' : 'gastaste de más', bien: esteMes.quedo >= 0 }
          : { label: 'Hoy', valor: pesos(salioHoy), unidad: 'en gastos' },
      ]}
      aside={<button type="button" className="fin-ojo" aria-pressed={ocultar} aria-label={ocultar ? 'Mostrar montos' : 'Ocultar montos'} onClick={() => { haptic(8); setOcultar(!ocultar) }}><Ojo tachado={ocultar} /></button>} />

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
      <small className="fin-favs-tit" aria-hidden="true">De un toque</small>
      {favs.map(f => <button key={`${f.tipo}${f.categoria}${f.monto}${f.nota}`} type="button" className={`fin-fav ${f.tipo}`} onClick={(e: MouseEvent<HTMLButtonElement>) => guardar({ tipo: f.tipo, monto: f.monto, cuenta: f.cuenta, categoria: f.categoria, nota: f.nota, day: hoy }, undefined, e.currentTarget)}>
        <span>{f.nota || f.categoria}</span><b>{pesos(f.monto)}</b></button>)}
    </div>}
    {sin !== null && sin >= 2 && <p className="d-hint">Llevas {sin} días sin anotar. Diez segundos al día y siempre sabes cuánto tienes.</p>}
    {sin === null && <p className="d-hint">Anota lo primero que gastes hoy. Lo que repitas se vuelve un botón de un toque aquí arriba.</p>}

    <Metas data={data} hoy={hoy} onNueva={() => setForma({ tipo: 'meta' })} onEditar={id => setForma({ tipo: 'meta', id })} onApartar={setApartar} />
    <Mes data={data} mes={mes} hoy={hoy} setMes={m => { setMes(m); setFiltro(null) }} filtro={filtro} onFiltrar={setFiltro} onTopes={() => setForma({ tipo: 'topes' })} />
    <Movimientos key={mes} data={data} mes={mes} filtro={filtro} onQuitarFiltro={() => setFiltro(null)} onEditar={m => setAnotar({ tipo: m.tipo, editar: m })} onMessage={t => onMessage(t)} />
    <FijosDeudas data={data} hoy={hoy} onNueva={tipo => setForma({ tipo })} onEditar={(tipo, id) => setForma({ tipo, id })} onAbonar={setAbono} />
    <Cuentas data={data} onNueva={() => setForma({ tipo: 'cuenta' })} onEditar={id => setForma({ tipo: 'cuenta', id })} />
    <SeisMeses data={data} mes={mes} />
    <Privacidad ocultar={ocultar} setOcultar={setOcultar} onMessage={onMessage} onCerrar={onCerrar} />

    {anotar && <Anotar data={data} hoy={hoy} tipo={anotar.tipo} editar={anotar.editar} onClose={() => setAnotar(null)}
      onBorrar={anotar.editar ? () => { borrar(anotar.editar!); setAnotar(null) } : undefined}
      onGuardar={(mov, el) => { guardar(mov, anotar.editar?.id, el); setAnotar(null) }}
      onRepetir={(mov, el) => { guardar(mov, undefined, el); setAnotar(null) }} onMessage={t => onMessage(t)} />}
    {forma && <Formas forma={forma} data={data} commit={commit} onClose={() => setForma(null)} onMessage={onMessage} />}
    {apartar && <Apartar meta={apartar} onClose={() => setApartar(null)} onGuardar={(c, el, saco) => {
      const m = apartar
      const llevas = Math.max(0, (m.llevas ?? 0) + (saco ? -c : c))
      commit(d => guardarMeta(d, { nombre: m.nombre, objetivo: m.objetivo, llevas, fecha: m.fecha }, m.id))
      if (!saco) { reward(el); playSound('complete') }
      haptic()
      onMessage(saco ? `Sacaste ${pesos(c)} de ${m.nombre}` : `Apartaste ${pesos(c)} para ${m.nombre}`, () => commit(d => guardarMeta(d, { nombre: m.nombre, objetivo: m.objetivo, llevas: m.llevas ?? 0, fecha: m.fecha }, m.id)))
      setApartar(null)
    }} />}
    {abono && <Abonar abono={abono} onClose={() => setAbono(null)} onGuardar={(c, el) => {
      const a = abono
      guardar({ tipo: a.tipo === 'meDeben' ? 'ingreso' : 'gasto', monto: c, cuenta: activas(data)[0]?.id ?? '', categoria: 'Otros', nota: `${a.tipo === 'meDeben' ? 'Me pagó' : 'Le pagué a'} ${a.quien}`, day: hoy, deuda: a.id }, undefined, el)
      setAbono(null)
    }} />}
  </section>
}

/** Arriba de todo, después de anotar: para qué ahorras y cuánto te falta. Toca el nombre para cambiarla. */
function Metas({ data, hoy, onNueva, onEditar, onApartar }: { data: AppData; hoy: string; onNueva: () => void; onEditar: (id: string) => void; onApartar: (m: MetaAhorro) => void }) {
  if (!data.ahorros.length) return <div className="d-card">
    <div className="d-card-head"><h2>¿Ahorras para algo?</h2><button type="button" className="d-link" onClick={onNueva}>Nueva meta</button></div>
    <p className="d-hint left">Unos tenis, un juego, un regalo. Aquí ves cuánto te falta.</p>
  </div>
  return <div className="d-card fin-metas">
    <div className="d-card-head"><h2>{data.ahorros.length === 1 ? 'Tu meta' : 'Tus metas'}</h2><button type="button" className="d-link" onClick={onNueva}>Nueva</button></div>
    {data.ahorros.map(m => {
      const p = progresoMeta(data, m, hoy)
      return <div key={m.id} className="fin-meta">
        <button type="button" className="fin-meta-head fin-tocar" onClick={() => onEditar(m.id)} aria-label={`Cambiar la meta ${m.nombre}`}><b>{m.nombre}</b><span>{p.pct}%</span></button>
        <span className="fin-pista oro" role="progressbar" aria-label={m.nombre} aria-valuenow={p.pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${p.pct ? Math.max(3, p.pct) : 0}%` }} /></span>
        <div className="fin-meta-pie">
          <small>{p.pct >= 100 ? 'Lo lograste.' : `${pesos(p.llevas)} de ${pesos(m.objetivo)}, faltan ${pesos(p.faltan)}${p.porMes ? `, ${pesos(p.porMes)} al mes` : ''}`}</small>
          {p.mide === 'manual' && <button type="button" className="d-btn white" onClick={() => onApartar(m)}>{p.pct < 100 ? 'Aparté' : 'Saqué'}</button>}
          <button type="button" className="d-link" onClick={() => onEditar(m.id)}>Cambiar</button>
        </div>
      </div>
    })}
  </div>
}

/** Apartar o sacar de una meta manual. Antes solo se podía sumar: un error al apartar ya no tenía arreglo. */
function Apartar({ meta, onGuardar, onClose }: { meta: MetaAhorro; onGuardar: (centavos: number, el: HTMLElement, saco: boolean) => void; onClose: () => void }) {
  const [txt, setTxt] = useState('')
  const [saco, setSaco] = useState(false)
  const c = aCentavos(txt)
  const tope = saco ? meta.llevas ?? 0 : Infinity
  return <Sheet title={saco ? `Sacar de ${meta.nombre}` : `Apartar para ${meta.nombre}`} onClose={onClose}>
    <div className="d-mode two" role="tablist"><button type="button" role="tab" aria-selected={!saco} className={!saco ? 'on' : ''} onClick={() => setSaco(false)}>Aparté</button><button type="button" role="tab" aria-selected={saco} className={saco ? 'on' : ''} onClick={() => setSaco(true)}>Saqué</button></div>
    <label className="d-field">{saco ? 'Cuánto sacaste' : 'Cuánto apartaste'}<input className="d-input" inputMode="decimal" autoFocus value={txt} onChange={e => setTxt(e.target.value)} placeholder="$0" /></label>
    {saco && <p className="d-hint left">Llevas {pesos(meta.llevas ?? 0)}. Lo que saques baja tu avance.</p>}
    <button type="button" className="d-btn green wide" disabled={!c || c > tope} onClick={e => c && onGuardar(c, e.currentTarget, saco)}>{saco ? 'Sacar' : 'Guardar'}</button>
  </Sheet>
}

/** Abonar a una deuda: todo o una parte. Antes "Ya pagó" saldaba completo aunque te pagaran la mitad. */
function Abonar({ abono, onGuardar, onClose }: { abono: Abono; onGuardar: (centavos: number, el: HTMLElement) => void; onClose: () => void }) {
  const [txt, setTxt] = useState(String(abono.pendiente / 100))
  const c = aCentavos(txt)
  const leDebe = abono.tipo === 'meDeben'
  return <Sheet title={leDebe ? `¿Cuánto te pagó ${abono.quien}?` : `¿Cuánto le pagaste a ${abono.quien}?`} onClose={onClose}>
    <label className="d-field">Monto<input className="d-input" inputMode="decimal" autoFocus value={txt} onFocus={e => e.currentTarget.select()} onChange={e => setTxt(e.target.value)} placeholder="$0" /></label>
    <p className="d-hint left">{leDebe ? 'Te debe' : 'Le debes'} {pesos(abono.pendiente)}. Si fue una parte, escribe solo esa parte y el resto sigue pendiente.</p>
    <button type="button" className="d-btn green wide" disabled={!c || c > abono.pendiente} onClick={e => c && onGuardar(c, e.currentTarget)}>{c && c < abono.pendiente ? `Abonar ${pesos(c)}` : 'Saldar completo'}</button>
  </Sheet>
}

/** El mes que eliges con las flechas: entró, salió, en qué se fue y los topes. "Te quedó" solo sale si
 *  entró algo: sin ingresos el mes siempre queda en negativo y asustaba aunque tuvieras dinero.
 *  5-dic: las tres cifras del mes actual ya van en la portada; aquí salen solo al ver meses pasados. Tocar una
 *  barra filtra los movimientos de esa categoría. */
function Mes({ data, mes, hoy, setMes, filtro, onFiltrar, onTopes }: { data: AppData; mes: string; hoy: string; setMes: (m: string) => void; filtro: string | null; onFiltrar: (c: string | null) => void; onTopes: () => void }) {
  const res = resumenMes(data, mes)
  const topes = presupuestoMes(data, mes)
  const mayor = Math.max(1, ...res.porCategoria.map(c => c.monto))
  return <div className="d-card fin-mescard">
    <div className="fin-mes">
      <button type="button" className="d-x" aria-label="Mes anterior" onClick={() => setMes(mesMas(mes, -1))}>‹</button>
      <h2>{nombreMes(mes)}</h2>
      <button type="button" className="d-x" aria-label="Mes siguiente" disabled={mes >= mesDe(hoy)} onClick={() => setMes(mesMas(mes, 1))}>›</button>
    </div>
    {mes !== mesDe(hoy) && <div className="fin-tres">
      <div><small>Entró</small><b className={res.entro ? 'mas' : ''}>{pesos(res.entro)}</b></div>
      <div><small>Salió</small><b>{pesos(res.salio)}</b></div>
      {res.entro > 0 && <div className={`fin-quedo ${res.quedo >= 0 ? 'bien' : ''}`}><small>Te quedó</small><b>{pesos(res.quedo, true)}</b></div>}
    </div>}
    {res.porCategoria.length > 0 && <>
      <h3 className="fin-sub">En qué se fue <small>toca una para ver sus movimientos</small></h3>
      <ul className="fin-barras">{res.porCategoria.map(c => <li key={c.categoria} style={pinta(colorDe({ tipo: 'gasto', categoria: c.categoria }))} className={filtro === c.categoria ? 'on' : filtro ? 'apagada' : ''}>
        <button type="button" className="fin-barra-btn" aria-pressed={filtro === c.categoria} onClick={() => onFiltrar(filtro === c.categoria ? null : c.categoria)}><span>{c.categoria}</span><i style={{ width: `${Math.max(4, c.monto / mayor * 100)}%` }} /><b>{pesos(c.monto)}</b></button></li>)}</ul>
    </>}
    {!res.porCategoria.length && mes === mesDe(hoy) && <p className="d-hint left">Cuando anotes gastos aquí ves en qué se va tu dinero.</p>}
    {topes.length > 0 && <>
      <h3 className="fin-sub">Topes</h3>
      <ul className="fin-topes">{topes.map(t => <li key={t.categoria} className={t.estado}><span>{t.categoria}</span><span className="fin-pista"><i style={{ width: `${Math.min(100, t.pct)}%` }} /></span><small>{t.gastado > t.tope ? `${pesos(t.gastado - t.tope)} arriba` : `Quedan ${pesos(t.tope - t.gastado)}`}</small></li>)}</ul>
    </>}
    <button type="button" className="d-link fin-topes-link" onClick={onTopes}>{topes.length ? 'Cambiar topes' : 'Ponle tope a lo que se te va'}</button>
  </div>
}

/** Los movimientos del mes por día, con su total. Enseña los tres días más recientes y el resto a un toque.
 *  Cada fila se toca para cambiarla o borrarla (5-dic: ahora lo dice, antes nadie lo descubría). */
function Movimientos({ data, mes, filtro, onQuitarFiltro, onEditar, onMessage }: { data: AppData; mes: string; filtro: string | null; onQuitarFiltro: () => void; onEditar: (m: Movimiento) => void; onMessage: (t: string) => void }) {
  const [todo, setTodo] = useState(false)
  const [buscar, setBuscar] = useState('')
  const q = buscar.trim().toLowerCase()
  const delMes = movimientosMes(data, mes).filter(m => !m.porConfirmar)
  const movs = delMes.filter(m => (!filtro || (m.tipo === 'gasto' && (m.categoria ?? 'Otros') === filtro)) && (!q || coincideMov(m, q)))
  const nombre = new Map(data.cuentas.map(c => [c.id, c.nombre]))
  const porDia = new Map<string, Movimiento[]>()
  for (const m of [...movs].sort((a, b) => b.day.localeCompare(a.day) || b.at - a.at)) porDia.set(m.day, [...(porDia.get(m.day) ?? []), m])
  const dias = [...porDia.entries()]
  const total = movs.reduce((s, m) => s + (m.tipo === 'gasto' ? m.monto : 0), 0)
  return <div className="d-card fin-movs">
    <div className="d-card-head"><h2>Movimientos</h2>{delMes.length > 0 && <small className="fin-movs-n">{delMes.length}</small>}</div>
    {delMes.length > 6 && <input className="d-input fin-buscar" type="search" value={buscar} onChange={e => setBuscar(e.target.value)} placeholder="Buscar: tacos, camión, Kiki" aria-label="Buscar movimientos" />}
    {filtro && <div className="fin-filtro"><span>Solo <b>{filtro}</b>: {pesos(total)}</span><button type="button" className="d-link" onClick={onQuitarFiltro}>Ver todos</button></div>}
    {q && !filtro && movs.length > 0 && <div className="fin-filtro"><span>{movs.length} {movs.length === 1 ? 'movimiento' : 'movimientos'}, salió <b>{pesos(total)}</b></span></div>}
    {!movs.length && <p className="d-hint left">{q || filtro ? 'Nada con eso en este mes.' : `Sin movimientos en ${nombreMes(mes)}.`}</p>}
    {movs.length > 0 && !filtro && !q && <p className="d-hint left fin-toca">Toca uno para cambiar el monto, la categoría o borrarlo.</p>}
    {(todo || filtro || q ? dias : dias.slice(0, 3)).map(([day, lista]) => {
      const neto = lista.reduce((s, m) => s + (m.tipo === 'ingreso' ? m.monto : m.tipo === 'gasto' ? -m.monto : 0), 0)
      return <div key={day} className="fin-dia">
        <div className="fin-dia-head"><h3>{fmtDay(day)}</h3><span className={neto >= 0 ? 'mas' : ''}>{pesos(neto, true)}</span></div>
        {lista.map(m => {
          const titulo = m.tipo === 'mover' ? `${nombre.get(m.cuenta) ?? 'Cuenta'} a ${nombre.get(m.destino ?? '') ?? 'cuenta'}` : m.nota || m.categoria || 'Sin nota'
          return <button key={m.id} type="button" className="fin-mov" onClick={() => onEditar(m)} aria-label={`Cambiar ${titulo}`}>
            <i className="fin-ini" style={pinta(colorDe(m))} aria-hidden="true">{titulo.trim().charAt(0).toUpperCase()}</i>
            <span><b>{titulo}</b><small>{[m.nota ? m.categoria : '', nombre.get(m.cuenta), m.fijo ? 'fijo' : '', m.deuda ? 'abono' : ''].filter(Boolean).join(' · ')}</small></span>
            <span className={`fin-monto ${m.tipo}`}>{m.tipo === 'ingreso' ? '+' : ''}{pesos(m.monto)}</span>
          </button>
        })}
      </div>
    })}
    {!filtro && !q && dias.length > 3 && <button type="button" className="d-link" onClick={() => setTodo(!todo)}>{todo ? 'Ver menos' : `Ver los ${dias.length} días`}</button>}
    {delMes.length > 0 && <button type="button" className="d-link fin-csv" onClick={async () => {
      try { await navigator.clipboard.writeText(csvMes(data, mes)); haptic(6); onMessage(`Copiado ${nombreMes(mes)}: pégalo en Excel o Sheets.`) } catch { onMessage('No se pudo copiar.') }
    }}>Copiar el mes para Excel</button>}
  </div>
}

const TECLA_NOMBRE: Record<string, string> = { borrar: 'Borrar un número', '.': 'Punto', '+': 'Sumar', '-': 'Restar', '=': 'Ver el total', pegar: 'Pegar una cantidad' }

/** El teclado propio: el monto primero, luego tocas la categoría y se guarda. Dos toques.
 *  Al CAMBIAR uno (5-dic): la primera tecla reemplaza el monto (antes se pegaba al final: $12 y un 5 daba $125),
 *  la categoría se elige sin guardar y hay un botón claro de Guardar cambios. */
function Anotar({ data, hoy, tipo: tipo0, editar, onGuardar, onRepetir, onBorrar, onClose, onMessage }: { data: AppData; hoy: string; tipo: MovTipo; editar?: Movimiento; onGuardar: (m: NuevoMov, el?: HTMLElement) => void; onRepetir?: (m: NuevoMov, el?: HTMLElement) => void; onBorrar?: () => void; onClose: () => void; onMessage: (t: string) => void }) {
  const cuentas = activas(data)
  const ultima = [...data.movimientos].sort((a, b) => b.at - a.at).find(m => m.cuenta)?.cuenta ?? ''
  const [tipo, setTipo] = useState<MovTipo>(tipo0)
  const [txt, setTxt] = useState(editar ? String(editar.monto / 100) : '')
  const [fresco, setFresco] = useState(!!editar)
  const [cuenta, setCuenta] = useState(editar?.cuenta ?? (cuentas.some(c => c.id === ultima) ? ultima : ''))
  const [destino, setDestino] = useState(editar?.destino ?? '')
  const [day, setDay] = useState(editar?.day ?? hoy)
  const [nota, setNota] = useState(editar?.nota ?? '')
  const [cat, setCat] = useState<string | undefined>(editar?.categoria)
  const [nueva, setNueva] = useState<string | null>(null)
  const monto = cuentaDeTexto(txt) ?? 0
  const operacion = /\d[+-]/.test(txt)
  const cats = categoriasOrdenadas(data, tipo === 'ingreso' ? 'ingreso' : 'gasto')
  // 22-dic: el teclado suma y resta (120+45), acepta las teclas de la compu y lo que pegues.
  const tecla = (k: string) => {
    // Sumarle o restarle al monto que ya estaba (cambiar $12 por 12+5) parte de ese monto, no lo borra.
    const t = fresco && k !== '+' && k !== '-' ? '' : txt
    setFresco(false)
    const ultimo = t.split(/[+-]/).pop() ?? ''
    if (k === 'borrar') { setTxt(t.slice(0, -1)); return }
    if (k === 'limpiar') { setTxt(''); return }
    if (k === '=') { if (monto) setTxt(String(monto / 100)); return }
    if (k === '+' || k === '-') { if (!t) return; setTxt(/[+-]$/.test(t) ? t.slice(0, -1) + k : t.replace(/\.$/, '') + k); return }
    if (k === '.') { setTxt(ultimo.includes('.') ? t : `${t}${ultimo ? '' : '0'}.`); return }
    if (/\.\d\d$/.test(ultimo) || ultimo.replace('.', '').length >= 9 || t.length >= 40) { setTxt(t); return }
    setTxt(ultimo === '0' ? t.slice(0, -1) + k : t + k)
  }
  const pegar = (texto: string) => {
    const c = montoDePegado(texto)
    if (!c) { onMessage('No encontré una cantidad en lo que pegaste.'); return }
    haptic(8); setFresco(false); setTxt(String(c / 100))
  }
  const pegarBoton = async () => {
    try { pegar(await navigator.clipboard.readText()) } catch { onMessage('Tu teléfono no dejó pegar. Mantén el dedo en la cifra y elige Pegar.') }
  }
  const copiar = async () => {
    if (!monto) return
    try { await navigator.clipboard.writeText((monto / 100).toFixed(2)); haptic(6); onMessage(`Copiado: ${pesos(monto, false, true)}`) } catch { onMessage('No se pudo copiar.') }
  }
  const ref = useRef({ tecla, pegar, monto, editar, cats, listo: (_c: string | undefined) => {} })
  useEffect(() => {
    const escribiendo = (e: Event) => { const el = e.target as HTMLElement | null; return !!el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA' || el.isContentEditable) }
    const tecleo = (e: KeyboardEvent) => {
      if (escribiendo(e) || e.metaKey || e.ctrlKey || e.altKey) return
      const r = ref.current
      const k = e.key === ',' ? '.' : e.key === 'Backspace' ? 'borrar' : e.key === 'Delete' ? 'limpiar' : e.key === '*' ? '' : e.key
      if (/^[0-9.+=-]$/.test(k) || k === 'borrar' || k === 'limpiar') { e.preventDefault(); r.tecla(k); return }
      if (e.key === 'Enter' && r.monto) { e.preventDefault(); r.listo(r.editar ? r.editar.categoria : r.cats[0]) }
    }
    const pegado = (e: ClipboardEvent) => { if (escribiendo(e)) return; const t = e.clipboardData?.getData('text') ?? ''; if (t) { e.preventDefault(); ref.current.pegar(t) } }
    window.addEventListener('keydown', tecleo); window.addEventListener('paste', pegado)
    return () => { window.removeEventListener('keydown', tecleo); window.removeEventListener('paste', pegado) }
  }, [])
  const listo = (categoria: string | undefined, el?: HTMLElement) => {
    if (monto <= 0) return
    if (tipo === 'mover' && (!cuenta || !destino || cuenta === destino)) { onMessage('Elige de qué cuenta y a cuál.'); return }
    onGuardar({ tipo, monto, cuenta, destino: tipo === 'mover' ? destino : undefined, categoria, nota: nota.trim() || undefined, day }, el)
  }
  ref.current = { tecla, pegar, monto, editar, cats, listo: (c: string | undefined) => listo(editar ? cat : c) }
  const elegir = (c: string, el: HTMLElement) => { if (editar) { setCat(c); haptic(6) } else listo(c, el) }
  const otroDia = day !== hoy && day !== ayer(hoy)
  return <Sheet title={editar ? 'Cambiar movimiento' : tipo === 'ingreso' ? 'Me entró' : tipo === 'mover' ? 'Mover entre cuentas' : 'Anotar gasto'} onClose={onClose}>
    <div className="d-mode three" role="tablist">
      {(['gasto', 'ingreso', ...(cuentas.length >= 2 ? ['mover'] : [])] as MovTipo[]).map(t => <button key={t} type="button" role="tab" aria-selected={tipo === t} className={tipo === t ? 'on' : ''} onClick={() => { if (t !== tipo) setCat(undefined); setTipo(t) }}>{t === 'gasto' ? 'Gasto' : t === 'ingreso' ? 'Ingreso' : 'Mover'}</button>)}
    </div>
    {operacion && <p className="fin-operacion" aria-hidden="true">{txt.replace(/-/g, ' − ').replace(/\+/g, ' + ')}</p>}
    <output className={`fin-pantalla ${monto ? '' : 'vacio'} ${fresco ? 'fresco' : ''}`} aria-live="polite" onClick={copiar} title="Toca para copiar">{monto ? pesos(monto, false, true) : '$0'}</output>
    {editar && fresco && <p className="d-hint fin-ayuda">Escribe el monto correcto: el de antes se reemplaza.</p>}
    <div className="fin-teclado cuatro">{['1', '2', '3', '+', '4', '5', '6', '-', '7', '8', '9', 'pegar', '.', '0', 'borrar', '='].map(k =>
      <button key={k} type="button" className={/^\d$|^\.$/.test(k) ? undefined : 'op'} onClick={() => k === 'pegar' ? pegarBoton() : tecla(k)}
        aria-label={TECLA_NOMBRE[k] ?? k}>{k === 'borrar' ? '⌫' : k === '-' ? '−' : k === 'pegar' ? 'Pegar' : k}</button>)}</div>
    <p className="d-hint fin-teclas">En la compu escribe con tus teclas, pega con Ctrl V y Enter guarda{editar ? '' : cats[0] ? ` en ${cats[0]}` : ''}.</p>
    <div className="fin-donde">
      <span className="fin-chips">{[[hoy, 'Hoy'], [ayer(hoy), 'Ayer']].map(([d, t]) => <button key={d} type="button" className={day === d ? 'on' : ''} onClick={() => setDay(d)}>{t}</button>)}
        <label className={otroDia ? 'on' : ''}>{otroDia ? fmtDay(day) : 'Otro día'}<input type="date" max={hoy} value={day} onChange={e => e.target.value && setDay(e.target.value)} /></label></span>
      {cuentas.length > 0 && <select className="d-input" aria-label={tipo === 'mover' ? 'De qué cuenta' : 'Cuenta'} value={cuenta} onChange={e => setCuenta(e.target.value)}>
        {tipo !== 'mover' && <option value="">Sin cuenta</option>}{tipo === 'mover' && <option value="">De qué cuenta</option>}
        {cuentas.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select>}
    </div>
    <input className="d-input" maxLength={120} value={nota} onChange={e => setNota(e.target.value)} placeholder={tipo === 'ingreso' ? 'Nota, por ejemplo: pago de Juan' : 'Nota, por ejemplo: camión a la escuela'} aria-label="Nota" />
    {tipo === 'mover'
      ? <><select className="d-input" aria-label="A qué cuenta" value={destino} onChange={e => setDestino(e.target.value)}><option value="">A qué cuenta</option>{cuentas.filter(c => c.id !== cuenta).map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select>
        <button type="button" className="d-btn green wide" disabled={!monto || !cuenta || !destino} onClick={e => listo(undefined, e.currentTarget)}>{editar ? 'Guardar cambios' : `Mover ${monto ? pesos(monto) : ''}`}</button></>
      : <><p className="d-hint fin-ayuda">{editar ? 'Categoría' : monto ? 'Toca la categoría y queda guardado.' : 'Escribe cuánto fue.'}</p>
        <div className="fin-cats crece-nudos">{cats.map(c => <button key={c} type="button" disabled={!monto} className={editar && cat === c ? 'on' : ''} aria-pressed={editar ? cat === c : undefined} onClick={e => elegir(c, e.currentTarget)}>{c}</button>)}
          {editar && cat && !cats.includes(cat) && <button type="button" className="on" aria-pressed="true">{cat}</button>}
          <button type="button" className="fin-cat-nueva" disabled={!monto} onClick={() => setNueva(nueva === null ? '' : null)}>+ Otra</button></div>
        {nueva !== null && <form className="fin-cat-forma" onSubmit={e => { e.preventDefault(); const c = nueva.trim().replace(/\s+/g, ' ').slice(0, 40); if (c.length < 2) return; const bonita = c.charAt(0).toUpperCase() + c.slice(1); if (editar) { setCat(bonita); setNueva(null) } else listo(bonita) }}>
          <input className="d-input" autoFocus maxLength={40} value={nueva} onChange={e => setNueva(e.target.value)} placeholder="Tu categoría, por ejemplo: Videojuegos" aria-label="Nombre de tu categoría" />
          <button type="submit" className="d-btn white" disabled={nueva.trim().length < 2}>{editar ? 'Usar' : 'Guardar'}</button>
        </form>}
        {editar && <button type="button" className="d-btn green wide" disabled={!monto} onClick={e => listo(cat, e.currentTarget)}>Guardar cambios</button>}</>}
    {editar && onRepetir && <button type="button" className="d-btn white wide" disabled={!monto || (tipo === 'mover' && (!cuenta || !destino || cuenta === destino))} onClick={e => onRepetir({ tipo, monto, cuenta, destino: tipo === 'mover' ? destino : undefined, categoria: cat, nota: nota.trim() || undefined, day: hoy }, e.currentTarget)}>Repetirlo hoy</button>}
    {onBorrar && <button type="button" className="d-link fin-borrar" onClick={onBorrar}>Borrar este movimiento</button>}
  </Sheet>
}

/** 5-dic: privacidad en este teléfono. Ocultar montos y candado de 4 números; los datos siguen protegidos por RLS. */
function Privacidad({ ocultar, setOcultar, onMessage, onCerrar }: { ocultar: boolean; setOcultar: (v: boolean) => void; onMessage: Props['onMessage']; onCerrar: () => void }) {
  const [con, setCon] = useState(tieneCandado)
  const [paso, setPaso] = useState<null | 'nuevo' | 'quitar'>(null)
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const limpiar = () => { setPaso(null); setA(''); setB('') }
  async function guardar() {
    if (paso === 'nuevo') {
      if (!PIN_OK.test(a) || a !== b) { onMessage('Los dos códigos tienen que ser iguales y de 4 números.'); return }
      if (await ponerCandado(a)) { setCon(true); limpiar(); onMessage('Listo. Finanzas pide tu código cada vez que abres la app.') } else onMessage('No se pudo guardar el código en este teléfono.')
    } else if (paso === 'quitar') {
      if (await quitarCandado(a)) { setCon(false); limpiar(); onMessage('Quitaste el candado.') } else { setA(''); onMessage('Ese no es tu código.') }
    }
  }
  const pin = (v: string, set: (x: string) => void, label: string) => <input className="d-input fin-pin" type="password" inputMode="numeric" autoComplete="off" pattern="[0-9]*" maxLength={4} value={v} aria-label={label} placeholder="····" onChange={e => set(e.target.value.replace(/\D/g, '').slice(0, 4))} />
  return <Plegable titulo="Privacidad en este teléfono" resumen={[ocultar ? 'Montos ocultos' : 'Montos a la vista', con ? 'con candado' : 'sin candado'].join(' · ')}>
    <button type="button" className={`d-toggle ${ocultar ? 'on' : ''}`} aria-pressed={ocultar} onClick={() => setOcultar(!ocultar)}>
      <span><b>Ocultar montos</b><small>Las cifras salen como $••• hasta que toques el ojo de arriba.</small></span><i /></button>
    <button type="button" className={`d-toggle ${con ? 'on' : ''}`} aria-pressed={con} onClick={() => { setA(''); setB(''); setPaso(con ? 'quitar' : 'nuevo') }}>
      <span><b>Candado con código</b><small>4 números para abrir Finanzas. Es para miradas, no cifra tus datos.</small></span><i /></button>
    {paso && <div className="fin-pin-forma">
      {pin(a, setA, paso === 'nuevo' ? 'Tu código nuevo' : 'Tu código actual')}
      {paso === 'nuevo' && pin(b, setB, 'Repite tu código')}
      <div className="fin-pin-botones"><button type="button" className="d-btn white" onClick={() => void guardar()} disabled={a.length !== 4 || (paso === 'nuevo' && b.length !== 4)}>{paso === 'nuevo' ? 'Poner candado' : 'Quitar candado'}</button>
        <button type="button" className="d-link" onClick={limpiar}>Cancelar</button></div>
    </div>}
    {con && !paso && <button type="button" className="d-link" onClick={onCerrar}>Cerrar Finanzas ahora</button>}
  </Plegable>
}

/** Abajo: dónde está tu dinero. El ícono dice el tipo de un vistazo, como en la de Ricardo. Toca una cuenta para
 *  cambiar su nombre o decir cuánto tiene de verdad (el saldo se ajusta solo) o quitarla. */
function Cuentas({ data, onNueva, onEditar }: { data: AppData; onNueva: () => void; onEditar: (id: string) => void }) {
  const cuentas = activas(data)
  return <div className="d-card">
    <div className="d-card-head"><h2>Cuentas</h2><button type="button" className="d-link" onClick={onNueva}>Agregar</button></div>
    {cuentas.length === 0 ? <p className="d-hint left">Sin cuentas también funciona. Agrega una si quieres saber cuánto traes en efectivo o en la tarjeta.</p>
      : cuentas.map(c => <button key={c.id} type="button" className="fin-fila fin-cuenta fin-tocar" onClick={() => onEditar(c.id)} aria-label={`Cambiar la cuenta ${c.nombre}`}>
        <DuoIcon name={c.tipo === 'ahorro' ? 'cofre' : 'cartera'} size={30} />
        <span><b>{c.nombre}</b>{c.nombre.trim().toLowerCase() !== TIPO_CUENTA[c.tipo].nombre.toLowerCase() && <small>{TIPO_CUENTA[c.tipo].nombre}</small>}</span>
        <span className="fin-monto">{c.sinSaldo ? 'sin saldo' : pesos(saldoDe(data, c))}</span>
      </button>)}
    {cuentas.length > 0 && <p className="d-hint left fin-toca">¿No cuadra? Toca la cuenta y escribe cuánto tiene de verdad.</p>}
  </div>
}

function SeisMeses({ data, mes }: { data: AppData; mes: string }) {
  const meses = ultimosMeses(data, mes, 6)
  if (meses.every(m => !m.entro && !m.salio)) return null
  const max = Math.max(1, ...meses.flatMap(m => [m.entro, m.salio]))
  return <div className="d-card">
    <h2>Seis meses</h2>
    <div className="fin-meses" role="img" aria-label={meses.map(m => `${nombreMes(m.mes)}: entró ${pesos(m.entro)}, salió ${pesos(m.salio)}`).join('. ')}>
      {meses.map(m => <div key={m.mes}><span className="fin-col"><i className="entro" style={{ height: `${m.entro / max * 100}%` }} /><i className="salio" style={{ height: `${m.salio / max * 100}%` }} /></span><small>{nombreMes(m.mes).slice(0, 3)}</small></div>)}
    </div>
    <p className="fin-leyenda"><i className="entro" />Entró <i className="salio" />Salió</p>
  </div>
}

function FijosDeudas({ data, hoy, onNueva, onEditar, onAbonar }: { data: AppData; hoy: string; onNueva: (f: FormaTipo) => void; onEditar: (f: FormaTipo, id: string) => void; onAbonar: (a: Abono) => void }) {
  const fijos = fijosMes(data, hoy)
  const d = deudas(data)
  return <>
    <div className="d-card">
      <div className="d-card-head"><h2>Fijos</h2><button type="button" className="d-link" onClick={() => onNueva('fijo')}>Agregar</button></div>
      {fijos.length === 0 ? <p className="d-hint">Lo que pagas o te llega siempre igual: el celular, una suscripción, tu domingo. Se anota solo y te pregunta si ya pasó.</p>
        : fijos.map(f => <button key={f.fijo.id} type="button" className="fin-fila fin-tocar" onClick={() => onEditar('fijo', f.fijo.id)} aria-label={`Cambiar ${f.fijo.nombre}`}><span><b>{f.fijo.nombre}</b><small>{cadaTexto(f.fijo)} · {f.porConfirmar ? 'falta que confirmes' : f.anotado ? 'ya está' : f.saltado ? 'saltado' : fmtDay(f.day)}</small></span><span className={`fin-monto ${f.fijo.tipo === 'ingreso' ? 'ingreso' : ''}`}>{f.fijo.tipo === 'ingreso' ? '+' : ''}{pesos(f.fijo.monto)}</span></button>)}
    </div>
    <div className="d-card">
      <div className="d-card-head"><h2>Me deben y debo</h2><button type="button" className="d-link" onClick={() => onNueva('deuda')}>Agregar</button></div>
      {d.meDeben.length + d.debo.length === 0 ? <p className="d-hint">Anota quién te debe y a quién le debes. Cuando paguen, todo o una parte, un toque y se abona.</p> : <>
        {(d.teDeben > 0 || d.debes > 0) && <div className="fin-tres chico"><div><small>Te deben</small><b>{pesos(d.teDeben)}</b></div><div><small>Debes</small><b>{pesos(d.debes)}</b></div></div>}
        {[...d.meDeben, ...d.debo].map(e => <div key={e.deuda.id} className="fin-fila">
          <button type="button" className="fin-tocar fin-deuda-txt" onClick={() => onEditar('deuda', e.deuda.id)} aria-label={`Cambiar la deuda de ${e.deuda.quien}`}><b>{e.deuda.quien}</b><small>{e.deuda.tipo === 'meDeben' ? 'Te debe' : 'Le debes'}{e.pagado ? `, ya van ${pesos(e.pagado)}` : ''}</small></button>
          <span className="fin-monto">{pesos(e.pendiente)}</span>
          <button type="button" className="d-link" onClick={() => onAbonar({ id: e.deuda.id, tipo: e.deuda.tipo, quien: e.deuda.quien, pendiente: e.pendiente })}>{e.deuda.tipo === 'meDeben' ? 'Me pagó' : 'Pagué'}</button>
        </div>)}
        {d.saldadas.length > 0 && <details><summary>{d.saldadas.length === 1 ? 'Una saldada' : `${d.saldadas.length} saldadas`}</summary>{d.saldadas.map(e => <button key={e.deuda.id} type="button" className="fin-fila fin-tocar" onClick={() => onEditar('deuda', e.deuda.id)}><span><b>{e.deuda.quien}</b><small>Saldada · {pesos(e.deuda.monto)}</small></span></button>)}</details>}
      </>}
    </div>
  </>
}

/** Las formas chicas: una pregunta por renglón, con lo más común ya escogido. Con id, editan (5-dic): cuentas,
 *  fijos, deudas y metas se cambian y se quitan desde aquí, con deshacer. */
function Formas({ forma, data, commit, onClose, onMessage }: { forma: { tipo: FormaTipo; id?: string }; data: AppData; commit: Commit; onClose: () => void; onMessage: (t: string, undo?: () => void) => void }) {
  const id = forma.id
  const cuenta0 = forma.tipo === 'cuenta' && id ? data.cuentas.find(c => c.id === id) : undefined
  const fijo0 = forma.tipo === 'fijo' && id ? data.fijos.find(f => f.id === id) : undefined
  const deuda0 = forma.tipo === 'deuda' && id ? data.deudas.find(x => x.id === id) : undefined
  const meta0 = forma.tipo === 'meta' && id ? data.ahorros.find(m => m.id === id) : undefined
  const cent = (n: number | undefined) => n === undefined ? '' : String(n / 100)
  const [nombre, setNombre] = useState(cuenta0?.nombre ?? fijo0?.nombre ?? deuda0?.quien ?? meta0?.nombre ?? '')
  const [monto, setMonto] = useState(cuenta0 ? (cuenta0.sinSaldo ? '' : cent(saldoDe(data, cuenta0))) : cent(fijo0?.monto ?? deuda0?.monto ?? meta0?.objetivo))
  const [llevas, setLlevas] = useState(cent(meta0?.llevas))
  const [fecha, setFecha] = useState(meta0?.fecha ?? '')
  const [tipoCuenta, setTipoCuenta] = useState<CuentaTipo>(cuenta0?.tipo ?? 'efectivo')
  const [tipoDeuda, setTipoDeuda] = useState<DeudaTipo>(deuda0?.tipo ?? 'meDeben')
  const [dia, setDia] = useState(String(fijo0?.dia ?? new Date().getDate()))
  const [cat, setCat] = useState(fijo0?.categoria ?? 'Suscripciones')
  const [esIngreso, setEsIngreso] = useState(fijo0?.tipo === 'ingreso')
  const [topes, setTopes] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(data.settings.presupuestos ?? {}).map(([k, v]) => [k, String(v / 100)])))
  const c = aCentavos(monto)
  const cerrar = (t: string, undo?: () => void) => { onMessage(t, undo); onClose() }
  if (forma.tipo === 'topes') return <Sheet title="Topes del mes" onClose={onClose}>
    <p className="d-hint">Deja vacío lo que no quieras medir.</p>
    <div className="fin-topes-forma">{CATEGORIAS_GASTO.filter(k => k !== 'Otros').map(k => <label key={k} className="d-field">{k}<input className="d-input" inputMode="decimal" value={topes[k] ?? ''} onChange={e => setTopes({ ...topes, [k]: e.target.value })} placeholder="Sin tope" /></label>)}</div>
    <button type="button" className="d-btn green wide" onClick={() => { const limpio = Object.fromEntries(Object.entries(topes).map(([k, v]) => [k, aCentavos(v)]).filter((x): x is [string, number] => !!x[1])); commit(d => guardarPresupuestos(d, limpio)); cerrar('Topes guardados.') }}>Guardar topes</button>
  </Sheet>
  const editando = !!(cuenta0 || fijo0 || deuda0 || meta0)
  const titulo = editando ? { cuenta: 'Cambiar cuenta', fijo: 'Cambiar fijo', deuda: 'Cambiar deuda', meta: 'Cambiar meta' }[forma.tipo] : { cuenta: 'Nueva cuenta', fijo: 'Nuevo fijo', deuda: 'Me deben o debo', meta: 'Nueva meta de ahorro' }[forma.tipo]
  const listo = forma.tipo === 'cuenta' ? !!nombre.trim() && (!monto.trim() || aCentavosConSigno(monto) !== null) : !!nombre.trim() && !!c
  // Deshacer regresa SOLO la colección tocada: si mientras tanto anotaste algo en otra, no se pierde.
  const deshacer = () => {
    const col = forma.tipo === 'cuenta' ? 'cuentas' : forma.tipo === 'fijo' ? 'fijos' : forma.tipo === 'deuda' ? 'deudas' : 'ahorros'
    const previa = data[col]
    commit(d => ({ ...d, [col]: previa }))
  }
  const guardar = () => {
    if (!listo) return
    if (forma.tipo === 'cuenta') commit(d => guardarCuenta(d, { nombre, tipo: tipoCuenta, saldo: monto.trim() ? aCentavosConSigno(monto) : null }, cuenta0?.id))
    if (forma.tipo === 'fijo') commit(d => guardarFijo(d, { nombre, monto: c!, cuenta: fijo0?.cuenta ?? activas(d)[0]?.id ?? '', categoria: esIngreso ? (fijo0?.tipo === 'ingreso' ? fijo0.categoria : 'Domingo') : cat, dia: Math.max(1, Math.min(fijo0?.cada === 'semana' ? 7 : 31, Number(dia) || 1)), link: fijo0?.link, cada: fijo0?.cada, mes: fijo0?.mes, noDescuenta: fijo0?.noDescuenta, ...(esIngreso ? { tipo: 'ingreso' as const } : {}) }, fijo0?.id))
    if (forma.tipo === 'deuda') commit(d => guardarDeuda(d, { tipo: tipoDeuda, quien: nombre, monto: c!, nota: deuda0?.nota, fecha: deuda0?.fecha }, deuda0?.id))
    if (forma.tipo === 'meta') commit(d => guardarMeta(d, { nombre, objetivo: c!, ...(meta0?.cuenta ? { cuenta: meta0.cuenta } : { llevas: aCentavos(llevas) ?? meta0?.llevas ?? 0 }), fecha: fecha || undefined }, meta0?.id))
    cerrar(editando ? 'Cambios guardados.' : 'Guardado.', editando ? deshacer : undefined)
  }
  const quitar = () => {
    if (!id) return
    const que = forma.tipo === 'cuenta' ? `la cuenta ${nombre}` : forma.tipo === 'fijo' ? `el fijo ${nombre}` : forma.tipo === 'deuda' ? `la deuda de ${nombre}` : `la meta ${nombre}`
    if (!window.confirm(`¿Quitar ${que}?${forma.tipo === 'cuenta' ? ' Sus movimientos se quedan en tu historial.' : ''}`)) return
    commit(d => forma.tipo === 'cuenta' ? quitarCuenta(d, id) : forma.tipo === 'fijo' ? quitarFijo(d, id) : forma.tipo === 'deuda' ? quitarDeuda(d, id) : quitarMeta(d, id))
    cerrar('Quitado.', deshacer)
  }
  return <Sheet title={titulo} onClose={onClose}>
    {forma.tipo === 'cuenta' && <div className="fin-chips">{(Object.keys(TIPO_CUENTA) as CuentaTipo[]).map(t => <button key={t} type="button" className={tipoCuenta === t ? 'on' : ''} onClick={() => setTipoCuenta(t)}>{TIPO_CUENTA[t].nombre}</button>)}</div>}
    {forma.tipo === 'deuda' && <div className="d-mode two" role="tablist"><button type="button" role="tab" aria-selected={tipoDeuda === 'meDeben'} className={tipoDeuda === 'meDeben' ? 'on' : ''} onClick={() => setTipoDeuda('meDeben')}>Me deben</button><button type="button" role="tab" aria-selected={tipoDeuda === 'debo'} className={tipoDeuda === 'debo' ? 'on' : ''} onClick={() => setTipoDeuda('debo')}>Debo</button></div>}
    {forma.tipo === 'fijo' && <div className="d-mode two" role="tablist"><button type="button" role="tab" aria-selected={!esIngreso} className={!esIngreso ? 'on' : ''} onClick={() => setEsIngreso(false)}>Lo pago</button><button type="button" role="tab" aria-selected={esIngreso} className={esIngreso ? 'on' : ''} onClick={() => setEsIngreso(true)}>Me llega</button></div>}
    <label className="d-field">{forma.tipo === 'deuda' ? 'Quién' : 'Nombre'}<input className="d-input" maxLength={forma.tipo === 'cuenta' ? 40 : 60} value={nombre} onChange={e => setNombre(e.target.value)} placeholder={forma.tipo === 'cuenta' ? 'Efectivo, tarjeta, alcancía' : forma.tipo === 'fijo' ? (esIngreso ? 'Mi domingo' : 'Celular') : forma.tipo === 'deuda' ? 'Nombre' : 'Unos tenis'} /></label>
    <label className="d-field">{forma.tipo === 'cuenta' ? (editando ? 'Cuánto tiene hoy de verdad' : 'Cuánto tiene hoy (opcional)') : forma.tipo === 'meta' ? 'Cuánto necesitas' : forma.tipo === 'deuda' && editando ? 'Cuánto era en total' : 'Cuánto'}<input className="d-input" inputMode="decimal" value={monto} onFocus={e => { if (editando) e.currentTarget.select() }} onChange={e => setMonto(e.target.value)} placeholder={forma.tipo === 'cuenta' ? 'Vacío si no quieres saldo' : '$0'} /></label>
    {forma.tipo === 'cuenta' && editando && <p className="d-hint left">El saldo se ajusta solo: tus movimientos no cambian.</p>}
    {forma.tipo === 'meta' && <>
      {!meta0?.cuenta && editando && <label className="d-field">Cuánto llevas<input className="d-input" inputMode="decimal" value={llevas} onFocus={e => e.currentTarget.select()} onChange={e => setLlevas(e.target.value)} placeholder="$0" /></label>}
      <label className="d-field">Para cuándo (opcional)<input className="d-input" type="date" value={fecha} onChange={e => setFecha(e.target.value)} /></label>
    </>}
    {forma.tipo === 'fijo' && <>
      <label className="d-field">{fijo0?.cada === 'semana' ? 'Qué día de la semana (1 lunes, 7 domingo)' : 'Qué día del mes'}<input className="d-input" inputMode="numeric" value={dia} onChange={e => setDia(e.target.value.replace(/\D/g, '').slice(0, 2))} /></label>
      {!esIngreso && <div className="fin-chips">{['Suscripciones', 'Casa y servicios', 'Transporte', 'Escuela', 'Otros'].map(k => <button key={k} type="button" className={cat === k ? 'on' : ''} onClick={() => setCat(k)}>{k}</button>)}</div>}
    </>}
    <button type="button" className="d-btn green wide" disabled={!listo} onClick={guardar}>{editando ? 'Guardar cambios' : 'Guardar'}</button>
    {editando && <button type="button" className="d-link fin-borrar" onClick={quitar}>{forma.tipo === 'cuenta' ? 'Quitar esta cuenta' : forma.tipo === 'fijo' ? 'Quitar este fijo' : forma.tipo === 'deuda' ? 'Quitar esta deuda' : 'Quitar esta meta'}</button>}
  </Sheet>
}
