"""Genera src/nombreTrazos.ts: las letras de 'bambú' como trazos SVG, sin depender de ninguna fuente.

Idea de Ricardo (29-nov, public/logo-nombre.png en su fork): 'bambú' verde y redondo con una hoja de
acento en la ú. Aquí se rehace en vector: Nunito (la letra de la app) en su peso máximo, las letras
juntas, la hoja canónica de Bambú (Laca.tsx, hoja()) como tilde y el labio sólido abajo lo pinta Cana.tsx.
Uso: python -X utf8 scripts/letras_nombre.py
"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

RAIZ = Path(__file__).resolve().parent.parent
FUENTE = RAIZ / 'node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2'
PESO, JUNTAS, BASE, LABIO = 1000, -32, 900, 40   # JUNTAS: unidades que se acerca cada letra


def hoja(x, y, s, mitad=False):
    """La hoja de Laca.tsx; con mitad=True, solo su mitad iluminada."""
    ida = f'M{x} {y}c{2 * s:g} {-10 * s:g} {9 * s:g} {-15 * s:g} {19 * s:g} {-15 * s:g}'
    return ida + ('Z' if mitad else f'{-2 * s:g} {10 * s:g} {-9 * s:g} {15 * s:g} {-19 * s:g} {15 * s:g}Z')


fuente = instancer.instantiateVariableFont(TTFont(FUENTE), {'wght': PESO})
glifos, cmap, hmtx = fuente.getGlyphSet(), fuente.getBestCmap(), fuente['hmtx']
x, trazos = 0, []
for letra in 'bambu':
    g = cmap[ord(letra)]
    if letra == 'u':
        u_x, u_ancho = x, hmtx[g][0]
    pluma = SVGPathPen(glifos, ntos=lambda v: str(round(v)))
    glifos[g].draw(TransformPen(pluma, (1, 0, 0, -1, x, BASE)))
    trazos.append(pluma.getCommands())
    x += hmtx[g][0] + JUNTAS
ancho = x - JUNTAS

# La hoja nace justo arriba de la u (su alto de x es ~484) y se inclina a la derecha, como la de Ricardo.
s, hx, hy = 15, round(u_x + u_ancho * .22), BASE - 512
arriba = hy - 15 * s - 20
caja = f'0 {arriba} {ancho + 40} {BASE - arriba + LABIO + 20}'
salida = RAIZ / 'src/nombreTrazos.ts'
with open(salida, 'w', encoding='utf-8', newline='') as f:
    f.write('// Generado por scripts/letras_nombre.py: no lo edites a mano.\n')
    f.write(f"export const NOMBRE_CAJA = '{caja}'\n")
    f.write(f'export const NOMBRE_LABIO = {LABIO}\n')
    f.write(f"export const NOMBRE_LETRAS = '{''.join(trazos)}'\n")
    f.write(f"export const NOMBRE_HOJA = '{hoja(hx, hy, s)}'\n")
    f.write(f"export const NOMBRE_HOJA_LUZ = '{hoja(hx, hy, s, True)}'\n")
print(salida, caja)
