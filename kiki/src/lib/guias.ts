const GUIAS: [RegExp, string[]][] = [
  [/^pr[aá]ctica de handstand/i, [
    'Tocas Empezar una vez: el reloj te marca 30 s arriba y 30 s de descanso, 5 veces.',
    'Cuando diga arriba, sube con el pecho hacia la pared y aguanta con el cuerpo recto.',
    'Ya arriba, despega un pie y luego los dos unos segundos; vuelve a tocar la pared con las puntas.',
    'Suena y vibra en cada cambio. Si la postura se cae, baja antes y espera el siguiente intento.',
  ]],
  [/^handstand (pecho a la pared|contra (la )?pared)/i, [
    'Empieza en lagartija con los pies contra la pared.',
    'Camina con los pies hacia arriba y acerca las manos hasta quedar a un palmo de la pared.',
    'Empuja el piso con los hombros hacia las orejas, costillas adentro, glúteos apretados y puntas estiradas.',
    'Para bajar, camina con las manos hacia atrás. No te dejes caer.',
  ]],
  [/^despegar pies en handstand/i, [
    'Sube con el pecho hacia la pared como siempre.',
    'Despega las puntas de la pared 1 a 3 s, primero una y luego las dos.',
    'Si sientes que te vas hacia afuera, aprieta los dedos contra el piso.',
    'Regresa las puntas a la pared con suavidad. Cada despegue cuenta como una.',
  ]],
  [/^negativas de handstand a ranita/i, [
    'Sube a handstand con la pared en la espalda (pateando suave).',
    'Baja lento, en 3 a 5 s: dobla un poco los codos y lleva las rodillas hacia los brazos.',
    'Termina en ranita y aguántala un momento antes de bajar los pies.',
  ]],
  [/^handstand toque de hombros/i, [
    'Sube con el pecho hacia la pared.',
    'Pasa el peso a una mano y toca el hombro contrario con la otra.',
    'Alterna lados. Que el cuerpo no gire: aprieta abdomen y glúteos.',
  ]],
  [/^handstand push up/i, [
    'Pecho o espalda a la pared, manos un poco más abiertas que los hombros.',
    'Baja hasta que la cabeza quede un poco adelante de las manos, formando un triángulo.',
    'Codos hacia atrás, no abiertos. Sube empujando hasta estirar los brazos.',
  ]],
  [/^handstand libre/i, [
    'Busca un lugar donde puedas caer sin pegarle a nada.',
    'Sube pateando con una pierna y junta las piernas arriba, cuerpo recto.',
    'Si te vas de espaldas, aprieta los dedos; si regresas, empuja con la base de la mano.',
    'Para salir, gira de lado como rueda de carro y cae de pie.',
  ]],
  [/^ranita/i, [
    'Agáchate con las manos al ancho de los hombros y los dedos bien abiertos.',
    'Apoya las rodillas sobre la parte de atrás de los brazos, cerca de los codos.',
    'Inclínate hacia adelante hasta que se despeguen los pies. Mira un poco al frente.',
    'Si te da miedo caer de frente, pon una almohada adelante.',
  ]],
  [/^tuck planche/i, [
    'Manos al ancho de los hombros y brazos totalmente rectos.',
    'Inclínate hasta que los hombros pasen por delante de las manos.',
    'Rodillas al pecho, espalda redonda y empuja el piso; despega los pies.',
    'La cadera arriba, a la altura de los hombros.',
  ]],
  [/^planche lean/i, [
    'Ponte en lagartija con los brazos rectos.',
    'Lleva los hombros por delante de las manos, sin doblar los codos.',
    'Espalda un poco redonda, empujando el piso, y el cuerpo recto de pies a cabeza.',
  ]],
  [/^pseudo planche push ups?/i, [
    'Lagartija con las manos a la altura de la cintura y los dedos hacia afuera.',
    'Lleva los hombros por delante de las manos y no los regreses en toda la serie.',
    'Baja con los codos pegados al cuerpo y sube empujando el piso.',
  ]],
  [/^planche/i, [
    'Como el tuck planche, pero con las piernas rectas y juntas.',
    'Brazos rectos, hombros muy por delante de las manos y espalda un poco redonda.',
    'El cuerpo recto y paralelo al piso. Si no llegas, abre las piernas.',
  ]],
  [/^pike push ups?/i, [
    'Sube la cadera en V invertida, con los pies cerca de las manos.',
    'Baja la cabeza un poco adelante de las manos, formando un triángulo.',
    'Codos hacia atrás, no abiertos. Sube empujando hasta estirar los brazos.',
    'Cuando te salgan 8 limpias en todas las series, pon los pies en una silla.',
  ]],
  [/^front lever tuck/i, [
    'Cuélgate con los brazos rectos y baja los hombros, lejos de las orejas.',
    'Lleva las rodillas al pecho y sube la cadera hasta que la espalda quede paralela al piso.',
    'Jala la barra hacia la cadera sin doblar los codos.',
  ]],
  [/^front lever/i, [
    'Cuélgate con los brazos rectos y baja los hombros, lejos de las orejas.',
    'Sube el cuerpo recto hasta quedar paralelo al piso, boca arriba.',
    'Jala la barra hacia la cadera y aprieta glúteos y abdomen.',
  ]],
  [/^back lever/i, [
    'Desde la barra, pasa las piernas entre los brazos y baja lento con la espalda hacia el piso.',
    'Brazos rectos. En tuck, rodillas al pecho; completo, cuerpo recto y paralelo al piso.',
    'Entra y sal despacio. Si te duele el hombro, para.',
  ]],
  [/^muscle up/i, [
    'Cuélgate y haz un jalón explosivo, llevando la barra hacia el pecho bajo.',
    'Arriba, pasa rápido las muñecas sobre la barra y lleva el pecho por encima.',
    'Termina con un fondo hasta estirar los brazos. Baja controlado.',
  ]],
  [/^l[ -]?sit/i, [
    'Manos junto a la cadera y brazos rectos: empuja el piso.',
    'Hombros abajo, lejos de las orejas.',
    'Piernas rectas y juntas al frente. Si aún no puedes, dobla las rodillas al pecho.',
  ]],
  [/^compresi[oó]n sentado/i, [
    'Siéntate con las piernas rectas y las manos al lado de las rodillas.',
    'Sube las dos piernas sin ayuda de las manos y aguanta 1 a 2 s.',
    'Baja lento. Es lo que te va a dar fuerza para el press a handstand.',
  ]],
  [/^estiramiento pancake y pike/i, [
    'Pike: piernas juntas y rectas; dobla desde la cadera con la espalda larga.',
    'Pancake: piernas abiertas; lleva el pecho hacia el piso, también desde la cadera.',
    'Más o menos 1 minuto cada posición, respirando y sin rebotar.',
  ]],
]

