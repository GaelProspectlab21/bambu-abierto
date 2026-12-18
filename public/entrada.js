// Abre la versión que elegiste en Ajustes. La de Ricardo vive en /kiki/ y la de Gael en la raíz.
(function () {
  var l = window.location, resto = l.search + l.hash, v = null
  if (l.pathname === '/kiki') { l.replace('/kiki/' + resto); return }
  var enKiki = l.pathname.indexOf('/kiki/') === 0
  try { v = window.localStorage.getItem('bambu.version') } catch { return }
  if (v !== 'kiki' && v !== 'gael') { try { window.localStorage.setItem('bambu.version', enKiki ? 'kiki' : 'gael') } catch { return } return }
  if (/[?&#](code|error|error_code|access_token|type)=/.test(resto)) return
  if (v === 'kiki' && !enKiki && l.pathname === '/') l.replace('/kiki/' + resto)
  if (v === 'gael' && enKiki) l.replace('/' + resto)
})()
