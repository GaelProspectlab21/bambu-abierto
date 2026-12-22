/**
 * Catálogo de ejercicios en casa, ordenado en escaleras de progresión.
 *
 * Cada "slot" es un patrón de movimiento. Dentro de cada slot los ejercicios van del más
 * fácil al más difícil: cuando dominas uno (llegas al tope de repeticiones en tus series),
 * el coach te propone el siguiente escalón o meterle peso con la mochila. Eso es la doble
 * progresión que enseña Juanma: primero más repeticiones, luego más dificultad.
 */
export type Muscle = 'pecho' | 'hombros' | 'triceps' | 'espalda' | 'biceps' | 'antebrazo' | 'cuello' | 'core' | 'cuadriceps' | 'gluteos' | 'isquios' | 'pantorrillas' | 'aductores'
export type Slot = 'empuje' | 'hombro' | 'jalon' | 'jalon_ancho' | 'aduccion' | 'biceps' | 'cuello_flex' | 'cuello_ext' | 'pierna' | 'bisagra' | 'pantorrilla' | 'core' | 'antebrazo_flex' | 'antebrazo_ext' | 'agarre' | 'aductor' | 'nordico'
export type Equipment = 'nada' | 'pared' | 'silla' | 'paralelas' | 'mochila' | 'libros' | 'toalla' | 'puerta' | 'mesa' | 'barra' | 'palo' | 'gym'

export type Exercise = {
  id: string; name: string; slot: Slot; level: number; mode: 'reps' | 'seconds'
  range: [number, number]; muscles: Partial<Record<Muscle, 1 | 0.5>>; equipment: Equipment[]
  /** Series por sesión cuando no son 2 (la dominada en el piso es una sola, al máximo). */
  sets?: number
  cues: string[]; mistakes: string[]; caution?: string; source?: string
  /** 22-dic: ejercicio de gimnasio. Va en su propia escalera (gymLadder) y progresa con kilos. */
  gym?: true
}

export const MUSCLES: { id: Muscle; label: string; group: 'torso' | 'pierna' | 'extra'; recoveryHours: number; weekly: [number, number] }[] = [
  { id: 'pecho', label: 'Pecho', group: 'torso', recoveryHours: 48, weekly: [4, 10] },
  // Más series que pecho a propósito: en casa cuesta más llegar al mismo estímulo y la espalda iba atrás.
  { id: 'espalda', label: 'Espalda', group: 'torso', recoveryHours: 48, weekly: [6, 14] },
  { id: 'hombros', label: 'Hombros', group: 'torso', recoveryHours: 48, weekly: [4, 10] },
  { id: 'triceps', label: 'Tríceps', group: 'torso', recoveryHours: 48, weekly: [3, 8] },
  { id: 'biceps', label: 'Bíceps', group: 'torso', recoveryHours: 48, weekly: [3, 8] },
  { id: 'cuello', label: 'Cuello', group: 'extra', recoveryHours: 48, weekly: [4, 8] },
  { id: 'antebrazo', label: 'Antebrazo', group: 'extra', recoveryHours: 36, weekly: [4, 8] },
  { id: 'core', label: 'Abdomen y core', group: 'extra', recoveryHours: 24, weekly: [4, 10] },
  { id: 'cuadriceps', label: 'Cuádriceps', group: 'pierna', recoveryHours: 48, weekly: [4, 10] },
  { id: 'gluteos', label: 'Glúteos', group: 'pierna', recoveryHours: 48, weekly: [4, 10] },
  { id: 'isquios', label: 'Isquios', group: 'pierna', recoveryHours: 48, weekly: [3, 8] },
  { id: 'pantorrillas', label: 'Pantorrillas', group: 'pierna', recoveryHours: 24, weekly: [4, 10] },
  { id: 'aductores', label: 'Aductores (ingle)', group: 'extra', recoveryHours: 48, weekly: [1, 4] },
]

const J004 = 'J004'

