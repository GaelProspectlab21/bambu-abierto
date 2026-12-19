// bambu-remind: manda los recordatorios push de Bambú.
//
// Dos maneras de llamarla:
//  - pg_cron cada 5 min con la cabecera x-bambu-cron (secreto en Vault y en los secretos de la función).
//  - La app, con la sesión del usuario y {"test": true}, para el botón "Probar aviso".
//
// La decisión de qué mandar sale de core.js, que es src/lib/reminders.ts empaquetado
// (pnpm build:remind). No edites core.js a mano.
import webpush from 'npm:web-push@3.6.7'
import { createClient } from 'npm:@supabase/supabase-js@2.112.3'
// @ts-types="../_shared/core.d.ts"
import { applyRecords, AVISO_RETO_VENTANA_MS, avisosKiki, avisosReto, cleanSettings, dueKinds, dueNotes, EMPTY_DATA, filaAvisos, PASE_VENTANA_MS, retoDesdeFila, testNote, VENTANA_KIKI_MS } from '../_shared/core.js'

type Note = { kind: string; key: string; title: string; body: string; url: string }
type RecordRow = { collection: string; id: string; payload: Record<string, unknown>; deleted: boolean; clientUpdatedAt: number }

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const CRON_SECRET = Deno.env.get('BAMBU_CRON_SECRET')!
webpush.setVapidDetails('https://bambu-personal-gael.vercel.app', Deno.env.get('BAMBU_VAPID_PUBLIC')!, Deno.env.get('BAMBU_VAPID_PRIVATE')!)
const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })

type Sub = { endpoint: string; user_id: string; p256dh: string; auth: string; tz: string }

/** La hora de pared del usuario como si fuera UTC: así los getters locales (UTC aquí) dan su hora. */
function wallClock(tz: string, now = Date.now()): number {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(now)).map(p => [p.type, p.value]))
  return Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second)
}

async function rowsOf(userId: string, collection?: string): Promise<RecordRow[]> {
  const out: RecordRow[] = []
  for (let from = 0; ; from += 1000) {
    let q = db.from('bambu_records').select('collection,id,payload,deleted,client_updated_at').eq('user_id', userId).eq('deleted', false)
    if (collection) q = q.eq('collection', collection)
    const { data, error } = await q.order('seq').range(from, from + 999)
    if (error) throw new Error(`records: ${error.message}`)
    for (const r of data ?? []) out.push({ collection: r.collection, id: r.id, payload: r.payload ?? {}, deleted: r.deleted, clientUpdatedAt: Number(r.client_updated_at) })
    if (!data || data.length < 1000) return out
  }
}

async function send(subs: Sub[], note: Note): Promise<{ endpoint: string; status: number | string }[]> {
  const payload = JSON.stringify({ title: note.title, body: note.body, url: note.url, tag: note.kind })
  return Promise.all(subs.map(async sub => {
    try {
      const res = await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload, { TTL: 3600, urgency: 'high' })
      await db.from('bambu_push_subs').update({ last_ok_at: new Date().toISOString(), failures: 0 }).eq('endpoint', sub.endpoint)
      return { endpoint: new URL(sub.endpoint).host, status: res.statusCode }
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode
      // 404/410: el teléfono ya no existe o quitó el permiso. Se borra el buzón.
      if (status === 404 || status === 410) await db.from('bambu_push_subs').delete().eq('endpoint', sub.endpoint)
      console.error('push falló', new URL(sub.endpoint).host, status, (error as Error).message)
      return { endpoint: new URL(sub.endpoint).host, status: status ?? 'error' }
    }
  }))
}

/** Retos que se movieron en la ventana de avisos (te retaron o alguien marcó) y el apodo de cada quien. */
async function retosRecientes() {
  const desde = new Date(Date.now() - AVISO_RETO_VENTANA_MS).toISOString()
  const { data, error } = await db.from('bambu_retos').select('*').gte('movido', desde).limit(1000)
  if (error) throw new Error(`retos: ${error.message}`)
  const retos = (data ?? []).map(f => retoDesdeFila(f))
  const nombres = new Map<string, string>()
  const ids = [...new Set(retos.flatMap(r => r.participantes))]
  if (ids.length) {
    const { data: perfiles, error: e2 } = await db.from('bambu_perfiles').select('user_id,apodo').in('user_id', ids)
    if (e2) throw new Error(`perfiles: ${e2.message}`)
    for (const p of perfiles ?? []) if (p.apodo) nombres.set(p.user_id, String(p.apodo))
  }
  return { retos, nombre: (id: string) => nombres.get(id) ?? 'Un amigo' }
}

