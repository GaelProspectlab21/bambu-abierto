const V = '#37cb69', VC = '#9beab4', FP = '#0d2219', BO = '#1e4a34', ORO = '#e9b949', NA = '#ff9600', GR = '#7f9a8a', TE = '#4e6a5a', BL = '#f4fbf6', OSC = '#06140d'
const C = 206
const BASE = { mi: 8, ch: 10.5, tt: 14, nm: 28.5 }
const ANCLA = { i: 'start', c: 'middle', d: 'end' }

const t = (x, y, f, txt, color, al = 'c') => `<text class="${f}" x="${x}" y="${(y + BASE[f]).toFixed(1)}" fill="${color}" text-anchor="${ANCLA[al]}">${txt}</text>`
const hex = n => '#' + n.toString(16).padStart(6, '0')
const mezcla = (a, b, k) => {
  const ca = [a >> 16, (a >> 8) & 255, a & 255], cb = [b >> 16, (b >> 8) & 255, b & 255]
  return hex(ca.map((v, i) => Math.round(v + (cb[i] - v) * k)).reduce((s, v) => (s << 8) | v, 0))
}
const polar = (g, r) => { const a = g * Math.PI / 180; return [C + r * Math.cos(a), C - r * Math.sin(a)] }
const arco = (r, g0, g1, color, w) => {
  const [x0, y0] = polar(g0, r), [x1, y1] = polar(g1, r)
  return `<path d="M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${g0 - g1 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}" stroke="${color}" stroke-width="${w}" fill="none"/>`
}
const anillo = (r, p, a, b, fondo, w) => {
  let s = arco(r, 225, -45, hex(fondo), w)
  const n = 24, total = 270 * Math.min(1, p)
  for (let i = 0; i < n; i++) s += arco(r, 225 - total * i / n, 225 - total * (i + 1) / n - (i < n - 1 ? .6 : 0), mezcla(a, b, i / (n - 1)), w)
  const [xi, yi] = polar(225, r), [xf, yf] = polar(225 - total, r)
  return s + `<circle cx="${xi.toFixed(2)}" cy="${yi.toFixed(2)}" r="${w / 2}" fill="${hex(a)}"/><circle cx="${xf.toFixed(2)}" cy="${yf.toFixed(2)}" r="${w / 2}" fill="${hex(b)}"/>`
}
const tarjeta = (x, y, w, h, borde = BO, r = 18) => `<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" rx="${r}" fill="${FP}" stroke="${borde}" stroke-width="2"/>`
const boton = (y, txt, color) => `<g class="rj-bt" data-y="${y}"><rect x="${C - 90}" y="${y - 22}" width="180" height="44" rx="22" fill="${color}"/><text class="mi k" x="${C - 70}" y="${y + BASE.mi}" fill="${OSC}">START</text><circle cx="${C - 14}" cy="${y}" r="2" fill="${OSC}"/><text class="ch v" x="${C - 8}" y="${y + BASE.ch}" fill="${OSC}">${txt}</text></g>`
const check = (x, y, r, est) => {
  if (est === 2) { const k = r / 11; return `<circle cx="${x}" cy="${y}" r="${r}" fill="${V}"/><path d="M${x - 5 * k} ${y}L${x - k} ${y + 4 * k}L${x + 6 * k} ${y - 4 * k}" stroke="${OSC}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` }
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${est === 1 ? V : TE}" stroke-width="2"/>` + (est === 1 ? `<circle cx="${x}" cy="${y}" r="${r / 3}" fill="${V}"/>` : '')
}
const signo = (x, y, txt, color) => `<circle cx="${x}" cy="${y}" r="26" fill="${FP}" stroke="${BO}" stroke-width="2"/>` + (txt === '+' || txt === '-'
  ? `<path d="M${x - 9} ${y}H${x + 10}${txt === '+' ? `M${x} ${y - 9}V${y + 10}` : ''}" stroke="${color}" stroke-width="4"/>`
  : t(x, y, 'mi', txt, color))
