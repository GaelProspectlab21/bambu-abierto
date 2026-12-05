/**
 * Estiramiento diario, armado como lo haría un fisio (4-dic-2026, pedido de Gael: "se siente monótono").
 *
 * Antes eran 12 posturas fijas que solo rotaban el orden, y "Sin ganas" siempre daba las mismas dos.
 * Ahora hay 46 posturas con foto real revisada, y cada sesión se arma con tres reglas:
 *  1. Primero lo que USASTE: lo que entrenaste ayer y hoy, tus deportes y el fútbol (escalar pide antebrazo y
 *     dorsal; el fútbol, cadera, ingle e isquios).
 *  2. Luego el tema del día: siete temas rotan para que en la semana toques todo el cuerpo (Thomas 2018: lo que
 *     cuenta es el tiempo por semana de cada músculo y estirar varios días).
 *  3. Nada repetido de ayer si se puede evitar, y nunca más de dos posturas de la misma zona.
 *
 * Dosis (ACSM, Garber 2011): 10 a 30 s por postura hasta tensión cómoda, juntar unos 60 s por músculo, diario es
 * lo más efectivo. Por eso en la noche cada postura dura 30 s por lado y las dos más importantes van dos veces.
 * En la mañana solo movilidad dinámica (Behm 2016: lo sostenido va al final del día, no antes de moverte).
 * Con agujetas se estira suave: estirar no las quita (Cochrane, Herbert 2011), pero moverse suave se siente mejor.
 *
 * Se guarda como actividad 'other' con la nota "Estiramiento: noche" (igual que el rescate), así que no cambia la
 * forma de ningún registro y los teléfonos viejos y el servidor lo conservan.
 */
import { activeHabits, dateKey, makeId, type Activity, type AppData } from './model'
import { shiftDay } from './progress'
import { musculosDeSerie, type Muscle } from './exercises'
import { cargaDe, cuerpoDeporte, nombreDeporte } from './deportes'

export type StretchWhen = 'manana' | 'noche'
export type Zone = 'cuello' | 'hombros' | 'pecho' | 'dorsal' | 'espalda_alta' | 'antebrazo' | 'brazos' | 'espalda_baja' | 'cadera' | 'gluteos' | 'isquios' | 'cuadriceps' | 'aductores' | 'pantorrillas'
/** pos: 0 de pie, 1 en cuatro puntos o hincado, 2 sentado, 3 acostado. La noche baja al piso; la mañana se levanta. */
export type StretchMove = {
  name: string; how: string; steps?: string[]; feel?: string; tip?: string; seconds: number; sides?: boolean; photo: string; frame?: 0 | 1
  muscle: string; why: string; kind: 'dynamic' | 'static'; evidence: string; zone: Zone; also?: Zone[]; pos: 0 | 1 | 2 | 3
}
export type StretchStep = StretchMove & { side?: 'Lado izquierdo' | 'Lado derecho'; round: number; suave?: boolean }

export const ZONA_NOMBRE: Record<Zone, string> = {
  cuello: 'cuello', hombros: 'hombros', pecho: 'pecho', dorsal: 'dorsales', espalda_alta: 'espalda alta', antebrazo: 'antebrazos', brazos: 'brazos',
  espalda_baja: 'espalda baja', cadera: 'cadera', gluteos: 'glúteos', isquios: 'isquios', cuadriceps: 'cuádriceps', aductores: 'ingle', pantorrillas: 'pantorrillas',
}

