import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { dateKey, type AppData } from './lib/model'
import { broteSays, type Mood } from './lib/brote'
import type { BroteLine } from './lib/xp'
import { haptic } from './lib/haptic'
import { playSound } from './lib/sounds'
import { BroteArt } from './BroteArt'

/** Lo que dice Brote cuando terminas un paso. Sale de un registro tuyo, nunca al azar. */
const FESTEJOS = ['¡Eso! Uno menos.', '¡Así se hace!', 'Otro nudo a la caña.', 'Va creciendo tu bambú.']

/**
 * 6-dic-2026 · Brote con protagonismo en Hoy. Antes era una imagen quieta junto a "Te toca".
 * Ahora: lo tocas y brinca y te da otro consejo; cuando terminas un paso, festeja un momento.
 * El estado vive en HoyLista (este hook) porque Brote se cambia de paso cuando avanzas.
 */
export function useBroteHoy(data: AppData, line: BroteLine, hechos: number, pausa = false) {
  const dia = dateKey()
  // Los consejos cambian por día, no a cada render (broteSays rota los tips con la fecha).
  const tips = useMemo(() => broteSays(data).lines.slice(1), [dia]) // eslint-disable-line react-hooks/exhaustive-deps
  const lineas = [line.text, ...tips.filter(t => t !== line.text)]
  const [i, setI] = useState(0)
  const [salta, setSalta] = useState(0)
  const [festejo, setFestejo] = useState<string | null>(null)
  const [pendiente, setPendiente] = useState(false)
  // Casi todo se termina dentro de una hoja o en otra sección (Entrenar). Brote se acuerda de cuántos pasos
  // llevabas hoy y festeja cuando vuelves a verlo, no detrás de la hoja donde nadie lo ve.
  const llave = `bambu.brote.hechos.${dia}`
  useEffect(() => {
    let antes = -1
    try { antes = Number(sessionStorage.getItem(llave) ?? -1); sessionStorage.setItem(llave, String(hechos)) } catch { /* sin almacenamiento: sin festejo */ }
    if (antes >= 0 && hechos > antes) setPendiente(true)
  }, [hechos, llave])
  useEffect(() => {
    if (!pendiente || pausa) return
    setPendiente(false); setFestejo(FESTEJOS[hechos % FESTEJOS.length]); setSalta(s => s + 1); setI(0)
  }, [pendiente, pausa]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!festejo) return
    const t = window.setTimeout(() => setFestejo(null), 3200)
    return () => window.clearTimeout(t)
  }, [festejo])
  const tocar = () => { haptic(10); playSound('pop'); setFestejo(null); setSalta(s => s + 1); setI(n => n + 1) }
  const k = i % lineas.length
  const mood: Mood = festejo ? 'orgulloso' : k === 0 ? line.mood : 'feliz'
  return { texto: festejo ?? lineas[k], mood, salta, tocar, pista: !festejo && k === 0 && lineas.length > 1 }
}
export type BroteHoyEstado = ReturnType<typeof useBroteHoy>

/** Brote junto al paso que te toca: es un botón. */
export function BroteToca({ b, energia }: { b: BroteHoyEstado; energia: number }) {
  return <button type="button" className="d-mascot right brote-toca" onClick={b.tocar} aria-label="Tocar a Brote para otro consejo">
    <BroteArt key={b.salta} mood={b.mood} size={96} energia={energia} salta={b.salta > 0} />
  </button>
}

/** El globo de Brote: su frase, la pista para tocarlo y, si hay, su consejo de hábito. */
export function BroteGlobo({ b, extra }: { b: BroteHoyEstado; extra?: ReactNode }) {
  return <div className="d-step2 dice">
    <div className="d-dice-say" aria-live="polite">
      <p key={b.texto}>{b.texto}</p>
      {b.pista && <small>Tócame y te digo otra cosa.</small>}
      {extra}
    </div>
  </div>
}
