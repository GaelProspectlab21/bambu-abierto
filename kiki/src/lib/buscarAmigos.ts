import { buscarPorApodo, buscarPorCodigo } from './nube'

export type Hallado = { apodo: string; avatar: number; codigo: string }
export async function buscarPersonas(q: string): Promise<Hallado[]> {
  const codigo = q.trim().toUpperCase()
  if (/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/.test(codigo)) {
    const r = await buscarPorCodigo(codigo)
    if (r) return [{ ...r, codigo }]
  }
  return buscarPorApodo(q)
}
