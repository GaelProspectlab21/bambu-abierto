// Los tres resortes de Bambú, en el idioma de Apple (duración y rebote) traducidos a CSS linear().
// Apple (WWDC23, "Animate with springs"): rigidez = (2π / duración)², amortiguación = 4π (1 − rebote) / duración,
// masa 1. Aquí se simula el resorte, se mide cuándo se asienta y se muestrea en puntos para CSS.
// Uso: node scripts/resortes.mjs  (imprime el bloque que va en src/tokens.css, sección Movimiento)

const RESORTES = [
  // nombre, duración percibida (s), rebote (0 = sin rebote), para qué
  ['cana', 0.5, 0, 'navegar, abrir y cerrar: se asienta sin rebotar'],
  ['brote', 0.42, 0.22, 'responder a un toque y entrar en pantalla: crece con un rebote chico'],
  ['festejo', 0.62, 0.38, 'solo lo ganado: un logro, un nudo que se cierra, Brote que salta'],
]

function posicion(t, dur, rebote) {
  const w0 = (2 * Math.PI) / dur
  const z = 1 - rebote
  if (z >= 1) return 1 - Math.exp(-w0 * t) * (1 + w0 * t)
  const wd = w0 * Math.sqrt(1 - z * z)
  return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + ((z * w0) / wd) * Math.sin(wd * t))
}

function asiento(dur, rebote) {
  // Primer instante después del cual el resorte ya no se sale de ±0.2 % del destino.
  const paso = 0.002
  let ultimoFuera = 0
  for (let t = 0; t < dur * 4; t += paso) if (Math.abs(1 - posicion(t, dur, rebote)) > 0.002) ultimoFuera = t
  return ultimoFuera + paso
}

const lineas = []
for (const [nombre, dur, rebote, para] of RESORTES) {
  const total = asiento(dur, rebote)
  const n = 28
  const puntos = Array.from({ length: n + 1 }, (_, i) => {
    const v = i === n ? 1 : posicion((total * i) / n, dur, rebote)
    return +v.toFixed(3)
  })
  const ms = Math.round(total * 1000)
  lineas.push(`  /* ${nombre}: ${dur} s, rebote ${rebote}. ${para}. */`)
  lineas.push(`  --d-resorte-${nombre}: linear(${puntos.join(', ')});`)
  lineas.push(`  --d-resorte-${nombre}-t: ${ms}ms;`)
}
console.log(lineas.join('\n'))
