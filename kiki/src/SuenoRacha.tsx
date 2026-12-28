import type { AppData } from './lib/model'
import { comparteSueno, cumplio, DESDE_SUENO, nocheDe, ponCompartir, rachaSueno } from './lib/sueno'
import { shiftDay } from './lib/jardin'
import { cuenta } from './lib/nube'
import { haptic } from './lib/haptic'
import { DuoIcon } from './DuoIcons'
import type { Section } from './secciones'

type Commit = (update: (d: AppData) => AppData) => void

export function compartirSueno(data: AppData, commit: Commit, si: boolean, today: string): Promise<void> {
  commit(d => ponCompartir(d, si, today))
  const uid = cuenta.guardada()?.uid
  return uid ? import('./lib/tablaAmigos').then(m => m.publicarMiSemana(ponCompartir(data, si, today), uid)) : Promise.resolve()
}

export function RachaSuenoCard({ data, commit, today, go, onMessage }: { data: AppData; commit: Commit; today: string; go: (s: Section) => void; onMessage: (t: string) => void }) {
  const r = rachaSueno(data, today), comparte = comparteSueno(data), amigos = !!data.settings.tablas && !data.settings.sinAmigos
  const dias = Array.from({ length: 7 }, (_, i) => shiftDay(today, i - 6))
  return <div className="d-card d-sn-racha">
    <div className="d-sn-racha-n"><DuoIcon name="fuego" size={56} /><div><strong>{r.racha}</strong><span>{r.racha === 1 ? 'noche a tu hora' : 'noches seguidas a tu hora'}</span></div></div>
    <ol>{dias.map(d => { const n = d >= DESDE_SUENO ? nocheDe(data, d) : null, ok = cumplio(n); return <li key={d} className={n ? ok ? 'ok' : 'mal' : ''}><i aria-hidden="true">{n ? ok ? '✓' : '×' : ''}</i><small>{['D', 'L', 'M', 'M', 'J', 'V', 'S'][new Date(`${d}T12:00:00`).getDay()]}</small></li> })}</ol>
    <p className="d-sn-dato">Una noche cuenta si te dormiste y te despertaste a tu hora. También suma en tu racha de Bambú.{r.mejor > r.racha && <> Tu mejor racha: <b>{r.mejor}</b>.</>}</p>
    {amigos && <button type="button" role="switch" aria-checked={comparte} className={`d-toggle ${comparte ? 'on' : ''}`} onClick={() => { haptic(10); compartirSueno(data, commit, !comparte, today).then(() => onMessage(comparte ? 'Tus amigos ya no ven tu racha de sueño.' : 'Listo. Tus amigos ven tu racha de sueño.')).catch(() => onMessage('Quedó guardado aquí. Se avisa a tus amigos cuando vuelva la señal.')) }}><span><b>Competir con amigos</b><small>Solo ven tu racha y cuántas noches lograste. Nunca tus horas ni tus datos.</small></span><i aria-hidden="true" /></button>}
    {amigos && comparte && <button type="button" className="d-btn blue wide" onClick={() => go('Amigos')}>Ver la tabla</button>}
  </div>
}
