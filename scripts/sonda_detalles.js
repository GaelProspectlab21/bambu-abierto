// 22-dic-2026: sonda de detalles visuales para premium_capturas.mjs (SONDA=scripts/sonda_detalles.js).
// Devuelve: textos cortados con "...", textos encimados con otro texto o con un botón, letras gruesas que su caja
// recorta (overflow hidden con la caja justa) y restos del morado de la era Duolingo.
(() => {
  const vis = e => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05 && r.width > 1 && r.height > 1 }
  // Lo de adentro de un <details> cerrado no se pinta, pero WebKit sí le da caja: daba encimados falsos.
  const dentroDeOculto = e => { for (let p = e; p; p = p.parentElement) { if (p.matches('[aria-hidden="true"], .sr-only, .vh, dialog:not([open])')) return true; if (p.parentElement?.matches('details:not([open])') && p.tagName !== 'SUMMARY') return true } return false }
  const nombre = e => (e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '')).slice(0, 50)
  const texto = e => (e.innerText || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)
  const root = document.querySelector('.page') || document.body
  const todos = [...root.querySelectorAll('*')].filter(e => vis(e) && !dentroDeOculto(e))
  const conTexto = todos.filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))
  const cortados = [], recortes = [], encimados = [], morado = []
  for (const e of conTexto) {
    const s = getComputedStyle(e)
    if (s.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1) cortados.push(`${nombre(e)} "${texto(e)}"`)
    else if ((s.webkitLineClamp && s.webkitLineClamp !== 'none') && e.scrollHeight > e.clientHeight + 2) cortados.push(`${nombre(e)} (renglones) "${texto(e)}"`)
    if (s.overflow.includes('hidden') && Number(s.fontWeight) >= 800 && e.scrollWidth <= e.clientWidth + 1) {
      const rg = document.createRange(); rg.selectNodeContents(e); const t = rg.getBoundingClientRect(), b = e.getBoundingClientRect()
      const pl = parseFloat(s.paddingLeft)
      if (pl < 1 && t.left - b.left < 1 && s.textAlign !== 'center' && s.textAlign !== 'right' && s.textAlign !== 'end') recortes.push(`${nombre(e)} "${texto(e)}"`)
    }
    const c = s.color; if (/rgb\(167, 133, 252\)|rgb\(206, 130, 255\)/.test(c)) morado.push(`${nombre(e)} "${texto(e)}"`)
  }
  // Encimados: rectángulos del texto real (Range) contra otros textos y botones que no son ancestro ni hijo.
  const cajasTexto = conTexto.map(e => { const rg = document.createRange(); rg.selectNodeContents(e); return { e, r: rg.getBoundingClientRect() } }).filter(x => x.r.width > 2 && x.r.height > 2)
  const botones = todos.filter(e => e.matches('button, a, [role="button"], input, .fin-ojo')).map(e => ({ e, r: e.getBoundingClientRect() }))
  const corta = (a, b) => { const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); return w > 3 && h > 3 ? w * h : 0 }
  const fijo = e => { for (let p = e; p; p = p.parentElement) { const ps = getComputedStyle(p).position; if (ps === 'fixed' || ps === 'sticky') return true } return false }
  const vistos = new Set()
  for (let i = 0; i < cajasTexto.length; i++) {
    const a = cajasTexto[i]; if (fijo(a.e)) continue
    for (const b of [...cajasTexto.slice(i + 1), ...botones]) {
      if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e) || fijo(b.e)) continue
      const area = corta(a.r, b.r)
      if (area > 30) { const k = `${nombre(a.e)} "${texto(a.e)}" ⟂ ${nombre(b.e)} "${texto(b.e)}"`; if (!vistos.has(k)) { vistos.add(k); encimados.push(`${k} (${Math.round(area)} px²)`) } }
    }
  }
  return { cortados: cortados.slice(0, 15), encimados: encimados.slice(0, 15), recortes: recortes.slice(0, 10), morado: morado.slice(0, 10), ancho: document.documentElement.scrollWidth }
})()
