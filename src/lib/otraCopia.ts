/**
 * Cada versión guarda su propia copia en el teléfono (para que abrir una no desordene la otra). Al borrar la cuenta
 * también se borra la copia de la versión en la que no estás, y lo que cualquiera de las dos haya apuntado con esa cuenta.
 */
import { SOY } from './cual'

export async function borrarLaOtra(uid: string): Promise<void> {
  const base = SOY === 'kiki' ? 'bambu-local' : 'bambu-local-kiki', almacen = window.localStorage
  for (const k of Array.from({ length: almacen.length }, (_, i) => almacen.key(i))) if (k?.endsWith(`.${uid}`)) almacen.removeItem(k)
  await new Promise<void>(listo => {
    const req = indexedDB.open(base)
    // Si la otra nunca se abrió aquí, no se le crea una base vacía: se cancela y ya.
    req.onupgradeneeded = () => req.transaction?.abort()
    req.onerror = () => listo()
    req.onsuccess = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('app')) { db.close(); listo(); return }
      const tx = db.transaction('app', 'readwrite'), s = tx.objectStore('app')
      s.delete(`current:${uid}`); s.delete(`sync:${uid}`)
      tx.oncomplete = tx.onerror = tx.onabort = () => { db.close(); listo() }
    }
  })
}
