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

  const R = document.documentElement, lim = v => Math.min(1, Math.max(0, v)), mez = (a, b, t) => a + (b - a) * t
  const suave = t => t * t * (3 - 2 * t), tramo = (v, a, b) => lim((v - a) / (b - a))
  R.classList.add('con-js')

  const estrellas = $('.estrellas')
  for (let i = 0; i < 44; i++) {
    const e = document.createElement('i'), t = 1 + Math.random() * 2
    e.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${t}px;height:${t}px;opacity:${.35 + Math.random() * .6};animation-delay:${-Math.random() * 4}s`
    if (i % 11 === 0) e.className = 'viva'
    estrellas.append(e)
  }

  // Hojas que saltan: solo cuando pasa algo bueno
  const hojas = (el, n = 9) => {
    if (calmado) return
    const c = el.getBoundingClientRect(), x = c.left + c.width / 2, y = c.top + c.height * .3
    for (let i = 0; i < n; i++) {
      const h = document.createElement('i'), a = Math.PI * (1.12 + Math.random() * .76), f = 80 + Math.random() * 130, g = Math.random() * 360, t = .6 + Math.random() * .7
      h.className = 'hoja-suelta'; document.body.append(h)
      const dx = x + Math.cos(a) * f, dy = y + Math.sin(a) * f
      h.animate([{ transform: `translate(${x}px,${y}px) rotate(${g}deg) scale(${t})`, easing: 'cubic-bezier(.15,.8,.3,1)' }, { offset: .3, opacity: 1, transform: `translate(${dx}px,${dy}px) rotate(${g + 90}deg) scale(${t})`, easing: 'ease-in' }, { opacity: 0, transform: `translate(${dx + Math.random() * 80 - 40}px,${dy + 190}px) rotate(${g + 330}deg) scale(${t})` }], 1900 + Math.random() * 500).onfinish = () => h.remove()
    }
  }
  let saludo = 0
  const saluda = b => { clearTimeout(saludo); b.classList.remove('saluda'); void b.offsetWidth; b.classList.add('saluda'); hojas(b); saludo = setTimeout(() => b.classList.remove('saluda'), 1150) }
  $('#brote').addEventListener('click', e => saluda(e.currentTarget))
  if ('IntersectionObserver' in window) { const v = new IntersectionObserver(l => l.forEach(x => x.target.classList.toggle('lejos-de-aqui', !x.isIntersecting))); $$('.brote, .suelo, footer, .caras').forEach(b => v.observe(b)) }

  // El cielo. Se mide al cambiar el tamaño y nunca dentro del bucle.
  const barra = $('.barra'), sol = $('.sol'), rayos = $('.sol i'), luna = $('.luna'), secciones = $$('main > section'), color = $('meta[name=theme-color]')
  const tel = $('.portada .tel'), texto = $('.portada .texto'), brote = $('#brote'), suelo = $('.suelo'), tarima = $('.tarima'), final = $('#brote-final')
  const COLOR = { noche: '#0a1128', alba: '#1d2459', manana: '#a9dcfa', dia: '#9bd8f8', ocaso: '#221a4d' }
  let W = 0, H = 0, tope = [], fin = 1, ruta = [], noche = [], y = scrollY, previo = 0, corre = 0, cielo = '', despierto = calmado || scrollY > 40, alba = despierto ? 1 : 0, t0 = 0
  const lugar = (el, raiz) => { let x = 0, yy = 0; for (let e = el; e && e !== raiz; e = e.offsetParent) { x += e.offsetLeft; yy += e.offsetTop } return [x, yy] }
  const mide = () => {
    W = innerWidth; H = innerHeight; fin = Math.max(1, R.scrollHeight - H); tope = secciones.map(s => s.offsetTop)
    const c = W < 861, [tx, ty] = lugar(tel, tarima), T = Object.fromEntries(secciones.map((s, i) => [s.id, tope[i]]))
    // [scroll, x, y, tamaño, rayos]
    ruta = [[0, tx + tel.offsetWidth / 2 + (c ? 34 : 0), ty + tel.offsetHeight * (c ? .34 : .46), c ? 330 : 470, 1],
      [H * .7, W * (c ? .95 : .57), H * (c ? .19 : .21), c ? 64 : 104, 0], [T.dentro - H * .5, W * (c ? .95 : .57), H * (c ? .19 : .21), c ? 64 : 104, 0], [T.dentro, W * (c ? .95 : .87), H * .2, c ? 64 : 104, 0],
      [T.amigos - H * .75, W * (c ? .95 : .8), H * .3, c ? 64 : 130, 0], [T.amigos - H * (c ? .3 : .1), W * (c ? .95 : .5), H * 1.02, c ? 64 : 230, 0], [T.amigos + H * .1, W * .5, H * 1.6, 230, 0],
      [Math.max(T.amigos + H * .2, fin - H * .55), W * .5, H * 1.6, c ? 280 : 400, 1], [fin, W * .5, lugar(final, null)[1] + final.offsetHeight * .52 - fin, c ? 260 : 286, 1]]
    noche = [[T.noche - H * .7, H * 1.1], [T.noche - H * .1, H * (c ? .13 : .2)], [T.extras - H * .6, H * (c ? .13 : .16)], [T.extras, H * -.1]]
  }
  const sitio = (k, v) => { let i = 0; while (i < k.length - 2 && v >= k[i + 1][0]) i++; const t = suave(tramo(v, k[i][0], k[i + 1][0])); return k[i].map((n, j) => mez(n, k[i + 1][j], t)) }
  const pinta = () => {
    const total = y / fin
    canas.forEach(({ e, en }) => { const c = suave(lim((total - en * .7) / .45)); e.style.transform = `translate3d(0,${((1 - c) * 102).toFixed(2)}%,0)` })
    const [, sx, sy, d, ray] = sitio(ruta, y)
    sol.style.transform = `translate3d(${sx.toFixed(1)}px,${mez(H * 1.35, sy, alba).toFixed(1)}px,0) scale(${(d / 470).toFixed(4)})`; rayos.style.opacity = (ray * alba).toFixed(3); rayos.style.display = ray * alba < .01 ? 'none' : ''
    luna.style.transform = `translate3d(${(W * (W < 861 ? .95 : .5)).toFixed(1)}px,${sitio(noche, y)[1].toFixed(1)}px,0)`
    if (calmado || y > H * 1.6) return
    const p = lim(y / (H * .5)), q = p * p * (1.6 - .6 * p)
    tel.style.translate = `0 ${(q * H).toFixed(1)}px`; brote.style.translate = `0 ${(p * H * .7).toFixed(1)}px`
    texto.style.translate = `0 ${(-p * H * .16).toFixed(1)}px`; texto.style.opacity = lim(1.15 - p * 1.7).toFixed(3); suelo.style.translate = `0 ${(tramo(p, .45, 1) * 150).toFixed(1)}px`
  }
  const viste = () => {
    let i = 0; while (i < tope.length - 1 && tope[i + 1] <= scrollY + H * .62) i++
    const c = i || despierto ? secciones[i].dataset.cielo : 'noche'
    if (c !== cielo) { cielo = c; R.dataset.cielo = c; color.content = COLOR[c] }
    barra.classList.toggle('paso', scrollY > 24)
  }
  const paso = t => {
    const dt = Math.min(.05, (t - previo) / 1000 || .016); previo = t; y += (scrollY - y) * (1 - Math.exp(-dt * 9))
    if (t0) { const k = lim((t - t0) / 1700); alba = 1 - (1 - k) ** 3; if (k === 1) t0 = 0 }
    const sigue = t0 || Math.abs(scrollY - y) > .3; if (!sigue) y = scrollY
    pinta(); corre = sigue ? requestAnimationFrame(paso) : 0
  }
  const anda = () => { if (!corre) { previo = performance.now(); corre = requestAnimationFrame(paso) } }
  const rueda = () => { if (scrollY > 40) amanece(); viste(); if (calmado) { y = scrollY; pinta() } else anda() }
  function amanece () { if (despierto) return; despierto = true; t0 = performance.now(); viste(); anda() }
  const remide = () => { mide(); viste(); pinta() }
  addEventListener('scroll', rueda, { passive: true }); addEventListener('resize', remide, { passive: true })
  mide(); viste(); pinta()
  if ('ResizeObserver' in window) new ResizeObserver(remide).observe($('main'))

  // El logo grande vuela a su lugar en la barra. Si algo falla, el CSS solo lo desvanece.
  const gigante = $('.gigante'), chica = $('.logo.chica'), reloj = document.timeline?.currentTime ?? 0
  if (calmado || scrollY > 40 || !gigante.animate) gigante.style.display = 'none'
  else {
    const css = gigante.getAnimations().find(a => a.animationName === 'se-va'), ini = css?.startTime ?? reloj
    setTimeout(amanece, Math.max(0, ini + 900 - reloj))
    const a = gigante.getBoundingClientRect(), b = chica.getBoundingClientRect()
    const vuela = gigante.animate([{ transform: 'none' }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${b.width / a.width})` }], { duration: 800, easing: 'cubic-bezier(.6,0,.15,1)', fill: 'both' })
    vuela.startTime = ini + 1150; css?.cancel(); gigante.style.animation = 'none'
    const quita = () => { gigante.style.display = 'none' }
    vuela.onfinish = quita
    // Quien ya quiere bajar no espera la entrada
    const salta = () => { if (scrollY < 41) return; removeEventListener('scroll', salta); quita(); $('.barra').getAnimations({ subtree: true }).concat($('.tarima').getAnimations({ subtree: true })).forEach(n => { if (n.effect.getTiming().iterations === 1) n.finish() }) }
    addEventListener('scroll', salta, { passive: true })
  }

  // Lo de abajo entra una vez, al verse, y en orden
  if (!calmado && 'IntersectionObserver' in window) {
    const entra = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { x.target.classList.add('ve'); entra.unobserve(x.target) } }), { rootMargin: '0px 0px -8% 0px' })
    // Primero se mide todo y luego se escribe: intercalado obligaba a recalcular la página por cada elemento
    const lista = secciones.slice(1).map(s => $$('h2, .baja, .marcas, .prueba, .fichas, .liga, .vara, .tabs, .visor > .tel, .junta, .objetos figure, .cual, .pasos, .extras li, .faq, .accion, .ancho > .chica', s).map((e, i) => [e, i, e.getBoundingClientRect().top < 0]))
    lista.flat().forEach(([e, i, pasada]) => {
      if (pasada) return
      e.style.setProperty('--r', `${Math.min(.32, (e.matches('.extras li') ? (i - 1) * .06 : i * .08)).toFixed(2)}s`); e.classList.add('sube'); entra.observe(e)
    })
  }

  // Doce apps que se vuelven una. Corre sola una vez, al verse; con movimiento reducido se queda en el final.
  const junta = $('#junta'), seccion = $('#una'), apps = $$('.casa li'), casa = $('.casa')
  let relojes = []
  // Pasa el umbral, o ya llena la pantalla: con el teléfono acostado nunca se ve la mitad completa
  const PASOS = Array.from({ length: 21 }, (_, i) => i / 20), seVe = (v, parte) => v.intersectionRatio >= parte || v.intersectionRect.height >= innerHeight * .6
  const apunta = () => {
    const cx = casa.clientWidth / 2, cy = casa.clientHeight * .43, ul = $('ul', casa)
    const va = apps.map(a => [cx - ul.offsetLeft - a.offsetLeft - a.offsetWidth / 2, cy - ul.offsetTop - a.offsetTop - a.offsetHeight / 2])
    apps.forEach((a, i) => { a.style.setProperty('--dx', `${va[i][0]}px`); a.style.setProperty('--dy', `${va[i][1]}px`) })
  }
  const separa = () => {
    relojes.forEach(clearTimeout); relojes = []
    seccion.classList.add('sin-paso'); junta.classList.remove('junto'); seccion.classList.remove('ya')
    void junta.offsetWidth; apunta()
    void junta.offsetWidth; seccion.classList.remove('sin-paso')
  }
  const une = () => { junta.classList.add('junto'); seccion.classList.add('ya') }
  if (!calmado && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js')
    separa(); addEventListener('resize', apunta, { passive: true })
    const ojo = new IntersectionObserver(l => { if (!seVe(l.at(-1), .55)) return; ojo.disconnect(); relojes.push(setTimeout(une, 700)) }, { threshold: PASOS })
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
  const pantallas = $$('.visor .pan')
  const tabs = $('.tabs'), ficha = document.createElement('i')
  ficha.className = 'ficha'; ficha.setAttribute('aria-hidden', 'true'); tabs.append(ficha)
  // La ficha blanca se desliza a donde va a quedar el botón, aunque el texto todavía se esté abriendo
  const desliza = b => {
    const s = $('small', b), libre = getComputedStyle(s).position === 'absolute', alto = b.offsetHeight - (libre ? 0 : s.offsetHeight)
    const arriba = libre ? b.offsetTop : $$('button', tabs).indexOf(b) * (alto + parseFloat(getComputedStyle(tabs).rowGap))
    ficha.style.width = `${b.offsetWidth}px`; ficha.style.height = `${alto + (libre ? 0 : s.firstElementChild.scrollHeight)}px`; ficha.style.transform = `translate(${b.offsetLeft}px,${arriba}px)`
  }
  // Uso real: el dedo toca, sube la hoja y cambia el dato. Una vez por pestaña, solo si se está viendo.
  let turnos = [], cuadro = 0, visto = false
  const cam = $('.cam'), P = (c, ...p) => $(c, cam).setAttribute('points', p.map(n => n.map(v => v.toFixed(1)).join()).join(' '))
  $('.puntos', cam).innerHTML = '<circle r="4"/>'.repeat(5)
  const pose = v => {
    const g = (22 - 15 * v) * Math.PI / 180, en = d => [28 + Math.cos(g) * d, 100 - Math.sin(g) * d], pie = en(0), rod = en(34), cad = en(66), hom = en(118), man = [138, 104]
    const dx = man[0] - hom[0], dy = man[1] - hom[1], d = Math.hypot(dx, dy), k = Math.sqrt(Math.max(0, 26 * 26 - d * d / 4)), codo = [hom[0] + dx / 2 - dy / d * k, hom[1] + dy / 2 + dx / d * k]
    P('.cuerpo', pie, rod, cad, hom); P('.brazo', hom, codo, man)
    const c = $('.cabeza', cam), h = en(137); c.setAttribute('cx', h[0]); c.setAttribute('cy', h[1] - 2)
    ;[rod, cad, hom, codo, man].forEach((p, i) => { const o = $('.puntos', cam).children[i]; o.setAttribute('cx', p[0]); o.setAttribute('cy', p[1]) })
  }
  pose(0)
  const usa = p => {
    turnos.forEach(clearTimeout); turnos = []; cancelAnimationFrame(cuadro)
    pantallas.forEach(o => { o.classList.remove('d1', 'd2', 'd3', 'd4') })
    if (calmado || !visto) return
    const n = $('[data-a]', p), de = n && +n.dataset.de, a = n && +n.dataset.a, dura = n ? +n.dataset.ms : 0, flexion = p.id === 'ver-entrenar'
    const pon = v => { n.textContent = flexion ? Math.floor(v) : `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}` }
    if (n) pon(de)
    const corre = t0 => { const f = t => { const k = lim((t - t0) / dura), v = mez(de, a, k); pon(v); if (flexion) pose((1 - Math.cos(v * 2 * Math.PI)) / 2); if (k < 1) cuadro = requestAnimationFrame(f) }; cuadro = requestAnimationFrame(f) }
    const luego = (ms, c) => turnos.push(setTimeout(() => { p.classList.add(c); if (c === 'd2' && n) turnos.push(setTimeout(() => corre(performance.now()), 600)) }, ms))
    luego(700, 'd1'); luego(1600, 'd2'); luego(flexion ? 2200 + dura : 3800, 'd3'); luego(flexion ? 2300 + dura : 4300, 'd4')
  }
  if ('IntersectionObserver' in window) new IntersectionObserver(l => { const ve = seVe(l.at(-1), .5); if (ve === visto) return; visto = ve; if (visto) usa($('.pan.on')) }, { threshold: PASOS }).observe($('.visor .tel'))
  elige($$('.tabs button'), 'aria-selected', b => {
    const va = pantallas.findIndex(p => p.id === b.getAttribute('aria-controls'))
    pantallas.forEach((p, i) => { p.classList.toggle('on', i === va); p.classList.toggle('fue', i < va) }); desliza(b); usa(pantallas[va])
  })
  const acomoda = () => desliza($('.tabs [aria-selected=true]'))
  acomoda(); addEventListener('resize', acomoda, { passive: true }); document.fonts?.ready.then(acomoda)

  // Liga de prueba: cada parte del día da 2 puntos
  const filas = $$('.liga li'), tu = $('.liga .tu'), frase = $('#liga-frase')
  let puesto = 2
  const ordena = () => {
    const o = [...filas].sort((a, b) => b.dataset.p - a.dataset.p), i = o.indexOf(tu), arriba = o[i - 1]
    o.forEach((f, k) => { f.style.setProperty('--l', k); $('.lugar', f).textContent = k + 1; $('strong', f).textContent = f.dataset.p })
    if (i < puesto) hojas(tu, i ? 7 : 16); puesto = i
    const d = arriba ? arriba.dataset.p - tu.dataset.p : 0
    frase.textContent = !arriba ? '¡Vas en primer lugar!' : `${d === 1 ? 'Te falta 1 punto' : `Te faltan ${d} puntos`} para alcanzar a ${$('b', arriba).textContent}.`
  }
  $$('.fichas button').forEach(b => b.addEventListener('click', () => {
    const si = b.getAttribute('aria-pressed') !== 'true'
    b.setAttribute('aria-pressed', si); tu.dataset.p = +tu.dataset.p + (si ? 2 : -2); ordena()
  }))

  // La vara: con menos energía, menos promesas (1, 2 o 3), igual que en la app
  const VARA = { 1: [5, 4, 'Traías poco y cumpliste lo tuyo. Eso cuenta completo.'], 2: [15, 8, 'Día normal, dos cosas prometidas y dos cumplidas.'], 3: [25, 12, 'Traías el cien y lo usaste.'] }
  const vara = $('.vara'), caras = $('.caras'), promesas = $$('.vara li'), nivel = b => {
    const n = +b.dataset.n, [leer, series, dice] = VARA[n]
    $('#v-leer').textContent = leer; $('#v-series').textContent = series; $('#v-dice').textContent = dice
    promesas.forEach((p, i) => p.classList.toggle('no', i >= n))
    if (vara.dataset.nivel && vara.dataset.nivel !== b.dataset.n) { caras.classList.remove('festeja'); void caras.offsetWidth; caras.classList.toggle('festeja', n > 1); if (n === 3) hojas(caras, 10) }
    vara.dataset.nivel = n
  }
  elige($$('.vara .grado button'), 'aria-checked', nivel); nivel($('.vara .grado button'))

  // Cómo ponerla en el inicio: abre en el teléfono que traes
  const cuales = $$('.cual button'), cual = b => $$('.pasos').forEach(p => { p.hidden = p.id !== `p-${b.dataset.k}` })
  elige(cuales, 'aria-checked', cual)
  if (/Android/.test(navigator.userAgent)) cuales[1].click(); else cual(cuales[0])

  // Las preguntas abren y cierran suave. Sin JS siguen siendo details normales.
  if (!calmado && document.body.animate) $$('.faq details').forEach(d => {
    const s = $('summary', d); let a = null, abre = false
    s.addEventListener('click', e => {
      e.preventDefault(); const de = d.offsetHeight; abre = a ? !abre : !d.open; a?.cancel(); d.classList.toggle('cierra', !abre); d.open = true
      const hasta = abre ? d.offsetHeight : s.offsetHeight + 2; d.style.overflow = 'hidden'
      a = d.animate({ height: [`${de}px`, `${hasta}px`] }, { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' })
      a.onfinish = () => { a = null; d.open = abre; d.classList.remove('cierra'); d.style.overflow = '' }
    })
  })
})()