export const EXERCISES: Exercise[] = [
  // ── Empuje horizontal: lagartijas ──
  { id: 'pushup-wall', name: 'Lagartija en pared', slot: 'empuje', level: 1, mode: 'reps', range: [12, 20], muscles: { pecho: 1, triceps: 0.5, hombros: 0.5 }, equipment: ['pared'],
    cues: ['Manos a la altura del pecho, un poco más abiertas que los hombros', 'Cuerpo en línea de cabeza a talones', 'Baja hasta que la nariz casi toque la pared'], mistakes: ['Sacar la cadera', 'Bajar solo la cabeza'] },
  { id: 'pushup-incline', name: 'Lagartija inclinada en silla', slot: 'empuje', level: 2, mode: 'reps', range: [8, 15], muscles: { pecho: 1, triceps: 0.5, hombros: 0.5 }, equipment: ['silla'],
    cues: ['Silla contra la pared para que no se mueva', 'Pecho al borde del asiento', 'Codos a 45 grados del cuerpo, no abiertos en T'], mistakes: ['Silla suelta', 'Cadera caída'] },
  { id: 'pushup-knee', name: 'Lagartija con rodillas', slot: 'empuje', level: 3, mode: 'reps', range: [8, 15], muscles: { pecho: 1, triceps: 0.5, hombros: 0.5 }, equipment: ['nada'],
    cues: ['Línea recta de rodillas a cabeza', 'Pecho al piso, no la frente', 'Aprieta glúteos y abdomen'], mistakes: ['Cadera hacia atrás (eso ya no es lagartija)', 'Medio rango'] },
  { id: 'pushup', name: 'Lagartija normal', slot: 'empuje', level: 4, mode: 'reps', range: [8, 15], muscles: { pecho: 1, triceps: 0.5, hombros: 0.5, core: 0.5 }, equipment: ['nada'],
    cues: ['Manos bajo los hombros, dedos al frente', 'Baja controlado en 2 segundos', 'Pecho a un puño del piso, sube explosivo'], mistakes: ['Codos abiertos en T: castiga el hombro', 'Cadera arriba o caída', 'Rebotar abajo'] },
  { id: 'pushup-parallettes', name: 'Lagartija en mini paralelas', slot: 'empuje', level: 5, mode: 'reps', range: [8, 15], muscles: { pecho: 1, triceps: 0.5, hombros: 0.5, core: 0.5 }, equipment: ['paralelas'],
    cues: ['Las paralelas te dejan bajar más: ese rango extra es el estímulo', 'Baja hasta que el pecho pase las manos, sin dolor de hombro', 'Muñecas rectas, agarre firme'], mistakes: ['Bajar más de lo que tu hombro aguanta', 'Hombros encogidos a las orejas'],
    caution: 'Si el frente del hombro molesta abajo, recorta un poco el rango.' },
  { id: 'pushup-diamond', name: 'Lagartija diamante', slot: 'empuje', level: 6, mode: 'reps', range: [6, 12], muscles: { triceps: 1, pecho: 1, hombros: 0.5 }, equipment: ['nada'],
    cues: ['Índices y pulgares forman un diamante bajo el pecho', 'Codos pegados al cuerpo', 'Más tríceps, menos pecho'], mistakes: ['Codos hacia afuera'] },
  { id: 'pushup-decline', name: 'Lagartija declinada (pies en silla)', slot: 'empuje', level: 7, mode: 'reps', range: [6, 12], muscles: { pecho: 1, hombros: 1, triceps: 0.5 }, equipment: ['silla'],
    cues: ['Pies arriba en la silla, manos en el piso o en las paralelas', 'Más peso en las manos: más difícil', 'Mismo cuerpo en tabla'], mistakes: ['Cadera colgando'] },
  { id: 'pushup-backpack', name: 'Lagartija con mochila', slot: 'empuje', level: 8, mode: 'reps', range: [6, 12], muscles: { pecho: 1, triceps: 0.5, hombros: 0.5, core: 0.5 }, equipment: ['mochila', 'paralelas'],
    cues: ['Mochila con libros bien apretada en la espalda alta', 'Pesa la mochila en la báscula y anota los kilos', 'Sube los kilos poco a poco'], mistakes: ['Mochila suelta que se resbala al cuello'] },
  // ── Empuje vertical ──
  // v11.4: dos escalones ANTES de la pica. Si no sale ni una con técnica, primero se aprende la posición y luego la bajada.
  { id: 'pike-hold', name: 'Pica sostenida', slot: 'hombro', level: 1, mode: 'seconds', range: [20, 40], muscles: { hombros: 1, triceps: 0.5 }, equipment: ['nada'],
    cues: ['Desde lagartija, camina con los pies hacia las manos hasta que tu cuerpo sea una V al revés', 'Brazos estirados, orejas entre los brazos, empuja el piso lejos de ti', 'Cadera arriba y piernas lo más rectas que puedas; respira tranquilo'],
    mistakes: ['Hombros encogidos hacia las orejas', 'Espalda redonda por doblar mucho las rodillas'] },
  { id: 'pike-negative', name: 'Pica negativa (solo bajar)', slot: 'hombro', level: 2, mode: 'reps', range: [4, 8], muscles: { hombros: 1, triceps: 0.5 }, equipment: ['nada'],
    cues: ['En posición de pica, baja la cabeza hacia el piso en 4 segundos', 'Codos hacia atrás, no hacia los lados', 'Abajo, apoya las rodillas y vuelve a la V sin empujar: solo cuenta la bajada'],
    mistakes: ['Caer de golpe en lugar de frenar', 'Bajar la frente en lugar de la coronilla'] },
  { id: 'pike', name: 'Lagartija pica (pike)', slot: 'hombro', level: 3, mode: 'reps', range: [6, 12], muscles: { hombros: 1, triceps: 0.5 }, equipment: ['nada'],
    cues: ['Empieza en lagartija y camina con los pies hacia las manos hasta que la cadera quede arriba: tu cuerpo es una V al revés', 'Manos al ancho de hombros, dedos abiertos, piernas lo más rectas que puedas', 'Dobla los codos hacia atrás (no hacia los lados) y baja la cabeza a un punto un poco adelante de las manos: manos y cabeza forman un triángulo', 'Toca el piso con la frente o casi, y empuja el piso lejos hasta estirar los brazos'], mistakes: ['Convertirla en lagartija normal bajando la cadera', 'Abrir los codos como alas', 'Bajar la cabeza entre las manos en vez de adelante'] },
  { id: 'pike-elevated', name: 'Pike con pies en silla', slot: 'hombro', level: 4, mode: 'reps', range: [6, 12], muscles: { hombros: 1, triceps: 0.5 }, equipment: ['silla'],
    cues: ['Silla pegada a la pared para que no se mueva; pies (o rodillas, más fácil) arriba de la silla', 'Camina con las manos hacia la silla hasta que la cadera quede casi sobre los hombros', 'Baja lento, en 2 o 3 segundos, con la cabeza un poco adelante de las manos', 'Empuja hasta estirar los brazos sin perder la cadera alta'], mistakes: ['Silla que se resbala', 'Manos demasiado lejos de la silla: se vuelve lagartija declinada'] },
  { id: 'pike-parallettes', name: 'Pike en mini paralelas', slot: 'hombro', level: 5, mode: 'reps', range: [6, 12], muscles: { hombros: 1, triceps: 0.5 }, equipment: ['paralelas', 'silla'],
    cues: ['Igual que el pike con pies en silla, pero con las manos en las mini paralelas', 'Como las manos quedan más altas, la cabeza baja más abajo que las manos: ese es el rango extra', 'Bajada de 3 segundos, codos hacia atrás', 'Si no llegas abajo con buena técnica, regresa al escalón anterior'], mistakes: ['Bajar de golpe', 'Paralelas que se deslizan: ponlas sobre un tapete'] },
  // ── Espalda sin barra: los tres movimientos (idea de Seba Galex, ver BACK_METHOD en science.ts) ──
  // Grosor: jalar hacia atrás con los brazos abiertos, juntando los omóplatos.
  { id: 'row-backpack', name: 'Remo inclinado abierto con mochila', slot: 'jalon', level: 1, mode: 'reps', range: [10, 15], muscles: { espalda: 1, hombros: 0.5, biceps: 0.5 }, equipment: ['mochila'],
    cues: ['Rodillas un poco dobladas, torso inclinado casi paralelo al piso, espalda recta', 'Agarra la mochila de las dos asas, manos más abiertas que los hombros', 'Jala con los codos abiertos hacia afuera y junta los omóplatos arriba 1 segundo', 'Baja en 2 o 3 segundos'], mistakes: ['Espalda redonda', 'Subir con impulso de la cadera', 'Codos pegados: eso ya es otro movimiento'] },
  { id: 'row-table', name: 'Remo bajo mesa', slot: 'jalon', level: 2, mode: 'reps', range: [10, 15], muscles: { espalda: 1, biceps: 0.5, core: 0.5 }, equipment: ['mesa'],
    cues: ['Acostado bajo una mesa muy firme, agarra el borde por encima con las manos abiertas', 'Rodillas dobladas y cuerpo recto de rodillas a cabeza', 'Sube el pecho al borde apretando la espalda arriba', 'Baja lento, contando 2 o 3 segundos'], mistakes: ['Mesa ligera o con patas débiles', 'Llegar con la barbilla y no con el pecho'],
    caution: 'Solo con una mesa pesada y estable. Pruébala primero sin cargar todo tu peso. Si se levanta, que alguien se siente encima o ponle mucho peso; si se mueve, no.' },
  { id: 'row-table-straight', name: 'Remo bajo mesa con piernas rectas', slot: 'jalon', level: 3, mode: 'reps', range: [8, 15], muscles: { espalda: 1, biceps: 0.5, core: 0.5 }, equipment: ['mesa'],
    cues: ['Igual que el remo bajo mesa, pero con las piernas estiradas y los talones en el piso', 'Cuerpo en tabla: aprieta glúteos para que la cadera no cuelgue', 'Pecho al borde y bajada de 3 segundos'], mistakes: ['Cadera caída', 'Bajar de golpe'],
    caution: 'Misma regla de la mesa: pesada, estable y probada antes.' },
  // Ancho: el codo va hacia la cintura, pegado al cuerpo.
  { id: 'row-backpack-1arm', name: 'Remo a una mano con mochila', slot: 'jalon_ancho', level: 1, mode: 'reps', range: [8, 15], muscles: { espalda: 1, biceps: 0.5 }, equipment: ['mochila', 'silla'],
    cues: ['Mano y rodilla del mismo lado apoyadas en la silla, espalda plana', 'Piensa en llevar el codo hacia la cintura, no la mano al pecho', 'Movimiento de péndulo: el brazo se dobla lo menos posible y no empiezas jalando con el bíceps', 'Aprieta la espalda arriba 1 segundo y baja lento. Las repeticiones son por lado'],
    mistakes: ['Girar el torso para subir', 'Doblar todo el brazo: trabaja más el bíceps que la espalda'] },
  // Desde arriba: jalar desde arriba y desde los lados, como una dominada.
  { id: 'floor-towel-pull', name: 'Dominada en el piso con toalla', slot: 'aduccion', level: 1, mode: 'reps', range: [8, 20], sets: 1, muscles: { espalda: 1, biceps: 0.5 }, equipment: ['toalla'],
    cues: ['Boca abajo en un piso liso, con una toalla debajo de la cadera y las piernas', 'Brazos estirados al frente y abiertos, palmas apoyadas en el piso', 'Jala como en una dominada: codos hacia abajo y hacia los lados, y deslízate hacia adelante', 'Una sola serie al final, al máximo de repeticiones. Para más peso, dobla las piernas y sostén la mochila con los pies'],
    mistakes: ['Empujar con los pies en vez de jalar con la espalda', 'Hacerla en tapete o alfombra: la toalla no se desliza'] },
  { id: 'pullup-negative', name: 'Dominada negativa', slot: 'aduccion', level: 2, mode: 'reps', range: [3, 8], muscles: { espalda: 1, biceps: 1, antebrazo: 0.5 }, equipment: ['barra'],
    cues: ['Sube con un brinco o una silla, barbilla arriba de la barra', 'Baja lo más lento que puedas (3 a 5 segundos)'], mistakes: ['Soltarse de golpe abajo'] },
  { id: 'pullup', name: 'Dominada', slot: 'aduccion', level: 3, mode: 'reps', range: [3, 10], muscles: { espalda: 1, biceps: 1, antebrazo: 0.5 }, equipment: ['barra'],
    cues: ['Brazos estirados abajo, barbilla arriba de la barra', 'Pecho hacia la barra, sin balancearte'], mistakes: ['Medio rango', 'Patear para subir'] },
  // ── Bíceps ──
  { id: 'curl-backpack', name: 'Curl con mochila', slot: 'biceps', level: 1, mode: 'reps', range: [10, 15], muscles: { biceps: 1, antebrazo: 0.5 }, equipment: ['mochila'],
    cues: ['Agarra la mochila de las asas con palmas arriba', 'Codos quietos a los lados', 'Baja en 2 segundos'], mistakes: ['Columpiar la espalda'] },
  { id: 'curl-towel', name: 'Curl isométrico con toalla', slot: 'biceps', level: 1, mode: 'seconds', range: [20, 40], muscles: { biceps: 1, antebrazo: 0.5 }, equipment: ['toalla'],
    cues: ['De pie, pisa el centro de una toalla con los dos pies', 'Agarra una punta con cada mano, palmas hacia arriba', 'Codos pegados al cuerpo y doblados a 90 grados, como a mitad de un curl', 'Jala hacia arriba lo más fuerte que puedas sin mover los codos y aguanta respirando'], mistakes: ['Jalar con la espalda o echarte para atrás', 'Separar los codos del cuerpo'] },
  // ── Cuello (método Juanma) ──
  { id: 'neck-curl', name: 'Curl de cuello (flexión)', slot: 'cuello_flex', level: 1, mode: 'reps', range: [10, 20], muscles: { cuello: 1 }, equipment: ['nada'], source: J004,
    cues: ['Boca arriba en la cama con la cabeza fuera del borde', 'Deja caer la cabeza atrás hasta donde tu cuello dé y sube la barbilla al pecho', 'Primero solo con tu peso; cuando pases de 20, pon libros con una toalla en la frente'],
    mistakes: ['Ayudarte con los brazos', 'Hacer un abdominal en vez de mover solo el cuello', 'Dejar caer el peso'],
    caution: 'Calienta 1 a 2 minutos con rotaciones suaves. Bajada controlada siempre. Nunca puentes de cuello.' },
  { id: 'neck-extension', name: 'Extensión de cuello boca abajo', slot: 'cuello_ext', level: 1, mode: 'reps', range: [10, 20], muscles: { cuello: 1 }, equipment: ['nada'], source: J004,
    cues: ['Boca abajo en la cama con la cabeza fuera del borde', 'Baja la cabeza lo más que puedas y súbela lo más que puedas', 'Con peso: libros o mochila sobre la nuca con una toalla'],
    mistakes: ['Ayudarte con la espalda', 'Bajar de golpe'], caution: 'Las manos solo sostienen el peso, no empujan.' },
  // ── Pierna ──
  { id: 'squat', name: 'Sentadilla', slot: 'pierna', level: 1, mode: 'reps', range: [12, 20], muscles: { cuadriceps: 1, gluteos: 1 }, equipment: ['nada'],
    cues: ['Pies al ancho de hombros, puntas un poco afuera', 'Rodillas siguen la dirección de los pies', 'Baja hasta que el muslo pase la paralela si tu cuerpo lo permite'], mistakes: ['Rodillas hacia adentro', 'Talones despegados'] },
  { id: 'squat-backpack', name: 'Sentadilla con mochila', slot: 'pierna', level: 2, mode: 'reps', range: [10, 15], muscles: { cuadriceps: 1, gluteos: 1 }, equipment: ['mochila'],
    cues: ['Mochila al frente abrazada contra el pecho (sentadilla copa)', 'Torso alto, baja controlado'], mistakes: ['Inclinarte de más'] },
  { id: 'lunge', name: 'Zancada hacia atrás', slot: 'pierna', level: 3, mode: 'reps', range: [8, 12], muscles: { cuadriceps: 1, gluteos: 1, isquios: 0.5 }, equipment: ['nada'],
    cues: ['Da un paso largo atrás y baja la rodilla casi al piso', 'Peso en el talón de adelante', 'Repeticiones por pierna'], mistakes: ['Rodilla de adelante que se cae hacia adentro'] },
  { id: 'split-squat', name: 'Sentadilla búlgara', slot: 'pierna', level: 4, mode: 'reps', range: [8, 12], muscles: { cuadriceps: 1, gluteos: 1 }, equipment: ['silla'],
    cues: ['Empeine de atrás sobre la silla', 'Baja recto, la rodilla de atrás hacia el piso', 'Repeticiones por pierna'], mistakes: ['Pie de adelante muy cerca de la silla'] },
  { id: 'split-squat-backpack', name: 'Búlgara con mochila', slot: 'pierna', level: 5, mode: 'reps', range: [8, 12], muscles: { cuadriceps: 1, gluteos: 1 }, equipment: ['silla', 'mochila'],
    cues: ['Igual que la búlgara con la mochila en la espalda o al frente'], mistakes: [] },
  // 5-dic-2026 · La escalera de pierna sigue hasta la pistol squat (sentadilla a una pierna). Primero a una silla,
  // luego agarrado del marco de una puerta y al final libre. Mismo patrón de progresión: subes cuando dominas el rango.
  { id: 'pistol-box', name: 'Pistol a una silla', slot: 'pierna', level: 6, mode: 'reps', range: [5, 10], muscles: { cuadriceps: 1, gluteos: 1, core: 0.5 }, equipment: ['silla'],
    cues: ['De espaldas a una silla firme, una pierna estirada al frente', 'Baja en 3 segundos en una pierna hasta tocar la silla, sin dejarte caer', 'Sin columpiarte, empuja con el talón y sube en la misma pierna', 'Repeticiones por pierna'],
    mistakes: ['Dejarte caer en la silla', 'Rodilla hacia adentro', 'Despegar el talón'], caution: 'Si la rodilla duele (no solo cansa), regresa a la búlgara unas semanas.' },
  { id: 'pistol-assisted', name: 'Pistol agarrado de la puerta', slot: 'pierna', level: 7, mode: 'reps', range: [4, 8], muscles: { cuadriceps: 1, gluteos: 1, core: 0.5 }, equipment: ['puerta'],
    cues: ['Toma las dos manijas o el marco de una puerta bien cerrada', 'Una pierna estirada al frente; baja lo más profundo que puedas en la otra', 'Usa las manos solo lo necesario: cada semana jala menos', 'Repeticiones por pierna'],
    mistakes: ['Jalar con los brazos en vez de empujar con la pierna', 'Rodilla hacia adentro'], caution: 'Si la rodilla duele (no solo cansa), regresa a la pistol a una silla.' },
  { id: 'pistol', name: 'Pistol squat', slot: 'pierna', level: 8, mode: 'reps', range: [3, 8], muscles: { cuadriceps: 1, gluteos: 1, core: 0.5 }, equipment: ['nada'],
    cues: ['Brazos al frente para equilibrarte, una pierna estirada sin tocar el piso', 'Baja lento hasta el fondo con el talón pegado', 'Sube empujando con el talón, pecho arriba', 'Repeticiones por pierna'],
    mistakes: ['Talón despegado', 'Rodilla hacia adentro', 'Rebotar abajo'], caution: 'Si la rodilla duele (no solo cansa), regresa a la versión agarrado de la puerta.' },
  { id: 'glute-bridge', name: 'Puente de glúteo', slot: 'bisagra', level: 1, mode: 'reps', range: [12, 20], muscles: { gluteos: 1, isquios: 0.5 }, equipment: ['nada'],
    cues: ['Boca arriba, rodillas dobladas, talones cerca', 'Sube la cadera apretando glúteos 1 segundo arriba'], mistakes: ['Arquear la espalda baja en vez de usar glúteo'] },
  { id: 'single-bridge', name: 'Puente a una pierna', slot: 'bisagra', level: 2, mode: 'reps', range: [8, 15], muscles: { gluteos: 1, isquios: 0.5 }, equipment: ['nada'],
    cues: ['Una pierna estirada al aire', 'Cadera pareja, no se gira'], mistakes: [] },
  { id: 'rdl-backpack', name: 'Peso muerto rumano con mochila', slot: 'bisagra', level: 3, mode: 'reps', range: [10, 15], muscles: { isquios: 1, gluteos: 1, espalda: 0.5 }, equipment: ['mochila'],
    cues: ['Rodillas apenas dobladas, cadera hacia atrás', 'Espalda recta, mochila pegada a las piernas', 'Baja hasta sentir el estiramiento atrás del muslo'], mistakes: ['Espalda redonda', 'Convertirlo en sentadilla'] },
  { id: 'calf-raise', name: 'Elevación de talones', slot: 'pantorrilla', level: 1, mode: 'reps', range: [12, 25], muscles: { pantorrillas: 1 }, equipment: ['nada'],
    cues: ['En el borde de un escalón para bajar más', 'Arriba aguanta 1 segundo, baja lento'], mistakes: ['Rebotar'] },
  { id: 'calf-raise-single', name: 'Talones a una pierna', slot: 'pantorrilla', level: 2, mode: 'reps', range: [10, 20], muscles: { pantorrillas: 1 }, equipment: ['nada'],
    cues: ['Apóyate con una mano en la pared solo para el equilibrio'], mistakes: [] },
  // ── Core ──
  { id: 'plank', name: 'Plancha', slot: 'core', level: 1, mode: 'seconds', range: [20, 60], muscles: { core: 1 }, equipment: ['nada'],
    cues: ['Antebrazos bajo hombros, cuerpo en línea', 'Aprieta glúteos y mete costillas'], mistakes: ['Cadera caída', 'Aguantar la respiración'] },
  { id: 'dead-bug', name: 'Dead bug', slot: 'core', level: 2, mode: 'reps', range: [8, 15], muscles: { core: 1 }, equipment: ['nada'],
    cues: ['Espalda baja pegada al piso todo el tiempo', 'Brazo y pierna contrarios bajan lento'], mistakes: ['Despegar la espalda'] },
  { id: 'hollow', name: 'Hollow hold', slot: 'core', level: 3, mode: 'seconds', range: [15, 45], muscles: { core: 1 }, equipment: ['nada'],
    cues: ['Boca arriba, pega la espalda baja al piso: no debe caber tu mano debajo', 'Despega hombros y cabeza, brazos estirados junto a las orejas (más fácil: brazos a los lados)', 'Despega las piernas rectas y juntas, a un palmo del piso (más fácil: rodillas dobladas)', 'Forma de plátano y aguanta respirando; si la espalda baja se despega, sube las piernas'], mistakes: ['Arquear la espalda baja', 'Aguantar la respiración'] },
  { id: 'tuck-lsit', name: 'L-sit recogido en paralelas', slot: 'core', level: 4, mode: 'seconds', range: [10, 30], muscles: { core: 1, triceps: 0.5, hombros: 0.5 }, equipment: ['paralelas'],
    cues: ['Siéntate en el piso entre las mini paralelas y agárralas a la altura de la cadera', 'Brazos completamente rectos: empuja hacia abajo y aleja los hombros de las orejas', 'Sube las rodillas al pecho y despega la cadera y los pies del piso', 'Aguanta. Si aún no despegas, empieza con un pie apoyado'], mistakes: ['Hombros encogidos', 'Doblar los codos'] },
  // ── Antebrazo con libros ──
  { id: 'wrist-curl', name: 'Curl de muñeca con libros', slot: 'antebrazo_flex', level: 1, mode: 'reps', range: [12, 20], muscles: { antebrazo: 1 }, equipment: ['libros', 'mochila'],
    cues: ['Antebrazo apoyado en el muslo, palma arriba', 'Solo se mueve la muñeca', 'Mochila o libro sujeto con fuerza'], mistakes: ['Mover el codo'] },
  { id: 'wrist-extension', name: 'Extensión de muñeca', slot: 'antebrazo_ext', level: 1, mode: 'reps', range: [12, 20], muscles: { antebrazo: 1 }, equipment: ['libros', 'mochila'],
    cues: ['Igual pero palma abajo', 'Usa menos peso que en el curl'], mistakes: [] },
  { id: 'backpack-hold', name: 'Agarre sosteniendo la mochila', slot: 'agarre', level: 1, mode: 'seconds', range: [20, 45], muscles: { antebrazo: 1 }, equipment: ['mochila'],
    cues: ['De pie, brazo estirado, aprieta el asa', 'Camina por la casa si quieres'], mistakes: [] },
  { id: 'book-pinch', name: 'Pinza de libros', slot: 'agarre', level: 2, mode: 'seconds', range: [15, 40], muscles: { antebrazo: 1 }, equipment: ['libros'],
    cues: ['Sostén un libro grueso solo con la punta de los dedos y el pulgar'], mistakes: [] },
  // ── Blindaje de futbolista: lo que más baja lesiones de ingle e isquio ──
  { id: 'copenhagen', name: 'Copenhagen corto (rodilla en banco)', slot: 'aductor', level: 1, mode: 'reps', range: [4, 12], muscles: { aductores: 1, core: 0.5 }, equipment: ['silla'], source: 'HAROY',
    cues: ['De lado, antebrazo en el piso con el codo bajo el hombro', 'La pierna de arriba apoyada en la silla desde la rodilla hasta el tobillo', 'Sube la cadera hasta que el cuerpo quede recto y la pierna de abajo toque la silla por debajo', 'Baja en 2 o 3 segundos. Las repeticiones son por lado'],
    mistakes: ['Dejar caer la cadera hacia atrás', 'Rebotar abajo'], caution: 'Si la ingle duele (no solo cansa), para y prueba otro día con menos repeticiones.' },
  { id: 'nordic', name: 'Nórdico de isquios', slot: 'nordico', level: 1, mode: 'reps', range: [3, 8], muscles: { isquios: 1, gluteos: 0.5 }, equipment: ['nada'], source: 'NORDIC',
    cues: ['De rodillas sobre un cojín, con los talones atorados bajo un sillón o que alguien te sostenga los tobillos', 'Cuerpo recto de rodillas a cabeza, glúteos apretados', 'Déjate caer hacia adelante lo más lento que puedas, frenando con los isquios', 'Cuando ya no aguantes, frena con las manos y empújate de regreso arriba'],
    mistakes: ['Doblar la cadera (sentarte hacia atrás)', 'Caer de golpe sin frenar'], caution: 'Los primeros días dejan agujetas fuertes atrás del muslo: empieza con 3 repeticiones lentas. Si te dejan adolorido para jugar, hazlo después del partido en vez de antes.' },
  { id: 'wrist-roller', name: 'Enrollador de muñeca casero', slot: 'agarre', level: 3, mode: 'reps', range: [3, 6], muscles: { antebrazo: 1 }, equipment: ['palo'],
    cues: ['Palo de escoba con una cuerda y una botella de agua colgando', 'Enrolla la cuerda girando las muñecas hasta subir la botella y bájala lento', 'Cada subida y bajada cuenta como una repetición'], mistakes: [] },
  // ── 22-dic: más escalones en casa ──
  { id: 'pushup-archer', name: 'Lagartija arquero', slot: 'empuje', level: 9, mode: 'reps', range: [4, 10], muscles: { pecho: 1, triceps: 0.5, hombros: 0.5 }, equipment: ['nada'],
    cues: ['Manos muy abiertas, mucho más que los hombros', 'Baja hacia una mano mientras el otro brazo se queda casi recto', 'Cuenta una por lado'], mistakes: ['Doblar los dos brazos igual', 'Cadera caída'] },
  { id: 'pushup-pseudo', name: 'Lagartija pseudo plancha', slot: 'empuje', level: 10, mode: 'reps', range: [4, 10], muscles: { pecho: 1, hombros: 1, triceps: 0.5 }, equipment: ['nada'],
    cues: ['Manos a la altura de la cintura, dedos hacia los pies', 'Inclínate hacia adelante antes de bajar', 'Cuerpo recto como tabla'], mistakes: ['Manos a la altura del pecho', 'Muñecas que duelen: calienta antes'], caution: 'Si te duelen las muñecas, regresa a la arquero.' },
  { id: 'handstand-wall', name: 'Parada de manos en la pared', slot: 'hombro', level: 6, mode: 'seconds', range: [15, 45], muscles: { hombros: 1, triceps: 0.5, core: 0.5 }, equipment: ['pared'],
    cues: ['Camina con los pies por la pared hasta quedar de cabeza', 'Brazos rectos y empuja el piso', 'Panza al frente de la pared, mirada a las manos'], mistakes: ['Espalda arqueada como plátano', 'Subir sin saber bajar: practica la salida primero'] },
  { id: 'pullup-scap', name: 'Dominada escapular', slot: 'aduccion', level: 1.5, mode: 'reps', range: [6, 12], muscles: { espalda: 1, antebrazo: 0.5 }, equipment: ['barra'],
    cues: ['Cuélgate con brazos rectos', 'Sube unos centímetros solo bajando los hombros, sin doblar codos', 'Aguanta un segundo arriba'], mistakes: ['Doblar los codos', 'Encoger los hombros a las orejas'] },
  { id: 'chinup', name: 'Chin up (palmas hacia ti)', slot: 'aduccion', level: 2.5, mode: 'reps', range: [3, 10], muscles: { espalda: 1, biceps: 1 }, equipment: ['barra'],
    cues: ['Palmas hacia tu cara, manos al ancho de hombros', 'Barbilla arriba de la barra', 'Baja hasta brazos rectos'], mistakes: ['Medio rango', 'Balancearte'] },
  { id: 'cossack', name: 'Sentadilla cosaca', slot: 'aductor', level: 2, mode: 'reps', range: [5, 10], muscles: { aductores: 1, cuadriceps: 0.5, gluteos: 0.5 }, equipment: ['nada'],
    cues: ['Piernas muy abiertas', 'Baja hacia un lado con la otra pierna recta y punta arriba', 'Talón pegado al piso'], mistakes: ['Despegar el talón', 'Ir más abajo de lo que controlas'] },
  { id: 'shrimp-squat', name: 'Sentadilla camarón asistida', slot: 'pierna', level: 5.5, mode: 'reps', range: [3, 8], muscles: { cuadriceps: 1, gluteos: 1 }, equipment: ['nada'],
    cues: ['Dobla una pierna atrás y agárrala del tobillo', 'Baja hasta que la rodilla de atrás toque el piso', 'Con la mano libre agárrate de la pared o de una silla'], mistakes: ['Rodilla que se va hacia adentro', 'Caer de golpe'] },
  { id: 'hip-thrust-couch', name: 'Hip thrust en el sillón', slot: 'bisagra', level: 2.5, mode: 'reps', range: [10, 20], muscles: { gluteos: 1, isquios: 0.5 }, equipment: ['silla'],
    cues: ['Espalda alta recargada en el sillón o banco', 'Sube la cadera hasta quedar como mesa', 'Aprieta glúteos un segundo arriba'], mistakes: ['Arquear la espalda baja', 'Empujar con las puntas'] },
  { id: 'single-rdl', name: 'Peso muerto a una pierna', slot: 'bisagra', level: 4, mode: 'reps', range: [6, 12], muscles: { isquios: 1, gluteos: 1, core: 0.5 }, equipment: ['nada'],
    cues: ['De pie en una pierna, rodilla apenas doblada', 'Inclínate con la espalda recta mientras la otra pierna sube atrás', 'Regresa apretando el glúteo'], mistakes: ['Redondear la espalda', 'Girar la cadera'] },
  { id: 'side-plank', name: 'Plancha lateral', slot: 'core', level: 0.5, mode: 'seconds', range: [20, 45], muscles: { core: 1 }, equipment: ['nada'],
    cues: ['Codo debajo del hombro', 'Cuerpo en línea de cabeza a pies', 'Cuenta un lado y luego el otro'], mistakes: ['Cadera caída', 'Codo adelantado'] },
  { id: 'hanging-knee', name: 'Rodillas al pecho colgado', slot: 'core', level: 3.5, mode: 'reps', range: [6, 15], muscles: { core: 1, antebrazo: 0.5 }, equipment: ['barra'],
    cues: ['Cuélgate con brazos rectos', 'Sube las rodillas al pecho redondeando la espalda baja', 'Baja lento sin columpiarte'], mistakes: ['Usar impulso', 'Solo subir las piernas sin enrollar la cadera'] },
  { id: 'calf-step', name: 'Talones en escalón', slot: 'pantorrilla', level: 3, mode: 'reps', range: [10, 20], muscles: { pantorrillas: 1 }, equipment: ['nada'],
    cues: ['Puntas en la orilla de un escalón, talones al aire', 'Baja el talón lo más que puedas y sube a puntitas', 'Agárrate de la pared'], mistakes: ['Rebotar abajo', 'Medio rango'] },
  // ── 22-dic: gimnasio. Cada patrón tiene su escalera; se progresa con kilos y, al dominarlo, al siguiente. ──
  { id: 'gym-machine-press', name: 'Press de pecho en máquina', slot: 'empuje', level: 1, mode: 'reps', range: [8, 12], muscles: { pecho: 1, triceps: 0.5, hombros: 0.5 }, equipment: ['gym'], gym: true,
    cues: ['Ajusta el asiento: agarres a la altura del pecho', 'Empuja sin bloquear los codos', 'Regresa en 2 segundos'], mistakes: ['Despegar la espalda del respaldo', 'Rebotar al final'], caution: 'Con un adulto o el entrenador del gym la primera vez. Técnica antes que peso: deja 2 repeticiones en reserva.' },
  { id: 'gym-db-press', name: 'Press con mancuernas en banco', slot: 'empuje', level: 2, mode: 'reps', range: [8, 12], muscles: { pecho: 1, triceps: 0.5, hombros: 0.5 }, equipment: ['gym'], gym: true,
    cues: ['Acostado, mancuernas a los lados del pecho', 'Codos a 45 grados del cuerpo, no abiertos en cruz', 'Empuja hacia arriba y junta un poco al final'], mistakes: ['Bajar sin control', 'Arquear de más la espalda'], caution: 'Con un adulto o el entrenador del gym la primera vez. Técnica antes que peso: deja 2 repeticiones en reserva.' },
  { id: 'gym-bench', name: 'Press de banca con barra', slot: 'empuje', level: 3, mode: 'reps', range: [6, 10], muscles: { pecho: 1, triceps: 1, hombros: 0.5 }, equipment: ['gym'], gym: true,
    cues: ['Ojos debajo de la barra, pies firmes en el piso', 'Baja la barra a la parte baja del pecho', 'Siempre con alguien que te cuide'], mistakes: ['Rebotar la barra en el pecho', 'Levantar sin quien te cuide'], caution: 'Con un adulto o el entrenador del gym la primera vez. Técnica antes que peso: deja 2 repeticiones en reserva.' },
  { id: 'gym-db-shoulder', name: 'Press de hombro con mancuernas', slot: 'hombro', level: 1, mode: 'reps', range: [8, 12], muscles: { hombros: 1, triceps: 0.5 }, equipment: ['gym'], gym: true,
    cues: ['Sentado con respaldo, mancuernas a la altura de las orejas', 'Empuja arriba sin chocarlas', 'Abdomen apretado'], mistakes: ['Arquear la espalda baja', 'Bajar a medias'], caution: 'Con un adulto o el entrenador del gym la primera vez. Técnica antes que peso: deja 2 repeticiones en reserva.' },
  { id: 'gym-lateral', name: 'Elevaciones laterales', slot: 'hombro', level: 2, mode: 'reps', range: [10, 15], muscles: { hombros: 1 }, equipment: ['gym'], gym: true,
    cues: ['Mancuernas ligeras, codos apenas doblados', 'Sube los brazos a los lados hasta los hombros', 'Baja en 2 segundos'], mistakes: ['Columpiarte', 'Subir más arriba de los hombros'] },
  { id: 'gym-cable-row', name: 'Remo en polea baja', slot: 'jalon', level: 1, mode: 'reps', range: [8, 12], muscles: { espalda: 1, biceps: 0.5 }, equipment: ['gym'], gym: true,
    cues: ['Pecho alto, espalda recta', 'Jala el agarre al ombligo juntando omóplatos', 'Regresa estirando los brazos sin encorvarte'], mistakes: ['Echarte para atrás para jalar', 'Redondear la espalda'] },
  { id: 'gym-db-row', name: 'Remo con mancuerna a una mano', slot: 'jalon', level: 2, mode: 'reps', range: [8, 12], muscles: { espalda: 1, biceps: 0.5 }, equipment: ['gym'], gym: true,
    cues: ['Rodilla y mano en el banco, espalda plana', 'Jala la mancuerna hacia la cadera', 'Cuenta un lado y luego el otro'], mistakes: ['Girar el torso', 'Jalar hacia el hombro'] },
  { id: 'gym-pulldown', name: 'Jalón al pecho', slot: 'aduccion', level: 1, mode: 'reps', range: [8, 12], muscles: { espalda: 1, biceps: 0.5 }, equipment: ['gym'], gym: true,
    cues: ['Agarre un poco más abierto que los hombros', 'Jala la barra a la parte alta del pecho', 'Sube controlado hasta brazos rectos'], mistakes: ['Jalar detrás de la nuca', 'Echarte muy atrás'] },
  { id: 'gym-assisted-pullup', name: 'Dominada asistida en máquina', slot: 'aduccion', level: 2, mode: 'reps', range: [5, 10], muscles: { espalda: 1, biceps: 1 }, equipment: ['gym'], gym: true,
    cues: ['Más peso en la máquina es más ayuda', 'Barbilla arriba de la barra', 'Cuando hagas 10, quita ayuda'], mistakes: ['Medio rango'] },
  { id: 'gym-pullup', name: 'Dominada', slot: 'aduccion', level: 3, mode: 'reps', range: [3, 10], muscles: { espalda: 1, biceps: 1, antebrazo: 0.5 }, equipment: ['gym'], gym: true,
    cues: ['Brazos estirados abajo, barbilla arriba de la barra', 'Con cinturón y disco cuando hagas 10'], mistakes: ['Medio rango', 'Patear para subir'] },
  { id: 'gym-face-pull', name: 'Face pull en polea', slot: 'jalon_ancho', level: 1, mode: 'reps', range: [12, 15], muscles: { espalda: 1, hombros: 0.5 }, equipment: ['gym'], gym: true,
    cues: ['Polea a la altura de la cara, con cuerda', 'Jala hacia la frente abriendo las manos', 'Codos altos'], mistakes: ['Peso de más que te hace echarte para atrás'] },
  { id: 'gym-db-curl', name: 'Curl con mancuernas', slot: 'biceps', level: 1, mode: 'reps', range: [8, 12], muscles: { biceps: 1, antebrazo: 0.5 }, equipment: ['gym'], gym: true,
    cues: ['Codos pegados al cuerpo', 'Sube girando la palma hacia arriba', 'Baja en 2 segundos'], mistakes: ['Columpiar la espalda'] },
  { id: 'gym-goblet', name: 'Sentadilla goblet', slot: 'pierna', level: 1, mode: 'reps', range: [8, 12], muscles: { cuadriceps: 1, gluteos: 1 }, equipment: ['gym'], gym: true,
    cues: ['Mancuerna pegada al pecho', 'Baja entre las piernas con el pecho alto', 'Rodillas siguen la dirección de los pies'], mistakes: ['Talones despegados', 'Rodillas hacia adentro'], caution: 'Con un adulto o el entrenador del gym la primera vez. Técnica antes que peso: deja 2 repeticiones en reserva.' },
  { id: 'gym-leg-press', name: 'Prensa de piernas', slot: 'pierna', level: 2, mode: 'reps', range: [8, 15], muscles: { cuadriceps: 1, gluteos: 1 }, equipment: ['gym'], gym: true,
    cues: ['Pies al ancho de hombros en la plataforma', 'Baja hasta 90 grados sin despegar la cadera', 'Empuja con todo el pie'], mistakes: ['Bloquear las rodillas arriba', 'Despegar la espalda baja'], caution: 'Con un adulto o el entrenador del gym la primera vez. Técnica antes que peso: deja 2 repeticiones en reserva.' },
  { id: 'gym-squat', name: 'Sentadilla con barra', slot: 'pierna', level: 3, mode: 'reps', range: [6, 10], muscles: { cuadriceps: 1, gluteos: 1, core: 0.5 }, equipment: ['gym'], gym: true,
    cues: ['En el rack, con seguros a la altura correcta', 'Barra en la parte alta de la espalda', 'Baja con el pecho alto y sube empujando el piso'], mistakes: ['Redondear la espalda', 'Cargar más de lo que controlas'], caution: 'Con un adulto o el entrenador del gym la primera vez. Técnica antes que peso: deja 2 repeticiones en reserva.' },
  { id: 'gym-rdl', name: 'Peso muerto rumano con mancuernas', slot: 'bisagra', level: 1, mode: 'reps', range: [8, 12], muscles: { isquios: 1, gluteos: 1 }, equipment: ['gym'], gym: true,
    cues: ['Rodillas apenas dobladas', 'Lleva la cadera atrás y baja las mancuernas pegadas a las piernas', 'Espalda recta todo el tiempo'], mistakes: ['Redondear la espalda', 'Doblar mucho las rodillas'], caution: 'Con un adulto o el entrenador del gym la primera vez. Técnica antes que peso: deja 2 repeticiones en reserva.' },
  { id: 'gym-hip-thrust', name: 'Hip thrust con barra', slot: 'bisagra', level: 2, mode: 'reps', range: [8, 12], muscles: { gluteos: 1, isquios: 0.5 }, equipment: ['gym'], gym: true,
    cues: ['Espalda alta en el banco, barra con protector en la cadera', 'Sube hasta quedar como mesa', 'Aprieta glúteos arriba'], mistakes: ['Arquear la espalda baja'] },
  { id: 'gym-leg-curl', name: 'Curl femoral en máquina', slot: 'nordico', level: 1, mode: 'reps', range: [10, 15], muscles: { isquios: 1 }, equipment: ['gym'], gym: true,
    cues: ['Rodilla alineada con el eje de la máquina', 'Dobla las piernas hasta el fondo', 'Regresa lento'], mistakes: ['Levantar la cadera'] },
  { id: 'gym-calf', name: 'Pantorrilla en máquina', slot: 'pantorrilla', level: 1, mode: 'reps', range: [10, 15], muscles: { pantorrillas: 1 }, equipment: ['gym'], gym: true,
    cues: ['Baja el talón todo lo que puedas', 'Sube a puntitas y aguanta un segundo'], mistakes: ['Rebotar', 'Medio rango'] },
  { id: 'gym-cable-crunch', name: 'Crunch en polea', slot: 'core', level: 1, mode: 'reps', range: [10, 15], muscles: { core: 1 }, equipment: ['gym'], gym: true,
    cues: ['De rodillas, cuerda junto a la cabeza', 'Enrolla la espalda llevando los codos a los muslos', 'Cadera quieta'], mistakes: ['Jalar con los brazos', 'Sentarte en los talones'] },
  { id: 'gym-hanging-leg', name: 'Elevación de piernas colgado', slot: 'core', level: 2, mode: 'reps', range: [6, 12], muscles: { core: 1, antebrazo: 0.5 }, equipment: ['gym'], gym: true,
    cues: ['Cuélgate quieto', 'Sube las piernas enrollando la cadera', 'Baja lento sin columpiarte'], mistakes: ['Impulso'] },
]