const D = 'stretch-dynamic', S = 'stretch-dose'
/** Movilidad para despertar: todo en movimiento, rango cómodo, sin rebotes. 30 s por postura (por lado si aplica). */
const MANANA: StretchMove[] = [
  { name: 'Gato suave', zone: 'espalda_baja', also: ['espalda_alta'], pos: 1, steps: ['Ponte en cuatro patas: manos bajo los hombros, rodillas bajo la cadera.', 'Suelta el aire y empuja el piso con las manos: la espalda sube como gato enojado.', 'Toma aire y regresa a la espalda plana. Repite lento.'], feel: 'el centro de la espalda, como si se despegara', how: 'En cuatro puntos, redondea un poco la espalda y vuelve al centro. No hundas la cintura ni fuerces el cuello.', seconds: 30, photo: 'gato', muscle: 'Espalda', why: 'Recorre un rango cómodo al despertar.', kind: 'dynamic', evidence: D },
  { name: 'Círculos de cadera con apoyo', zone: 'cadera', also: ['gluteos'], pos: 0, steps: ['Párate de lado a una pared y apoya una mano.', 'Sube la rodilla de afuera a la altura de la cadera.', 'Dibuja con la rodilla un círculo del tamaño de un plato, lento. El cuerpo no se mueve, solo la pierna.'], feel: 'la cadera, por dentro de la articulación', how: 'Sujétate de una pared firme. Levanta una rodilla y dibuja círculos pequeños, sin girar la cintura.', seconds: 30, sides: true, photo: 'cadera', muscle: 'Glúteos y cadera', why: 'Practica el movimiento de la cadera con control.', kind: 'dynamic', evidence: D },
  { name: 'Círculos de tobillo', zone: 'pantorrillas', pos: 0, steps: ['Apóyate en la pared y levanta un pie un poquito del piso.', 'Dibuja círculos con la punta del pie, como si pintaras con el dedo gordo.', 'A la mitad cambia de sentido.'], feel: 'el tobillo y la pantorrilla', how: 'Con apoyo firme, levanta un poco el pie y dibuja círculos lentos. Cambia de sentido a la mitad.', seconds: 30, sides: true, photo: 'tobillo', muscle: 'Pantorrillas', why: 'Mueve el tobillo antes de caminar o correr.', kind: 'dynamic', evidence: D },
  { name: 'Círculos de brazos', zone: 'hombros', pos: 0, how: 'Abre los brazos y haz círculos pequeños. Cambia de sentido a la mitad, sin subir los hombros.', steps: ['Párate derecho y abre los brazos a los lados, a la altura de los hombros.', 'Haz círculos pequeños hacia adelante, como si dibujaras monedas.', 'A la mitad cambia hacia atrás. Los hombros lejos de las orejas.'], feel: 'los hombros, por dentro', seconds: 30, photo: 'brazos', muscle: 'Hombros', why: 'Prepara el movimiento de los brazos.', kind: 'dynamic', evidence: D },
  { name: 'Apertura de pecho', zone: 'pecho', also: ['hombros'], pos: 0, how: 'Abre y cierra los brazos despacio, como un abrazo. Quédate en un rango fácil, sin lanzarlos hacia atrás.', steps: ['Brazos al frente a la altura del pecho.', 'Ábrelos despacio hacia atrás hasta sentir el pecho, sin lanzarlos.', 'Ciérralos como si abrazaras a alguien. Repite con la respiración.'], feel: 'el pecho y el frente del hombro', seconds: 30, photo: 'pecho', muscle: 'Pecho', why: 'Mueve los hombros sin sostener tensión.', kind: 'dynamic', evidence: D },
  { name: 'Balanceo corto de pierna', zone: 'isquios', also: ['cadera'], pos: 0, steps: ['Apóyate de lado en la pared.', 'Balancea la pierna de afuera adelante y atrás como péndulo, relajada.', 'Que suba poquito: no es patada. La espalda se queda derecha.'], feel: 'atrás del muslo al ir adelante, y al frente de la cadera al ir atrás', how: 'Con apoyo firme, mueve la pierna adelante y atrás lentamente. No busques altura ni arquees la cintura.', seconds: 30, sides: true, photo: 'pierna', muscle: 'Isquiotibiales y flexores de cadera', why: 'Prepara la cadera para moverse.', kind: 'dynamic', evidence: D },
  { name: 'Círculos suaves de hombros', zone: 'cuello', also: ['hombros'], pos: 0, how: 'Deja los brazos sueltos y rueda los hombros despacio, hacia atrás y luego hacia adelante.', steps: ['Brazos sueltos a los lados.', 'Sube los hombros a las orejas, llévalos atrás y bájalos: un círculo lento.', 'A la mitad cambia de sentido.'], feel: 'arriba de los hombros y la base del cuello', seconds: 30, photo: 'hombros', muscle: 'Hombros y cuello', why: 'Suelta la tensión de dormir.', kind: 'dynamic', evidence: D },
  { name: 'El mejor estiramiento del mundo', zone: 'cadera', also: ['isquios', 'espalda_alta'], pos: 1, steps: ['Da un paso largo al frente y baja a un desplante. La rodilla de atrás puede tocar el piso.', 'Pon la mano del lado de adentro en el piso, junto al pie de adelante, y baja el codo hacia el tobillo.', 'Gira el pecho y sube ese brazo al techo, siguiéndolo con la mirada. Regresa y repite lento.'], feel: 'el frente de la cadera de atrás y la espalda alta al girar', how: 'Desplante largo, codo hacia el tobillo de adelante y luego abre el brazo al techo girando el pecho.', tip: 'Así lo ponen los fisios en el calentamiento de futbolistas: cadera, isquio y espalda en una sola postura.', seconds: 30, sides: true, photo: 'worlds', muscle: 'Cadera, isquios y espalda alta', why: 'Despierta tres zonas a la vez antes de moverte.', kind: 'dynamic', evidence: D },
  { name: 'Gusano', zone: 'isquios', also: ['hombros'], pos: 0, steps: ['De pie, baja las manos al piso. Dobla las rodillas lo que necesites.', 'Camina con las manos hacia adelante hasta quedar en plancha.', 'Ahora camina con los pies hacia las manos, con pasos cortos, y vuelve a empezar.'], feel: 'atrás de las piernas y los hombros', how: 'De pie a plancha caminando con las manos, y de regreso caminando con los pies. Lento.', seconds: 30, photo: 'gusano', muscle: 'Isquios, hombros y abdomen', why: 'Calienta todo el cuerpo sin impacto.', kind: 'dynamic', evidence: D },
  { name: 'Círculos de muñecas', zone: 'antebrazo', pos: 0, steps: ['Brazos al frente o a los lados, puños suaves.', 'Dibuja círculos con las muñecas, lento, en todo el rango que tengas.', 'A la mitad cambia de sentido. Abre y cierra las manos al final.'], feel: 'las muñecas y el antebrazo', how: 'Círculos lentos con las muñecas, cambiando de sentido a la mitad.', tip: 'Antes de lagartijas, handstands o escalar, tus muñecas lo agradecen.', seconds: 30, photo: 'munecas', frame: 0, muscle: 'Muñecas y antebrazos', why: 'Las muñecas cargan todo tu peso en lagartijas y handstands.', kind: 'dynamic', evidence: D },
  { name: 'Balanceo lateral de pierna', zone: 'aductores', also: ['gluteos'], pos: 0, steps: ['Párate de frente a una silla o pared y apóyate con las manos.', 'Balancea una pierna de lado a lado frente a ti, como péndulo.', 'Que suba poco y el tronco no se mueva.'], feel: 'la ingle al cruzar y el costado de la cadera al abrir', how: 'De frente a un apoyo, balancea una pierna de lado a lado, relajada.', seconds: 30, sides: true, photo: 'lateral', muscle: 'Ingle y cadera', why: 'Prepara la ingle para cambios de dirección.', kind: 'dynamic', evidence: D },
  { name: 'Pie junto a la mano', zone: 'aductores', also: ['cadera'], pos: 1, steps: ['Ponte en plancha con los brazos estirados.', 'Lleva un pie por fuera de la mano del mismo lado. Deja que la cadera baje un poco.', 'Regresa a plancha y cambia de pierna. Lento, sin brincar.'], feel: 'la ingle y el frente de la cadera', how: 'Desde plancha, lleva un pie junto a la mano, regresa y cambia.', seconds: 30, photo: 'pie-mano', muscle: 'Ingle y cadera', why: 'Abre la cadera con el abdomen trabajando.', kind: 'dynamic', evidence: D },
  { name: 'Giro de espalda en silla', zone: 'espalda_alta', pos: 2, steps: ['Siéntate en una silla con los pies firmes en el piso.', 'Pon las manos detrás de la cabeza y abre los codos.', 'Gira el pecho a un lado y luego al otro, lento. La cadera no se mueve.'], feel: 'la espalda alta, entre los omóplatos', how: 'Sentado, manos detrás de la cabeza, gira el pecho de lado a lado con la cadera quieta.', seconds: 30, photo: 'giro-silla', muscle: 'Espalda alta', why: 'La espalda alta se pone rígida de estar sentado.', kind: 'dynamic', evidence: D },
  { name: 'Inclinación lateral', zone: 'dorsal', also: ['espalda_baja'], pos: 0, steps: ['Párate con los pies a lo ancho de la cadera.', 'Sube un brazo por encima de la cabeza.', 'Inclínate hacia el lado contrario, regresa y cambia de brazo. Ritmo lento.'], feel: 'el costado, desde la cadera hasta la axila', how: 'Brazo arriba, inclínate al lado contrario y regresa. Alterna.', seconds: 30, photo: 'costado', muscle: 'Dorsales y costados', why: 'Alarga el costado que acortas al jalar.', kind: 'dynamic', evidence: D },
  { name: 'Crecer hacia el techo', zone: 'hombros', also: ['dorsal'], pos: 0, steps: ['Entrelaza los dedos y sube los brazos por encima de la cabeza, palmas al techo.', 'Ponte de puntitas y crece lo más alto que puedas mientras tomas aire.', 'Baja los talones al soltar el aire. Repite.'], feel: 'los costados, los hombros y la espalda', how: 'Dedos entrelazados arriba, de puntitas al tomar aire y abajo al soltarlo.', seconds: 30, photo: 'techo', frame: 1, muscle: 'Hombros y espalda', why: 'Un estiramiento de todo el cuerpo para arrancar.', kind: 'dynamic', evidence: D },
  { name: 'Molino acostado', zone: 'espalda_baja', also: ['gluteos', 'isquios'], pos: 3, steps: ['Acuéstate boca arriba con los brazos en cruz.', 'Sube una pierna estirada hacia el techo, hasta donde puedas sin doblarla mucho.', 'Bájala cruzando hacia la mano contraria, solo hasta donde los hombros sigan pegados al piso. Regresa.'], feel: 'la espalda baja y el costado de la cadera', how: 'Boca arriba, brazos en cruz: sube una pierna y crúzala hacia la mano contraria sin despegar los hombros.', seconds: 30, sides: true, photo: 'molino', muscle: 'Espalda baja y cadera', why: 'Mueve la columna en giro, acostado y seguro.', kind: 'dynamic', evidence: D },
  { name: 'Círculos de cadera en cuatro puntos', zone: 'cadera', also: ['gluteos'], pos: 1, steps: ['En cuatro puntos, espalda plana.', 'Despega una rodilla y dibuja círculos grandes con ella: adelante, a un lado, atrás.', 'Cambia de sentido a la mitad. La espalda no se tuerce.'], feel: 'la cadera y la nalga', how: 'En cuatro puntos, círculos lentos con una rodilla, sin torcer la espalda.', seconds: 30, sides: true, photo: 'cadera4', muscle: 'Cadera y glúteos', why: 'Recorre toda la cadera, clave para patear y correr.', kind: 'dynamic', evidence: D },
  { name: 'Giro de tronco de pie', zone: 'espalda_alta', also: ['espalda_baja'], pos: 0, steps: ['De pie, manos en la cintura, rodillas un poco sueltas.', 'Gira el pecho y la cabeza hacia un lado, lento.', 'Regresa al centro y gira al otro lado. La cadera mira al frente.'], feel: 'la espalda alta y los costados', how: 'Manos en la cintura, gira el pecho de un lado al otro con la cadera al frente.', seconds: 30, photo: 'giro-pie', muscle: 'Espalda', why: 'Despierta el giro de la columna.', kind: 'dynamic', evidence: D },
  { name: 'Puente vértebra por vértebra', zone: 'espalda_baja', also: ['gluteos'], pos: 3, steps: ['Boca arriba, rodillas dobladas y pies en el piso.', 'Aprieta la nalga y sube la cadera despegando la espalda poco a poco, de abajo hacia arriba.', 'Baja igual de lento, vértebra por vértebra.'], feel: 'las nalgas y la espalda baja', how: 'Sube la cadera despegando la espalda poco a poco y baja igual de lento.', seconds: 30, photo: 'puente', muscle: 'Glúteos y espalda baja', why: 'Despierta los glúteos y mueve la espalda baja.', kind: 'dynamic', evidence: D },
  { name: 'Desplante que abre la cadera', zone: 'cadera', also: ['cuadriceps'], pos: 0, steps: ['Da un paso largo al frente.', 'Baja la rodilla de atrás hacia el piso sin tocarlo y aprieta la nalga de esa pierna.', 'Sube y repite lento. A la mitad del tiempo cambia de pierna.'], feel: 'el frente de la cadera de la pierna de atrás', how: 'Paso largo, baja apretando la nalga de atrás y sube. Lento.', seconds: 30, sides: true, photo: 'desplante', muscle: 'Flexores de cadera', why: 'Abre la cadera que se cierra de estar sentado.', kind: 'dynamic', evidence: D },
]

