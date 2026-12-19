import { useCallback, useEffect, useMemo, useState } from 'react'
import { relacion, type Dir, type Perfil, type Relacion } from './lib/perfil'
import { aceptarAmistad, cancelarSolicitud, directorio, miCodigoAmigo, pedirAmistad, perfilDe, perfilesPublicos, solicitudes } from './lib/nube'

export type Social = { dir: Dir[]; perfiles: Perfil[]; entrantes: string[]; salientes: string[]; codigo: string | null; miRacha: number | null }

let cache: { uid: string; at: number; data: Social } | null = null
let pending: { uid: string; p: Promise<Social> } | null = null

export function cargarSocial(uid: string, force = false): Promise<Social> {
  if (!force && cache?.uid === uid && Date.now() - cache.at < 60000) return Promise.resolve(cache.data)
  if (pending?.uid === uid && !force) return pending.p
  const p = (async () => {
    const [dir, pub, sol, codigo, mio] = await Promise.all([directorio(), perfilesPublicos(), solicitudes(uid), miCodigoAmigo(), perfilDe(uid)])
    const byDir = new Map(dir.map(d => [d.uid, d]))
    const perfiles = pub.filter(x => byDir.has(x.uid)).map(x => ({ ...x, siguiendo: byDir.get(x.uid)?.siguiendo ?? [] }))
    const data = { dir, perfiles, entrantes: sol.entrantes.filter(id => byDir.has(id)), salientes: sol.salientes, codigo, miRacha: mio?.racha ?? null }
    cache = { uid, at: Date.now(), data }
    return data
  })().finally(() => { pending = null })
  pending = { uid, p }
  return p
}

export const amigosDe = (uid: string | undefined, s: Social | null): string[] => !uid || !s ? [] : [...new Set([...s.dir.filter(d => d.siguiendo.includes(uid)).map(d => d.uid), ...s.salientes])]

export function useSocial(uid: string | undefined, enabled: boolean) {
  const [social, setSocial] = useState<Social | null>(() => cache && cache.uid === uid ? cache.data : null)
  const [failed, setFailed] = useState(false)
  const load = useCallback((force = false) => {
    if (!uid) return
    setFailed(false)
    cargarSocial(uid, force).then(setSocial).catch(() => setFailed(true))
  }, [uid])
  useEffect(() => { if (enabled) load() }, [enabled, load])
  const [intento, setIntento] = useState(0)
  const faltaPerfil = enabled && !!social && !social.codigo && intento < 8
  useEffect(() => {
    if (!faltaPerfil) return
    const t = window.setTimeout(() => { setIntento(n => n + 1); load(true) }, 1500)
    return () => window.clearTimeout(t)
  }, [faltaPerfil, intento, load])
  const amigos = useMemo(() => amigosDe(uid, social), [uid, social])
  return { social, amigos, failed, reload: () => load(true) }
}

export function relDe(uid: string, amigos: string[], d: Dir, social: Social | null): Relacion {
  return relacion({ uid, siguiendo: amigos }, d, { visible: !!social?.perfiles.some(p => p.uid === d.uid), pendiente: !!social?.salientes.includes(d.uid) })
}

export async function alternar(uid: string, amigos: string[], d: Dir, social: Social | null): Promise<string> {
  if (amigos.includes(d.uid)) {
    await cancelarSolicitud(uid, d.uid)
    return social?.salientes.includes(d.uid) ? `Cancelaste la solicitud a ${d.apodo}.` : `Quitaste a ${d.apodo}.`
  }
  await pedirAmistad(uid, d.uid)
  return social?.entrantes.includes(d.uid) ? `¡Ya son amigos con ${d.apodo}!` : `Solicitud enviada a ${d.apodo}.`
}

export async function responder(uid: string, de: Dir, aceptar: boolean): Promise<string> {
  if (aceptar) await aceptarAmistad(de.uid)
  else await cancelarSolicitud(de.uid, uid)
  return aceptar ? `¡Ya son amigos con ${de.apodo}!` : `Rechazaste a ${de.apodo}.`
}