export const SLOT_LABEL: Record<Slot, string> = {
  empuje: 'Empuje (pecho)', hombro: 'Hombro', jalon: 'Espalda: grosor', jalon_ancho: 'Espalda: ancho', aduccion: 'Espalda: desde arriba', biceps: 'Bíceps', cuello_flex: 'Cuello adelante', cuello_ext: 'Cuello atrás',
  pierna: 'Pierna', bisagra: 'Glúteo e isquio', pantorrilla: 'Pantorrilla', core: 'Core', antebrazo_flex: 'Antebrazo', antebrazo_ext: 'Antebrazo atrás', agarre: 'Agarre',
  aductor: 'Ingle (blindaje)', nordico: 'Isquio (blindaje)',
}

/** Las dos sesiones del método de Juanma (torso y pierna), adaptadas a casa. */
export const TEMPLATES: { id: 'torso' | 'pierna'; name: string; slots: Slot[] }[] = [
  { id: 'torso', name: 'Torso', slots: ['empuje', 'jalon', 'hombro', 'jalon_ancho', 'biceps', 'aduccion', 'cuello_flex', 'cuello_ext'] },
  { id: 'pierna', name: 'Pierna y core', slots: ['pierna', 'bisagra', 'pantorrilla', 'core', 'antebrazo_flex', 'agarre'] },
]
/** Blindaje de futbolista: dos ejercicios con ensayos que bajan lesiones de ingle e isquio. Va en días de fútbol. */
export const SHIELD_SLOTS: Slot[] = ['aductor', 'nordico']

