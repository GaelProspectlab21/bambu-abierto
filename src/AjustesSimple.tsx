import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import { correoVerificado, cuenta, errorDeCuenta, mandarVerificacion, revisarVerificacion, setLocalOnly, socialListo } from './lib/nube'
import { readScope } from './lib/storage'
import { faltantes, fusionar, resumenLocal } from './lib/fusion'
import { activeHabits, extraOn, modulesOf, type AppData, type Modules } from './lib/model'
import { nfcUrl, type NfcAction } from './lib/nfc'
import { planOf } from './lib/rutina'
import { PauseSetup } from './PauseSetup'
import { CandadoSetup } from './Candado'
import { AvisosSetup, WidgetSetup } from './Widget'
import { AdminAccounts } from './AdminAccounts'
import { Perfil } from './Perfil'
import { AjustesDiagnostico, hace } from './AjustesDiagnostico'
import type { SyncStatus } from './lib/sync'
import { Sugerencias } from './Sugerencias'
import { LegalCard } from './Legal'
import { Plegable } from './Plegable'
import { TarjetaVersion } from './CambiarVersion'
import { DESP_REPS, despertadorDe } from './lib/despertador'
import { RemindersCard } from './RemindersCard'
import { DuoIcon, type DuoIconName } from './DuoIcons'
import { playSound, setSounds, soundsOn } from './lib/sounds'
import { setTacto, tactoOn } from './lib/tacto'
import { BARRA_MAX, BARRA_MIN, BARRA_N, ETIQUETA_BARRA, ordenBarra, subirEnBarra } from './lib/barra'

type Commit = (update: (d: AppData) => AppData) => void
type Props = {
  data: AppData; commit: Commit; onMessage: (t: string) => void; cloud: boolean
  onExport: () => void; onImport: (file?: File) => void; onSignOut: () => void; onDelete: (password?: string) => Promise<void>
  sync?: SyncStatus | null; version?: string; onSync?: () => Promise<boolean>
}

/** 22-dic: Gracias y Notas son extras opcionales (extraOn en model.ts). */
const EXTRAS: ['gracias' | 'notas', string, DuoIconName, string][] = [['gracias', 'Gracias', 'corazon', 'Tres cosas al día'], ['notas', 'Notas', 'nota', 'Apuntes sueltos']]
const MODS: [keyof Modules, string, DuoIconName][] = [['training', 'Entreno', 'pesa'], ['focus', 'Tareas', 'lista'], ['reading', 'Lectura', 'libro'], ['bible', 'Biblia', 'estrella'], ['food', 'Comida', 'plato'], ['money', 'Finanzas', 'cartera']]

function Toggle({ on, onClick, title, text }: { on: boolean; onClick: () => void; title: string; text?: string }) {
  return <button type="button" className={`d-toggle ${on ? 'on' : ''}`} aria-pressed={on} onClick={onClick}>
    <span><b>{title}</b>{text && <small>{text}</small>}</span><i />
  </button>
}

function nfcPath(action: NfcAction): string {
  return action.tag === 'habit' ? `?nfc=habit&h=${encodeURIComponent(action.habit ?? '')}` : `?nfc=${action.tag}`
}

