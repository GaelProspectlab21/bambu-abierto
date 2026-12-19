import { googleClientId, loadGis, makeNonce } from '../../../src/lib/googleGis'
import { cuenta } from './nube'

export const hayGoogle = () => googleClientId() !== ''

type Token = { aud?: unknown; email?: unknown; email_verified?: unknown; nonce?: unknown; exp?: unknown }
function leer(token: string): Token | null {
  try {
    const p = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(p.padEnd(Math.ceil(p.length / 4) * 4, '=')), c => c.charCodeAt(0)))) as Token
  } catch { return null }
}
export function esLaMisma(token: string, o: { cliente: string; correo: string; nonce: string; ahora?: number }): boolean {
  const t = leer(token)
  if (!t || !o.cliente || !o.correo) return false
  return t.aud === o.cliente && t.nonce === o.nonce && (t.email_verified === true || t.email_verified === 'true')
    && typeof t.email === 'string' && t.email.toLowerCase() === o.correo.toLowerCase()
    && typeof t.exp === 'number' && t.exp * 1000 > (o.ahora ?? Date.now())
}

export async function ponerBoton(el: HTMLElement, alResponder: (bien: boolean) => void): Promise<void> {
  if (!googleClientId()) throw new Error('sin google')
  const [id, nonce] = await Promise.all([loadGis(), makeNonce()])
  id.initialize({ client_id: googleClientId(), nonce: nonce.hashed, ux_mode: 'popup', context: 'use',
    callback: (r: { credential?: string }) => alResponder(!!r.credential && esLaMisma(r.credential, { cliente: googleClientId(), correo: cuenta.guardada()?.email ?? '', nonce: nonce.hashed })) })
  el.replaceChildren()
  id.renderButton(el, { type: 'standard', theme: 'filled_black', size: 'large', text: 'continue_with', shape: 'pill', locale: 'es-419', width: Math.min(360, el.clientWidth || 300) })
}
