const CACHE = 'bambu-shell-v14'
// Recordatorios: el servidor manda {title, body, url, tag}. iOS exige mostrar SIEMPRE una
// notificación por cada push; si no, revoca el permiso.
self.addEventListener('push', (event) => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch { data = { body: event.data ? event.data.text() : '' } }
  event.waitUntil(self.registration.showNotification(data.title || 'Bambú', {
    body: data.body || '', tag: data.tag || 'bambu', icon: '/icon.svg', badge: '/icon.svg', data: { url: data.url || '/' },
  }))
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(event.notification.data?.url || '/', self.location.origin).href
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const open = windows.find((w) => new URL(w.url).origin === self.location.origin)
    if (open) { await open.focus(); return open.navigate(url) }
    return self.clients.openWindow(url)
  })())
})
// Las imágenes de error y sin señal se precargan: justo se ven cuando no hay red.
// Los dibujos técnicos pesan casi nada: se precargan para que la técnica se vea sin señal desde el primer día.
const DRAWN = ['pike', 'pike-elevated', 'pike-parallettes', 'curl-towel', 'hollow', 'tuck-lsit', 'copenhagen', 'nordic', 'floor-towel-pull',
  'handstand-wall', 'handstand-chest', 'handstand-off', 'handstand-free', 'crow', 'lsit', 'lsit-one', 'compression'].flatMap((id) => [`/ejercicios/${id}-0.svg`, `/ejercicios/${id}-1.svg`])
// 21-dic: entrada.js (te manda a la versión que elegiste) también: sin señal fallaba y quien eligió Kiki se quedaba
// en la raíz. Lo de /kiki/ no va aquí: este service worker lo deja pasar a la red.
const CORE = ['/', '/entrada.js', '/manifest.webmanifest', '/icon.svg', '/brote.svg', '/img/error.svg', '/img/sin-senal.svg', '/img/perdido.svg', ...DRAWN]
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    await cache.addAll(CORE)
    const shell = await cache.match('/')
    const html = await shell.text()
    // El HTML usa rutas relativas (./assets/...). Antes se buscaba solo "/assets/" y el código de la app
    // nunca se guardaba: sin señal salía la pantalla en blanco (auditoría 28-nov).
    const queue = [...html.matchAll(/(?:src|href)="(?:\.?\/)?(assets\/[^" ]+)"/g)].map((match) => '/' + match[1])
    // Las secciones que cargan aparte (Entrenar, Ajustes, cámara) no salen en el HTML: se siguen desde cada JS.
    const seen = new Set()
    while (queue.length) {
      const url = queue.shift()
      if (seen.has(url)) continue
      seen.add(url)
      await cache.add(url)
      if (!url.endsWith('.js') && !url.endsWith('.css')) continue
      const code = await (await cache.match(url)).text()
      for (const match of code.matchAll(/["'`]\.\/([A-Za-z0-9_-]+\.(?:js|css))["'`]/g)) queue.push('/assets/' + match[1])
      // Las letras: solo el juego latino (el CSS también trae cirílico, griego y vietnamita, que no se usan).
      for (const match of code.matchAll(/url\(["']?\.\/([A-Za-z0-9_-]+\.woff2)["']?\)/g)) if (/-latin-(?!ext)/.test(match[1])) queue.push('/assets/' + match[1])
    }
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('bambu-') && key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()))
})
// /kiki/ es la versión de Ricardo y tiene su propio service worker: aquí no se guarda ni se contesta nada de ella.
// /conoce-bambu/ es la web para conocer la app: si se guardara, saldría en lugar de la app al abrir sin señal.
const AJENO = /^\/(?:kiki|conoce-bambu)(?:\/|$)/
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (AJENO.test(new URL(request.url).pathname)) return
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request)
        // Solo la app se guarda como la app. Antes CUALQUIER página que abrieras (/privacidad.html) quedaba en su
        // lugar, y sin señal Bambú abría esa página en vez de tu día (24-dic).
        if (response.ok && /^\/(?:index\.html)?$/.test(new URL(request.url).pathname)) {
          const copy = response.clone()
          const cache = await caches.open(CACHE)
          await cache.put('/', copy)
        }
        return response
      } catch {
        return (await caches.match(request)) ?? (await caches.match('/')) ?? Response.error()
      }
    })())
    return
  }
  event.respondWith((async () => {
    // ignoreVary: un script module pide con Origin y el servidor puede responder Vary: Origin; la copia
    // guardada al instalar no lo lleva. Los archivos no cambian bajo el mismo nombre, así que es seguro.
    const cached = await caches.match(request, { ignoreVary: true })
    if (cached) return cached
    const response = await fetch(request)
    if (response.ok) {
      const copy = response.clone()
      const cache = await caches.open(CACHE)
      await cache.put(request, copy)
    }
    return response
  })())
})
