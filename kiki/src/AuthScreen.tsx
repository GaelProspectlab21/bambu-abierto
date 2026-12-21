import { useState, type FormEvent } from 'react'
import { cuenta, errorDeCuenta, setLocalOnly } from './lib/nube'
import { oauthReturnError } from './lib/supabase'
import { GOOGLE_INVITE_MESSAGE } from '../../src/lib/oauth'
import { BotonGoogle } from './BotonGoogle'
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

export function AuthScreen({ inicio = false, primero = false, nombre = '', onVolver }: { inicio?: boolean; primero?: boolean; nombre?: string; onVolver?: () => void }) {
  const [view, setView] = useState<View>(inicio || primero ? 'crear' : 'entrar')
  const [conCorreo, setConCorreo] = useState(false)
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
        await cuenta.crear(mail, password, nombre)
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

  const nuevo = view === 'crear', guarda = inicio || primero
  const forma = !nuevo || conCorreo
  const title = nuevo ? guarda ? 'Guarda tu bambú' : 'Crea tu cuenta' : view === 'recuperar' ? 'Recupera tu acceso' : 'Entra a tu cuenta'
  const copy = nuevo ? 'Así no pierdes nada y compites con tus amigos.' : view === 'recuperar' ? 'Te mandamos un enlace a tu correo.' : 'Con Google o con tu correo.'
  return <main className={`d-auth ob-fondo partida ligera ${inicio ? 'inicio' : ''}`}>
    <Cielo />
    <aside className="d-auth-lado" aria-hidden="true">
      <div className="d-auth-marca"><img src="icon.svg" width="96" height="96" alt="" /><img src="logo-nombre.png" width="250" height="72" alt="" /></div>
      <BroteArt mood="feliz" size={220} salta={false} />
      <h2>Lo que repites echa raíces.</h2>
    </aside>
    <section className="d-auth-card">
      {onVolver && <button type="button" className="ob-back d-auth-volver" onClick={onVolver} aria-label="Atrás">←</button>}
      <span className="d-auth-brote" aria-hidden="true"><BroteArt mood="feliz" size={128} /></span>
      <h1>{title}</h1>
      <p className="d-auth-copy">{copy}</p>
      {view !== 'recuperar' && <BotonGoogle onError={setError} />}
      {!forma && <button type="button" className="d-btn green wide" onClick={() => { setConCorreo(true); setError('') }}>Con mi correo</button>}
      {forma && <form className="d-auth-form" onSubmit={submit}>
        <label className="d-field">Correo<input className="d-input" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} placeholder="tu@correo.com" /></label>
        {view !== 'recuperar' && <label className="d-field">Contraseña
          <span className="d-pass">
            <input className="d-input" type={show ? 'text' : 'password'} autoComplete={nuevo ? 'new-password' : 'current-password'} required minLength={nuevo ? 12 : 1} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} placeholder={nuevo ? 'Mínimo 12 caracteres' : 'Tu contraseña'} />
            <button type="button" className="d-pass-eye" onClick={() => setShow(!show)} aria-label={show ? 'Ocultar contraseña' : 'Ver contraseña'}>{show ? 'Ocultar' : 'Ver'}</button>
          </span>
        </label>}
        {nuevo && <LegalLinks />}
        <button className="d-btn green wide" type="submit" disabled={busy}>{busy ? 'Un momento' : nuevo ? 'Crear mi cuenta' : view === 'recuperar' ? 'Mandar enlace' : 'Entrar'}</button>
      </form>}
      {error && <p className="d-auth-msg error" role="alert">{error}</p>}
      {notice && <p className="d-auth-msg ok" role="status">{notice}</p>}
      <div className="d-auth-otros">
        {nuevo && <button type="button" className="d-auth-link" onClick={() => go('entrar')}>Ya tengo cuenta</button>}
        {view === 'entrar' && <button type="button" className="d-auth-link" onClick={() => go('crear')}>Soy nuevo</button>}
        {view === 'entrar' && <button type="button" className="d-auth-link" onClick={() => go('recuperar')}>Olvidé mi contraseña</button>}
        {view === 'recuperar' && <button type="button" className="d-auth-link" onClick={() => go('entrar')}>Volver a entrar</button>}
      </div>
      {view === 'entrar' && iosInBrowser() && <p className="d-auth-ios"><DuoIcon name="estrella" size={20} />Para que no te pida entrar a cada rato, abre Bambú desde el ícono de tu pantalla de inicio.</p>}
      <button type="button" className="d-auth-sin" onClick={() => { setLocalOnly(true); window.location.reload() }}>Seguir sin cuenta</button>
    </section>
  </main>
}