const BY_ID = new Map(EXERCISES.map(e => [e.id, e]))
export function exercise(id: string): Exercise | undefined { return BY_ID.get(id) }

/**
 * 29-nov: Libre, Redes y Mi rutina guardan la serie con el NOMBRE del catálogo ("Lagartijas"), no con
 * el id del coach. El coach solo buscaba por id, así que esas series no contaban para la recuperación
 * ni para "Esta semana": podía decir "te toca torso" con el pecho recién entrenado. El orden importa:
 * lo más específico primero ("talones en wall sit" es pantorrilla, "pike push up" es hombro).
 */
const POR_NOMBRE: [RegExp, Partial<Record<Muscle, 1 | 0.5>>][] = [
  // Cardio y circuitos no cargan un músculo: no cuentan (si no, "Burpees sin lagartija" sería pecho).
  [/burpee|jumping|climber|cuerda|cindy|wod/, {}],
  [/talon/, { pantorrillas: 1 }],
  [/nordic|isquio|femoral/, { isquios: 1, gluteos: 0.5 }],
  [/puente|gluteo|hip thrust/, { gluteos: 1, isquios: 0.5 }],
  [/aductor|copenhag/, { aductores: 1 }],
  [/cuello/, { cuello: 1 }],
  [/abs|abdom|plancha|hollow|russian|crunch|\bl sit|dragon|v-up|toes|core|elevaciones? de piernas|leg raise|bicicleta|escalador/, { core: 1 }],
  [/handstand|pike|parado de cabeza|planche/, { hombros: 1, triceps: 0.5 }],
  [/diamante|tricep|fondos en banco/, { triceps: 1, pecho: 0.5 }],
  [/lagartij|push|fondo|pecho/, { pecho: 1, triceps: 0.5, hombros: 0.5 }],
  [/hombro/, { hombros: 1, triceps: 0.5 }],
  [/bicep|curl/, { biceps: 1, antebrazo: 0.5 }],
  [/domin|chin|pull|remo|australian|lever|muscle up|espalda|toalla/, { espalda: 1, biceps: 0.5 }],
  [/antebrazo|colgar|agarre/, { antebrazo: 1 }],
  [/sentadill|squat|desplante|zancada|wall sit|pierna|pistol|step|salto/, { cuadriceps: 1, gluteos: 0.5 }],
]
/** Qué músculos trabaja una serie, venga del coach (por id) o de Libre y Redes (por nombre). */
export function musculosDeSerie(name: string): Partial<Record<Muscle, 1 | 0.5>> {
  const ex = exercise(name)
  if (ex) return ex.muscles
  const n = name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  return POR_NOMBRE.find(([re]) => re.test(n))?.[1] ?? {}
}
/** Si una serie es de torso o de pierna, por su músculo principal. */
export function grupoDeSerie(name: string): 'torso' | 'pierna' | 'extra' | null {
  const principal = Object.entries(musculosDeSerie(name)).find(([, w]) => w === 1)?.[0]
  return MUSCLES.find(m => m.id === principal)?.group ?? null
}
/** La escalera de casa de un patrón (sin los del gym). */
export function ladder(slot: Slot): Exercise[] { return EXERCISES.filter(e => e.slot === slot && !e.gym).sort((a, b) => a.level - b.level) }
/** 22-dic: la escalera del gimnasio de un patrón. Vacía si ese patrón no tiene versión de gym. */
export function gymLadder(slot: Slot): Exercise[] { return EXERCISES.filter(e => e.slot === slot && e.gym).sort((a, b) => a.level - b.level) }
const escaleraDe = (e: Exercise) => e.gym ? gymLadder(e.slot) : ladder(e.slot)
export function nextInLadder(id: string): Exercise | undefined {
  const e = exercise(id)
  if (!e) return undefined
  // Mismo tipo primero (plancha a hollow); si no hay, el siguiente escalón aunque cambie (pica sostenida a negativa).
  const up = escaleraDe(e).filter(x => x.level > e.level)
  // 22-dic: el mismo tipo gana solo si está cerca (2 niveles); si no, la pica sostenida brincaba a la parada de manos.
  return up.find(x => x.mode === e.mode && x.level - e.level <= 2) ?? up[0]
}
/** El escalón de abajo, para cuando todavía no sale con buena técnica. */
export function prevInLadder(id: string, equipment?: string[]): Exercise | undefined {
  const e = exercise(id)
  if (!e) return undefined
  return escaleraDe(e).filter(x => x.level < e.level && (!equipment || x.equipment.every(q => q === 'nada' || equipment.includes(q)))).pop()
}
/** En qué paso de su escalera vas: "paso 2 de 5". */
export function pasoDe(id: string): { n: number; total: number } | null {
  const e = exercise(id)
  if (!e) return null
  const l = escaleraDe(e)
  return { n: l.findIndex(x => x.id === e.id) + 1, total: l.length }
}
export function muscleLabel(id: string): string { return MUSCLES.find(m => m.id === id)?.label ?? id }