/** Posturas sostenidas para cerrar el día: 30 s por lado, tensión cómoda, respirando lento. */
const NOCHE: StretchMove[] = [
  { name: 'Flexor de cadera', zone: 'cadera', also: ['cuadriceps'], pos: 1, steps: ['Hinca una rodilla en una almohada. El otro pie va adelante, plano, con la rodilla en ángulo recto.', 'Aprieta la nalga de la pierna que está en el piso, como si guardaras una moneda.', 'Sin arquear la espalda, mueve la cadera unos centímetros hacia adelante y quédate ahí.'], feel: 'el frente de la cadera de la pierna que está en el piso', how: 'Apoya la rodilla en algo suave. Aprieta el glúteo y mueve apenas la cadera adelante, sin arquear la espalda.', seconds: 30, sides: true, photo: 'flexor', frame: 1, muscle: 'Flexores de cadera', why: 'Trabaja su flexibilidad después del fútbol.', kind: 'static', evidence: S },
  { name: 'Isquiotibiales acostado', zone: 'isquios', pos: 3, steps: ['Acuéstate boca arriba con las dos rodillas dobladas.', 'Sube una pierna y abrázala con las manos detrás del muslo, no del pie.', 'Estira la rodilla poco a poco hasta sentir tensión. Si no llegas a recta, perfecto, ahí te quedas.'], feel: 'atrás del muslo, nunca atrás de la rodilla', how: 'Boca arriba, sujeta detrás del muslo y extiende la rodilla hasta tensión cómoda. No la bloquees ni jales el pie.', tip: 'Truco de fisio: empuja 5 segundos el muslo contra tus manos sin moverte, suelta el aire y vas a llegar un poquito más lejos.', seconds: 30, sides: true, photo: 'isquios', frame: 1, muscle: 'Isquiotibiales', why: 'Practica flexibilidad sin doblar la espalda baja.', kind: 'static', evidence: S },
  { name: 'Glúteo en figura 4', zone: 'gluteos', pos: 3, steps: ['Boca arriba, rodillas dobladas y pies en el piso.', 'Cruza un tobillo encima de la otra rodilla: tus piernas forman un 4.', 'Pasa las manos detrás del muslo de abajo y jálalo hacia tu pecho, despacio.'], feel: 'la nalga de la pierna cruzada', how: 'Boca arriba, tobillo sobre el muslo contrario. Acerca suavemente las piernas sujetando detrás del muslo. No empujes la rodilla.', seconds: 30, sides: true, photo: 'gluteo', frame: 1, muscle: 'Glúteos', why: 'Trabaja la flexibilidad de la parte posterior de la cadera.', kind: 'static', evidence: S },
  { name: 'Cuádriceps de lado', zone: 'cuadriceps', pos: 3, steps: ['Acuéstate de lado con la cabeza apoyada en tu brazo de abajo.', 'Dobla la rodilla de arriba y toma ese pie o tobillo con la mano.', 'Lleva el talón hacia tu nalga sin jalar fuerte. Las rodillas juntas y la cadera quieta.'], feel: 'el frente del muslo de arriba', how: 'Acostado de lado, toma el pie de arriba sin jalar fuerte. Mantén la cintura quieta. Si molesta la rodilla, salta esta postura.', seconds: 30, sides: true, photo: 'cuadriceps', frame: 1, muscle: 'Cuádriceps', why: 'Trabaja la flexibilidad del frente del muslo.', kind: 'static', evidence: S },
  { name: 'Mariposa cómoda', zone: 'aductores', pos: 2, steps: ['Siéntate y junta las plantas de los pies, con los talones a un paso de ti.', 'Toma tus pies con las manos y siéntate derecho, como si te jalaran de la cabeza.', 'Deja que las rodillas caigan solas. No las empujes.'], feel: 'la parte de adentro de los muslos', how: 'Sentado, junta las plantas de los pies como en la primera foto. Espalda cómoda. Deja las rodillas libres, sin empujarlas con manos ni codos.', seconds: 30, photo: 'aductores', frame: 0, muscle: 'Aductores', why: 'Trabaja la flexibilidad de la cara interna del muslo.', kind: 'static', evidence: S },
  { name: 'Postura del niño', zone: 'espalda_baja', also: ['dorsal'], pos: 1, steps: ['Hínate y siéntate sobre tus talones.', 'Inclínate hacia adelante hasta apoyar la frente en el piso o en una almohada.', 'Estira los brazos al frente y respira lento, inflando la espalda.'], feel: 'la espalda baja y los costados', how: 'Lleva la cadera hacia los talones solo hasta donde sea cómodo y respira. No fuerces la espalda. Si molesta la rodilla, salta esta postura.', seconds: 30, photo: 'nino', frame: 0, muscle: 'Espalda', why: 'Permite una postura suave al terminar el día.', kind: 'static', evidence: S },
  { name: 'Dorsal en la pared', zone: 'dorsal', also: ['hombros'], pos: 0, steps: ['Párate de frente a una pared y apoya un antebrazo arriba de tu cabeza.', 'Da un paso atrás y deja caer el pecho hacia la pared.', 'Lleva la cadera un poco hacia atrás y respira. El codo se queda en la pared.'], feel: 'el costado, debajo de la axila', how: 'Antebrazo en la pared arriba de tu cabeza, paso atrás y pecho hacia la pared.', tip: 'Si escalas o haces dominadas, este es tu estiramiento: el dorsal es el músculo que más jala.', seconds: 30, sides: true, photo: 'dorsal-pared', frame: 0, muscle: 'Dorsales', why: 'Alarga el músculo que trabaja en cada jalón.', kind: 'static', evidence: S },
  { name: 'Dorsal acostado de lado', zone: 'dorsal', pos: 3, steps: ['Acuéstate de lado con las rodillas un poco dobladas.', 'Estira el brazo de arriba por encima de tu cabeza, en línea con el cuerpo.', 'Alárgalo lejos de tus pies, como si quisieras tocar la pared de enfrente.'], feel: 'todo el costado de arriba', how: 'De lado, brazo de arriba estirado sobre la cabeza, alargándolo lejos de los pies.', seconds: 30, sides: true, photo: 'dorsal-suelo', frame: 1, muscle: 'Dorsales y costado', why: 'Estira el costado acostado, ideal antes de dormir.', kind: 'static', evidence: S },
  { name: 'Costado en silla', zone: 'dorsal', also: ['espalda_baja'], pos: 2, steps: ['Siéntate en una silla con los pies firmes.', 'Sube un brazo por encima de la cabeza.', 'Inclínate hacia el lado contrario y quédate. Las dos nalgas pegadas a la silla.'], feel: 'el costado del brazo que está arriba', how: 'Sentado, brazo arriba, inclínate al lado contrario sin despegar las nalgas.', seconds: 30, sides: true, photo: 'dorsal-silla', frame: 0, muscle: 'Dorsales y costado', why: 'Alarga el costado sin cargar las rodillas.', kind: 'static', evidence: S },
  { name: 'Hombro cruzado', zone: 'hombros', also: ['espalda_alta'], pos: 0, steps: ['Cruza un brazo estirado frente a tu pecho.', 'Sujétalo arriba del codo con la otra mano, nunca del codo mismo.', 'Acércalo a tu pecho sin subir el hombro.'], feel: 'la parte de atrás del hombro', how: 'Brazo cruzado frente al pecho, sujeto arriba del codo, sin subir el hombro.', seconds: 30, sides: true, photo: 'hombro-cruzado', frame: 1, muscle: 'Hombro de atrás', why: 'La parte de atrás del hombro se acorta con lagartijas y lanzamientos.', kind: 'static', evidence: S },
  { name: 'Tríceps detrás de la cabeza', zone: 'brazos', also: ['dorsal'], pos: 0, steps: ['Sube un brazo y dobla el codo para que la mano caiga entre tus omóplatos.', 'Con la otra mano empuja suave el codo hacia atrás.', 'Cabeza derecha, no la agaches.'], feel: 'atrás del brazo y el costado', how: 'Mano entre los omóplatos y la otra empuja suave el codo. Cabeza derecha.', seconds: 30, sides: true, photo: 'triceps', frame: 1, muscle: 'Tríceps', why: 'El tríceps trabaja en cada lagartija y fondo.', kind: 'static', evidence: S },
  { name: 'Antebrazos en cuatro puntos', zone: 'antebrazo', pos: 1, steps: ['Ponte en cuatro puntos.', 'Gira las manos para que los dedos apunten hacia tus rodillas, palmas pegadas al piso.', 'Lleva la cadera un poco hacia atrás hasta sentir la parte de abajo del antebrazo.'], feel: 'la parte de abajo del antebrazo', how: 'En cuatro puntos, dedos hacia las rodillas y cadera un poco atrás.', tip: 'Si la muñeca molesta, apoya menos peso. Para escaladores y handstands es obligatoria.', seconds: 30, photo: 'antebrazo', frame: 1, muscle: 'Antebrazos y muñecas', why: 'Los flexores del antebrazo son los que más se cansan al agarrar y al escalar.', kind: 'static', evidence: S },
  { name: 'Bíceps con manos atrás', zone: 'brazos', also: ['pecho', 'hombros'], pos: 0, steps: ['Entrelaza los dedos detrás de la espalda.', 'Estira los brazos y saca el pecho.', 'Sube un poco las manos, solo hasta sentir el frente de los brazos.'], feel: 'el frente de los brazos y el pecho', how: 'Dedos entrelazados atrás, brazos estirados, pecho afuera y manos un poco arriba.', seconds: 30, photo: 'biceps', frame: 1, muscle: 'Bíceps y pecho', why: 'Abre lo que cierran los jalones y el celular.', kind: 'static', evidence: S },
  { name: 'Cuello de lado', zone: 'cuello', pos: 0, steps: ['Párate o siéntate derecho, hombros abajo.', 'Lleva la oreja hacia el hombro sin subir el hombro.', 'La mano de ese lado solo acompaña la cabeza, sin jalar. El hombro contrario baja.'], feel: 'el costado del cuello', how: 'Oreja al hombro, la mano solo acompaña. El otro hombro baja.', tip: 'Si sientes hormigueo en el brazo, suelta: eso ya no es estiramiento.', seconds: 30, sides: true, photo: 'cuello', frame: 1, muscle: 'Cuello', why: 'Tu cuello entrena con torso: también necesita soltarse.', kind: 'static', evidence: S },
  { name: 'Abrazo al frente', zone: 'espalda_alta', pos: 0, steps: ['Entrelaza las manos al frente con los brazos estirados.', 'Empuja las manos lejos de ti.', 'Redondea la espalda alta, como si abrazaras un barril, y baja un poco la cabeza.'], feel: 'entre los omóplatos', how: 'Manos entrelazadas al frente, empújalas lejos y redondea la espalda alta.', seconds: 30, photo: 'espalda-alta', frame: 1, muscle: 'Espalda alta', why: 'Suelta los músculos que juntan los omóplatos al remar.', kind: 'static', evidence: S },
  { name: 'Pantorrilla en la pared', zone: 'pantorrillas', pos: 0, steps: ['Pon las manos en la pared.', 'Lleva una pierna atrás estirada, con el talón pegado al piso y el pie apuntando derecho.', 'Inclina la cadera hacia la pared hasta sentir la pantorrilla.'], feel: 'la pantorrilla de la pierna de atrás', how: 'Manos en la pared, pierna de atrás estirada, talón abajo y cadera hacia la pared.', tip: 'El pie apunta derecho, no hacia afuera, o la tensión se escapa.', seconds: 30, sides: true, photo: 'pantorrilla', frame: 0, muscle: 'Pantorrillas', why: 'La pantorrilla trabaja en cada carrera y salto.', kind: 'static', evidence: S },
  { name: 'Sóleo con rodilla doblada', zone: 'pantorrillas', pos: 0, steps: ['Párate con un pie adelante y otro atrás, a un paso corto.', 'Dobla las dos rodillas sin despegar el talón de atrás.', 'Baja hasta sentir la parte baja de la pantorrilla, cerca del tobillo.'], feel: 'la parte baja de la pantorrilla, cerca del tendón', how: 'Paso corto, dobla las dos rodillas sin despegar el talón de atrás.', seconds: 30, sides: true, photo: 'soleo', frame: 0, muscle: 'Sóleo y tendón de Aquiles', why: 'El músculo de abajo de la pantorrilla, el que más trabaja al correr.', kind: 'static', evidence: S },
  { name: 'Rodillas al pecho', zone: 'espalda_baja', also: ['gluteos'], pos: 3, steps: ['Acuéstate boca arriba.', 'Abraza tus dos rodillas y acércalas al pecho.', 'Respira lento. Si quieres, mécete un poquito de lado a lado.'], feel: 'la espalda baja', how: 'Boca arriba, abraza las dos rodillas al pecho y respira.', seconds: 30, photo: 'rodillas-pecho', frame: 1, muscle: 'Espalda baja', why: 'Una de las mejores para soltar antes de dormir.', kind: 'static', evidence: S },
  { name: 'Una rodilla al pecho', zone: 'gluteos', also: ['espalda_baja', 'cadera'], pos: 3, steps: ['Boca arriba con las dos piernas estiradas.', 'Abraza una rodilla y acércala al pecho.', 'La otra pierna se queda estirada y pesada en el piso.'], feel: 'la nalga de la pierna doblada y el frente de la cadera de la estirada', how: 'Boca arriba, una rodilla al pecho y la otra pierna estirada en el piso.', seconds: 30, sides: true, photo: 'rodilla-pecho', frame: 1, muscle: 'Glúteos y cadera', why: 'Estira dos zonas a la vez, una de cada pierna.', kind: 'static', evidence: S },
  { name: 'Torsión acostado', zone: 'espalda_baja', also: ['gluteos'], pos: 3, steps: ['Boca arriba con los brazos en cruz.', 'Dobla una rodilla y llévala al lado contrario, hacia el piso.', 'Los dos hombros se quedan pegados al piso. Mira hacia el brazo contrario.'], feel: 'la espalda baja y el costado de la nalga', how: 'Boca arriba, una rodilla cruza al otro lado con los dos hombros en el piso.', seconds: 30, sides: true, photo: 'torsion', frame: 1, muscle: 'Espalda baja y glúteos', why: 'Suelta la columna en giro, perfecta para terminar.', kind: 'static', evidence: S },
  { name: 'Isquios con toalla', zone: 'isquios', also: ['pantorrillas'], pos: 3, steps: ['Boca arriba, una rodilla doblada con el pie en el piso.', 'Pasa una toalla por la planta del otro pie.', 'Sube esa pierna estirada con la toalla hasta tensión cómoda.'], feel: 'atrás del muslo y algo de pantorrilla', how: 'Boca arriba, toalla en la planta del pie y la pierna estirada hacia arriba.', seconds: 30, sides: true, photo: 'isquio-toalla', frame: 1, muscle: 'Isquiotibiales', why: 'La toalla te deja relajar el cuerpo mientras estiras.', kind: 'static', evidence: S },
  { name: 'Isquio sentado, una pierna', zone: 'isquios', pos: 2, steps: ['Siéntate con una pierna estirada.', 'Dobla la otra y pon la planta del pie junto a tu muslo.', 'Inclínate desde la cadera hacia el pie estirado, con la espalda larga, sin redondearte.'], feel: 'atrás del muslo de la pierna estirada', how: 'Sentado, una pierna estirada, inclínate desde la cadera con la espalda larga.', seconds: 30, sides: true, photo: 'isquio-sentado', frame: 1, muscle: 'Isquiotibiales', why: 'Clásico del fútbol, ahora con la espalda bien puesta.', kind: 'static', evidence: S },
  { name: 'Cuádriceps en cuatro puntos', zone: 'cuadriceps', also: ['cadera'], pos: 1, steps: ['En cuatro puntos, con una almohada bajo las rodillas.', 'Dobla una rodilla y toma ese pie con la mano del mismo lado.', 'Acerca el talón a la nalga sin girar la cadera.'], feel: 'el frente del muslo', how: 'En cuatro puntos, toma un pie y acerca el talón a la nalga.', tip: 'Si pierdes el equilibrio, hazlo acostado de lado.', seconds: 30, sides: true, photo: 'cuadriceps4', frame: 1, muscle: 'Cuádriceps', why: 'Otra forma de estirar el frente del muslo.', kind: 'static', evidence: S },
  { name: 'Giro sentado', zone: 'espalda_baja', also: ['gluteos', 'espalda_alta'], pos: 2, steps: ['Siéntate con las piernas estiradas.', 'Cruza un pie por encima de la otra rodilla, con la planta en el piso.', 'Gira el pecho hacia la rodilla doblada, con la mano de atrás en el piso.'], feel: 'la espalda y la nalga de la pierna cruzada', how: 'Sentado, un pie cruza la otra rodilla y giras el pecho hacia ella.', seconds: 30, sides: true, photo: 'giro-sentado', frame: 1, muscle: 'Espalda y glúteos', why: 'Gira la columna y estira la nalga a la vez.', kind: 'static', evidence: S },
  { name: 'Piernas abiertas', zone: 'aductores', also: ['isquios'], pos: 2, steps: ['Siéntate con las piernas abiertas, hasta donde sea cómodo.', 'Pon las manos al frente en el piso.', 'Inclínate hacia adelante con la espalda larga, poco a poco.'], feel: 'la parte de adentro de los muslos', how: 'Sentado con piernas abiertas, inclínate al frente con la espalda larga.', seconds: 30, photo: 'piernas-abiertas', frame: 1, muscle: 'Aductores', why: 'La ingle es la zona que más se lastima en fútbol.', kind: 'static', evidence: S },
  { name: 'Costado jalando la muñeca', zone: 'dorsal', pos: 0, steps: ['Sube los dos brazos por encima de la cabeza.', 'Con una mano toma la muñeca de la otra.', 'Jálala suave hacia un lado e inclínate un poco hacia allá.'], feel: 'el costado del brazo que jalas', how: 'Brazos arriba, toma una muñeca y jálala suave hacia un lado.', seconds: 30, sides: true, photo: 'costado-muneca', frame: 1, muscle: 'Dorsales', why: 'Alarga el dorsal de pie, en cualquier lugar.', kind: 'static', evidence: S },
]