const flama = (x, y, c) => `<path d="M${x} ${y - 11}L${x + 7} ${y - 2}L${x + 7} ${y + 5}L${x + 3} ${y + 10}L${x - 3} ${y + 10}L${x - 7} ${y + 5}L${x - 7} ${y - 1}L${x - 3} ${y + 2}Z" fill="${c}"/><path d="M${x} ${y + 1}L${x + 3} ${y + 5}L${x + 2} ${y + 9}L${x - 2} ${y + 9}L${x - 3} ${y + 5}Z" fill="#000"/>`
const halo = (x, y, rE, rI, dentro, n) => Array.from({ length: n }, (_, i) => `<circle cx="${x}" cy="${y}" r="${Math.round(rE - (rE - rI) * i / (n - 1))}" fill="${mezcla(0, dentro, i / (n - 1))}"/>`).join('')
const barraInicio = (x0, x1, y, p) => {
  const xe = Math.max(x0 + 14, x0 + Math.round((x1 - x0) * p))
  return `<rect x="${x0}" y="${y - 7}" width="${x1 - x0}" height="14" rx="7" fill="#10291d"/><rect x="${x0}" y="${y - 7}" width="${xe - x0}" height="14" rx="7" fill="#2fb55e"/><rect x="${x0 + 7}" y="${y - 5}" width="${xe - x0 - 14}" height="2" fill="#8cf5b0"/>`
}
const barra = (x0, x1, y, p, color) => {
  const xe = Math.max(x0 + 10, x0 + Math.round((x1 - x0) * Math.min(1, p)))
  return `<rect x="${x0}" y="${y - 5}" width="${x1 - x0}" height="10" rx="5" fill="#10291d"/><rect x="${x0}" y="${y - 5}" width="${xe - x0}" height="10" rx="5" fill="${color}"/>`
}
const CAPAS = {
  feliz: [['cola', 132, 192, 94, 112], ['izq', 141, 286, 72, 119], ['der', 420, 283, 61, 118], ['brote', 217, 26, 199, 127]],
  orgulloso: [['izq', 132, 294, 80, 115], ['der', 414, 278, 69, 122], ['brote', 201, 28, 191, 125]]
}
const brote = (aqui, cual, x, y, s) => `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 600 600">${CAPAS[cual].map(([k, a, b, w, h]) => `<image href="${aqui}../img/brote/${cual}-${k}.webp" x="${a}" y="${b}" width="${w}" height="${h}"/>`).join('')}<image href="${aqui}../img/brote/${cual}.webp" width="600" height="600"/></svg>`
const DIAS = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'], MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
const cara = (f, cuerpo) => `<svg class="rj rj-real" data-f="${f}" viewBox="0 0 412 412" aria-hidden="true"><rect width="412" height="412" fill="#000"/>${cuerpo}</svg>`

