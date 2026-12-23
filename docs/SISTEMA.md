# Caña viva: el sistema de marca y animación de Bambú (v14, 30-nov-2026)

Una regla manda: **todo sale de la caña**. Un segmento de bambú cortado a machete, con su nudo, su labio abajo y la banda de brasa. El logo, Brote y los festejos se arman con esa pieza y se pintan con **laca**. La excepción es el entrenador (1-dic): es el Tallo 3D de Ricardo, otro personaje a propósito.

Lo que dice este documento vive en código: material en `src/Laca.tsx`, la caña en `src/Cana.tsx`, Brote en `src/BroteArt.tsx`, el entrenador en `src/TalloArt.tsx`, el movimiento en `src/laca.css`, tiempos y colores en `src/tokens.css`. Si el código y este texto no coinciden, manda el código y se corrige el texto. Deck con la investigación: "Bambú · Caña viva" en Claude.

## De dónde salió (ingeniería inversa)

| Marca | Su sistema | Lo que tomamos |
|---|---|---|
| Airbnb | Un solo material para todos sus íconos con volumen (2025) | Un material propio: la laca |
| Duolingo | Personajes por capas con máquina de estados (Rive) | Brote con siete ánimos que salen de tus datos |
| Apple | Resortes con dos números: duración y rebote | Tres resortes con nombre |
| Headspace | Caras mínimas, emociones reales, ritmo lento | Susto, sueño y calma; la Noche respira |
| Finch | La mascota crece cuando te cuidas | El vaivén de Brote se aviva con tus anillos |

## 1. El material: laca

Como las jícaras de Olinalá y Uruapan. Solo para lo dibujado (personajes, ícono, festejos); la interfaz se queda plana con su labio.

| Parte | Regla |
|---|---|
| Luz | Siempre a las 10 en punto, arriba a la izquierda |
| Cilindro | 7 paradas: sombra al 0 %, brillo al 24 %, cuerpo del 36 al 70 %, borde oscuro al 100 % |
| Brillo | Un trazo blanco al 55 % y uno corto al 32 %, del lado de la luz (`<Brillo>`) |
| Hojas | Partidas por su vena: mitad de luz y mitad de sombra (`<HojaLaca>`) |
| Contorno | Color noche, solo por fuera (se dibuja primero el contorno de todas las piezas y luego el relleno) |
| Sombra | Sólida, sin desenfoque |

Cada dibujo lleva sus propios degradados con `useLaca()`: si dos dibujos compartieran id y uno estuviera oculto, Chrome dejaría al otro sin color.

## 2. El elenco

- **Brote**: la caña con cara (cejas y ojos, nunca cachetes), brazos de hoja y piecitos. Siete ánimos: listo, ánimo, orgulloso, calma, sueño, susto y sin señal. El ánimo lo decide lo que hiciste, nunca el azar.
- **El entrenador** (1-dic): el Tallo musculoso en 3D de Ricardo, imágenes en capas (`public/img/tallo/capas`: cuerpo, brote de la cabeza y brazos). Respira, mece el brote, mueve los brazos según la pose, parpadea y brinca al tocarlo (`laca.css`, bloque "El entrenador"). Cinco poses: silbato, bíceps, toalla, festeja y pulgar arriba. La pose la decide el coach. Así no se confunde con Brote.
- Los dos son **muñecos de papel**: cada pieza gira en su pivote y nada gira en 3D. Las capas que se mueven tienen clase (`b-cuerpo`, `b-brazo-i`, `t-brazo-d`, etc.).

## 3. El logo y el nombre

La caña alta frente al sol, en laca, sobre fondo noche. El nombre "bambú" (1-dic) son las letras de Ricardo rehechas en vector: Nunito en su peso máximo, la hoja canónica por tilde y el labio sólido abajo, en `--d-green` (`<Nombre />`, trazos generados por `scripts/letras_nombre.py`). En la barra lateral de compu va solo, sin el ícono. Archivos: `scripts/dibuja_marca.cjs` y `scripts/iconos.cjs`. Si cambias el ícono, sube el número de `apple-touch-icon-vN.png` o el iPhone sigue mostrando el viejo.

## 4. Color y letra

Noche de fondo (60 %), superficies (30 %) y una sola voz fuerte por pantalla: **verde** para la siguiente acción, **sol** para lo ganado, **brasa** para el compromiso. Sin azul y sin ningún hex de Duolingo. Fraunces SOFT para títulos y cifras; Nunito para todo lo demás. Colores solo desde `src/tokens.css` (la prueba lo exige).

## 5. Movimiento

Cinco movimientos que solo hace una caña:

| Movimiento | Qué hace | Tiempo | Clase |
|---|---|---|---|
| Vaivén | Se mece desde la raíz, de 0.8 a 3.2 grados según `--energia` | 5.2 s | automático en Brote |
| Respira | Se estira hacia arriba, nunca a lo ancho | 3.6 s | automático |
| Crece por nudos | Entra creciendo desde su base, uno tras otro cada 45 ms | 530 ms | `.crece`, `.crece-nudos` |
| Nudo | Lo ganado se cierra con un pulso (y suena a madera) | 974 ms | `.nudo-pop` |
| Hoja que cae | Lo que sale cae girando, sin rebote | 520 ms | `.hoja-cae` |

Tres resortes, estilo Apple, que `scripts/resortes.mjs` traduce a CSS `linear()` (no se editan a mano):

| Resorte | Duración y rebote | Para |
|---|---|---|
| `--d-resorte-cana` | 0.5 s, 0 | navegar, abrir y cerrar |
| `--d-resorte-brote` | 0.42 s, 0.22 | responder a un toque, entrar en pantalla |
| `--d-resorte-festejo` | 0.62 s, 0.38 | solo lo ganado |