export const MOVES: StretchMove[] = [...MANANA, ...NOCHE]

export const ROUTINES: Record<StretchWhen, { title: string; why: string; rounds: number; moves: StretchMove[] }> = {
  manana: { title: 'Al despertar', rounds: 1, moves: MANANA,
    why: 'Movilidad suave, todo en movimiento. Antes de entrenar o jugar, sigue también el calentamiento de tu entrenador. Sin rebotes ni dolor.' },
  noche: { title: 'Antes de dormir', rounds: 2, moves: NOCHE,
    why: 'Posturas sostenidas de 30 s, tensión cómoda, respirando lento. Lo que más usaste va dos veces.' },
}

/** Siete temas, uno por día, para que en una semana toques todo el cuerpo. La mañana y la noche no comparten tema. */
export const TEMAS: { id: string; name: string; zones: Zone[] }[] = [
  { id: 'cadera', name: 'Caderas libres', zones: ['cadera', 'gluteos', 'aductores'] },
  { id: 'hombros', name: 'Hombros y pecho', zones: ['hombros', 'pecho', 'brazos'] },
  { id: 'espalda', name: 'Espalda que respira', zones: ['dorsal', 'espalda_alta', 'espalda_baja'] },
  { id: 'atras', name: 'Piernas de atrás', zones: ['isquios', 'pantorrillas', 'gluteos'] },
  { id: 'manos', name: 'Manos, brazos y cuello', zones: ['antebrazo', 'brazos', 'cuello'] },
  { id: 'frente', name: 'Frente del cuerpo', zones: ['cuadriceps', 'cadera', 'pecho'] },
  { id: 'todo', name: 'Cuerpo completo', zones: [] },
]
const DIA_MS = 86400000
function numeroDeDia(day: string): number { return Math.round(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) / DIA_MS) }
export function temaDe(when: StretchWhen, day: string) { return TEMAS[(numeroDeDia(day) + (when === 'noche' ? 3 : 0)) % TEMAS.length] }

