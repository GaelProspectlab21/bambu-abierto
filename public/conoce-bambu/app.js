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
  if ('IntersectionObserver' in window) { const v = new IntersectionObserver(l => l.forEach(x => x.target.classList.toggle('lejos-de-aqui', !x.isIntersecting))); $$('.brote, .tarima, footer, .mini').forEach(b => v.observe(b)) }

  // El cielo. Se mide al cambiar el tamaño y nunca dentro del bucle.
  const barra = $('.barra'), sol = $('.sol'), rayos = $('.sol i'), luna = $('.luna'), secciones = $$('main > section'), color = $('meta[name=theme-color]')
  const brote = $('#brote'), tarima = $('.tarima'), final = $('#brote-final'), nombre = $('.nombre'), una = $('#una')
  const COLOR = { noche: '#0a1128', alba: '#1d2459', manana: '#a9dcfa', dia: '#9bd8f8', ocaso: '#221a4d' }
  let W = 0, H = 0, tope = [], fin = 1, ruta = [], noche = [], y = scrollY, previo = 0, corre = 0, cielo = '', despierto = calmado || scrollY > 40, alba = despierto ? 1 : 0, t0 = 0, va = 0, espera = 0, juntan = false, sembrado = ''
  const lugar = (el, raiz) => { let x = 0, yy = 0; for (let e = el; e && e !== raiz; e = e.offsetParent) { x += e.offsetLeft; yy += e.offsetTop } return [x, yy] }
  // El pasto se siembra al tamaño de la pantalla, con el nombre como medida
  const siembra = () => {
    const w = Math.round(W * 1.04), k = Math.max(.44, lim(nombre.offsetWidth / 1000)), clave = `${w}/${k}`
    if (clave === sembrado) return
    sembrado = clave; tarima.style.setProperty('--kp', k)
    $$('.portada .pasto').forEach((s, n) => {
      const h = 80 * k, base = x => h - (n ? 13 : 20) * k - Math.sin(x / w * 7 + n * 2.1) * 6 * k
      let d = `M-4 ${h + 2}L-4 ${base(0).toFixed(1)}`
      for (let x = 0; x < w;) {
        const a = (3 + Math.random() * 4) * k + 1, alto = (Math.random() < .16 ? 26 + Math.random() * 22 : 8 + Math.random() * 15) * k, ladea = (Math.random() - .42) * 16 * k, b = base(x)
        d += `L${x.toFixed(1)} ${b.toFixed(1)}Q${(x + a * .2 + ladea * .2).toFixed(1)} ${(b - alto * .6).toFixed(1)} ${(x + a / 2 + ladea).toFixed(1)} ${(b - alto).toFixed(1)}Q${(x + a * .9 + ladea * .3).toFixed(1)} ${(b - alto * .5).toFixed(1)} ${(x + a).toFixed(1)} ${base(x + a).toFixed(1)}`; x += a
      }
      s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('preserveAspectRatio', 'none'); s.innerHTML = `<path d="${d}L${w + 4} ${h + 2}Z"/>`
    })
  }
  const mide = () => {
    W = innerWidth; H = innerHeight; fin = Math.max(1, R.scrollHeight - H); tope = secciones.map(s => s.offsetTop)
    const c = W < 861, [bx, by] = lugar(brote, tarima), e = brote.offsetWidth / 630, T = Object.fromEntries(secciones.map((s, i) => [s.id, tope[i]]))
    // [scroll, x, y, tamaño, rayos]
    ruta = [[0, bx + 428.5 * e, by + 330.5 * e, 387 * e, 1],
      [H * .8, W * (c ? .95 : .56), H * (c ? .13 : .21), c ? 64 : 104, 0], [T.dentro - H * .5, W * (c ? .95 : .56), H * (c ? .13 : .21), c ? 64 : 104, 0], [T.dentro, W * (c ? .95 : .955), H * .2, c ? 64 : 84, 0],
      [T.amigos - H * .75, W * (c ? .95 : .955), H * .3, c ? 64 : 110, 0], [T.amigos - H * (c ? .3 : .1), W * (c ? .95 : .5), H * 1.02, c ? 64 : 230, 0], [T.amigos + H * .1, W * .5, H * 1.6, 230, 0],
      [Math.max(T.amigos + H * .2, fin - H * .55), W * .5, H * 1.6, c ? 280 : 400, 1], [fin, W * .5, lugar(final, null)[1] + final.offsetHeight * .52 - fin, c ? 260 : 286, 1]]
    noche = [[T.extras - H * .7, H * 1.1], [T.extras - H * .15, H * (c ? .1 : .14)], [T.mas + H * .15, H * (c ? .1 : .14)], [T.mas + H * .7, H * -.1]]
    siembra()
  }
  const sitio = (k, v) => { let i = 0; while (i < k.length - 2 && v >= k[i + 1][0]) i++; const t = suave(tramo(v, k[i][0], k[i + 1][0])); return k[i].map((n, j) => mez(n, k[i + 1][j], t)) }
  const pinta = () => {
    const total = y / fin
    canas.forEach(({ e, en }) => { const c = suave(lim((total - en * .7) / .45)); e.style.transform = `translate3d(0,${((1 - c) * 102).toFixed(2)}%,0)` })
    const [, sx, sy, d, ray] = sitio(ruta, y)
    sol.style.transform = `translate3d(${sx.toFixed(1)}px,${mez(H * 1.35, Math.max(sy, y < H ? mez(sy, H * 1.1, tramo(y, H * .12, H * .5)) * (1 - tramo(y, H * .5, H * .8)) + sy * tramo(y, H * .5, H * .8) : sy), alba).toFixed(1)}px,0) scale(${(d / 470).toFixed(4)})`; rayos.style.opacity = (ray * alba).toFixed(3); rayos.style.display = ray * alba < .01 ? 'none' : ''
    luna.style.transform = `translate3d(${(W * (W < 861 ? .95 : .82)).toFixed(1)}px,${sitio(noche, y)[1].toFixed(1)}px,0)`
    if (calmado) return
    if (y < H * 1.7) { const p = lim(y / (H * .56)); tarima.style.setProperty('--p', (p * p * (1.5 - .5 * p)).toFixed(4)) }
    juntando(va)
  }
  const viste = () => {
    let i = 0; while (i < tope.length - 1 && tope[i + 1] <= scrollY + H * .62) i++
    const c = i || despierto ? secciones[i].dataset.cielo : 'noche'
    if (c !== cielo) { cielo = c; R.dataset.cielo = c; color.content = COLOR[c] }
    barra.classList.toggle('paso', scrollY > H * .5); R.classList.toggle('pasada', scrollY > H * .5); R.classList.toggle('despierto', despierto)
  }
  const paso = t => {
    const dt = Math.min(.05, (t - previo) / 1000 || .016); previo = t; y += (scrollY - y) * (1 - Math.exp(-dt * 9))
    if (juntan && va < 1) { if (espera > 0) espera -= dt; else va = Math.min(1, va + dt / 3.8) }
    if (t0) { const k = lim((t - t0) / 1700); alba = 1 - (1 - k) ** 3; if (k === 1) t0 = 0 }
    const sigue = t0 || Math.abs(scrollY - y) > .3 || (juntan && va < 1); if (!sigue) y = scrollY
    pinta(); corre = sigue ? requestAnimationFrame(paso) : 0
  }
  const anda = () => { if (!corre) { previo = performance.now(); corre = requestAnimationFrame(paso) } }
  let reinicia = () => undefined
  const rueda = () => { if (scrollY > 40) amanece(); viste(); if (scrollY < H * .5) reinicia(); if (calmado) { y = scrollY; pinta() } else anda() }
  function amanece () { if (despierto) return; despierto = true; t0 = performance.now(); viste(); anda() }
  const remide = () => { mide(); viste(); pinta() }
  let ido = 0, meta = -1, ultimaRueda = 0, fuerza = 0, junto = 0
  if (!calmado) addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return
    const ahora = performance.now(), va1 = Math.sign(e.deltaY), d = Math.abs(e.deltaY) * (e.deltaMode ? 40 : 1), pausa = ahora - ultimaRueda > 160
    const libre = ahora - ido > 1100 || ahora - ido > 420 && Math.abs(scrollY - meta) < 2
    let i = 0; tope.forEach((a, k) => { if (a <= scrollY + H * .5) i = k })
    const s = secciones[i], sobra = i && s.offsetHeight > H + 4 && (va1 > 0 ? scrollY + H < tope[i] + s.offsetHeight - 2 : scrollY > tope[i] + 2)
    if (sobra && libre) { ultimaRueda = ahora; return }
    e.preventDefault()
    const empuja = pausa || d > fuerza * 1.35 + 4 || d >= 40 && d === fuerza && ahora - ido > 1300
    if (pausa) junto = 0
    ultimaRueda = ahora; fuerza = d
    if (!libre || !empuja && !junto) return
    junto += d; if (junto < 24) return
    const n = Math.min(tope.length - 1, Math.max(0, i + va1)); junto = 0
    if (n === i && Math.abs(scrollY - tope[i]) < 2) return
    ido = ahora; meta = Math.min(tope[n], fin); scrollTo({ top: meta, behavior: 'smooth' })
  }, { passive: false })
  addEventListener('scroll', rueda, { passive: true }); addEventListener('resize', remide, { passive: true })

  // Doce apps que se vuelven una: cada una vuela al centro, queda Bambú y se abre
  const junta = $('#junta'), apps = $$('.casa li'), casa = $('.casa'), unoSolo = $('.uno', casa), abre = $('.abre', casa), marcas = $$('.marcas li')
  let destino = [], pintado = -1, brincado = false
  const apunta = () => {
    const cx = casa.clientWidth / 2, cy = casa.clientHeight * .43, ul = $('ul', casa)
    destino = apps.map(a => [cx - ul.offsetLeft - a.offsetLeft - a.offsetWidth / 2, cy - ul.offsetTop - a.offsetTop - a.offsetHeight / 2]); pintado = -1
  }
  function juntando (q) {
    if (q === pintado || !destino.length) return
    pintado = q; let dentro = 0
    apps.forEach((a, i) => {
      const t = suave(tramo(q, .1 + i * .034, .28 + i * .034)); dentro += t > .97
      a.style.transform = t ? `translate(${(destino[i][0] * t).toFixed(1)}px,${(destino[i][1] * t).toFixed(1)}px) scale(${(1 - .74 * t).toFixed(3)})` : ''; a.style.opacity = t > .97 ? 0 : 1
      marcas[i].classList.toggle('on', t > .9)
    })
    const crece = tramo(q, .27, .67), v = suave(tramo(q, .74, .92)), brinca = q > .7
    unoSolo.style.opacity = dentro ? 1 : 0; unoSolo.style.transform = `scale(${(.42 + .58 * crece + .035 * Math.sin(crece * 38) * (crece < 1)).toFixed(3)})`
    abre.style.opacity = lim(v * 4); abre.style.transform = `scale(${mez(.3, 1, v).toFixed(3)})`; abre.style.borderRadius = `${mez(70, 30, v).toFixed(0)}px`
    if (brinca !== brincado) { brincado = brinca; const b = $('.brote', junta); b.classList.toggle('salta-ya', brinca); if (brinca && !calmado) hojas(b, 12) }
  }
  if (!calmado) { R.classList.add('js'); junta.classList.remove('junto') }
  const acomodaTodo = () => { if (!calmado) apunta(); remide() }
  acomodaTodo()
  // La animación corre sola al llegar y vuelve a empezar cuando la sección sale de la pantalla
  if (!calmado) new IntersectionObserver(l => {
    const x = l.at(-1), ve = x.intersectionRatio >= .6 || x.intersectionRect.height >= innerHeight * .6
    if (ve && !juntan) { juntan = true; espera = .8; anda() }
    if (!x.isIntersecting && juntan) { juntan = false; va = 0; juntando(0) }
  }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) }).observe(junta)
  if ('ResizeObserver' in window) new ResizeObserver(acomodaTodo).observe($('main'))
  if (!calmado) setTimeout(amanece, 1500)

  // Lo de abajo entra una vez, al verse, y en orden
  if (!calmado && 'IntersectionObserver' in window) {
    const entra = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { x.target.classList.add('ve'); entra.unobserve(x.target) } }), { rootMargin: '0px 0px -8% 0px' })
    // Primero se mide todo y luego se escribe: intercalado obligaba a recalcular la página por cada elemento
    const lista = secciones.slice(1).map(s => $$('h2, .baja, .marcas, .fichas, .liga, .tabs, .junta, .objeto > *, .cual, .pasos, .extras li, .faq, .accion', s).map((e, i) => [e, i, e.getBoundingClientRect().top < 0]))
    lista.flat().forEach(([e, i, pasada]) => {
      if (pasada) return
      e.style.setProperty('--r', `${Math.min(.32, (e.matches('.objeto > *') ? .05 : i * .08)).toFixed(2)}s`); e.classList.add('sube'); entra.observe(e)
    })
  }

  // Un grupo donde se elige uno, con flechas del teclado
  const elige = (botones, marca, alElegir) => {
    const pon = (b, foco) => { botones.forEach(o => { const si = o === b; o.setAttribute(marca, si); o.tabIndex = si ? 0 : -1 }); if (foco) b.focus(); alElegir(b) }
    botones.forEach((b, i) => {
      b.addEventListener('click', () => pon(b))
      b.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pon(botones[(i + d + botones.length) % botones.length], true) } })
    })
  }
  // Cada parte se enseña sola y pasa a la siguiente; tocar una la abre
  const tabs = $('.tabs'), botones = $$('button', tabs), ficha = document.createElement('i')
  ficha.className = 'ficha'; ficha.setAttribute('aria-hidden', 'true'); tabs.append(ficha)
  // La ficha blanca se desliza a donde va a quedar el botón, aunque el texto todavía se esté abriendo
  const desliza = b => {
    const s = $('small', b), libre = getComputedStyle(s).display === 'none', alto = b.offsetHeight - (libre ? 0 : s.offsetHeight)
    const arriba = libre ? b.offsetTop : botones.indexOf(b) * (alto + parseFloat(getComputedStyle(tabs).rowGap))
    ficha.style.width = `${b.offsetWidth}px`; ficha.style.height = `${alto + (libre ? 0 : s.firstElementChild.scrollHeight)}px`; ficha.style.transform = `translate(${b.offsetLeft}px,${arriba}px)`
  }
  const abierta = () => $('.tabs [aria-selected=true]'), viva = $('#escena'), muneca = $('#garmin .escena-viva')
  const letrero = (caja, { dice, paso: i, pasos }) => {
    const p = $('.dice', caja), puntos = $('.puntos', caja)
    if (p.textContent !== dice) { p.textContent = dice; p.classList.remove('cambia'); void p.offsetWidth; p.classList.add('cambia') }
    if (puntos.children.length !== pasos) puntos.innerHTML = '<i></i>'.repeat(pasos)
    ;[...puntos.children].forEach((o, k) => { o.className = k === i ? 'on' : k < i ? 'ya' : '' })
  }
  let motores = null, ultimo = 0
  const pon = b => { botones.forEach(o => { const si = o === b; o.setAttribute('aria-selected', si); o.tabIndex = si ? 0 : -1 }); viva.setAttribute('aria-labelledby', b.id); desliza(b); ultimo = 0; motores?.[0].elige(b.dataset.e) }
  elige(botones, 'aria-selected', pon)
  const acomoda = () => desliza(abierta())
  acomoda(); addEventListener('resize', acomoda, { passive: true }); document.fonts?.ready.then(acomoda)
  const PASOS = Array.from({ length: 21 }, (_, i) => i / 20)
  const monta = () => import('/kiki/escenas/escenas.js').then(m => {
    const uno = m.montar($('.motor', viva), d => {
      const otra = d.paso === 0 && ultimo === d.pasos && !calmado
      if (otra) return pon(botones[(botones.indexOf(abierta()) + 1) % botones.length])
      ultimo = d.paso + 1; letrero(viva, d)
    }), dos = m.montar($('.motor', muneca))
    motores = [uno, dos]; uno.para(true); dos.para(true); uno.elige(abierta().dataset.e); dos.elige('reloj')
    let usado = false
    reinicia = () => { if (!usado) return; usado = false; pon(botones[0]); dos.elige('pausa'); dos.elige('reloj') }
    ;[[viva, uno], [muneca, dos]].forEach(([caja, motor]) => new IntersectionObserver(l => {
      const x = l.at(-1), ve = x.intersectionRatio >= .35 || x.intersectionRect.height >= innerHeight * .5
      motor.para(!ve); if (ve) usado = true
    }, { threshold: PASOS }).observe(caja))
  }).catch(() => [viva, muneca].forEach(c => c.classList.add('sin-escena')))
  if ('IntersectionObserver' in window) {
    const cerca = new IntersectionObserver(l => { if (l.some(x => x.isIntersecting)) { cerca.disconnect(); monta() } }, { rootMargin: '900px 0px' })
    cerca.observe(viva); cerca.observe(muneca)
  } else monta()

  // La liga se juega sola: suben, bajan y el lunes vuelven a empezar
  const liga = $('.liga'), filas = $$('.liga li'), tu = $('.liga .tu'), frase = $('#liga-frase'), hechas = $$('.fichas li')
  const INICIO = Object.fromEntries(filas.map(f => [f.dataset.u, +f.dataset.p]))
  const JUGADAS = [['tu', 0], ['tono', 'Leyó'], ['tu', 1], ['majo', 'Entrenó'], ['tu', 2], ['vale', 'Entrenó'], ['tu', 3]]
  let pts = { ...INICIO }, jugada = 0, turno = 0, jugando = false
  const cuenta = (el, a) => { const de = +el.textContent, t1 = performance.now(), f = t => { const k = lim((t - t1) / 500); el.textContent = Math.round(mez(de, a, k)); if (k < 1) requestAnimationFrame(f) }; if (calmado || de === a) el.textContent = a; else requestAnimationFrame(f) }
  const orden = () => [...filas].sort((a, b) => pts[b.dataset.u] - pts[a.dataset.u] || filas.indexOf(a) - filas.indexOf(b))
  const ordena = () => {
    const o = orden(), i = o.indexOf(tu), arriba = o[i - 1]
    o.forEach((f, k) => {
      const antes = +f.style.getPropertyValue('--l')
      f.classList.toggle('sube-lugar', k < antes); f.classList.toggle('baja-lugar', k > antes)
      f.style.setProperty('--l', k); $('.lugar', f).textContent = k + 1; cuenta($('strong', f), pts[f.dataset.u])
    })
    const d = arriba ? pts[arriba.dataset.u] - pts.tu : 0
    frase.textContent = !arriba ? '¡Vas en primer lugar!' : `${d === 1 ? 'Te falta 1 punto' : `Te faltan ${d} puntos`} para alcanzar a ${$('.quien b', arriba).textContent}.`
  }
  const empieza = () => { clearTimeout(turno); jugada = 0; pts = { ...INICIO }; hechas.forEach(h => h.classList.remove('on')); ordena(); filas.forEach(f => f.classList.remove('sube-lugar', 'baja-lugar')) }
  const juega = () => {
    if (jugada < JUGADAS.length) {
      const [quien, que] = JUGADAS[jugada++], f = filas.find(x => x.dataset.u === quien), mas = $('.mas', f), mio = quien === 'tu'
      pts[quien] += 2; if (mio) hechas[que].classList.add('on')
      mas.textContent = `${mio ? hechas[que].textContent : que} +2`; mas.classList.remove('va'); void mas.offsetWidth; mas.classList.add('va')
      ordena(); if (mio && orden()[0] === tu) hojas(tu, 16)
      turno = setTimeout(juega, jugada === JUGADAS.length ? 4200 : 1750)
    } else {
      jugada = 0; pts = { vale: 0, tono: 0, tu: 0, majo: 0 }; hechas.forEach(h => h.classList.remove('on')); ordena(); filas.forEach(f => f.classList.remove('sube-lugar', 'baja-lugar')); frase.textContent = 'Es lunes: todos empiezan de cero.'
      turno = setTimeout(() => { empieza(); turno = setTimeout(juega, 1500) }, 2600)
    }
  }
  if (!calmado && 'IntersectionObserver' in window) new IntersectionObserver(l => {
    const x = l.at(-1), ve = x.intersectionRatio >= .4
    if (ve && !jugando) { jugando = true; turno = setTimeout(juega, 1100) }
    if (!x.isIntersecting && jugando) { jugando = false; empieza() }
  }, { threshold: PASOS }).observe(liga)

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
