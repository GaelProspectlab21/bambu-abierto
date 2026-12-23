(() => {
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)]
  const calmado = matchMedia('(prefers-reduced-motion: reduce)').matches

  // Cañas. Un solo bucle que persigue al scroll y se apaga al alcanzarlo: por eso no brinca.
  const chico = innerWidth < 861, bosque = $('.bosque')
  const CANAS = chico ? [[-1.4, 14, 62, 0], [98, 14, 74, .12]] : [[1.6, 18, 72, 0], [-.4, 13, 90, .4], [97.2, 18, 84, .08], [99.4, 13, 62, .45]]
  const canas = CANAS.map(([x, g, alto, en], i) => {
    const e = document.createElement('span')
    e.className = x > 50 ? 'der' : ''
    e.style.cssText = `left:${x}%;width:${g}px;height:${alto}%;--nudo:${64 + i * 7}px`
    e.innerHTML = chico ? '' : '<i style="top:16%"></i><i style="top:52%"></i>'
    bosque.append(e); return { e, en }
  })
  let va = 0, meta = 0, corre = 0
  const suave = t => t * t * (3 - 2 * t)
  const pinta = () => canas.forEach(({ e, en }) => { const c = suave(Math.min(1, Math.max(0, (va - en * .7) / .45))); e.style.transform = `translate3d(0,${((1 - c) * 102).toFixed(2)}%,0)` })
  const paso = () => { va += (meta - va) * .07; if (Math.abs(meta - va) < .0006) { va = meta; corre = 0 } pinta(); if (corre) corre = requestAnimationFrame(paso) }
  const barra = $('.barra')
  const rueda = () => {
    meta = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)
    barra.classList.toggle('paso', scrollY > innerHeight * .7)
    if (calmado) { va = meta; return pinta() }
    if (!corre) corre = requestAnimationFrame(paso)
  }
  addEventListener('scroll', rueda, { passive: true }); addEventListener('resize', rueda, { passive: true }); rueda()

  // Doce apps que se vuelven una. Corre sola una vez, al verse; con movimiento reducido se queda en el final.
  const junta = $('#junta'), seccion = $('#una'), cuantas = $('#cuantas'), palabra = $('#palabra'), apps = $$('.casa li'), casa = $('.casa')
  let relojes = []
  const cuenta = n => { cuantas.textContent = n; palabra.textContent = n === 1 ? 'app' : 'apps' }
  const separa = () => {
    relojes.forEach(clearTimeout); relojes = []
    seccion.classList.add('sin-paso'); junta.classList.remove('junto'); seccion.classList.remove('ya'); cuenta(12)
    void junta.offsetWidth
    const cx = casa.clientWidth / 2, cy = casa.clientHeight * .43, ul = $('ul', casa)
    apps.forEach(a => { a.style.setProperty('--dx', `${cx - ul.offsetLeft - a.offsetLeft - a.offsetWidth / 2}px`); a.style.setProperty('--dy', `${cy - ul.offsetTop - a.offsetTop - a.offsetHeight / 2}px`) })
    void junta.offsetWidth; seccion.classList.remove('sin-paso')
  }
  const une = () => { junta.classList.add('junto'); seccion.classList.add('ya') }
  cuenta(12)
  if (!calmado && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js')
    separa()
    const ojo = new IntersectionObserver(([v]) => { if (!v.isIntersecting) return; ojo.disconnect(); relojes.push(setTimeout(une, 700)) }, { threshold: .55 })
    ojo.observe(casa)
    $('#otra').addEventListener('click', () => { separa(); relojes.push(setTimeout(une, 700)) })
  }

  // Un grupo donde se elige uno, con flechas del teclado
  const elige = (botones, marca, alElegir) => {
    const pon = (b, foco) => { botones.forEach(o => { const si = o === b; o.setAttribute(marca, si); o.tabIndex = si ? 0 : -1 }); if (foco) b.focus(); alElegir(b) }
    botones.forEach((b, i) => {
      b.addEventListener('click', () => pon(b))
      b.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pon(botones[(i + d + botones.length) % botones.length], true) } })
    })
  }
  const pantallas = $$('.visor .tel img')
  elige($$('.tabs button'), 'aria-selected', b => pantallas.forEach(p => p.classList.toggle('on', p.id === b.getAttribute('aria-controls'))))

  // Liga de prueba: cada parte del día da 2 puntos
  const filas = $$('.liga li'), tu = $('.liga .tu'), frase = $('#liga-frase')
  const ordena = () => {
    const o = [...filas].sort((a, b) => b.dataset.p - a.dataset.p), i = o.indexOf(tu), arriba = o[i - 1]
    o.forEach((f, k) => { f.style.setProperty('--l', k); $('.lugar', f).textContent = k + 1; $('strong', f).textContent = f.dataset.p })
    const d = arriba ? arriba.dataset.p - tu.dataset.p : 0
    frase.textContent = !arriba ? '¡Vas en primer lugar!' : `${d === 1 ? 'Te falta 1 punto' : `Te faltan ${d} puntos`} para alcanzar a ${$('b', arriba).textContent}.`
  }
  $$('.fichas button').forEach(b => b.addEventListener('click', () => {
    const si = b.getAttribute('aria-pressed') !== 'true'
    b.setAttribute('aria-pressed', si); tu.dataset.p = +tu.dataset.p + (si ? 2 : -2); ordena()
  }))

  // La vara: con menos energía, menos promesas (1, 2 o 3), igual que en la app
  const VARA = { 1: [5, 4, 'Traías poco y cumpliste lo tuyo. Eso cuenta completo.'], 2: [15, 8, 'Día normal, dos cosas prometidas y dos cumplidas.'], 3: [25, 12, 'Traías el cien y lo usaste.'] }
  const promesas = $$('.vara li'), nivel = b => {
    const n = +b.dataset.n, [leer, series, dice] = VARA[n]
    $('#v-leer').textContent = leer; $('#v-series').textContent = series; $('#v-dice').textContent = dice
    promesas.forEach((p, i) => p.classList.toggle('no', i >= n))
  }
  elige($$('.grado button'), 'aria-checked', nivel); nivel($('.grado button'))
})()
