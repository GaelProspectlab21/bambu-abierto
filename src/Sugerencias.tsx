import { useCallback, useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import { fmtDay } from './ui'
import { haptic } from './lib/haptic'
import { dateKey } from './lib/model'
import { Plegable } from './Plegable'
import { erroresRecientes } from './lib/errores'

/**
 * 5-dic-2026 · Ideas y bugs. Lo mandan Gael, Ricardo o cualquiera con cuenta; Claudio los lee después con
 * C:\dev\bambu\privado\scripts\leer_sugerencias.py. Cada quien ve solo lo suyo (RLS) y la respuesta, si la hay.
 * Sin cuenta no hay a dónde mandarlo: lo dice claro en vez de fingir que se envió.
 */
type Tipo = 'bug' | 'idea'
type Mia = { id: string; tipo: Tipo; texto: string; estado: 'nueva' | 'leida' | 'hecha' | 'descartada'; respuesta: string | null; created_at: string }
const ESTADO: Record<Mia['estado'], string> = { nueva: 'Enviada', leida: 'Leída', hecha: '¡Ya quedó!', descartada: 'No va por ahora' }
const VERSION = (() => { try { return new URL(import.meta.url).pathname.split('/').pop()?.slice(0, 40) ?? '' } catch { return '' } })()

export function Sugerencias({ onMessage, seccion = 'Ajustes' }: { onMessage: (t: string) => void; seccion?: string }) {
  const [tipo, setTipo] = useState<Tipo>('idea')
  const [texto, setTexto] = useState('')
  const [mias, setMias] = useState<Mia[]>([])
  const [busy, setBusy] = useState(false)
  const cargar = useCallback(async () => {
    if (!supabase) return
    const { data } = await supabase.from('bambu_sugerencias').select('id, tipo, texto, estado, respuesta, created_at').order('created_at', { ascending: false }).limit(5)
    setMias((data ?? []) as Mia[])
  }, [])
  useEffect(() => { void cargar() }, [cargar])

  async function mandar() {
    const t = texto.trim().replace(/\s+/g, ' ')
    if (!supabase || t.length < 3 || busy) return
    setBusy(true)
    // Un bug llega con el último error de este teléfono (si fue en las últimas 48 h): Claudio ve qué tronó sin preguntar.
    const ultimo = tipo === 'bug' ? erroresRecientes().find(e => Date.now() - e.at < 48 * 3600000) : undefined
    const conError = ultimo ? `${t} [último error: ${ultimo.donde}: ${ultimo.texto}]` : t
    const { error } = await supabase.from('bambu_sugerencias').insert({ tipo, texto: conError.slice(0, 1000), seccion: seccion.slice(0, 40), version: VERSION || null })
    setBusy(false)
    if (error) { onMessage(error.code === '23514' && /20/.test(error.message) ? 'Ya mandaste 20 hoy. Gracias, mañana sigues.' : 'No se pudo mandar. Revisa tu conexión.'); return }
    haptic([10, 30, 10]); setTexto('')
    onMessage(tipo === 'bug' ? 'Gracias. Lo revisamos y te decimos aquí.' : 'Gracias. Tu idea ya llegó.')
    void cargar()
  }

  return <Plegable titulo="Ideas y bugs" resumen="Dinos qué falla o qué le falta a Bambú">
    {!supabase ? <p className="d-hint left">Para mandar ideas necesitas una cuenta. Sin cuenta todo vive solo en este teléfono.</p> : <>
      <div className="d-seg" role="tablist" aria-label="Qué quieres mandar">
        {(['idea', 'bug'] as Tipo[]).map(k => <button key={k} type="button" role="tab" aria-selected={tipo === k} className={tipo === k ? 'on' : ''} onClick={() => setTipo(k)}>{k === 'idea' ? 'Una idea' : 'Algo falla'}</button>)}
      </div>
      <textarea className="d-input sug-texto" rows={4} maxLength={1000} value={texto} onChange={e => setTexto(e.target.value)}
        placeholder={tipo === 'bug' ? 'Qué hiciste, qué esperabas y qué pasó. Por ejemplo: toqué Guardar en Comida y no se guardó.' : 'Qué te gustaría que hiciera Bambú.'} aria-label={tipo === 'bug' ? 'Describe el bug' : 'Describe tu idea'} />
      <button type="button" className="d-btn white wide" disabled={busy || texto.trim().length < 3} onClick={() => void mandar()}>{busy ? 'Mandando' : 'Mandar'}</button>
      <p className="d-hint left">Lo lee el equipo de Bambú. Nadie más ve lo que mandas.{tipo === 'bug' ? ' Con el bug va el último error de este teléfono, sin datos tuyos.' : ''}</p>
      {mias.length > 0 && <ul className="d-tasks sug-mias" aria-label="Lo que has mandado">{mias.map(m => <li key={m.id} className={m.estado === 'hecha' ? 'sug-hecha' : ''}>
        <span className="d-task-text"><b>{m.texto}</b><small>{m.tipo === 'bug' ? 'Bug' : 'Idea'} · {fmtDay(dateKey(new Date(m.created_at)))} · {ESTADO[m.estado]}{m.respuesta ? `. ${m.respuesta}` : ''}</small></span>
      </li>)}</ul>}
    </>}
  </Plegable>
}