type FilaKiki = ReturnType<typeof filaAvisos>
/** Quién tiene prendidos los avisos de la versión de Ricardo. Si la tabla falla, los demás avisos siguen igual. */
async function filasKiki(ids: string[]): Promise<Map<string, FilaKiki>> {
  if (!ids.length) return new Map()
  const { data, error } = await db.from('bambu_avisos').select('*').in('user_id', ids)
  if (error) { console.error('avisos', error.message); return new Map() }
  return new Map((data ?? []).map(f => [String(f.user_id), filaAvisos(f)]))
}
/** Lo que pasa alrededor de esas cuentas: sus retos, quién les pidió amistad y cómo van sus amigos en la liga. */
async function alrededorKiki(ids: string[]): Promise<(uid: string) => Parameters<typeof avisosKiki>[1]> {
  const nada = () => ({ retos: [], solicitudes: [], amigos: [], nombre: () => 'Un amigo' })
  if (!ids.length) return nada
  try {
    const desde = new Date(Date.now() - VENTANA_KIKI_MS).toISOString(), lista = `(${ids.join(',')})`
    const [r, a] = await Promise.all([
      db.from('bambu_retos').select('*').overlaps('participantes', ids).gte('movido', desde).limit(1000),
      db.from('bambu_amistades').select('de,para,estado,created_at').or(`de.in.${lista},para.in.${lista}`).limit(1000),
    ])
    if (r.error || a.error) throw new Error((r.error ?? a.error)!.message)
    const retos = (r.data ?? []).map(f => retoDesdeFila(f)), amistades = a.data ?? []
    const gente = [...new Set([...retos.flatMap(x => x.participantes), ...amistades.flatMap(x => [String(x.de), String(x.para)])])]
    const perfiles = new Map<string, { apodo: string; uid: string; xp: number; semanaDe: string }>()
    if (gente.length) {
      const p = await db.from('bambu_perfiles').select('user_id,apodo,xp_semana,estadisticas').in('user_id', gente)
      if (p.error) throw new Error(p.error.message)
      for (const x of p.data ?? []) perfiles.set(String(x.user_id), { uid: String(x.user_id), apodo: String(x.apodo ?? ''), xp: Number(x.xp_semana) || 0, semanaDe: String((x.estadisticas as { semanaDe?: unknown } | null)?.semanaDe ?? '') })
    }
    return uid => ({
      retos: retos.filter(x => x.participantes.includes(uid)),
      solicitudes: amistades.filter(x => x.estado === 'pendiente' && x.para === uid).map(x => ({ de: String(x.de), creado: Date.parse(String(x.created_at)) || 0 })),
      yo: perfiles.get(uid),
      amigos: amistades.filter(x => x.estado === 'aceptada' && (x.de === uid || x.para === uid)).map(x => perfiles.get(String(x.de === uid ? x.para : x.de))).filter(x => x !== undefined),
      nombre: id => perfiles.get(id)?.apodo || 'Un amigo',
    })
  } catch (error) { console.error('alrededor', (error as Error).message); return nada }
}