export function AjustesSimple({ data, commit, onMessage, cloud, onExport, onImport, onSignOut, onDelete, sync = null, version = '', onSync = () => Promise.resolve(false) }: Props) {
  const [name, setName] = useState(data.profile.name)
  // La edad se escribe en borrador y se guarda al salir: antes cada tecla se validaba sola y de 13 no se podía llegar a 14.
  const [edad, setEdad] = useState(data.settings.sinEdad ? '' : String(data.settings.age ?? ''))
  const [sound, setSound] = useState(soundsOn)
  const [tacto, setTactoState] = useState(tactoOn)
  const [key, setKey] = useState('')
  const [confirm, setConfirm] = useState('')
  const [pass, setPass] = useState('')
  const [verified, setVerified] = useState(() => correoVerificado())
  const [sent, setSent] = useState(false)
  const server = cloud && !!supabase
  const email = cloud ? cuenta.guardada()?.email : ''
  const needPass = cloud && cuenta.proveedor() !== 'google.com'
  const uid = cloud ? cuenta.guardada()?.uid ?? '' : ''
  const [local, setLocal] = useState<AppData | null>(null)
  useEffect(() => {
    if (!uid) return
    let done = ''
    try { done = localStorage.getItem('bambu.local.fusionado') ?? '' } catch { done = '' }
    if (done === uid) return
    readScope('local').then(l => { if (l && l.profile.onboardingComplete && resumenLocal(l).total > 0) setLocal(l) }).catch(() => undefined)
  }, [uid])
  const extra = local ? faltantes(data, local) : 0
  function subirLocal() {
    if (!local || !window.confirm('Se suben a tu cuenta tus series, hábitos, lecturas y tu configuración de este teléfono. Lo que ya está en tu cuenta no se borra.')) return
    commit(d => fusionar(d, local))
    try { localStorage.setItem('bambu.local.fusionado', uid) } catch { return }
    setLocal(null)
    onMessage('Listo: tus datos de antes ya están en tu cuenta.')
  }
  const [busy, setBusy] = useState(false)
  const mods = modulesOf(data.settings)
  const plan = planOf(data)
  const desp = despertadorDe(data)
  const set = (patch: Partial<AppData['settings']>) => commit(d => ({ ...d, settings: { ...d.settings, ...patch } }))
  const setPlan = (patch: Partial<typeof plan>) => set({ train: { ...planOf(data), ...patch } })

  useEffect(() => {
    if (!supabase || !server) return
    supabase.rpc('bambu_nfc_key', { p_rotate: false }).then(({ data: k, error }) => { if (!error && typeof k === 'string') setKey(k) })
  }, [server])
  function copy(action: NfcAction) {
    const url = nfcUrl(window.location.origin, action, key)
    if (!navigator.clipboard) { onMessage(url); return }
    navigator.clipboard.writeText(url).then(() => onMessage('Enlace copiado. Grábalo en la etiqueta con NFC Tools como URL.')).catch(() => onMessage(url))
  }
  function saveName() {
    const clean = name.trim().slice(0, 40)
    if (!clean || clean === data.profile.name) { setName(data.profile.name); return }
    commit(d => ({ ...d, profile: { ...d.profile, name: clean } }))
    onMessage('Nombre guardado.')
  }
  async function wipe() {
    if (confirm !== 'BORRAR' || busy || (needPass && !pass)) return
    if (!window.confirm(cloud ? 'Se borra tu cuenta y todo lo que tiene en la nube y en este teléfono. No se puede deshacer.' : 'Se borra todo lo de este teléfono y Bambú empieza de cero. No se puede deshacer.')) return
    setBusy(true)
    try { await onDelete(pass) } catch (error) { onMessage(error instanceof Error && error.message ? error.message : 'No se pudo borrar. Intenta otra vez.') } finally { setBusy(false) }
  }

  const tags: { title: string; where: string; icon: DuoIconName; action: NfcAction }[] = [
    { title: 'Cama', where: 'En la cabecera. Al tenderla tachas tu cama y queda tu hora de despertar.', icon: 'cama', action: { tag: 'cama' } },
    ...(mods.training ? [{ title: 'Piso de entreno', where: 'Donde entrenas. Un toque abre tu rutina, otro la cierra. Solo cuenta con series.', icon: 'pesa' as DuoIconName, action: { tag: 'training' } as NfcAction }] : []),
    ...(mods.reading ? [{ title: 'Lectura', where: 'En tu libro. Un toque empieza, otro termina.', icon: 'libro' as DuoIconName, action: { tag: 'reading' } as NfcAction }] : []),
    { title: 'Estiramiento', where: 'Junto al tapete o la cama. 8 minutos guiados que cambian cada día; de mañana movilidad, de noche estiramiento.', icon: 'caminar', action: { tag: 'estirar' } },
    ...(mods.focus ? [{ title: 'Bloque de enfoque', where: 'En tu escritorio. Abre tu bloque; si ya hay uno, te lleva a él.', icon: 'reloj' as DuoIconName, action: { tag: 'focus' } as NfcAction }] : []),
    { title: 'Buenos días', where: 'En tu buró. Abre tus preguntas de la mañana.', icon: 'sol', action: { tag: 'checkin' } },
    { title: 'Noche', where: 'Junto a la cama. ¿Diste lo que traías? Funciona aunque Safari no tenga sesión.', icon: 'luna', action: { tag: 'night' } },
  ]

  return <section className="d-page">
    <Perfil data={data} nota={cloud ? (sync?.pending ? `Nube: ${sync.pending} sin subir.` : `Nube al día, ${hace(sync?.lastSyncAt)}.`) : 'Sin cuenta: todo vive en este teléfono. Baja un respaldo seguido.'} />


    <TarjetaVersion conCuenta={cloud} />
    <div className="d-card">
      <h2>Perfil</h2>
      <label className="d-field">Tu nombre<input className="d-input" value={name} maxLength={40} onChange={e => setName(e.target.value)} onBlur={saveName} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }} /></label>
      <label className="d-field">Cómo usas Bambú</label>
      <div className="d-seg">
        <button type="button" className={data.settings.modo !== 'competir' ? 'on' : ''} aria-pressed={data.settings.modo !== 'competir'} onClick={() => set({ modo: undefined })}>Hábitos y racha</button>
        <button type="button" className={data.settings.modo === 'competir' ? 'on' : ''} aria-pressed={data.settings.modo === 'competir'} onClick={() => set({ modo: 'competir' })}>Solo competir</button>
      </div>
      <p className="d-hint left">{data.settings.modo === 'competir' ? 'Sin racha obligatoria ni camino del día: solo tus zonas y Amigos.' : 'Camino del día, objetivos y racha.'}</p>
      <label className="d-field">Qué usas</label>
      <div className="d-mods">{MODS.map(([k, l, icon]) => <button key={k} type="button" className={`d-mod ${mods[k] ? 'on' : ''}`} aria-pressed={mods[k]} onClick={() => set({ modules: { ...mods, [k]: !mods[k], ...(k === 'reading' && mods.reading ? { bible: false } : {}) } })}><DuoIcon name={icon} size={36} off={!mods[k]} /><span>{l}</span></button>)}</div>
      <label className="d-field">Extras, si los quieres</label>
      <div className="d-mods extras">{EXTRAS.map(([k, l, icon, desc]) => { const on = extraOn(data, k); return <button key={k} type="button" className={`d-mod ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => { set({ modules: { ...mods, [k]: !on } }); onMessage(on ? `${l} se apagó. Lo que escribiste se queda guardado.` : `${l} se prendió. Búscalo en tu barra o en Más.`) }}><DuoIcon name={icon} size={36} off={!on} /><span>{l}</span><small>{desc}</small></button> })}</div>
      {mods.food && <label className="d-field">Tu edad (opcional, solo para Comida)<input className="d-input num" inputMode="numeric" placeholder="Opcional" value={edad} onChange={e => setEdad(e.target.value.replace(/\D/g, '').slice(0, 2))}
        onBlur={() => { const n = Number(edad); if (n >= 8 && n <= 99) { if (n !== data.settings.age || data.settings.sinEdad) { set({ age: n, sinEdad: undefined }); onMessage('Edad guardada.') } } else setEdad(data.settings.sinEdad ? '' : String(data.settings.age ?? '')) }}
        onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }} /></label>}
    </div>

    {(() => {
      const ids = Object.keys(ETIQUETA_BARRA).filter(id => id === 'Entrenar' ? mods.training : id === 'Tareas' ? mods.focus : id === 'Lectura' ? mods.reading || mods.bible : id === 'Comida' ? mods.food : id === 'Finanzas' ? mods.money !== false : id === 'Gracias' ? extraOn(data, 'gracias') : id === 'Notas' ? extraOn(data, 'notas') : true)
      const barra = data.settings.barra ?? { n: BARRA_N, orden: [] }
      const orden = ordenBarra(ids, barra.orden)
      return <div className="d-card" id="tu-barra">
        <h2>Tu barra de abajo</h2>
        <label className="d-field">Íconos a la vista. El resto queda en Más.</label>
        <div className="d-seg">{Array.from({ length: BARRA_MAX - BARRA_MIN + 1 }, (_, i) => BARRA_MIN + i).map(n => <button key={n} type="button" className={barra.n === n ? 'on' : ''} onClick={() => set({ barra: { n, orden } })}>{n}</button>)}</div>
        <ol className="barra-orden">{orden.map((id, i) => <li key={id} className={i < barra.n ? 'visible' : ''}>
          <span>{ETIQUETA_BARRA[id]}<small>{i < barra.n ? 'a la vista' : 'en Más'}</small></span>
          {i > 0 && <button type="button" className="d-btn white" aria-label={`Subir ${ETIQUETA_BARRA[id]}`} onClick={() => set({ barra: { n: barra.n, orden: subirEnBarra(ids, barra.orden, id) } })}>Subir</button>}
        </li>)}</ol>
      </div>
    })()}

    {mods.training && <Plegable titulo="Entreno">
      <label className="d-field">Hora límite para entrenar<input className="d-input" type="time" value={plan.deadline} onChange={e => e.target.value && setPlan({ deadline: e.target.value })} /></label>
      <Toggle on={plan.lock} onClick={() => setPlan({ lock: !plan.lock })} title="Candado de redes" text="Si a esa hora no has entrenado, Instagram y TikTok no se abren hasta que lo hagas." />
      <label className="d-field">Descanso entre rondas</label>
      <div className="d-seg">{[0, 30, 60, 90, 120].map(n => <button key={n} type="button" className={plan.restSeconds === n ? 'on' : ''} onClick={() => setPlan({ restSeconds: n })}>{n ? `${n}s` : 'Sin'}</button>)}</div>
    </Plegable>}

    <Plegable titulo="Sonido">
      <Toggle on={sound} onClick={() => { const on = !sound; setSounds(on); setSound(on); if (on) playSound('day') }} title="Sonidos de Bambú" text="Madera al marcar, campanas cuando ganas algo. Con el iPhone en silencio no suena nada." />
      {sound && <Toggle on={tacto} onClick={() => { const on = !tacto; setTacto(on); setTactoState(on); if (on) playSound('pick') }} title="Tacto al navegar" text="Un toque de madera bajito en pestañas, chips e interruptores. Los botones de acción no suenan: así el sonido de un premio sigue significando algo." />}
    </Plegable>

    <Plegable titulo="Despertar">
      <label className="d-field">Tu meta para despertar<input className="d-input" type="time" value={data.settings.reminders.wake} onChange={e => e.target.value && set({ reminders: { ...data.settings.reminders, wake: e.target.value } })} /></label>
      <p className="d-hint left">La etiqueta de tu cama compara tu hora real con esta.</p>
      <Toggle on={desp.on} onClick={() => set({ despertador: { ...desp, on: !desp.on } })} title="Despertador de lagartijas" text="La alarma de bambú solo se apaga cuando la cámara cuenta tus lagartijas. Si no las haces, te aviso cada 5 minutos durante una hora." />
      {desp.on && <>
        <label className="d-field">Cuántas lagartijas</label>
        <div className="d-seg">{DESP_REPS.map(n => <button key={n} type="button" className={desp.reps === n ? 'on' : ''} aria-pressed={desp.reps === n} onClick={() => set({ despertador: { ...desp, reps: n } })}>{n}</button>)}</div>
        <ol className="d-steps-guide">
          <li><span><b>Pon tu alarma de siempre</b> en el Reloj del iPhone a las {data.settings.reminders.wake}.</span></li>
          <li><span><b>Abre Atajos</b>, Automatización, Nueva, Alarma, elige esa alarma y marca <b>Se detiene</b>. Activa Ejecutar de inmediato.</span></li>
          <li><span><b>Agrega la acción Abrir URL</b> y pega el enlace de abajo.</span></li>
          <li><span><b>Activa los avisos</b> de bambú más abajo: si no haces tus lagartijas, te insisto.</span></li>
        </ol>
        {server ? <button type="button" className="d-btn blue wide" disabled={!key} onClick={() => copy({ tag: 'despertar' })}>Copiar enlace del Atajo</button>
          : <a className="d-btn white wide" href={nfcPath({ tag: 'despertar' })}>Probar el despertador</a>}
      </>}
    </Plegable>

    <Plegable titulo="Etiquetas NFC">
      <DuoIcon name="etiqueta" size={40} />
      <ol className="d-steps-guide">
        <li><span><b>Compra etiquetas NTAG215</b> (las redondas de pegar). Una por lugar: cabecera de la cama, piso donde entrenas.</span></li>
        <li><span><b>Copia el enlace</b> de cada una aquí abajo. Lleva tu llave, así funciona aunque Safari no tenga sesión.</span></li>
        <li><span><b>Grábala con NFC Tools</b> (gratis): Escribir, Agregar registro, URL, pega el enlace y acerca la etiqueta.</span></li>
        <li><span><b>Pégala y tócala.</b> El iPhone abre Bambú, se marca solo y te dice cuánto XP ganaste.</span></li>
      </ol>
      {!server && <p className="d-hint left red">{cloud ? 'Las etiquetas todavía no se conectan con tu cuenta. Por ahora solo puedes probarlas aquí.' : 'Ahorita estás sin cuenta, así que solo puedes probarlas aquí. Para grabarlas de verdad falta conectar tu cuenta.'}</p>}
      <ul className="d-nfc">{tags.map(t => <li key={t.title}>
        <DuoIcon name={t.icon} size={40} />
        <div><b>{t.title}</b><small>{t.where}</small></div>
        {server ? <button type="button" className="d-btn blue small" disabled={!key} onClick={() => copy(t.action)}>Copiar</button>
          : <a className="d-btn white small" href={nfcPath(t.action)}>Probar</a>}
      </li>)}
        {activeHabits(data.settings).filter(h => h.id !== 'cama' && !/cama/i.test(h.label)).map(h => <li key={h.id}>
          <DuoIcon name="estrella" size={40} />
          <div><b>{h.label}</b><small>Un toque lo marca hecho.</small></div>
          {server ? <button type="button" className="d-btn blue small" disabled={!key} onClick={() => copy({ tag: 'habit', habit: h.id })}>Copiar</button>
            : <a className="d-btn white small" href={nfcPath({ tag: 'habit', habit: h.id })}>Probar</a>}
        </li>)}
      </ul>
      {!server && mods.training && <a className="d-btn white wide" href="?nfc=pause&app=instagram">Probar candado</a>}
    </Plegable>

    {mods.training && <CandadoSetup data={data} commit={commit} onMessage={onMessage} cloud={cloud} />}
    {/* Los avisos push de Kiki siguen esperando servidor (su avisos-sw.js reemplazaría a sw.js). El widget NO:
        su tabla bambu_widget y la función bambu-llave viven en Supabase desde el 26-nov (v11.5 lo prende). */}
    {socialListo && <AvisosSetup data={data} commit={commit} onMessage={onMessage} cloud={cloud} />}
    <WidgetSetup data={data} commit={commit} onMessage={onMessage} cloud={cloud} />
    {cloud && <AdminAccounts onMessage={onMessage} />}
    <div id="ideas-y-bugs"><Sugerencias onMessage={onMessage} /></div>
    <LegalCard data={data} />
    {server && <PauseSetup keyValue={key} onCopy={url => { navigator.clipboard?.writeText(url).then(() => onMessage('Enlace copiado.')).catch(() => onMessage(url)) }} />}
    {server && <RemindersCard data={data} commit={commit} onMessage={onMessage} />}

    {local && extra > 0 && <div className="d-card d-am-invite">
      <h2>Tus datos de antes</h2>
      <p className="d-hint left">En este teléfono hay {resumenLocal(local).series} series, {resumenLocal(local).dias} días de hábitos y {resumenLocal(local).lecturas} lecturas de antes de tu cuenta. Súbelos para que cuenten en tu nivel y tus tablas.</p>
      <button type="button" className="d-btn green wide" onClick={subirLocal}>Subir a mi cuenta</button>
    </div>}

    {cloud && !verified && <div className="d-card">
      <h2>Confirma tu correo</h2>
      <p className="d-hint left">{sent ? `Te mandamos un correo a ${email}. Toca el enlace y luego regresa aquí. Revisa también spam.` : 'Así puedes entrar también con Google sin perder tu contraseña.'}</p>
      {sent
        ? <button type="button" className="d-btn green wide" onClick={() => { revisarVerificacion().then(ok => { setVerified(ok); onMessage(ok ? 'Correo confirmado.' : 'Todavía no aparece confirmado. Toca el enlace del correo.') }).catch(e => onMessage(errorDeCuenta(e))) }}>Ya lo confirmé</button>
        : <button type="button" className="d-btn blue wide" onClick={() => { mandarVerificacion().then(() => setSent(true)).catch(e => onMessage(errorDeCuenta(e))) }}>Mandar correo de confirmación</button>}
    </div>}

    <AjustesDiagnostico data={data} sync={sync} cloud={cloud} version={version} onSync={onSync} onMessage={onMessage} />

    <Plegable titulo="Respaldo y cuenta" resumen={cloud ? 'Descargar, restaurar, cerrar sesión o borrar' : 'Descargar o restaurar tu respaldo'}>
      {<>
        <p className="d-hint left">{cloud ? `Tus datos se guardan en tu cuenta${email ? ` (${email})` : ''} y en este teléfono.` : 'Tus datos viven solo en este teléfono. Si borras Safari se pierden: baja un respaldo de vez en cuando.'}</p>
        <div className="d-col">
          <button type="button" className="d-btn white wide" onClick={onExport}>Descargar respaldo</button>
          <label className="d-btn white wide">Restaurar respaldo<input type="file" accept="application/json" hidden onChange={e => onImport(e.target.files?.[0])} /></label>
          {cloud ? <button type="button" className="d-btn white wide" onClick={onSignOut}>Cerrar sesión</button>
            : <button type="button" className="d-btn green wide" onClick={() => { setLocalOnly(false); window.location.reload() }}>Crear cuenta o entrar</button>}
        </div>
        <h3>{cloud ? 'Borrar mi cuenta' : 'Borrar todo y empezar de cero'}</h3>
        <p className="d-hint left">Antes baja tu respaldo. Para confirmar escribe BORRAR{needPass ? ' y tu contraseña' : ''}.</p>
        {needPass && <input className="d-input" type="password" autoComplete="current-password" value={pass} onChange={e => setPass(e.target.value)} placeholder="Tu contraseña" aria-label="Tu contraseña" />}
        <div className="d-inline">
          <input className="d-input" value={confirm} onChange={e => setConfirm(e.target.value.toUpperCase())} placeholder="BORRAR" aria-label="Escribe BORRAR" />
          <button type="button" className="d-btn red" disabled={confirm !== 'BORRAR' || busy || (needPass && !pass)} onClick={() => void wipe()}>{busy ? 'Borrando' : 'Borrar'}</button>
        </div>
      </>}
    </Plegable>
  </section>
}
