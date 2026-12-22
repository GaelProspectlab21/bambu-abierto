import { useEffect, useRef, useState } from 'react'
import { supabase } from './lib/supabase'
import { googleProviderEnabled } from '../../src/lib/oauth'
import { LogoGoogle } from './LogoGoogle'

const AUTO = 'bambu.irGoogle'
export function irAGoogleAlVolver(): void { try { sessionStorage.setItem(AUTO, '1') } catch { void 0 } }
function tocaIrSolo(): boolean { try { const si = sessionStorage.getItem(AUTO) === '1'; sessionStorage.removeItem(AUTO); return si } catch { return false } }

// Una sola pregunta por sesión: el botón sale en el inicio, en la cuenta y en Amigos, y antes preguntaba cada vez.
let hayGoogle: Promise<boolean> | null = null
function preguntarGoogle(): Promise<boolean> {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim(), key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
  if (!url || !key) return Promise.resolve(false)
  if (hayGoogle) return hayGoogle
  const ctl = new AbortController(), t = window.setTimeout(() => ctl.abort(), 8000)
  const p = fetch(`${url.replace(/\/$/, '')}/auth/v1/settings`, { headers: { apikey: key }, signal: ctl.signal })
    .then(r => r.ok ? r.json() : null).then(j => !!j && googleProviderEnabled(j))
    .catch(() => false).finally(() => window.clearTimeout(t))
  // Si falló (sin señal), la próxima vez se vuelve a preguntar.
  hayGoogle = p.then(si => { if (!si) hayGoogle = null; return si })
  return hayGoogle
}

export function useHayGoogle(): boolean {
  const [hay, setHay] = useState(false)
  useEffect(() => {
    let vivo = true
    void preguntarGoogle().then(si => { if (vivo && si) setHay(true) })
    return () => { vivo = false }
  }, [])
  return hay
}

export function BotonGoogle({ onError, onToca }: { onError?: (mensaje: string) => void; onToca?: () => void }) {
  const hay = useHayGoogle()
  const [busy, setBusy] = useState(false)
  const solo = useRef(false), irRef = useRef<() => Promise<void>>(async () => undefined)
  async function ir() {
    if (!supabase || busy) return
    setBusy(true)
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: new URL('./', document.baseURI).href } })
    if (error) { setBusy(false); onError?.('No pudimos abrir Google. Puedes entrar con tu correo y contraseña.') }
  }
  irRef.current = ir
  useEffect(() => { if (hay && !onToca && !solo.current && tocaIrSolo()) { solo.current = true; void irRef.current() } }, [hay, onToca])
  if (!hay || (!onToca && !supabase)) return null
  return <button type="button" className="d-google" disabled={busy} aria-busy={busy} onClick={() => onToca ? onToca() : void ir()}><LogoGoogle />{busy ? 'Abriendo Google' : 'Continuar con Google'}</button>
}
