const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const ts = require('typescript')

// Ejecuta el handler real con su transporte de datos sustituido. No accede a nube.
module.exports = async function socialEdgeChecks(moduleOf) {
  let handler, fail = false, crash = false, respuesta = 'ok'
  const reads = []
  const key = 'abcdefghijklmnop'
  const llamadas = []
  const db = {
    async rpc(nombre, args) {
      llamadas.push({ nombre, args })
      if (crash) throw new Error('Fallo de transporte')
      return fail ? { data: null, error: { message: 'Detalle interno privado' } } : { data: respuesta, error: null }
    },
    from(table) {
      return { select(columns) {
        return { eq(column, value) {
          return { async maybeSingle() {
            reads.push({ table, columns, column, value })
            if (crash) throw new Error('Fallo de transporte')
            if (fail) return { data: null, error: { message: 'Detalle interno privado' } }
            if (value !== key) return { data: null, error: null }
            return { error: null, data: table === 'bambu_pases'
              ? { hasta: '2099-01-01T00:00:00Z', user_id: 'secreto' }
              : { estado: { dia: '2026-11-25', rutina: 'Descanso', racha: 2, nivel: 1, xpHoy: 10, meta: 100, minutos: 5, rt: 'Empuje|3|60', correo: 'secreto' }, actualizado: '2026-12-18T12:00:00Z', user_id: 'secreto' } }
          } }
        } }
      } }
    },
  }
  const source = fs.readFileSync(path.join(__dirname, '../supabase/functions/bambu-llave/index.ts'), 'utf8')
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  new Function('require', 'exports', 'Deno', code)(ref => {
    if (ref.startsWith('npm:@supabase/supabase-js@')) return { createClient: () => db }
    if (ref === './formato.ts') return moduleOf('../../supabase/functions/bambu-llave/formato')
    throw new Error('Import inesperado: ' + ref)
  }, {}, { env: { get: () => 'prueba-local' }, serve: fn => { handler = fn } })
  const request = (query, method = 'GET', body) => handler(new Request('https://example.test/functions/v1/bambu-llave' + query, { method, body }))
  const preflight = await request('', 'OPTIONS')
  assert.equal(preflight.status, 204)
  assert.equal((await request('', 'PUT')).status, 405)
  for (const query of ['', '?tipo=pase&k=', '?tipo=otro&k=' + key, '?tipo=widget&k=corta']) {
    const r = await request(query)
    assert.equal(r.status, 404)
    assert.deepEqual(await r.json(), {})
    assert.equal(r.headers.get('cache-control'), 'no-store')
  }
  assert.equal(reads.length, 0, 'datos mal formados nunca consultan la base')
  for (const tipo of ['pase', 'widget']) {
    const missing = await request(`?tipo=${tipo}&k=xxxxxxxxxxxxxxxx`)
    assert.equal(missing.status, 404)
    assert.deepEqual(await missing.json(), {})
    const found = await request(`?tipo=${tipo}&k=${key}`)
    assert.equal(found.status, 200)
    const body = await found.json()
    assert.doesNotMatch(JSON.stringify(body), /user_id|secreto|correo|llave/)
    assert.deepEqual(reads.at(-1), { table: tipo === 'pase' ? 'bambu_pases' : 'bambu_widget', columns: tipo === 'pase' ? 'hasta' : 'estado,actualizado', column: 'llave', value: key })
    if (tipo === 'pase') assert.deepEqual(body, { fields: { hasta: { stringValue: '2099-01-01T00:00:00.000Z' } } })
    else {
      assert.equal(body.fields.minutos.integerValue, '5')
      assert.deepEqual([body.fields.rt, body.fields.hab, body.fields.s], [{ stringValue: 'Empuje|3|60' }, undefined, { timestampValue: '2026-12-18T12:00:00.000Z' }])
    }
    assert.equal(found.headers.get('cache-control'), 'no-store')
  }
  // Lo que deja el reloj: solo un registro completo llega a la base, y la respuesta nunca trae nada de la cuenta.
  const reg = { k: key, id: '1766066400123', tipo: 'serie', cantidad: 12, nota: 'Lagartijas', extra: '', dia: '2026-12-18', hora: '08:30' }
  const dejar = cambio => request('', 'POST', typeof cambio === 'string' ? cambio : JSON.stringify({ ...reg, ...cambio }))
  for (const malo of ['', 'hola{', '[]', 'null', { k: 'corta' }, { id: '12' }, { tipo: 'otro' }, { cantidad: 1.5 }, { cantidad: -1 }, { cantidad: '12' }, { nota: 'a'.repeat(121) }, { extra: 7 }, { dia: 'hoy' }, { hora: '8:30' }, { basura: 'a'.repeat(3000) }]) {
    assert.equal((await dejar(malo)).status, 400, JSON.stringify(malo).slice(0, 60))
  }
  assert.equal(llamadas.length, 0, 'un registro mal formado nunca llega a la base')
  for (const [r, status] of [['ok', 200], ['repetido', 200], ['llave', 404], ['lleno', 429], [null, 503]]) {
    respuesta = r
    const res = await dejar({})
    assert.equal(res.status, status, `reloj ${r}`)
    assert.deepEqual(await res.json(), {})
  }
  assert.deepEqual(llamadas[0], { nombre: 'bambu_reloj_guardar', args: { p_llave: key, p_id: reg.id, p_tipo: 'serie', p_cantidad: 12, p_nota: 'Lagartijas', p_extra: '', p_dia: reg.dia, p_hora: reg.hora } })
  fail = true
  assert.equal((await dejar({})).status, 503)
  const unavailable = await request('?tipo=widget&k=' + key)
  assert.equal(unavailable.status, 503)
  assert.deepEqual(await unavailable.json(), {})
  crash = true
  const thrown = await request('?tipo=pase&k=' + key)
  assert.equal(thrown.status, 503)
  assert.deepEqual(await thrown.json(), {})
}