/** Lo que más conviene conseguir para entrenar en casa, en orden de impacto. */
export const HOME_GEAR: { name: string; why: string; how: string; unlocks: string }[] = [
  { name: 'Barra de dominadas de puerta', why: 'Ya no es indispensable: tu espalda crece con la rutina sin barra. La barra suma dominadas de verdad y colgarte para el agarre.', how: 'Las de presión o las que se apoyan en el marco, sin tornillos. Revisa que tu marco sea de concreto o madera firme y que la barra diga el peso máximo.', unlocks: 'Dominadas, negativas, colgarte para el agarre, elevaciones de rodillas.' },
  { name: 'Ligas de resistencia', why: 'Baratas y te dan jalones que en casa no existen: face pulls, separaciones y remos.', how: 'Un juego de 3 a 5 ligas de distinta dureza. Se amarran a la manija de la puerta o a la barra.', unlocks: 'Remo con liga, face pull, dominada asistida.' },
  { name: 'Báscula para tu mochila', why: 'Juanma pesa sus libros para aplicar sobrecarga progresiva. Si no sabes cuánto cargas, no sabes si progresas.', how: 'La báscula del baño: pésate con y sin la mochila y resta.', unlocks: 'Saber exactamente cuántos kilos le subes a lagartijas, sentadillas y cuello.' },
  { name: 'Enrollador de muñeca casero', why: 'El mejor ejercicio de antebrazo por casi cero pesos.', how: 'Un palo de escoba, 1.5 metros de cuerda y una botella o garrafón con agua. Ata la cuerda al centro del palo.', unlocks: 'Antebrazos y agarre fuertes.' },
  { name: 'Garrafones o botellas con arena', why: 'Mancuernas improvisadas para curl, remo y sentadilla.', how: 'Un garrafón de 5 litros con agua pesa unos 5 kg. Con arena pesa más.', unlocks: 'Curl, remo a una mano, sentadilla copa.' },
  { name: 'Toalla gruesa', why: 'Juanma la usa para el cuello: hace cómodo poner peso en la frente o la nuca.', how: 'La que ya tienes. En un piso liso también es tu dominada en el piso.', unlocks: 'Cuello con libros, dominada en el piso.' },
]

