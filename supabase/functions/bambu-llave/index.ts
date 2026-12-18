import { createClient } from 'npm:@supabase/supabase-js@2.112.3'
import { codigoReloj, consultaLlave, registroReloj, salidaLlave, TOPE_RELOJ } from './formato.ts'

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
})
const headers = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info',
  'X-Content-Type-Options': 'nosniff',
}

Deno.serve(async req => {
  const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers })
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  // El reloj deja aquí sus series, hábitos, gastos y deportes. Solo puede escribir: nunca lee lo que ya mandó.
  if (req.method === 'POST') {
    if (Number(req.headers.get('content-length') ?? 0) > TOPE_RELOJ) return reply(400, {})
    try {
      const texto = await req.text()
      if (texto.length > TOPE_RELOJ) return reply(400, {})
      let body: unknown = null
      try { body = JSON.parse(texto) } catch { return reply(400, {}) }
      const registro = registroReloj(body)
      if (!registro) return reply(400, {})
      const { data, error } = await db.rpc('bambu_reloj_guardar', registro)
      return reply(error ? 503 : codigoReloj(data), {})
    } catch { return reply(503, {}) }
  }
  if (req.method !== 'GET') return reply(405, {})
  const consulta = consultaLlave(req.url)
  if (!consulta) return reply(404, {})
  try {
    const { tipo, llave } = consulta
    const { data, error } = await db.from(tipo === 'pase' ? 'bambu_pases' : 'bambu_widget')
      .select(tipo === 'pase' ? 'hasta' : 'estado,actualizado').eq('llave', llave).maybeSingle()
    if (error) return reply(503, {})
    const body = data && salidaLlave(tipo, data as unknown as Record<string, unknown>)
    return body ? reply(200, body) : reply(404, {})
  } catch {
    // No registrar la URL, la llave ni la respuesta de Supabase.
    return reply(503, {})
  }
})
