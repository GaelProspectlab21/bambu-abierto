import { useMemo } from 'react'
import { dateKey, type AppData } from './lib/model'
import { gardenStats } from './lib/jardin'
import { levelOf, totalXp } from './lib/xp'
import { rankOf } from './lib/rangos'

/** 22-dic (fusión): el perfil arriba de Ajustes, a la Duolingo. Quién eres, desde cuándo y cuatro cifras de lo que
 *  llevas medido. Todo sale de cuentas que ya existen (jardín, XP y rango): nada nuevo que guardar. */
export function Perfil({ data, nota }: { data: AppData; nota?: string }) {
  const today = dateKey()
  const st = useMemo(() => gardenStats(data, today), [data, today])
  const xp = useMemo(() => totalXp(data, today), [data, today])
  const lv = levelOf(xp)
  const { rank, next } = rankOf(lv.level)
  const inicio = new Date(`${st.started}T12:00:00`)
  const desde = `${inicio.toLocaleDateString('es-MX', { month: 'long' })} ${inicio.getFullYear()}`
  const cifras: [string, number, string][] = [
    ['Racha', st.current, st.current === 1 ? 'día' : 'días'],
    ['Mejor racha', st.best, st.best === 1 ? 'día' : 'días'],
    ['XP total', xp, 'puntos'],
    ['Días al 100%', st.perfect, 'círculos llenos'],
  ]
  return <header className="perfil" aria-label="Tu perfil">
    <div className="perfil-top">
      <div className="perfil-avatar"><img src={rank.img} alt="" width="96" height="96" /></div>
      <div className="perfil-quien">
        <h1>{data.profile.name.trim() || 'Tu perfil'}</h1>
        <p>{rank.name} · nivel {lv.level}</p>
        <small>En Bambú desde {desde}</small>
      </div>
    </div>
    <div className="perfil-nivel">
      <span className="perfil-pista" role="progressbar" aria-label={`Nivel ${lv.level + 1}`} aria-valuemin={0} aria-valuemax={lv.need} aria-valuenow={lv.into}><i style={{ width: `${Math.max(lv.into > 0 ? 3 : 0, Math.round(lv.pct * 100))}%` }} /></span>
      <small>{next?.from === lv.level + 1 ? `${lv.need - lv.into} XP para ser ${next.name}` : `${lv.need - lv.into} XP para el nivel ${lv.level + 1}`}</small>
    </div>
    <dl className="perfil-cifras">{cifras.map(([label, valor, unidad]) => <div key={label}>
      <dt>{label}</dt><dd><b>{valor.toLocaleString('es-MX')}</b><small>{unidad}</small></dd>
    </div>)}</dl>
    {nota && <p className="perfil-nota">{nota}</p>}
  </header>
}