/** Fotos de referencia (Free Exercise DB, dominio público). `similar` = en qué cambia la versión casera. */
export const IMAGES: Record<string, { similar?: string; photo?: string }> = {
  // 22-dic: escalones nuevos con la foto del movimiento de base y qué cambia.
  'pushup-archer': { photo: 'pushup', similar: 'Como la normal, con las manos muy abiertas y bajando hacia un lado.' },
  'pushup-pseudo': { photo: 'pushup', similar: 'Como la normal, con las manos a la altura de la cintura y el cuerpo inclinado al frente.' },
  'pullup-scap': { photo: 'pullup', similar: 'Colgado igual, pero solo bajas los hombros sin doblar los codos.' },
  'chinup': { photo: 'pullup', similar: 'Igual que la dominada, con las palmas hacia ti.' },
  'cossack': { photo: 'lunge', similar: 'Como la zancada, pero hacia un lado y con la otra pierna recta.' },
  'shrimp-squat': { photo: 'pistol', similar: 'Como la pistol, con la pierna libre doblada hacia atrás.' },
  'hip-thrust-couch': { photo: 'glute-bridge', similar: 'Como el puente, con la espalda alta recargada en el sillón.' },
  'single-rdl': { photo: 'rdl-backpack', similar: 'Como el rumano, parado en una pierna y sin peso.' },
  'side-plank': { photo: 'plank', similar: 'Como la plancha, de lado sobre un codo.' },
  'hanging-knee': { photo: 'pullup', similar: 'Colgado como en la dominada, subiendo las rodillas al pecho.' },
  'calf-step': { photo: 'calf-raise', similar: 'Igual, con las puntas en la orilla de un escalón.' },
  'pushup-wall': { similar: "Igual, pero con las manos en la pared: más vertical y más fácil." },
  'pushup-incline': {},
  'pushup-knee': { similar: "Igual, pero con las rodillas apoyadas en el piso." },
  'pushup': {},
  'pushup-parallettes': { similar: "Con mini paralelas en vez de mancuernas: bajas más que las manos." },
  'pushup-diamond': {},
  'pushup-decline': {},
  'pushup-backpack': { similar: "Igual, con la mochila bien apretada en la espalda." },
  'row-backpack-1arm': { similar: "Con la mochila en vez de mancuerna y la mano en una silla." },
  'row-backpack': { similar: "Con la mochila de las dos asas y los codos abiertos hacia afuera." },
  'row-table': { similar: "Bajo una mesa muy firme en vez de una barra, con rodillas dobladas." },
  'row-table-straight': { photo: 'row-table', similar: "Bajo una mesa muy firme, con las piernas rectas." },
  'pullup-negative': { similar: "Solo la bajada, lo más lento que puedas." },
  'pullup': {},
  'curl-backpack': { similar: "Con la mochila agarrada de las asas." },
  'neck-curl': { similar: "Empieza sin peso; luego libros con una toalla." },
  'neck-extension': { similar: "Empieza sin peso; luego libros con una toalla." },
  'squat': {},
  'squat-backpack': { similar: "Con la mochila abrazada contra el pecho." },
  'lunge': { similar: "Sin peso, o con la mochila." },
  'split-squat': { similar: "Búlgara: el pie de atrás arriba de una silla." },
  'split-squat-backpack': { similar: "Búlgara con la mochila y el pie de atrás en una silla." },
  'glute-bridge': {},
  'single-bridge': {},
  'pistol-box': { photo: 'pistol', similar: 'Igual, pero sin pesa y bajas hasta tocar una silla.' },
  'pistol-assisted': { photo: 'pistol', similar: 'Igual, pero sin pesa y agarrado de las manijas de una puerta.' },
  'pistol': { similar: 'Sin pesa: estira los brazos al frente para equilibrarte.' },
  'rdl-backpack': { similar: "Con la mochila pegada a las piernas." },
  'calf-raise': { similar: "Sin peso, en el borde de un escalón." },
  'calf-raise-single': { similar: "A una pierna, apoyado en la pared." },
  'plank': {},
  'dead-bug': {},
  'wrist-curl': { similar: "Con un libro o la mochila." },
  'wrist-extension': { similar: "Con un libro o la mochila, palma abajo." },
  'backpack-hold': { similar: "Con la mochila en una mano." },
  'book-pinch': { similar: "Con un libro grueso en vez de discos." },
  'wrist-roller': { similar: "Palo de escoba, cuerda y botella de agua." },
}
/**
 * Dibujos técnicos de Bambú: los ejercicios sin foto libre confiable. No son IA: salen de
 * ángulos escritos a mano en scripts/figuras_ejercicios.py, así que la técnica es la de las indicaciones.
 */
