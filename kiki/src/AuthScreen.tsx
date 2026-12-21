import { useState, type FormEvent } from 'react'
import { cuenta, errorDeCuenta, setLocalOnly } from './lib/nube'
import { oauthReturnError } from './lib/supabase'
import { GOOGLE_INVITE_MESSAGE } from '../../src/lib/oauth'
import { GoogleAccount } from '../../src/GoogleAccount'
import { LegalLinks } from './Legal'
import { DuoIcon } from './DuoIcons'
import { Cielo } from './Onboarding'
import { BroteArt } from './Brote'

type View = 'entrar' | 'crear' | 'recuperar'

function iosInBrowser(): boolean {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
  return ios && !standalone
}

export function AuthScreen({ inicio = false, nombre = '', onVolver }: { inicio?: boolean; nombre?: string; onVolver?: () => void }) {
  const [view, setView] = useState<View>(inicio ? 'crear' : 'entrar')
  const [name, setName] = useState(nombre)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState(oauthReturnError ? GOOGLE_INVITE_MESSAGE : '')

  function go(next: View) { setView(next); setNotice(''); setError('') }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const mail = email.trim().toLowerCase()
    setBusy(true); setNotice(''); setError('')
    try {
      if (view === 'crear') {
        if (password.length < 12) throw new Error('La contraseña necesita al menos 12 caracteres.')
        await cuenta.crear(mail, password, name)
      } else if (view === 'recuperar') {
        await cuenta.recuperar(mail)
        setNotice('Listo. Si ese correo tiene cuenta, te llega un enlace para cambiar la contraseña. Revisa también spam.')
      } else {
        await cuenta.entrar(mail, password)
      }
    } catch (reason) {
      setError(errorDeCuenta(reason))
    } finally { setBusy(false) }
  }

  const title = inicio && view === 'crear' ? 'Guarda tu bambú' : view === 'crear' ? 'Crea tu cuenta' : view === 'recuperar' ? 'Recupera tu acceso' : 'Entra a tu cuenta'
  return <main className={`d-auth ob-fondo partida ${inicio ? 'inicio' : ''}`}>
    <Cielo />
    <aside className="d-auth-lado" aria-hidden="true">
      <div className="d-auth-marca"><img src="icon.svg" width="96" height="96" alt="" /><img src="logo-nombre.png" width="250" height="72" alt="" /></div>
      <BroteArt mood="feliz" size={220} salta={false} />
      <h2>Lo que repites echa raíces.</h2>
      <p>Entrena, lee, come mejor y cuida tu dinero. Brote te acompaña todos los días.</p>
    </aside>
    <section className="d-auth-card">
      {onVolver && <button type="button" className="ob-back d-auth-volver" onClick={onVolver} aria-label="Atrás">←</button>}
      <div className="d-auth-brand"><img src="icon.svg" width="64" height="64" alt="" /><img className="d-auth-nombre" src="logo-nombre.png" width="166" height="48" alt="bambú" /></div>
      <h1>{title}</h1>
      <p className="d-auth-copy">{inicio && view === 'crear' ? 'Así no pierdes lo que acabas de armar y puedes competir con tus amigos. Sirve para las dos versiones.' : view === 'crear' ? 'Tu progreso se guarda en tu cuenta y puedes competir en las tablas. Si ya usabas Bambú en este teléfono, se sube todo lo que tienes.' : view === 'recuperar' ? 'Escribe tu correo y te mandamos un enlace para poner una contraseña nueva.' : 'Con Google o con tu correo.'}</p>
      {view !== 'recuperar' && <>
        <div className="d-google-slot"><GoogleAccount onError={setError} /></div>
        <div className="d-auth-or"><span>o con tu correo</span></div>
      </>}
      {view !== 'recuperar' && <div className="d-mode two" role="tablist">
        <button type="button" role="tab" aria-selected={view === 'entrar'} className={view === 'entrar' ? 'on' : ''} onClick={() => go('entrar')}>Entrar</button>
        <button type="button" role="tab" aria-selected={view === 'crear'} className={view === 'crear' ? 'on' : ''} onClick={() => go('crear')}>Crear cuenta</button>
      </div>}
      <form className="d-auth-form" onSubmit={submit}>
        {view === 'crear' && <label className="d-field">Tu nombre<input className="d-input" autoComplete="nickname" required maxLength={40} value={name} onChange={e => setName(e.target.value)} placeholder="Cómo te llamas" /></label>}
        <label className="d-field">Correo<input className="d-input" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} placeholder="tu@correo.com" /></label>
        {view !== 'recuperar' && <label className="d-field">Contraseña
          <span className="d-pass">
            <input className="d-input" type={show ? 'text' : 'password'} autoComplete={view === 'crear' ? 'new-password' : 'current-password'} required minLength={view === 'crear' ? 12 : 1} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} placeholder={view === 'crear' ? 'Mínimo 12 caracteres' : 'Tu contraseña'} />
            <button type="button" className="d-pass-eye" onClick={() => setShow(!show)} aria-label={show ? 'Ocultar contraseña' : 'Ver contraseña'}>{show ? 'Ocultar' : 'Ver'}</button>
          </span>
        </label>}
        {error && <p className="d-auth-msg error" role="alert">{error}</p>}
        {notice && <p className="d-auth-msg ok" role="status">{notice}</p>}
        {view === 'crear' && <LegalLinks />}
        <button className="d-btn green wide" type="submit" disabled={busy}>{busy ? 'Un momento' : view === 'crear' ? 'Crear mi cuenta' : view === 'recuperar' ? 'Mandar enlace' : 'Entrar'}</button>
      </form>
      {view === 'recuperar'
        ? <button type="button" className="d-auth-link" onClick={() => go('entrar')}>Volver a entrar</button>
        : view === 'entrar' && <button type="button" className="d-auth-link" onClick={() => go('recuperar')}>Olvidé mi contraseña</button>}
      {iosInBrowser() && <p className="d-auth-ios"><DuoIcon name="estrella" size={20} />Para que no te pida entrar a cada rato, abre Bambú desde el ícono de tu pantalla de inicio.</p>}
      <button type="button" className="d-btn white wide" onClick={() => { setLocalOnly(true); window.location.reload() }}>Seguir sin cuenta</button>
      <p className="d-auth-foot">Sin cuenta todo se queda solo en este teléfono y no sales en las tablas.</p>
    </section>
  </main>
}

export function EntrarONuevo({ onEntrar, onNuevo }: { onEntrar: () => void; onNuevo: () => void }) {
  return <main className="ob ob-fondo d-inicio">
    <Cielo />
    <div className="d-inicio-marca"><img src="icon.svg" width="64" height="64" alt="" /><img src="logo-nombre.png" width="180" height="52" alt="bambú" /></div>
    <BroteArt mood="feliz" size={180} salta={false} />
    <h1 className="ob-title">¿Ya tienes cuenta?</h1>
    <div className="d-inicio-botones">
      <button type="button" className="d-btn green wide" onClick={onEntrar}>Iniciar sesión</button>
      <button type="button" className="d-btn white wide" onClick={onNuevo}>Soy nuevo</button>
    </div>
  </main>
}