Todo se apaga con "reducir movimiento" del teléfono.

## 6. Sonido

Sintetizado en Web Audio, en Re pentatónica: madera para tocar, campana para lo ganado, cuenco para el tiempo, aire para respirar. Solo suena lo ganado; nada al azar.

## 7. Antes de agregar algo nuevo

1. ¿Sale de la caña? Segmento, nudo, hoja y labio.
2. ¿Va en laca o es interfaz plana?
3. ¿Qué voz de color lleva? Una sola fuerte por pantalla.
4. ¿Se mueve? Uno de los cinco movimientos y uno de los tres resortes.
5. ¿Lo probaste a 390 y 320 px? `node scripts/recorrido_v14.mjs <carpeta>` y `node scripts/muestra_laca.cjs <png>`.

## 8. La portada (5-dic-2026)

Cada sección abre con el mismo molde: la `Cabecera` de `src/ui.tsx` con `datos`. Así Hoy, Entrenar, Tareas,
Lectura, Comida, Finanzas, Noche, Jardín, Amigos y Ajustes se sienten la misma app y miden lo mismo.

| Parte | Qué lleva | Medida |
|---|---|---|
| Arriba (`.cab-top`) | eyebrow corto, título en Fraunces (una idea, máximo 2 renglones), una frase de Brote | 96 px de alto a 390, 87 a 320 |
| Arte (`.cab-arte`) | Brote, Tallo, los anillos o el ícono de la sección | 88 a 96 px |
| Datos (`.cab-datos`) | SIEMPRE tres: etiqueta, cifra en Fraunces con `tabular-nums`, unidad y barra opcional | separados por la línea de labio verde |

Reglas:
- **Tres datos, ni dos ni cuatro.** Si uno no tiene barra, la pista va invisible para que todas midan igual.
- La cifra dice algo de HOY o de ESTA SEMANA. Nada de totales históricos que no cambian.
- `bien: true` pinta el dato en verde: solo cuando de verdad llegaste (cerraste, ganaste, vas primero).
- Tono: `campo` en todas; `brasa` solo en Lectura (la racha de leer).
- Si la portada se toca, lleva `onClick` y `label`: es un botón de verdad.
- **Excepción, Hoy (22-dic-2026): Tu caña.** La portada de Hoy es la caña (`src/TuCana.tsx`, `lib/cana.ts`) con sus tres datos dentro: Tu día, hechos y XP. Cada tramo es un paso del camino y se llena con lo que llevas; las hojas son la racha; al 80% se pone dorada. Los anillos viven en la hoja que abre al tocarla. Gael la eligió en lámina ("caña sola") contra la esfera en cueva, que era ingeniería inversa de Opal con temática fantasiosa.
- Pruébalo con `node scripts/branding_webkit.mjs <carpeta>`: falla si las alturas se separan más de 40 px o si una
  sección no trae sus tres datos.

## 9. Bambú Noche: la capa premium (16-dic-2026)

Ingeniería inversa de Opal, Apple Fitness y Things. Lo que las hace premium no es el color sino cuatro reglas, y así se traducen a Bambú (capa al final de `src/bambu.css`):

1. **Profundidad por luz, no por bordes.** La noche baja un tono (`--d-page`), las tarjetas llevan una capa de luz arriba (`--p-hi`) y el labio en sombra de noche (`--d-page-2`), no en raya gris. Cada sección tiene luz de ambiente de su color detrás de la portada (`--amb`).
2. **El cromo se aparta.** Barra de arriba baja y quieta; navegación en cápsula flotante. Sólidas: el vidrio translúcido en WebKit deja leer el texto de atrás.
3. **Cifras grandes, etiquetas chicas.** Etiquetas de la portada en versalitas con espaciado (a 360 px o menos vuelven a minúscula); cifras con letra apretada.
4. **Un solo verde de verdad.** Pestañas y chips elegidos ya no son verdes: el segmentado sube en gris (`--d-surface-hi`) y el chip elegido es píldora de tinta. El verde queda para la acción.

Campos: el foco es un halo verde y lo mal escrito se marca rojo al salir del campo (`:user-invalid`), no mientras escribes. Errores: siempre dicen qué no pasó, que tus datos están bien y qué tocar después. Capturas de antes y después: `node scripts/premium_capturas.mjs <carpeta> [ancho]`.

## 10. Computadora (16-dic-2026)
Gael eligió, en lámina contra "una columna" y "portada ancha", **dos columnas**: desde 1200 px la portada se queda fija a la izquierda (320 px, datos uno debajo del otro) y el contenido corre a la derecha. Abajo de 1200 la columna derecha no cabe (Lectura se aprieta) y todo vuelve a una columna.
- La portada abarca 60 renglones de la rejilla. Por eso esa rejilla va **sin `row-gap`** y cada tarjeta lleva `margin-bottom`: con separación, cada renglón vacío la sumaba y dejaba hasta 1000 px vacíos al fondo.
- Desde 701 px la luz de ambiente se pinta en `.main`, no en `.page`: en la columna de 640 px se cortaba y se veía como franja. `.main` no hereda `--sec`, así que el color va por sección con `:has`.
- Capturas de compu: `H=800 DPR=1 node scripts/premium_capturas.mjs <carpeta> 1280`. `CSS=<archivo>` inyecta un CSS antes de capturar (para prototipar opciones sin tocar el código) y `SONDA=<archivo.js>` imprime lo que ese JS mida en cada sección.
