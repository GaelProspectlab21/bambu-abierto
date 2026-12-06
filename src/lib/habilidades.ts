/**
 * v14 · Habilidades para principiantes (voto de Gael: "más y mejores progresiones para principiantes").
 * Junta lo de Ricardo (handstand por intentos y una guía de cada habilidad) con escaleras desde cero.
 * Cada paso dice cómo se hace y cuándo pasar al siguiente. Se avanza a mano, nunca solo: tú decides
 * cuando ya sale con técnica. Las escaleras siguen el orden clásico de calistenia (de lo asistido a lo libre).
 */
/**
 * `img` es la referencia del paso (un id de lib/exercises.ts: foto o dibujo técnico). `parecido` dice en qué
 * cambia cuando la imagen no es idéntica al paso; si falta, vale la nota propia de esa imagen.
 */
export type Paso = { nombre: string; meta: string; como: string[]; listo: string; intentos?: boolean; img: string; parecido?: string }
export type Habilidad = { id: string; nombre: string; para: string; pasos: Paso[] }

export const HABILIDADES: Habilidad[] = [
  { id: 'pino', nombre: 'Handstand', para: 'Hombros fuertes y equilibrio de cabeza', pasos: [
    { nombre: 'Cuerpo hueco', meta: '3 series de 20 s', como: ['Boca arriba, espalda baja pegada al piso.', 'Brazos y piernas estirados y un poco despegados.', 'Si la espalda se despega, dobla las rodillas.'], listo: 'Aguantas 30 s sin que la espalda se despegue.', img: 'hollow' },
    { nombre: 'Pica con pies en silla', meta: '3 series de 20 s', como: ['Manos en el piso y pies en una silla firme.', 'Camina con las manos hacia la silla hasta que la cadera quede arriba de tus hombros.', 'Empuja el piso, como si quisieras alejarlo.'], listo: 'Aguantas 30 s con los brazos rectos.', img: 'pike-elevated', parecido: 'Quédate arriba en la V, sin bajar la cabeza.' },
    { nombre: 'Espalda a la pared', meta: '5 intentos de 20 s', como: ['Manos a un palmo de la pared, patea suave con una pierna.', 'Talones a la pared, mirada entre las manos.', 'Para bajar, una pierna primero, sin caer de golpe.'], listo: 'Subes a la primera y aguantas 30 s.', intentos: true, img: 'handstand-wall' },
    { nombre: 'Pecho a la pared', meta: '5 intentos de 30 s', como: ['Empieza en lagartija con los pies contra la pared.', 'Camina con los pies hacia arriba y acerca las manos hasta un palmo.', 'Hombros hacia las orejas, costillas adentro, glúteos apretados.'], listo: 'Aguantas 45 s con el cuerpo recto.', intentos: true, img: 'handstand-chest' },
    { nombre: 'Despegar los pies', meta: '5 intentos', como: ['Sube con el pecho hacia la pared.', 'Despega una punta y luego las dos, de 1 a 5 s.', 'Si te vas hacia afuera, aprieta los dedos contra el piso.'], listo: 'Despegas las dos y aguantas 5 s.', intentos: true, img: 'handstand-off' },
    { nombre: 'Libre con patada', meta: '5 intentos de 30 s', como: ['Lejos de muebles, en pasto o tapete.', 'Patea suave y busca el punto de equilibrio con los dedos.', 'Para salir, gira la mano y baja de lado como rueda de carro.'], listo: 'Aguantas 10 s sin pared.', intentos: true, img: 'handstand-free' },
  ] },
  { id: 'lagartija', nombre: 'Lagartija', para: 'Pecho, brazos y abdomen', pasos: [
    { nombre: 'En la pared', meta: '3 series de 15', como: ['Manos en la pared a la altura del pecho.', 'Cuerpo recto de la cabeza a los talones.', 'Baja hasta que la nariz casi toque la pared.'], listo: 'Haces 3 series de 20 limpias.', img: 'pushup-wall' },
    { nombre: 'Inclinada en mesa', meta: '3 series de 12', como: ['Manos en una mesa firme o en la barra de la cocina.', 'Codos a 45 grados del cuerpo, no abiertos como T.', 'Pecho a la orilla y empuja.'], listo: 'Haces 3 series de 15.', img: 'pushup-incline' },
    { nombre: 'Inclinada en escalón', meta: '3 series de 10', como: ['Manos en un escalón o en la orilla de la cama.', 'Glúteos apretados para que la cadera no se caiga.'], listo: 'Haces 3 series de 12.', img: 'pushup-incline', parecido: 'Igual, con las manos más bajas: un escalón o la orilla de la cama.' },
    { nombre: 'Negativas', meta: '3 series de 5', como: ['Desde arriba, baja en 3 segundos contados.', 'Al llegar abajo, apoya rodillas y vuelve a subir.'], listo: 'Bajas 5 veces en 3 s sin desplomarte.', img: 'pushup', parecido: 'Solo la bajada, en 3 segundos contados.' },
    { nombre: 'Completa', meta: '3 series de 8', como: ['Manos debajo de los hombros.', 'Baja hasta que el pecho casi toque el piso.', 'Sube con todo el cuerpo al mismo tiempo.'], listo: 'Haces 3 series de 12.', img: 'pushup' },
    { nombre: 'Diamante', meta: '3 series de 8', como: ['Junta índices y pulgares formando un diamante.', 'Codos pegados al cuerpo al bajar.'], listo: 'Haces 3 series de 10.', img: 'pushup-diamond' },
    { nombre: 'Arquero', meta: '3 series de 5 por lado', como: ['Manos muy abiertas.', 'Baja hacia una mano mientras el otro brazo queda recto.'], listo: 'Haces 3 series de 8 por lado.', img: 'pushup', parecido: 'Arquero: manos muy abiertas, bajas hacia una mano y el otro brazo queda recto.' },
  ] },
  { id: 'dominada', nombre: 'Dominada', para: 'Espalda y agarre. Necesitas barra o mesa firme', pasos: [
    { nombre: 'Remo bajo la mesa', meta: '3 series de 8', como: ['Acuéstate bajo una mesa muy firme y toma la orilla.', 'Cuerpo recto, jala el pecho hacia la mesa.', 'Si es difícil, dobla las rodillas.'], listo: 'Haces 3 series de 12.', img: 'row-table' },
    { nombre: 'Colgarte activo', meta: '3 series de 20 s', como: ['Cuélgate de la barra con los brazos rectos.', 'Baja los hombros, lejos de las orejas.'], listo: 'Aguantas 40 s.', img: 'pullup', parecido: 'Solo la posición de abajo: colgado, con los hombros lejos de las orejas.' },
    { nombre: 'Escápulas', meta: '3 series de 8', como: ['Colgado, sube el cuerpo solo bajando los hombros.', 'Los codos no se doblan.'], listo: 'Haces 3 series de 12.', img: 'pullup', parecido: 'Solo los primeros centímetros: subes bajando los hombros, sin doblar los codos.' },
    { nombre: 'Negativas', meta: '3 series de 4', como: ['Sube con un salto o una silla hasta tener la barbilla arriba.', 'Baja en 5 segundos contados.'], listo: 'Bajas 5 veces en 5 s.', img: 'pullup-negative' },
    { nombre: 'Asistida', meta: '3 series de 5', como: ['Un pie en una silla te ayuda solo lo necesario.', 'Barbilla arriba de la barra en cada una.'], listo: 'Haces 3 series de 8.', img: 'pullup', parecido: 'Igual, con un pie en una silla que te ayuda.' },
    { nombre: 'Completa', meta: '3 series de 3', como: ['Desde colgado, jala hasta pasar la barbilla.', 'Baja completo, brazos rectos, sin balancearte.'], listo: 'Haces 3 series de 6.', img: 'pullup' },
  ] },
  { id: 'lsit', nombre: 'L sit', para: 'Abdomen y brazos. Con dos sillas o paralelas', pasos: [
    { nombre: 'Compresión sentado', meta: '3 series de 10', como: ['Sentado con piernas estiradas y manos junto a las rodillas.', 'Levanta las piernas sin ayudarte con las manos.'], listo: 'Haces 3 series de 15.', img: 'compression' },
    { nombre: 'Apoyo con brazos rectos', meta: '3 series de 20 s', como: ['Manos en dos sillas firmes, pies en el piso.', 'Empuja hasta que los hombros bajen y los brazos queden rectos.'], listo: 'Aguantas 30 s con los pies levantados.', img: 'tuck-lsit', parecido: 'Quédate en el apoyo: brazos rectos y hombros abajo.' },
    { nombre: 'Rodillas al pecho', meta: '3 series de 10 s', como: ['En las sillas, sube las rodillas al pecho.', 'Hombros abajo, lejos de las orejas.'], listo: 'Aguantas 15 s.', intentos: true, img: 'tuck-lsit' },
    { nombre: 'Una pierna estirada', meta: '3 series de 8 s', como: ['Rodillas arriba y estira una pierna.', 'Alterna la pierna en cada serie.'], listo: 'Aguantas 10 s con cada pierna.', intentos: true, img: 'lsit-one' },
    { nombre: 'L sit', meta: '3 series de 10 s', como: ['Las dos piernas estiradas al frente, a la altura de la cadera.', 'Puntas estiradas y rodillas bloqueadas.'], listo: 'Aguantas 15 s.', intentos: true, img: 'lsit' },
  ] },
  { id: 'ranita', nombre: 'Ranita', para: 'Equilibrio en manos, la puerta a todo lo demás', pasos: [
    { nombre: 'Sentadilla con manos al piso', meta: '3 series de 30 s', como: ['Pies juntos, en cuclillas, manos al piso frente a ti.', 'Dedos abiertos como garra.'], listo: 'Aguantas 45 s cómodo.', img: 'crow', parecido: 'Quédate en la posición de inicio: en cuclillas con las manos al piso.' },
    { nombre: 'Rodillas en los codos', meta: '3 series de 10 s', como: ['Apoya las rodillas en la parte de atrás de los brazos.', 'Inclínate hacia adelante con los pies en el piso.'], listo: 'Sientes el peso en las manos 15 s.', img: 'crow', parecido: 'A medio camino: rodillas sobre los brazos y los pies todavía en el piso.' },
    { nombre: 'Un pie arriba', meta: '5 intentos', como: ['Igual que antes, despega un pie y luego el otro.', 'Mira al frente, no a tus pies. Pon una almohada frente a tu cara.'], listo: 'Despegas los dos 3 s.', intentos: true, img: 'crow', parecido: 'Despega un pie y luego el otro.' },
    { nombre: 'Ranita', meta: '5 intentos de 30 s', como: ['Los dos pies arriba, brazos un poco doblados.', 'Busca el equilibrio con los dedos.'], listo: 'Aguantas 10 s.', intentos: true, img: 'crow' },
    { nombre: 'Ranita larga', meta: '3 series de 20 s', como: ['Ranita con los brazos cada vez más rectos.'], listo: 'Aguantas 30 s.', img: 'crow', parecido: 'Igual, con los brazos cada vez más rectos.' },
  ] },
  { id: 'pistol', nombre: 'Sentadilla a una pierna', para: 'Piernas y equilibrio, ideal para fútbol', pasos: [
    { nombre: 'Sentadilla a caja', meta: '3 series de 10', como: ['Siéntate en una silla y párate sin impulso.', 'Rodillas en la dirección de las puntas.'], listo: 'Haces 3 series de 15.', img: 'squat', parecido: 'Igual, hasta sentarte en una silla y pararte sin impulso.' },
    { nombre: 'Sentadilla profunda', meta: '3 series de 10', como: ['Baja todo lo que puedas con talones en el piso.', 'Pecho arriba.'], listo: 'Haces 3 series de 15 con talones abajo.', img: 'squat' },
    { nombre: 'Búlgara', meta: '3 series de 8 por pierna', como: ['Pie de atrás en una silla.', 'Baja recto, la rodilla de adelante no se va hacia adentro.'], listo: 'Haces 3 series de 12 por pierna.', img: 'split-squat' },
    { nombre: 'A una pierna en caja alta', meta: '3 series de 5 por pierna', como: ['Siéntate en una silla con una pierna estirada al frente.', 'Párate con la otra, despacio.'], listo: 'Haces 3 series de 8 por pierna.', img: 'pistol-box' },
    { nombre: 'A una pierna en caja baja', meta: '3 series de 5 por pierna', como: ['Igual, en un banco más bajo o con cojines.'], listo: 'Haces 3 series de 8 por pierna.', img: 'pistol-box', parecido: 'Igual, con un banco más bajo o cojines.' },
    { nombre: 'Completa', meta: '3 series de 3 por pierna', como: ['Sin caja. Brazos al frente para equilibrar.', 'Si se te va, toma un marco de puerta con una mano.'], listo: 'Haces 3 series de 5 por pierna.', img: 'pistol' },
  ] },
]