export function caras(aqui) {
  const hoy = new Date()
  const filasRutina = [['Lagartijas', 'ch', BL, '3 x 12', 1], ['Fondos en silla', 'mi', VC, '3 x 10', 1], ['Pike push ups', 'ch', VC, '3 x 8', 1], ['Plancha', 'ch', VC, '2 x 40s', 0], ['Estiramiento de pe.', 'mi', VC, 'LIBRE', 0]]
  const resumen = [['RUTINA', 'LISTA', V, null, 1, V], ['HÁBITOS', '1/4', V, null, .25, V], ['GASTOS', '$0', ORO, 'Nada hoy', -1, ORO], ['PUNTOS', '35', ORO, null, 35 / 60, ORO]]
  return [
    cara('inicio', anillo(185, 35 / 60, 0x1f8f4a, 0x8cf5b0, 0x10291d, 9) + halo(C - 54, 92, 50, 26, 0x0f2a1c, 7) + brote(aqui, 'feliz', C - 100, 46, 92)
      + flama(C + 2, 96, NA) + t(C + 16, 94, 'nm', '12', BL, 'i') + t(C + 4, 136, 'mi', 'DÍAS DE RACHA', GR, 'i')
      + tarjeta(C - 150, 146, 300, 90, BO, 20) + t(C - 128, 165, 'mi', 'RUTINA DE HOY', GR, 'i') + t(C + 128, 165, 'mi', '3 DE 13', BL, 'd')
      + t(C - 128, 194, 'tt', 'EMPUJE', BL, 'i') + barraInicio(C - 128, C + 128, 221, 3 / 13)
      + tarjeta(C - 118, 246, 112, 72, BO, 16) + t(C - 62, 271, 'tt', '1/4', BL) + t(C - 62, 303, 'mi', 'HÁBITOS', GR)
      + tarjeta(C + 6, 246, 112, 72, BO, 16) + t(C + 62, 271, 'tt', '$0', ORO) + t(C + 62, 303, 'mi', 'GASTOS HOY', GR)
      + t(C, 345, 'mi', 'NIVEL 7  ·  35/60 XP', ORO)),
    cara('rutina', anillo(186, 3 / 13, 0x1f8f4a, 0x8cf5b0, 0x10291d, 8) + t(C, 50, 'mi', 'RUTINA DE HOY', GR) + t(C, 84, 'tt', 'EMPUJE', V) + t(C, 117, 'mi', '5 EJERCICIOS  ·  3 DE 13 SERIES', GR)
      + filasRutina.map(([n, f, col, m, est], k) => { const y = 152 + k * 34; return check(C - 126, y, 11, est) + t(C - 106, y, f, n, col, 'i') + t(C + 140, y, 'mi', m, GR, 'd') }).join('')
      + boton(334, 'SEGUIR', V)),
    cara('ejercicio', anillo(186, 3 / 13, 0x1f8f4a, 0x8cf5b0, 0x10291d, 8)
      + `<text class="mi" x="${C}" y="${54 + BASE.mi}" text-anchor="middle"><tspan fill="${GR}">1 DE 5  ·  </tspan><tspan fill="${VC}">0:00</tspan></text>`
      + t(C, 92, 'tt', 'LAGARTIJAS', BL) + t(C, 128, 'mi', 'SERIE 2 DE 3', GR)
      + `<circle cx="${C - 18}" cy="152" r="5" fill="${V}"/><circle cx="${C}" cy="152" r="6" fill="${BL}"/><circle cx="${C + 18}" cy="152" r="5" fill="none" stroke="${TE}" stroke-width="2"/>`
      + t(C, 216, 'nm', '12', V) + t(C, 266, 'mi', 'REPETICIONES', GR) + signo(C - 140, 216, '-', V) + signo(C + 140, 216, '+', V) + boton(326, 'HECHO', V)),
    cara('descanso', anillo(186, .98, 0xc96a00, 0xffc266, 0x2a1a08, 8) + t(C, 52, 'ch', 'DESCANSO', NA) + t(C, 80, 'mi', 'TIEMPO 0:01', GR) + t(C, 140, 'nm', '0:45', NA)
      + signo(C - 140, 140, '-15', NA) + signo(C + 140, 140, '+15', NA)
      + tarjeta(C - 150, 192, 300, 82) + t(C - 128, 212, 'mi', 'SIGUE · SERIE 2 DE 3', GR, 'i') + t(C + 128, 212, 'mi', '10 REPS', GR, 'd') + t(C - 128, 245, 'ch', 'Fondos en silla', BL, 'i')
      + boton(330, 'SALTAR', NA)),
    cara('fin', brote(aqui, 'orgulloso', C - 60, 20, 120) + t(C, 160, 'tt', '¡RUTINA LISTA!', V)
      + tarjeta(C - 140, 188, 134, 76) + tarjeta(C + 6, 188, 134, 76) + t(C - 73, 218, 'tt', '0:30', BL) + t(C + 73, 218, 'tt', '10', BL)
      + t(C - 73, 248, 'mi', 'TIEMPO', GR) + t(C + 73, 248, 'mi', 'SERIES', GR) + t(C, 286, 'mi', 'Se guarda en Garmin y en Bambú', TE) + boton(330, 'GUARDAR', V)),
    cara('habitos', `<g class="rj-no">${t(C, 56, 'ch', 'HÁBITOS · 1/4', V)}</g><g class="rj-si">${t(C, 56, 'ch', 'HÁBITOS · 2/4', V)}</g>`
      + check(C - 104, C - 94, 9, 2) + t(C - 84, C - 94, 'ch', 'Inglés', GR, 'i')
      + tarjeta(C - 164, C - 46, 328, 92, V) + `<g class="rj-no">${check(C - 124, C, 16, 0)}${t(C - 94, C + 18, 'mi', 'Pendiente', GR, 'i')}</g><g class="rj-si">${check(C - 124, C, 16, 2)}${t(C - 94, C + 18, 'mi', '¡Hecho!', V, 'i')}</g>` + t(C - 94, C - 13, 'ch', 'Comer comida real', BL, 'i')
      + check(C - 104, C + 94, 9, 0) + t(C - 84, C + 94, 'ch', 'Estiramiento', GR, 'i')
      + [0, 1, 2, 3].map(i => `<circle cx="${C + 180}" cy="${C - 21 + i * 14}" r="${i === 1 ? 4 : 2}" fill="${i === 1 ? V : TE}"/>`).join('')
      + t(C, 340, 'mi', 'START MARCA', TE)),
    cara('gasto', t(C, 56, 'ch', 'NUEVO GASTO', V) + t(C, 96, 'mi', '¿CUÁNTO FUE?', GR) + t(C, 176, 'nm', '$120', ORO)
      + signo(C - 146, 176, '-', V) + signo(C + 146, 176, '+', V) + t(C, 246, 'mi', 'DE $10 EN $10', GR) + boton(326, 'SIGUIENTE', V)),
    cara('resumen', t(C, 46, 'ch', 'TU DÍA', V) + t(C, 72, 'mi', `${DIAS[hoy.getDay()]} ${hoy.getDate()} ${MESES[hoy.getMonth()]}`, GR)
      + resumen.map(([et, v, col, sub, p, cb], i) => {
        const x = i % 2 === 0 ? C - 150 : C + 5, y = i < 2 ? 92 : 188
        return tarjeta(x, y, 145, 90) + t(x + 14, y + 16, 'mi', et, GR, 'i') + t(x + 14, y + 43, 'tt', v, col, 'i')
          + (et === 'PUNTOS' ? t(x + 131, y + 46, 'mi', '/60 XP', GR, 'd') : '')
          + (p >= 0 ? barra(x + 14, x + 131, y + 72, p, cb) : t(x + 14, y + 72, 'mi', sub, GR, 'i'))
      }).join('')
      + flama(C - 74, 305, NA) + t(C - 58, 304, 'ch', '12 DÍAS DE RACHA', BL, 'i') + t(C, 340, 'mi', 'Todo enviado a Bambú', TE))
  ].join('')
}

export function acomodaBotones(raiz) {
  raiz.querySelectorAll('.rj-bt:not([data-ok])').forEach(g => {
    const k = g.querySelector('.k'), v = g.querySelector('.v'), y = +g.dataset.y
    const largo = x => Math.max(x.getComputedTextLength(), x.getBBox().width), wt = largo(k), wx = largo(v)
    if (!wt || !wx) return
    const w = wt + wx + 52, x = C - w / 2 + 20
    const r = g.querySelector('rect'); r.setAttribute('x', (C - w / 2).toFixed(1)); r.setAttribute('width', w.toFixed(1))
    k.setAttribute('x', x.toFixed(1)); g.querySelector('circle').setAttribute('cx', (x + wt + 7).toFixed(1)); v.setAttribute('x', (x + wt + 14).toFixed(1))
    g.querySelector('circle').setAttribute('cy', y); g.dataset.ok = '1'
  })
}

export const LETRAS = [['Barlow Reloj', '600', 'normal', 'barlow-600.woff2'], ['Barlow Reloj', '800', 'italic', 'barlow-800i.woff2'], ['Barlow Reloj', '900', 'italic', 'barlow-900i.woff2'], ['Nunito Reloj', '200 1000', 'normal', 'nunito.woff2']]