/** De los 13 músculos del coach a las zonas que se estiran. */
const DE_MUSCULO: Record<Muscle, Zone[]> = {
  pecho: ['pecho', 'hombros'], hombros: ['hombros', 'pecho'], triceps: ['brazos'], espalda: ['dorsal', 'espalda_alta'], biceps: ['brazos', 'antebrazo'],
  antebrazo: ['antebrazo'], cuello: ['cuello'], core: ['espalda_baja'], cuadriceps: ['cuadriceps', 'cadera'], gluteos: ['gluteos'], isquios: ['isquios'],
  pantorrillas: ['pantorrillas'], aductores: ['aductores'],
}

export type Carga = { zonas: Map<Zone, number>; motivos: string[]; agujetas: Zone[] }
/**
 * Qué usaste ayer y hoy: series (por id del coach o por nombre de Libre), deportes y fútbol. Peso 1 cuenta
 * entero, 0.5 a medias. Las agujetas de hoy salen del check-in.
 */
export function cargaReciente(data: AppData, day: string): Carga {
  const ayer = shiftDay(day, -1)
  const zonas = new Map<Zone, number>()
  const motivos: string[] = []
  const suma = (m: Muscle, w: number) => { for (const z of DE_MUSCULO[m] ?? []) zonas.set(z, Math.max(zonas.get(z) ?? 0, w)) }
  for (const d of [ayer, day]) {
    const sets = data.sets.filter(s => s.day === d && s.note !== 'hecho')
    for (const s of sets) for (const [m, w] of Object.entries(musculosDeSerie(s.exercise))) suma(m as Muscle, w ?? 0)
    if (sets.length >= 2) motivos.push(d === day ? 'entrenaste hoy' : 'entrenaste ayer')
    for (const a of data.activities.filter(x => x.day === d && (!!x.deporte || x.kind === 'football'))) {
      if (cargaDe(a) < 30) continue
      const cuerpo = a.kind === 'football' ? cuerpoDeporte('futbol') : cuerpoDeporte(a.deporte)
      for (const [m, w] of Object.entries(cuerpo)) suma(m as Muscle, w ?? 0)
      const que = a.kind === 'football' ? 'jugaste fútbol' : `hiciste ${nombreDeporte(a).toLowerCase()}`
      motivos.push(`${d === day ? 'hoy' : 'ayer'} ${que}`)
    }
  }
  const sore = data.checkins.find(c => c.day === day)?.soreness ?? []
  const agujetas = [...new Set(sore.flatMap(m => DE_MUSCULO[m as Muscle] ?? []))]
  return { zonas, motivos: [...new Set(motivos)], agujetas }
}