export const habilidad = (id: string) => HABILIDADES.find(h => h.id === id)
/** El paso en el que vas (0 si no has empezado), dentro de la escalera. */
export function pasoDe(niveles: Record<string, number> | undefined, h: Habilidad): number {
  return Math.max(0, Math.min(h.pasos.length - 1, niveles?.[h.id] ?? 0))
}
/** Sube o baja un paso. Nunca se sale de la escalera. */
export function moverPaso(niveles: Record<string, number> | undefined, h: Habilidad, delta: 1 | -1): Record<string, number> {
  return { ...(niveles ?? {}), [h.id]: Math.max(0, Math.min(h.pasos.length - 1, pasoDe(niveles, h) + delta)) }
}
/** Brinca directo a un paso: quien ya hace lagartijas no tiene que subir la escalera de una en una. */
export function ponerPaso(niveles: Record<string, number> | undefined, h: Habilidad, k: number): Record<string, number> {
  return { ...(niveles ?? {}), [h.id]: Math.max(0, Math.min(h.pasos.length - 1, Math.round(k))) }
}

/**
 * Cómo se practica un paso, leído de su meta: "3 series de 20 s" (aguantar), "3 series de 8 por pierna"
 * (repeticiones), "5 intentos de 30 s" o solo "5 intentos" (30 s cada uno, como la práctica de Ricardo).
 */
