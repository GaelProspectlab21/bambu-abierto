import { useEffect, useMemo } from 'react'
import type { AppData } from './lib/model'
import { LIBRERO, diaLectura, esMadrugada, hitoAlcanzado, rachaDe, type RachaLectura } from './lib/rachaLectura'
import { BroteArt } from './BroteArt'
import { Cabecera, celebrate, type Dato } from './ui'
import { motivoLectura } from './lib/motivoLectura'
import { plural } from './lib/text'
import { frasesDe } from './lib/companion'

const fmt = (day: string) => new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short' }).format(new Date(`${day}T12:00:00`)).replace('.', '')

/** La portada de Lectura (el banner modelo de la app): la racha grande, una frase, Brote lector y abajo las tres
 *  cifras que antes iban en otra tarjeta (semana, récord, mes). Usa el molde Cabecera, tono brasa. */
export function LecturaHero({ r, data, today }: { r: RachaLectura; data: AppData; today: string }) {
  const abierto = r.capitulos.at(-1)
  const m = motivoLectura(data, today, r)
  const titulo = r.actual ? plural(r.actual, 'día leyendo', 'días leyendo') : r.capitulos.length ? `Capítulo ${r.capitulos.length + 1}` : 'Tu primer capítulo'
  // Leíste hoy: la frase de identidad (eres alguien que lee). No has leído: lo que ganas si lees hoy.
  const frase = r.hoyHecho ? (r.hito && r.faltan <= 3 ? `Hoy ya cuenta. ${plural(r.faltan, 'día', 'días')} para llegar a ${r.hito}.` : m.frase)
    : r.actual ? (esMadrugada() ? `Todavía es tu noche: lee antes de las 4 am y llegas a ${r.actual + 1}.` : `Lee hoy y llegas a ${r.actual + 1}.`)
      : r.recienCerrado ? `El capítulo ${r.recienCerrado.numero} quedó en tu librero con ${plural(r.recienCerrado.dias, 'día', 'días')}. Hoy empieza otro.`
        : 'Cinco minutos hoy y arranca.'
  const datos: Dato[] = [
    { label: 'Esta semana', valor: m.semana.minutos, unidad: `de ${m.semana.meta} min`, pct: m.semana.pct },
    m.enRecord || !m.record ? { label: 'Tu récord', valor: Math.max(r.mejor, r.actual), unidad: m.enRecord ? 'días, vas en él' : 'días' } : { label: 'Para tu récord', valor: m.record.faltan, unidad: m.record.faltan === 1 ? 'día más' : 'días más' },
    { label: 'Este mes', valor: m.mes.leidos, unidad: 'de 30 días', pct: Math.round(m.mes.leidos / 30 * 100) },
  ]
  return <Cabecera tono="brasa" className="lect-hero" label="Tu racha de lectura" eyebrow={`Lectura${abierto?.abierto ? ` · capítulo ${abierto.numero}` : ''}`} title={titulo} text={frase} datos={datos}
    aside={<BroteArt mood={r.hoyHecho ? 'orgulloso' : r.actual ? 'animo' : 'feliz'} look="lector" size={104} />} frases={frasesDe('Lectura', data)} />
}

/**
 * La salida creativa de la racha limpia: cada racha es un capítulo y aquí se ven como lomos de libro, más altos
 * entre más días duraron. Lo que leíste no se borra cuando un día se te va: se cierra el capítulo y empieza otro.
 */
export function Librero({ r }: { r: RachaLectura }) {
  const lomos = r.capitulos.slice(-LIBRERO)
  const alto = Math.max(7, ...lomos.map(c => c.dias))
  const pct = r.hito ? Math.round((r.actual - hitoAlcanzado(r.actual)) / (r.hito - hitoAlcanzado(r.actual)) * 100) : 100
  return <section className="d-card librero" aria-label="Tu librero de capítulos">
    <div className="lib-head"><div><span className="eyebrow">TU LIBRERO</span><h2>{r.capitulos.length ? plural(r.capitulos.length, 'capítulo', 'capítulos') : 'Todavía vacío'}</h2></div>{r.mejor > 0 && <small>Mejor: {plural(r.mejor, 'día', 'días')}</small>}</div>
    {lomos.length ? <ol className="lib-lomos">{lomos.map(c => <li key={c.numero} className={c.abierto ? 'abierto' : ''} style={{ ['--h' as string]: `${Math.round(30 + c.dias / alto * 70)}%` }}
      aria-label={`Capítulo ${c.numero}: ${plural(c.dias, 'día', 'días')}, ${c.desde === c.hasta ? fmt(c.desde) : `del ${fmt(c.desde)} al ${fmt(c.hasta)}`}${c.abierto ? ', en curso' : ''}`}>
      <b>{c.dias}</b><small>{c.numero}</small></li>)}</ol>
      : <p className="d-hint left">Cada racha es un capítulo. Lee hoy y aquí aparece el primero.</p>}
    {r.capitulos.length > 0 && <p className="d-hint left">Cada racha es un capítulo. Si un día no lees, se cierra y se queda aquí; el siguiente empieza cuando vuelves.</p>}
    {r.hito && r.actual > 0 && <div className="rl-hito"><span>Siguiente meta: <b>{r.hito} días</b></span><div className="rl-barra" role="progressbar" aria-label="Avance a la siguiente meta" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: `${pct}%` }} /></div></div>}
  </section>
}

export const useRacha = (data: AppData) => { const today = diaLectura(); return useMemo(() => rachaDe(data, today), [data, today]) }

/** Festeja hitos UNA vez (lo ganado se celebra; abrir la app no). Lo monta App. */
export function HitosLectura({ data }: { data: AppData }) {
  const r = useRacha(data)
  useEffect(() => {
    try {
      const h = hitoAlcanzado(r.actual), visto = localStorage.getItem('bambu.hito.lectura')
      if (visto === null) localStorage.setItem('bambu.hito.lectura', String(h))
      else if (h > Number(visto)) {
        localStorage.setItem('bambu.hito.lectura', String(h))
        celebrate({ kind: 'streak', count: h, title: `¡${h} días leyendo!`, text: h >= 30 ? 'Esto ya es parte de quien eres.' : 'Lo que repites echa raíces.' })
      }
    } catch { /* sin almacenamiento no hay festejo, la racha sigue igual */ }
  }, [r.actual])
  return null
}
