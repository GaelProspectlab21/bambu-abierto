// Hoja de muestra del sistema Caña viva: Brote en sus 7 ánimos, el entrenador en sus 5 poses y el logo,
// renderizados desde el código real (no capturas). Sirve para revisar el dibujo y para el deck de marca.
// Uso: node scripts/muestra_laca.cjs <salida.png> [salida.html]
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { createRequire } = require('node:module')

const SRC = path.join(__dirname, '../src')
const cache = new Map()
function load(file) {
  if (cache.has(file)) return cache.get(file)
  const mod = { exports: {} }; cache.set(file, mod.exports)
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText
  const req = ref => {
    if (!ref.startsWith('.')) return require(ref)
    const base = path.resolve(path.dirname(file), ref)
    const hit = ['.tsx', '.ts'].map(e => base + e).find(f => fs.existsSync(f))
    if (!hit) throw new Error(`No encuentro ${ref}`)
    return load(hit)
  }
  new Function('require', 'exports', 'module', code)(req, mod.exports, mod)
  cache.set(file, mod.exports)
  return mod.exports
}
const h = React.createElement
const { BroteArt } = load(path.join(SRC, 'BroteArt.tsx'))
const { TalloArt } = load(path.join(SRC, 'TalloArt.tsx'))
const { LogoArt } = load(path.join(SRC, 'Cana.tsx'))

const moods = ['feliz', 'animo', 'orgulloso', 'calma', 'sueno', 'susto', 'sinSenal']
const poses = ['coach', 'flex', 'rest', 'cheer', 'ok']
const celda = (el, txt) => `<figure>${renderToStaticMarkup(el)}<figcaption>${txt}</figcaption></figure>`
const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#0e1411;color:#d7e4dc;font:600 14px Nunito,system-ui;padding:24px}
.fila{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:18px}figure{margin:0;text-align:center}
figcaption{opacity:.7;margin-top:4px}.verde{background:#37cb69;border-radius:18px;padding:8px}svg[aria-label=Bambú]{outline:2px solid #2c3a33;border-radius:22%}
</style>
<div class="fila">${moods.map(m => celda(h(BroteArt, { mood: m, size: 150 }), m)).join('')}</div>
<div class="fila">${poses.map(p => celda(h(TalloArt, { pose: p, size: 190 }), p)).join('')}</div>
<div class="fila">${celda(h(LogoArt, { size: 300 }), 'logo')}${celda(h(LogoArt, { size: 60 }), '60 px')}
<figure class="verde">${renderToStaticMarkup(h(BroteArt, { mood: 'orgulloso', size: 150 }))}<figcaption style="color:#0e1411">sobre verde</figcaption></figure></div>`

const salida = process.argv[2]
const salidaHtml = process.argv[3]
if (salidaHtml) fs.writeFileSync(salidaHtml, html)
const req = createRequire((process.env.BAMBU_TOOLS || 'C:/dev/_tools/playwright') + '/package.json')
const { chromium } = req('playwright')
;(async () => {
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } })
  await p.setContent(html)
  await p.screenshot({ path: salida, fullPage: true })
  await b.close()
  console.log('muestra en', salida)
})()