const GYM: Record<string, string[]> = {
  'Press de pecho en máquina': [
    'Ajusta el asiento para que las manijas queden a la altura del pecho.',
    'Espalda pegada al respaldo y pies firmes en el piso.',
    'Empuja hasta casi estirar los brazos, sin trabar los codos.',
    'Regresa lento, en 2 o 3 segundos.',
  ],
  'Press de pecho con mancuernas': [
    'Acuéstate en la banca con una mancuerna en cada mano, a la altura del pecho.',
    'Junta un poco los omóplatos y deja los pies firmes en el piso.',
    'Empuja hacia arriba hasta casi estirar los brazos.',
    'Baja lento, con los codos un poco abiertos y no pegados a la cabeza.',
  ],
  'Press de banca con barra': [
    'Acuéstate con los ojos debajo de la barra y tómala un poco más abierta que tus hombros.',
    'Junta los omóplatos, pies firmes, y saca la barra con los brazos estirados.',
    'Baja lento hasta rozar el pecho y empuja hacia arriba.',
    'Si vas a subir mucho peso, pide a alguien que te cuide.',
  ],
  'Press de hombro en máquina': [
    'Ajusta el asiento para que las manijas queden a la altura de los hombros.',
    'Espalda pegada al respaldo.',
    'Empuja hacia arriba sin trabar los codos y baja lento hasta la altura de las orejas.',
  ],
  'Press de hombro con mancuernas': [
    'Sentado o de pie, sube las mancuernas a la altura de los hombros con las palmas al frente.',
    'Aprieta el abdomen para no arquear la espalda.',
    'Empuja hacia arriba hasta casi juntar las mancuernas y baja lento.',
  ],
  'Elevaciones laterales con mancuernas': [
    'De pie, una mancuerna en cada mano a los lados, con los codos un poco doblados.',
    'Sube los brazos hacia los lados hasta la altura de los hombros.',
    'Baja lento. Si tienes que balancearte, es demasiado peso.',
  ],
  'Press militar con barra': [
    'De pie, toma la barra un poco más abierta que tus hombros, apoyada arriba del pecho.',
    'Aprieta glúteos y abdomen.',
    'Empuja la barra hacia arriba, pasando cerca de tu cara, hasta tenerla arriba de tu cabeza.',
    'Baja lento al pecho.',
  ],
  'Remo con liga': [
    'Amarra la liga a algo firme a la altura del pecho.',
    'Con la espalda recta, jala hacia tu abdomen llevando los codos atrás.',
    'Junta los omóplatos un instante y regresa lento.',
  ],
  'Remo sentado en polea': [
    'Siéntate con los pies en los apoyos y las rodillas un poco dobladas.',
    'Con la espalda recta, jala la manija hacia tu abdomen llevando los codos atrás.',
    'Junta los omóplatos un instante y regresa lento sin encorvarte.',
  ],
  'Remo con mancuernas': [
    'Apoya una mano y una rodilla en la banca, con la espalda recta y paralela al piso.',
    'Con la otra mano jala la mancuerna hacia tu cadera.',
    'Baja lento hasta estirar el brazo. Haz las mismas con cada brazo.',
  ],
  'Remo con barra': [
    'Toma la barra con las manos a la anchura de los hombros.',
    'Dobla un poco las rodillas e inclínate desde la cadera con la espalda recta.',
    'Jala la barra hacia tu ombligo y baja lento.',
    'Si se te redondea la espalda, baja el peso.',
  ],
  'Jalón al pecho en polea': [
    'Ajusta el rodillo para que sujete tus muslos.',
    'Toma la barra más abierta que tus hombros.',
    'Jala la barra hacia la parte de arriba del pecho, llevando los codos hacia abajo.',
    'Sube lento hasta estirar los brazos.',
  ],
  'Dominadas asistidas en máquina': [
    'Elige el peso de ayuda: más peso es más fácil.',
    'Rodillas o pies sobre la plataforma y manos en las manijas.',
    'Sube hasta que la barbilla pase las manos y baja lento.',
    'Cuando te salgan fáciles, baja el peso de ayuda.',
  ],
  'Extensión de tríceps en polea': [
    'De pie frente a la polea, toma la barra o la cuerda con los codos pegados al cuerpo.',
    'Empuja hacia abajo hasta estirar los brazos.',
    'Regresa lento sin despegar los codos.',
  ],
  'Extensión de tríceps con mancuerna': [
    'Sentado, toma una mancuerna con las dos manos detrás de tu cabeza.',
    'Codos apuntando al techo.',
    'Estira los brazos hacia arriba y baja lento detrás de la cabeza.',
  ],
  'Curl con liga': [
    'Pisa la liga y toma las puntas con las palmas al frente.',
    'Con los codos pegados al cuerpo, sube las manos hacia los hombros.',
    'Baja lento hasta estirar los brazos.',
  ],
  'Curl en polea': [
    'Frente a la polea baja, toma la barra con las palmas hacia arriba.',
    'Con los codos pegados al cuerpo, sube hacia los hombros.',
    'Baja lento sin mover los codos.',
  ],
  'Curl con mancuernas': [
    'De pie, una mancuerna en cada mano con las palmas al frente.',
    'Con los codos pegados al cuerpo, sube las mancuernas hacia los hombros.',
    'Baja lento. Si tienes que balancearte, es demasiado peso.',
  ],
  'Curl con barra': [
    'De pie, toma la barra a la anchura de los hombros con las palmas hacia arriba.',
    'Con los codos pegados al cuerpo, sube la barra hacia el pecho.',
    'Baja lento sin mover la espalda.',
  ],
  'Prensa de pierna': [
    'Espalda pegada al respaldo y pies en la plataforma a la anchura de los hombros.',
    'Quita los seguros y baja lento hasta que las rodillas queden cerca del pecho, sin despegar la cadera.',
    'Empuja con todo el pie sin trabar las rodillas.',
    'Al terminar, pon los seguros.',
  ],
  'Sentadilla goblet': [
    'Toma una mancuerna con las dos manos, pegada al pecho.',
    'Pies un poco más abiertos que la cadera y puntas un poco hacia afuera.',
    'Baja como si te sentaras, con el pecho arriba y las rodillas hacia donde apuntan los pies.',
    'Sube empujando con todo el pie.',
  ],
  'Desplantes con mancuernas': [
    'De pie, una mancuerna en cada mano.',
    'Da un paso largo al frente y baja hasta que la rodilla de atrás casi toque el piso.',
    'Empuja con el pie de adelante para regresar y cambia de pierna.',
  ],
  'Sentadilla con barra': [
    'Apoya la barra en la parte alta de la espalda, no en el cuello, y sácala del rack con dos pasos atrás.',
    'Pies a la anchura de los hombros.',
    'Baja con el pecho arriba hasta que la cadera quede a la altura de las rodillas.',
    'Sube empujando con todo el pie. Usa los seguros del rack.',
  ],
  'Curl femoral en máquina': [
    'Ajusta la máquina para que el rodillo quede arriba de tus talones.',
    'Dobla las rodillas llevando los talones hacia los glúteos.',
    'Regresa lento sin que el peso choque.',
  ],
  'Peso muerto rumano con mancuernas': [
    'De pie, una mancuerna en cada mano frente a tus muslos, con las rodillas un poco dobladas.',
    'Lleva la cadera hacia atrás y baja las mancuernas pegadas a las piernas, con la espalda recta.',
    'Cuando sientas que se estira la parte de atrás de las piernas, sube apretando los glúteos.',
  ],
  'Peso muerto rumano con barra': [
    'De pie, toma la barra a la anchura de los hombros, con las rodillas un poco dobladas.',
    'Lleva la cadera hacia atrás y baja la barra pegada a las piernas, con la espalda recta.',
    'Cuando sientas que se estira la parte de atrás de las piernas, sube apretando los glúteos.',
    'Si se te redondea la espalda, baja el peso.',
  ],
  'Hip thrust con barra': [
    'Siéntate en el piso con la espalda alta apoyada en una banca y la barra sobre la cadera, con un cojín.',
    'Pies firmes a la anchura de la cadera.',
    'Sube la cadera hasta que tu cuerpo quede recto de hombros a rodillas y aprieta los glúteos.',
    'Baja lento.',
  ],
  'Pantorrilla en máquina': [
    'Pon las puntas de los pies en el escalón con los talones afuera.',
    'Sube lo más alto que puedas y aguanta un instante.',
    'Baja lento hasta sentir que se estira la pantorrilla.',
  ],
  'Elevación de talones con mancuernas': [
    'De pie con una mancuerna en cada mano y, si tienes, las puntas en un escalón.',
    'Sube en puntas lo más alto que puedas y aguanta un instante.',
    'Baja lento hasta abajo.',
  ],
  'Crunch en polea': [
    'Hincado frente a la polea alta, toma la cuerda y llévala junto a tu cabeza.',
    'Dobla el tronco hacia el piso apretando el abdomen, sin mover la cadera.',
    'Regresa lento.',
  ],
  'Calentamiento: 5 min de remo': [
    'Ritmo cómodo: puedes hablar sin ahogarte.',
    'Empuja primero con las piernas, luego inclínate un poco atrás y al final jala con los brazos.',
    'Regresa al revés: brazos, cuerpo y piernas.',
  ],
  'Calentamiento: 5 min de caminadora o bici': [
    'Ritmo cómodo: puedes hablar sin ahogarte.',
    'En el último minuto sube un poco la velocidad.',
  ],
}

export function guiaDe(nombre: string): string[] | null {
  const n = nombre.trim()
  return GUIAS.find(([re]) => re.test(n))?.[1] ?? GYM[n] ?? null
}
