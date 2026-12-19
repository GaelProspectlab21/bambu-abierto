const PREFIJO = 'kiki:'
const COMUN = /^(?:sb-|bambu\.(?:version|local)$)/
export const claveReal = (k: string) => COMUN.test(k) ? k : PREFIJO + k
const real = () => globalThis.localStorage

export const localStorage = {
  getItem: (k: string): string | null => real().getItem(claveReal(k)),
  setItem: (k: string, v: string): void => real().setItem(claveReal(k), v),
  removeItem: (k: string): void => real().removeItem(claveReal(k)),
}

export function borrarLoMio(): void {
  Object.keys(real()).filter(k => k.startsWith(PREFIJO)).forEach(k => real().removeItem(k))
}
