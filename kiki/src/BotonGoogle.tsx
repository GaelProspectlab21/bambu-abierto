import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import { googleProviderEnabled } from '../../src/lib/oauth'
import { LogoGoogle } from './LogoGoogle'

export function BotonGoogle({ onError }: { onError: (mensaje: string) => void }) {
  const [hay, setHay] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const url = import.meta.env.VITE_SUPABASE_URL?.trim(), key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
    if (!url || !key || !supabase) return
    const ctl = new AbortController(), t = window.setTimeout(() => ctl.abort(), 8000)
    fetch(`${url.replace(/\/$/, '')}/auth/v1/settings`, { headers: { apikey: key }, signal: ctl.signal })
      .then(r => r.ok ? r.json() : null).then(j => { if (j && googleProviderEnabled(j)) setHay(true) }).catch(() => undefined).finally(() => window.clearTimeout(t))
    return () => { ctl.abort(); window.clearTimeout(t) }
  }, [])
  if (!hay) return null
  async function ir() {
    if (!supabase || busy) return
    setBusy(true)
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: new URL('./', document.baseURI).href } })
    if (error) { setBusy(false); onError('No pudimos abrir Google. Puedes entrar con tu correo y contraseña.') }
  }
  return <button type="button" className="d-google" disabled={busy} aria-busy={busy} onClick={() => void ir()}><LogoGoogle />{busy ? 'Abriendo Google' : 'Continuar con Google'}</button>
}