/** Número estable a partir de un texto: el mismo día da la misma rutina, el siguiente cambia. */
function seedOf(text: string): number { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
const durDe = (m: StretchMove) => m.seconds * (m.sides ? 2 : 1)
const expand = (m: StretchMove, round: number, suave = false): StretchStep[] => {
  const extra = suave ? { suave: true } : {}
  return m.sides ? [{ ...m, round, side: 'Lado izquierdo', ...extra }, { ...m, round, side: 'Lado derecho', ...extra }] : [{ ...m, round, ...extra }]
}

export type StretchPlan = { when: StretchWhen; day: string; tema: string; enfoque: Zone[]; motivo: string; agujetas: Zone[]; steps: StretchStep[]; short: StretchStep[] }
/** Cuánto dura cada versión: unos 6 min en la mañana, unos 8 en la noche y 2 la de sin ganas. */
export const META: Record<StretchWhen, number> = { manana: 360, noche: 480 }

function puntuar(when: StretchWhen, day: string, carga: Carga | null, ayer: Set<string>) {
  const tema = temaDe(when, day)
  return (m: StretchMove): number => {
    const foco = carga ? Math.max(carga.zonas.get(m.zone) ?? 0, ...(m.also ?? []).map(z => (carga.zonas.get(z) ?? 0) / 2)) : 0
    const enTema = tema.zones.includes(m.zone) ? 4 : (m.also ?? []).some(z => tema.zones.includes(z)) ? 1.5 : 0
    const azar = (seedOf(`${day}:${when}:${m.photo}`) % 1000) / 1000 * 3
    return foco * 6 + enTema + azar - (ayer.has(m.name) ? 2.5 : 0)
  }
}
function elegir(pool: StretchMove[], score: (m: StretchMove) => number, target: number, maxZona: number): StretchMove[] {
  const out: StretchMove[] = []
  const porZona = new Map<Zone, number>()
  let t = 0
  for (const m of [...pool].sort((a, b) => score(b) - score(a))) {
    if ((porZona.get(m.zone) ?? 0) >= maxZona || t + durDe(m) > target + 15) continue
    out.push(m); t += durDe(m); porZona.set(m.zone, (porZona.get(m.zone) ?? 0) + 1)
    if (t >= target - 15) break
  }
  return out
}
/** La noche va de pie al piso (terminas acostado, listo para dormir); la mañana, del piso a de pie. */
function ordenar(when: StretchWhen, moves: StretchMove[], score: (m: StretchMove) => number): StretchMove[] {
  return [...moves].sort((a, b) => (when === 'noche' ? a.pos - b.pos : b.pos - a.pos) || score(b) - score(a))
}

/**
 * La sesión del día. Sin datos (la etiqueta NFC en Safari) sale con el tema del día y su variedad; con tus datos,
 * además pone primero lo que usaste y marca suave lo que tiene agujetas.
 */
export function planEstiramiento(when: StretchWhen, day = dateKey(), data?: AppData | null, base = false): StretchPlan {
  const carga = data ? cargaReciente(data, day) : null
  const ayer = base ? new Set<string>() : new Set(planEstiramiento(when, shiftDay(day, -1), null, true).steps.map(s => s.name))
  const score = puntuar(when, day, carga, ayer)
  const pool = ROUTINES[when].moves
  const tema = temaDe(when, day)
  const dobles = when === 'noche' ? 2 : 0
  const primeros = elegir(pool, score, META[when] - dobles * 60, tema.id === 'todo' ? 1 : 2)
  const top = [...primeros].sort((a, b) => score(b) - score(a))
  const repite = new Set(top.slice(0, dobles).map(m => m.name))
  const suave = (m: StretchMove) => !!carga?.agujetas.includes(m.zone)
  const steps = ordenar(when, primeros, score).flatMap(m => [...expand(m, 1, suave(m)), ...(repite.has(m.name) ? expand(m, 2, suave(m)) : [])])
  // Sin ganas: lo más importante del día, una vuelta, unos 2 minutos.
  const cortos: StretchMove[] = []
  for (const m of top) { if (cortos.reduce((s, x) => s + durDe(x), 0) >= 110) break; cortos.push(m) }
  const short = ordenar(when, cortos, score).flatMap(m => expand(m, 1, suave(m)))
  const enfoque = carga ? [...carga.zonas.entries()].filter(([, w]) => w >= 1).map(([z]) => z).filter(z => primeros.some(m => m.zone === z)) : []
  const motivo = enfoque.length && carga?.motivos.length ? `Más ${listaY(enfoque.slice(0, 3).map(z => ZONA_NOMBRE[z]))} porque ${listaY(carga.motivos.slice(0, 2))}.` : ''
  return { when, day, tema: tema.name, enfoque, motivo, agujetas: carga?.agujetas ?? [], steps, short }
}
function listaY(xs: string[]): string { return xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}` }

/** Compatibilidad: la versión completa o la de sin ganas del día, sin tus datos. */
export function stepsOf(when: StretchWhen, short = false, day = dateKey()): StretchStep[] {
  const p = planEstiramiento(when, day)
  return short ? p.short : p.steps
}
export function totalSeconds(steps: StretchStep[]): number { return steps.reduce((s, x) => s + x.seconds, 0) }

/** La rutina de la etiqueta y de quien no trae datos: unos 6 a 8 minutos que cambian cada día. */
export function variedSteps(when: StretchWhen, day = dateKey()): StretchStep[] {
  return planEstiramiento(when, day).steps
}

/** A gentle dynamic option, never a static hold between working sets. */
export function restMobility(loaded: Muscle[], upcoming: Muscle[]): StretchMove {
  const legs: Muscle[] = ['cuadriceps', 'gluteos', 'isquios', 'pantorrillas', 'aductores']
  const legsWorking = [...loaded, ...upcoming].some(m => legs.includes(m))
  return legsWorking
    ? { ...MANANA.find(m => m.photo === 'hombros')!, seconds: 20, how: 'Deja los brazos sueltos y rueda los hombros despacio. Sin cargar peso ni buscar tensión. Puedes quedarte quieto si lo prefieres.', why: 'Movilidad suave mientras recuperas el aire.' }
    : { ...MANANA.find(m => m.photo === 'tobillo')!, seconds: 20, how: 'Con apoyo, círculos pequeños de tobillo. Diez segundos por pie, sin buscar tensión. Descansar quieto también está bien.' }
}

export const STRETCH_PREFIX = 'Estiramiento'
const WHEN_NOTE: Record<StretchWhen, string> = { manana: 'mañana', noche: 'noche' }
export function isStretch(a: Activity): boolean { return a.kind === 'other' && (a.note ?? '').startsWith(STRETCH_PREFIX) }
export function stretchWhen(a: Activity): StretchWhen | null {
  if (!isStretch(a)) return null
  return (a.note ?? '').includes('noche') ? 'noche' : 'manana'
}
export function stretchRow(when: StretchWhen, seconds: number, day = dateKey()): Activity {
  return { id: makeId(), day, kind: 'other', minutes: Math.max(1, Math.round(seconds / 60)), note: `${STRETCH_PREFIX}: ${WHEN_NOTE[when]}` }
}

/** Qué toca según la hora: mañana de 4 a 12, noche desde las 20. A media tarde no se sugiere nada. */
export function stretchSlot(hour = new Date().getHours()): StretchWhen | null {
  if (hour >= 4 && hour < 12) return 'manana'
  if (hour >= 20 || hour < 4) return 'noche'
  return null
}

export function stretchedOn(data: AppData, day = dateKey()): Set<StretchWhen> {
  return new Set(data.activities.filter(a => a.day === day).map(stretchWhen).filter((w): w is StretchWhen => !!w))
}

/** Días seguidos estirando (cualquiera de las dos rutinas). Si hoy todavía no, cuenta hasta ayer. */
export function stretchStreak(data: AppData, today = dateKey()): number {
  const days = new Set(data.activities.filter(isStretch).map(a => a.day))
  let day = days.has(today) ? today : shiftDay(today, -1)
  let n = 0
  while (days.has(day)) { n++; day = shiftDay(day, -1) }
  return n
}

/** Abre el reproductor desde cualquier parte (Hoy, Entrenar, Noche, el +, un enlace). Lo escucha App. */
export const STRETCH_EVENT = 'bambu:estirar'
export function openStretch(when: StretchWhen) { window.dispatchEvent(new CustomEvent(STRETCH_EVENT, { detail: when })) }

/** Guarda un estiramiento y tacha el hábito Estiramiento si lo tienes. Lo usan la app y la etiqueta. */
export function logStretch(data: AppData, when: StretchWhen, seconds: number, day = dateKey(), row = stretchRow(when, seconds, day)): AppData {
  const habit = activeHabits(data.settings).find(h => h.id === 'stretch')
  const marked = (data.habits[day] ?? []).includes('stretch')
  return { ...data, activities: [...data.activities, row], habits: habit && !marked ? { ...data.habits, [day]: [...(data.habits[day] ?? []), 'stretch'] } : data.habits }
}

/**
 * v11.5: qué suena mientras sostienes una postura. El reloj avanza en saltos de 250 ms, así que se
 * mira qué umbral cruzaste entre el valor anterior y el nuevo: 3, 2 y 1 segundos (la cuenta para
 * cambiar) y, en las posturas quietas de 30 s o más, la mitad (un soplo para soltar el aire).
 */
export type HoldCue = 'count' | 'breathe'
export function holdCues(prev: number, left: number, seconds: number, kind: StretchMove['kind']): HoldCue[] {
  const cues: HoldCue[] = []
  const half = seconds / 2
  if (kind === 'static' && seconds >= 30 && prev > half && left <= half) cues.push('breathe')
  for (const k of [3, 2, 1]) if (k < seconds && prev > k && left <= k) cues.push('count')
  return cues
}

/** Al pasar de una postura a otra: si es la misma del otro lado, el toc-toc suena de ESE lado. */
export function transitionCue(from: StretchStep, to: StretchStep): 'sideL' | 'sideR' | 'pose' {
  if (to.side && from.name === to.name && from.side !== to.side) return to.side === 'Lado izquierdo' ? 'sideL' : 'sideR'
  return 'pose'
}