export const DRAWN = ['pike', 'pike-elevated', 'pike-parallettes', 'curl-towel', 'hollow', 'tuck-lsit', 'copenhagen', 'nordic', 'floor-towel-pull',
  // Habilidades (6-dic): pasos que ninguna foto enseña bien.
  'handstand-wall', 'handstand-chest', 'handstand-off', 'handstand-free', 'crow', 'lsit', 'lsit-one', 'compression']
export type ExerciseImage = { start: string; end: string; similar?: string; drawn?: boolean }
/** Escalones previos que usan el dibujo de la pica (misma posición). */
const COMO_PICA: Record<string, string> = {
  'pike-hold': 'Quédate en la posición de arriba (la V), sin bajar.',
  'pike-negative': 'Solo la bajada, en 4 segundos. Para subir, apoya las rodillas.',
}
export function imageOf(id: string): ExerciseImage | null {
  if (COMO_PICA[id]) return id === 'pike-hold'
    ? { start: 'ejercicios/pike-0.svg', end: 'ejercicios/pike-0.svg', similar: COMO_PICA[id], drawn: true }
    : { start: 'ejercicios/pike-0.svg', end: 'ejercicios/pike-1.svg', similar: COMO_PICA[id], drawn: true }
  if (DRAWN.includes(id)) return { start: `ejercicios/${id}-0.svg`, end: `ejercicios/${id}-1.svg`, drawn: true }
  const meta = IMAGES[id]
  const file = meta?.photo ?? id
  return meta ? { start: `ejercicios/${file}-0.jpg`, end: `ejercicios/${file}-1.jpg`, similar: meta.similar } : null
}