async function runCron() {
  const { data: subs, error } = await db.from('bambu_push_subs').select('endpoint,user_id,p256dh,auth,tz')
  if (error) throw new Error(`subs: ${error.message}`)
  const byUser = new Map<string, Sub[]>()
  for (const s of (subs ?? []) as Sub[]) byUser.set(s.user_id, [...(byUser.get(s.user_id) ?? []), s])
  const report: unknown[] = []
  const recientes = byUser.size ? await retosRecientes() : { retos: [], nombre: () => '' }
  const kikis = await filasKiki([...byUser.keys()]), alrededor = await alrededorKiki([...kikis.keys()])
  for (const [userId, list] of byUser) {
    const now = wallClock(list[0].tz)
    // Paso barato primero: solo los ajustes. Si a esta hora no toca nada, no se carga el historial.
    const meta = await rowsOf(userId, 'meta')
    const settings = cleanSettings(meta.find(r => r.id === 'settings')?.payload.value)
    // Quien tiene prendidos los avisos de la versión de Ricardo recibe esos y no los recordatorios de aquí.
    const suyos = kikis.get(userId), deKiki = suyos ? avisosKiki(suyos, alrededor(userId), now, Date.now()) : null
    if (suyos && deKiki) {
      settings.reminders = { ...settings.reminders, on: false }
      if (JSON.stringify(deKiki.liga) !== JSON.stringify(suyos.liga)) {
        const { error: ligaError } = await db.from('bambu_avisos').update({ liga: deKiki.liga }).eq('user_id', userId)
        if (ligaError) console.error('liga', ligaError.message)
      }
    }
    // El despertador insiste aunque los demás avisos estén apagados: una hora desde tu hora de despertar.
    const d = new Date(now), [wh, wm] = settings.reminders.wake.split(':').map(Number)
    const desde = d.getHours() * 60 + d.getMinutes() - (wh * 60 + wm)
    const despierta = settings.despertador?.on === true && desde >= 0 && desde < 60
    // El aviso de fin de pase tampoco depende de los recordatorios: basta con que tu pase acabe de cerrarse.
    const real = Date.now(), hasta = settings.candado?.hasta ?? 0
    const paseRecien = hasta > 0 && real >= hasta && real < hasta + PASE_VENTANA_MS
    // Retos: te retaron o alguien te superó. Con los avisos apagados no se manda.
    const deRetos = deKiki ? deKiki.notas : settings.reminders.on ? avisosReto(recientes.retos, userId, recientes.nombre, real) : []
    const toca = despierta || paseRecien || dueKinds(settings.reminders, settings.sleepTarget, now).length > 0
    if (!toca && !deRetos.length) continue
    const deSiempre = toca ? dueNotes(applyRecords({ ...EMPTY_DATA }, await rowsOf(userId)), now, real) : []
    const notes = [...deRetos, ...deSiempre.filter(n => !deKiki || n.kind === 'pase' || n.kind === 'alarm')]
    for (const note of notes) {
      // Se apunta ANTES de enviar: si dos corridas se cruzan, solo una gana la fila.
      const { data: claimed, error: logError } = await db.from('bambu_push_log').insert({ user_id: userId, key: note.key }).select('key')
      if (logError?.code === '23505') continue
      if (logError) throw new Error(`log: ${logError.message}`)
      if (!claimed?.length) continue
      const results = await send(list, note)
      report.push({ key: note.key, results })
      // Si NINGÚN teléfono lo recibió por un fallo pasajero (red, 5xx, 429), se suelta la reserva
      // y la siguiente corrida lo vuelve a intentar mientras siga tocando. Antes la reserva se
      // quedaba y el aviso se perdía. 404/410 no cuentan: ese buzón ya se borró.
      const delivered = results.some(r => r.status === 200 || r.status === 201)
      const transient = results.some(r => typeof r.status !== 'number' || r.status === 429 || r.status >= 500)
      if (!delivered && transient) {
        const { error: releaseError } = await db.from('bambu_push_log').delete().eq('user_id', userId).eq('key', note.key)
        if (releaseError) console.error('no se pudo soltar la reserva', note.key, releaseError.message)
      }
    }
  }
  return { users: byUser.size, sent: report }
}

async function runTest(jwt: string) {
  const { data: user, error } = await db.auth.getUser(jwt)
  if (error || !user.user) return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 })
  const { data: subs } = await db.from('bambu_push_subs').select('endpoint,user_id,p256dh,auth,tz').eq('user_id', user.user.id)
  if (!subs?.length) return Response.json({ sent: 0, results: [] })
  const results = await send(subs as Sub[], testNote())
  return Response.json({ sent: results.filter(r => r.status === 201 || r.status === 200).length, results })
}

const ORIGINS = ['https://bambu-personal-gael.vercel.app', 'https://mibambu.vercel.app', 'http://localhost:4173', 'http://localhost:5173']
function cors(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? ''
  return { 'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0], 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin' }
}

Deno.serve(async req => {
  const CORS = cors(req)
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (new Date().getTimezoneOffset() !== 0) return new Response('runtime fuera de UTC', { status: 500 })
  try {
    if (CRON_SECRET && req.headers.get('x-bambu-cron') === CRON_SECRET) return Response.json(await runCron())
    const jwt = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
    if (!jwt) return new Response('unauthorized', { status: 401, headers: CORS })
    const res = await runTest(jwt)
    Object.entries(CORS).forEach(([k, v]) => res.headers.set(k, v))
    return res
  } catch (error) {
    console.error(error)
    return new Response(JSON.stringify({ error: (error as Error).message }), { status: 500, headers: { ...CORS, 'Content-Type': 'application/json' } })
  }
})
