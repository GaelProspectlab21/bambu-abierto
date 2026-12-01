# Para Ricardo: la versión definitiva (30 de noviembre)

Kiki, ya hay **un solo Bambú y un solo link**: https://bambu-personal-gael.vercel.app

Gael votó en tu página "Bambú lado a lado" y con eso se armó la mezcla. Todo está en el PR #8.

## Lo tuyo que entró

- **La barra de abajo:** 4 íconos y Más, con Ajustes adentro. Ahora además cada quien elige cuántos íconos ve (3 a 6) y en qué orden, en Ajustes, "Tu barra de abajo".
- **Finanzas**, con tu formato de datos 1 a 1 (cuenta, movimiento, fijo, ahorro, deuda). A Gael le encantó; le metimos menos fricción: escribes el monto, tocas la categoría y ya quedó. Lo que repites se vuelve un botón de un toque.
- **"Hoy no"** para quitar un ejercicio solo por hoy. Y nuevo: mover el entreno de hoy a otro día si todavía te alcanza la semana.
- **Handstand por intentos y la guía de cada habilidad**, ahora como escaleras para principiantes (handstand, lagartija, dominada, L sit, ranita y sentadilla a una pierna).
- **Tu entrenador musculoso aparte de Brote**, con cinco poses. Lo redibujamos en código, sin imágenes de IA.
- **Brote con volumen y sin cachetes**, y **el logo con la caña alta frente al sol y la hojita en la ú.**
- **Tu botón de Google** (oscuro, tipo píldora) y **registro sin código de invitación**.
- **Comida:** tu semana arriba, tus estadísticas de 7 o 30 días y las comidas por tiempo.

## El estilo nuevo: Caña viva

Buscamos algo que solo Bambú tenga, como la plastilina de Airbnb. Quedó **laca**, como las jícaras de Olinalá: color profundo, una luz y un brillo. Más cinco movimientos propios y tres resortes. Está explicado en [docs/SISTEMA.md](../docs/SISTEMA.md) y en el deck que te pasa Gael. Antes de dibujar o animar algo, léelo.

## Cómo trabajamos desde hoy (en 6 pasos)

1. **Acepta la invitación** de colaborador a `bambu-abierto` (te llegó el 26 de noviembre, sigue pendiente). Sin eso no puedes aprobar los PR de Gael.
2. Clona el repo y rama nueva desde `main`: `ricardo/<lo-que-haces>`.
3. `pnpm install --frozen-lockfile`, cambios, `node checks/features.cjs` y `pnpm build`.
4. Abre el PR. GitHub corre las pruebas y Vercel deja un **link de prueba** en el PR para abrirlo en tu teléfono.
5. Gael lo prueba y lo aprueba (y tú los de él).
6. **Fusionas y en unos dos minutos ya está en el link de los dos.** No hay que desplegar nada a mano.

Una sola nube: Supabase. Si tu cambio necesita guardar algo nuevo en el servidor, platícalo en el PR (va con migración y prueba de aislamiento).

## Tus datos de tu versión

Para traer lo que tienes en tu app de `tuagentedeia.com/bambu`:

1. En tu app: Ajustes, **Descargar respaldo**.
2. En https://bambu-personal-gael.vercel.app crea tu cuenta (ya no pide código).
3. Ajustes, **Restaurar respaldo**, y eliges el archivo. Tus Finanzas entran tal cual porque usan el mismo formato.

Cuando ya estés aquí, conviene que `tuagentedeia.com/bambu` mande al link nuevo, para que nadie siga usando la versión vieja.