export type PlanPaso = { veces: number; cuanto: number; segundos: boolean; lado: string }
export function planDe(meta: string): PlanPaso {
  const m = /^(\d+) (?:series|intentos)(?: de (\d+)( s)?)?(?: por (lado|pierna))?/.exec(meta)
  if (!m) return { veces: 3, cuanto: 30, segundos: true, lado: '' }
  return { veces: Number(m[1]), cuanto: m[2] ? Number(m[2]) : 30, segundos: !m[2] || !!m[3], lado: m[4] ?? '' }
}

/** La nota con la que se guarda una práctica como actividad; de ahí sale el historial, sin tocar el modelo. */
export const notaPractica = (h: Habilidad, p: Paso) => `Habilidad: ${h.nombre}, ${p.nombre}`
export function practicasDe(activities: { day: string; note?: string }[], h: Habilidad): { veces: number; ultima?: string } {
  const mias = activities.filter(a => a.note?.startsWith(`Habilidad: ${h.nombre}, `))
  return { veces: mias.length, ultima: mias.reduce<string | undefined>((u, a) => !u || a.day > u ? a.day : u, undefined) }
}

/** La mejor habilidad para empezar si nunca has tocado ninguna: la ranita abre la puerta al handstand. */
export function siguienteHabilidad(niveles: Record<string, number> | undefined): Habilidad {
  return HABILIDADES.find(h => niveles?.[h.id] === undefined) ?? HABILIDADES[0]
}

/**
 * Práctica por intentos (de Ricardo): 30 s arriba y 30 s de descanso, varias veces. El último intento no
 * lleva descanso después. `faseDe` dice en qué parte vas según el tiempo que pasó.
 */
export type Intervalo = { arriba: number; descanso: number; intentos: number; total: number }
export type Fase = { fase: 'arriba' | 'descanso' | 'fin'; intento: number; quedan: number; dura: number }
export function intervalo(intentos = 5, arriba = 30, descanso = 30): Intervalo {
  return { arriba, descanso, intentos, total: intentos * arriba + (intentos - 1) * descanso }
}
export function faseDe(iv: Intervalo, segundos: number): Fase {
  if (segundos >= iv.total) return { fase: 'fin', intento: iv.intentos, quedan: 0, dura: 0 }
  const t = Math.max(0, segundos), ciclo = iv.arriba + iv.descanso
  const k = Math.min(iv.intentos - 1, Math.floor(t / ciclo))
  const dentro = t - k * ciclo
  if (dentro < iv.arriba) return { fase: 'arriba', intento: k + 1, quedan: iv.arriba - dentro, dura: iv.arriba }
  return { fase: 'descanso', intento: k + 1, quedan: ciclo - dentro, dura: iv.descanso }
}
