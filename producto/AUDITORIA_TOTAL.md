# Auditoría total de Bambú · 28 de noviembre de 2026

Revisé lo que normalmente no se revisa: la app sin señal, con un año de datos, al cambiar de día con la app suspendida, el servidor en vivo, la cuenta de un amigo nuevo y las reglas de texto en todo el código. Bitácora completa: `logs/independiente/2026-11-28_bambu-auditoria-total.md`.

## Bugs arreglados

| # | Qué pasaba | Por qué | Arreglo | Prueba |
|---|---|---|---|---|
| 1 | **Sin señal la app abría en blanco** | `sw.js` buscaba `"/assets/"` en el HTML y Vite escribe `./assets/`: nunca guardó el código | Sigue todas las piezas (también Entrenar, Ajustes, cámara) y las letras; caché `v13` | `scripts/sin_senal.mjs` |
| 2 | **Con un año de datos cada pantalla se trababa ~4 s** (Lectura 8 s) | El XP total recorría todo el historial una vez por cada día | Caché por objeto de datos (`src/lib/memo.ts`). El XP sale idéntico | `checks/xp-equivalencia.cjs`, `scripts/carga_pesada.mjs` |
| 3 | **Al abrir en la mañana, Hoy seguía en el día de ayer** | iOS congela la app y la reanuda igual; nada revisaba la fecha | `useDia()` revisa al volver y cada minuto | `scripts/cambio_de_dia.mjs` |
| 4 | **Una copia local cortada dejaba la app en "cargando" para siempre** | El arranque leía la copia sin protección, en el intento y en el plan B | La copia ilegible cuenta como vacía y gana IndexedDB | grupo en `checks/features.cjs` |
| 5 | De noche, "Te toca" mandaba a contestar Buenos días | Tomaba el primer pendiente sin ver la hora | Después de la 1 pm salta esas preguntas, salvo que sean lo único | `src/lib/pasoAhora.ts` |
| 6 | 12 "…" y 5 "—" en botones de carga y celdas vacías | El revisor solo veía pantallas, no estados de carga | Quitados, y una prueba barre todo `src` | grupo en `checks/features.cjs` |
| 7 | La comida cortaba el nombre a media palabra | Recorte a 40 letras | Alimentos completos y "y 2 más" | visual |
| 8 | El Jardín vacío presumía "mejor día (0 %)" | | Dice que aún no hay días con avance | visual |
| 9 | 4 campos sin etiqueta para lector de pantalla | | `aria-label` | `scripts/auditoria.mjs` |
| 10 | Las pruebas de producción no corrían | El ayudante `sb.py` ya no servía como módulo | Sirve como comando y como módulo | 29 + 54 + 18 pasan |

También: los archivos con hash se guardan un año en el navegador (`vercel.json`).

## Revisado y sano

- Servidor: ninguna función abierta a anónimos, todas con `search_path` fijo, las de amigos y retos comprueban quién eres. Aislamiento entre cuentas 29 de 29, amigos 54 de 54, retos 18 de 18.
- Avisos: el cron corrió 864 de 864 veces y respondió 200; los avisos de dormir y entreno sí salen.
- Fechas: sin errores de zona horaria (todo con mediodía local).
- Dependencias: cero vulnerabilidades.
- iPhone: ningún campo provoca zoom, zona segura y movimiento reducido cubiertos.
- Cero `innerHTML`; timers y listeners se limpian.

## Riesgos anotados, sin tocar

- Si alguien prende `socialListo`, `avisos-sw.js` de Kiki y `sw.js` se pelean el mismo alcance y se borran la caché uno al otro.
- Lo que queda de lentitud con un año es lineal y repartido (`dayScore`, `tasksFor`). `dayScore` no se cacheó porque pasa por el coach y podría leer la hora.
- Protección de contraseñas filtradas en Supabase Auth: apagada (decisión de Gael, puede pedir plan Pro).

## Herramientas nuevas para la próxima auditoría

- `node scripts/auditoria.mjs <carpeta>`: todas las secciones, 320 y 390 px, día y noche. Consola, desborde, puntuación, accesibilidad, zoom y contraste. `VACIO=1` para un amigo recién llegado.
- `pnpm build && node scripts/sin_senal.mjs <png>`
- `node scripts/carga_pesada.mjs` (`DIAS=7` da la línea base, `PERFIL=1` dice qué funciones pesan)
- `node scripts/cambio_de_dia.mjs`
