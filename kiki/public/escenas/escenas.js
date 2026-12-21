const AQUI = new URL('.', import.meta.url).href
const MARCADO = `<div class="vista" data-e="como"><div class="tel camara guiada" id="guiada" data-paso="0" role="img" aria-label="Tu día se va llenando con lo que registras y al cumplirlo ganas minutos, racha y puntos">
      <div class="cm cm-dia"><header><p><b>Hoy</b><small id="cm-van">0 de 8</small></p><span><i id="cm-barra"></i></span></header><div class="cm-rollo"><ul><li style="--c:#1cb0f6"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5M7 7v10M17 7v10M20 9.5v5M7 12h10"/></svg></i><b>10 lagartijas</b><small>Con cámara</small></li><li style="--c:#ff9600"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3v6a3 3 0 0 0 6 0V3M9 12v9M9 3v5"/><path d="M18 21V3c-2.4 1.6-3 5-3 9h3"/></svg></i><b>Desayuno</b><small>379 kcal</small></li><li style="--c:#ce82ff"><i><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 17.8h2"/></svg></i><b>Instagram</b><small>5 min</small></li><li style="--c:#37cb69"><i><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="M14.6 9.4c-.6-.8-1.5-1.2-2.6-1.2-1.5 0-2.5.8-2.5 1.9s1 1.6 2.5 1.9 2.6.8 2.6 2-1.1 1.9-2.6 1.9c-1.2 0-2.2-.4-2.7-1.3M12 6.6v10.8"/></svg></i><b>Gastaste $85</b><small>Comida</small></li><li style="--c:#ffc800"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5C10 5 7 4.6 4 5v13c3-.4 6 0 8 1.5 2-1.5 5-1.9 8-1.5V5c-3-.4-6 0-8 1.5ZM12 6.5v13"/></svg></i><b>Leíste</b><small>5 min</small></li><li style="--c:#4f9dff"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 6.500 1.700 1.700L9 5M4 13l1.700 1.700L9 11.500M13 7h7M13 13.500h7M13 19.500h7M5 19.500h3"/></svg></i><b>Entregar reporte</b><small>Lista</small></li><li style="--c:#2fd0b5"><i><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.600"/><path d="m8.200 12.400 2.600 2.600 5-5.400"/></svg></i><b>Tender la cama</b><small>Cumplido</small></li><li style="--c:#ff6f59"><i><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5.800"/><path d="M9.300 6.800 10 3h4l.7 3.800M9.300 17.200 10 21h4l.7-3.800M12 9.500V12l1.700 1.200"/></svg></i><b>Corriste</b><small>5.2 km</small></li></ul></div></div>
      <div class="cm cm-gana"><p>Y esto te ganas</p><ul><li class="azul"><i><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 17.8h2"/></svg></i><p><b>+25 min</b><small>para tus redes</small></p></li><li class="brasa"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c.6 3.2 5 5 5 10a5 5 0 0 1-10 0c0-1.8.8-3 1.8-3.9.2 1.3.8 2 1.6 2.3C10 8.5 10.6 5.5 12 3Z"/></svg></i><p><b>24 días</b><small>seguidos</small></p></li><li class="oro"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0ZM7.5 5.5H4c0 2.8 1.2 4.6 3.8 5M16.5 5.5H20c0 2.8-1.2 4.6-3.8 5M12 13.5V18M8.5 20h7"/></svg></i><p><b>2.º lugar</b><small>entre tus amigos</small></p></li></ul></div>
    </div></div>
<div class="vista" data-e="entrena"><div id="casa-camara"><div class="tel camara" id="camara">
      <div class="cam-fondo" aria-hidden="true"></div>
      <svg viewBox="0 0 390 844" role="img" aria-label="Una persona hace ejercicio y la cámara cuenta cada repetición"><g class="cam-cuerpo"><path class="cam-barra" d="M96 214H318"/><g class="cuerpo-sombra"></g><g class="cuerpo-linea"></g><g class="cuerpo-punto"></g></g><path class="cam-marco" d="M44 190V150H84M306 150H346V190M346 640V680H306M84 680H44V640"/></svg>
      <div class="cam-elige" aria-hidden="true"><small>Elige tu ejercicio</small><p id="cam-elige"><b class="on">Lagartijas</b><b>Dominadas</b><b>Plancha</b><b>Sentadillas</b></p><i></i><i></i><i></i><i></i></div>
      <div class="cam-num"><b id="cam-num">0</b><span id="cam-falta">Meta 4 · faltan 4</span></div>
      <div class="cam-min" id="cam-min"><b>+0 min</b><span>de redes · 4 = 1 min</span></div>
      <div class="cam-vara" aria-hidden="true"><i id="cam-vara"></i><span id="cam-pct">0%</span></div>
      <p class="cam-voz" id="cam-voz">Lagartijas</p>
      <div class="cam-listo"><p><b>4 sentadillas</b><small>Guardado en tu día</small></p><span class="sello"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5 15 4l3.800-.3.9 3.700 3 2.300-1.600 3.500.9 3.800-3.600 1.400-1.800 3.400-3.800-.7L9 23.200l-2.600-2.900-3.800-.5-.1-3.900L0 12.900l2.400-3-.1-3.900 3.800-.8L8 1.800Z"/><path class="pal" d="m7.500 12.400 3 3 6-6.400"/></svg><span>Con cámara</span></span></div>
    </div></div></div>
<div class="vista" data-e="comida"><div class="tel camara guiada" id="plato" data-paso="0" role="img" aria-label="Eliges huevo, tortilla y plátano, Bambú suma la proteína y ves cuánta te falta en el día"><div class="fz-todo"><div class="fz-caja">
      <div class="fz fz-come"><p>¿Qué comiste?</p><div class="fz-pest"><b class="on">Buscar</b><b>A ojo</b><b>Etiqueta</b></div><ul><li><p><b>Huevo</b><small>2 piezas</small></p><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.500 4 4 8.500-9"/></svg></i></li><li><p><b>Tortilla</b><small>2 piezas</small></p><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.500 4 4 8.500-9"/></svg></i></li><li><p><b>Plátano</b><small>1 pieza</small></p><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.500 4 4 8.500-9"/></svg></i></li></ul></div>
      <div class="fz fz-cuenta"><svg class="fz-plato" viewBox="0 0 240 240" aria-hidden="true"><circle class="pl-a" cx="120" cy="120" r="112"/><circle class="pl-b" cx="120" cy="120" r="84"/><g class="pl-va"><g transform="rotate(-14 150 92)"><circle cx="150" cy="92" r="43" fill="#f3d08a"/><circle cx="150" cy="92" r="43" fill="none" stroke="#e0b565" stroke-width="5"/><g fill="#d9a552"><circle cx="136" cy="80" r="5"/><circle cx="162" cy="74" r="4"/><circle cx="160" cy="103" r="6"/><circle cx="138" cy="108" r="4"/></g></g></g><g class="pl-va"><path d="M62 92c10-18 34-18 44-5 9 11 22 15 19 33-2 14-17 13-24 23-8 12-27 14-36 2-7-9-17-9-18-24-1-12 9-17 15-29Z" fill="#fffaf0"/><circle cx="87" cy="114" r="15.500" fill="#ffb52e"/><path d="M79 108c2-4 6-6 10-5" fill="none" stroke="#ffe09a" stroke-width="4" stroke-linecap="round"/></g><g class="pl-va"><path d="M104 186c30 10 66-4 76-36 2-6 11-5 11 2-1 34-36 62-80 52-10-2-16-22-7-18Z" fill="#ffd43b"/><path d="M112 193c30 5 60-9 73-36" fill="none" stroke="#dfae17" stroke-width="4" stroke-linecap="round"/><path d="M180 150c1-5 3-8 7-9" fill="none" stroke="#7a5a1b" stroke-width="7" stroke-linecap="round"/></g></svg><div class="fz-dos"><p><small>Calorías</small><b id="pl-kcal">0</b></p><p><small>Proteína</small><b id="pl-prot">0 g</b></p></div></div>
      <div class="fz fz-falta"><div class="fz-aro"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50"/><circle class="va" cx="60" cy="60" r="50" pathLength="1"/></svg><p><b id="aro-n">17 g</b><small>de 122 g de proteína</small></p></div><ul><li><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.500 4 4 8.500-9"/></svg></i><b>Desayuno</b></li><li><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.500 4 4 8.500-9"/></svg></i><b>Comida</b></li><li><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.500 4 4 8.500-9"/></svg></i><b>Cena</b></li></ul><em id="aro-falta">Te faltan 105 g</em></div>
    </div></div></div></div>
<div class="vista" data-e="redes"><div class="pila"><div class="tel cortina" id="cortina" role="img" aria-label="Instagram se cierra con una cortina de bambú y se abre al hacer lagartijas">
      <div class="ct-app"><header><span class="app-ico ig"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"/></svg></span><i></i></header><div class="ct-feed"><article><p><i></i><i></i></p><i></i><i></i></article><article><p><i></i><i></i></p><i></i><i></i></article><article><p><i></i><i></i></p><i></i><i></i></article><article><p><i></i><i></i></p><i></i><i></i></article><article><p><i></i><i></i></p><i></i><i></i></article><article><p><i></i><i></i></p><i></i><i></i></article></div></div>
      <div class="ct-canas"><i style="--i:2"></i><i style="--i:5"></i><i style="--i:0"></i><i style="--i:6"></i><i style="--i:3"></i><i style="--i:1"></i><i style="--i:4"></i></div>
      <div class="ct-aviso" id="ct-aviso"><span class="ct-candado"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Zm2 0h6V7a3 3 0 0 0-6 0Z"/></svg></span><b id="ct-titulo">Se acabó tu tiempo</b><p><strong id="ct-reps">0</strong> lagartijas</p><small id="ct-gana">Haz 10 y abre 5 minutos</small></div>
      <p class="ct-tiempo"><b id="ct-min">60</b> <span id="ct-que">min para hoy</span></p>
    </div><div id="hueco-camara"></div></div></div>
<div class="vista" data-e="finanzas"><div class="tel camara guiada" id="cartera" data-paso="0" role="img" aria-label="Anotas un gasto, ves en qué se fue tu mes, pones un tope a la comida y juntas para una bici"><div class="fz-todo">
      <div class="fz-saldo"><p><small class="solo-k">Finanzas</small><small class="solo-g">Entre 2 cuentas</small><b>Tienes <span id="fz-saldo">$21,773</span></b></p><i class="fz-menos">-$85</i></div>
      <div class="fz-caja">
        <div class="fz fz-anota"><p class="fz-monto"><small>$</small><b id="fz-monto">0</b><i></i></p><ul><li style="--c:#8bd450"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3v6a3 3 0 0 0 6 0V3M9 12v9M9 3v5"/><path d="M18 21V3c-2.4 1.6-3 5-3 9h3"/></svg><b>Comida</b></li><li style="--c:#c47ddb"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l1.2 12.5H4.8ZM9 10.5v-4a3 3 0 0 1 6 0v4"/></svg><b>Súper</b></li><li style="--c:#4fc3d9"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="14" height="13" rx="3"/><path d="M5 11h14M8 17v3M16 17v3M8.5 14h.1M15.500 14h.1"/></svg><b>Transporte</b></li><li style="--c:#e24f8b"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16v3.2a2 2 0 0 0 0 3.6V17H4v-3.2a2 2 0 0 0 0-3.6ZM14.500 7v10"/></svg><b>Salidas</b></li></ul><span class="fz-boton"><b>Anotar gasto</b><b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.5 4 4 8.5-9"/></svg>Anotado</b></span></div>
        <div class="fz fz-mes"><p>Diciembre</p><div class="fz-dos"><p><small>Entró</small><b>$9,500</b></p><p><small>Salió</small><b id="fz-salio">$0</b></p></div><ul><li style="--c:#8bd450"><p><b>Comida</b><span>$0</span></p><i><u></u></i></li><li style="--c:#e24f8b"><p><b>Salidas</b><span>$0</span></p><i><u></u></i></li><li style="--c:#c47ddb"><p><b>Súper</b><span>$0</span></p><i><u></u></i></li><li style="--c:#4fc3d9"><p><b>Transporte</b><span>$0</span></p><i><u></u></i></li></ul></div>
        <div class="fz fz-tope"><p>Tus topes</p><ul><li><b>Comida</b><p><strong>$0</strong><small>de $1,000</small></p><i><u></u></i><em></em></li><li><b>Salidas</b><p><strong>$0</strong><small>de $800</small></p><i><u></u></i><em></em></li></ul></div>
        <div class="fz fz-meta"><svg class="fz-bici" viewBox="0 0 122 78" aria-hidden="true"><g class="bici-base"><circle cx="26" cy="52" r="20" pathLength="1"/><circle cx="96" cy="52" r="20" pathLength="1"/><path pathLength="1" d="M26 52H61L82 26H46L26 52"/><path pathLength="1" d="M61 52 42 15M35 15H50"/><path pathLength="1" d="M96 52 79 13H90"/></g><g class="bici-va"><circle cx="26" cy="52" r="20" pathLength="1"/><circle cx="96" cy="52" r="20" pathLength="1"/><path pathLength="1" d="M26 52H61L82 26H46L26 52"/><path pathLength="1" d="M61 52 42 15M35 15H50"/><path pathLength="1" d="M96 52 79 13H90"/></g></svg><p><b>Bici nueva</b><strong id="fz-pct">57%</strong></p><i><u></u></i><small id="fz-falta">Te faltan $3,400</small></div>
      </div>
    </div></div></div>
<div class="vista" data-e="mente"><div class="tel camara guiada" id="agenda" data-paso="0" role="img" aria-label="Lees cinco minutos, tachas tus tareas y marcas tus hábitos"><div class="fz-todo"><div class="fz-caja">
      <div class="fz fz-lee"><svg class="fz-libro" viewBox="0 0 200 140" aria-hidden="true"><path class="lb-a" d="M100 24C78 10 44 8 12 14v104c32-5 66-2 88 12 22-14 56-17 88-12V14c-32-6-66-4-88 10Z"/><path class="lb-b" d="M100 24v106M30 38c18-2 36 0 52 7M30 60c18-2 36 0 52 7M30 82c18-2 36 0 52 7M118 45c16-7 34-9 52-7M118 67c16-7 34-9 52-7M118 89c16-7 34-9 52-7"/><path class="lb-c" d="M100 24c12-12 30-18 52-20v92c-22 2-40 12-52 34Z"/></svg><p class="fz-crono"><b id="lee-t">0:00</b></p><i><u></u></i><span class="fz-boton"><b>Leyendo</b><b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.500 4 4 8.500-9"/></svg>Ya cuenta</b></span></div>
      <div class="fz fz-hacer"><div class="fz-saldo"><p><small>Tareas</small><b id="hacer-n">3 pendientes</b></p></div><ul><li><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.500 4 4 8.500-9"/></svg></i><b><span>Entregar el reporte</span></b></li><li><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.500 4 4 8.500-9"/></svg></i><b><span>Comprar fruta</span></b></li><li><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.500 4 4 8.500-9"/></svg></i><b><span>Llamar a mi mamá</span></b></li></ul></div>
      <div class="fz fz-habitos"><p>Tus hábitos</p><ul><li style="--c:#ff9600"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18v-9M3 15h18v3M21 15v-2a3 3 0 0 0-3-3h-7v5M7 12.500h.1"/></svg><b>Tender la cama</b><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.500 4 4 8.500-9"/></svg></i></li><li style="--c:#1cb0f6"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500c3 3.800 5.500 6.700 5.500 10a5.500 5.500 0 0 1-11 0c0-3.300 2.500-6.200 5.500-10Z"/></svg><b>Tomar agua</b><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.500 4 4 8.500-9"/></svg></i></li><li style="--c:#37cb69"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="15.500" cy="5" r="2"/><path d="M4 20l6-4 3-6.500M13 9.500 7 8 4.500 11M13 9.500l4 4 3.500-1M10 16l5 4"/></svg><b>Estirar</b><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.500 4 4 8.500-9"/></svg></i></li><li style="--c:#ce82ff"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.500A8.500 8.500 0 1 1 9.600 4 7 7 0 0 0 20 14.500Z"/></svg><b>Dormir a mi hora</b><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.500 4 4 8.500-9"/></svg></i></li></ul></div>
    </div></div></div></div>
<div class="vista" data-e="garmin"><div class="muneca" id="muneca">
      <svg class="vuelta" viewBox="0 0 600 600" aria-hidden="true"><path class="ruta-riel" d="M300 34C430 20 548 92 566 214S540 330 560 412 470 570 356 560 250 586 160 540 30 440 46 330 20 210 92 128 200 44 300 34Z"/><path class="ruta" id="ruta" pathLength="1" d="M300 34C430 20 548 92 566 214S540 330 560 412 470 570 356 560 250 586 160 540 30 440 46 330 20 210 92 128 200 44 300 34Z"/><circle class="ruta-punto" id="punto" r="13" cx="300" cy="34"/></svg>
      <div class="reloj"><i class="correa arriba"></i><i class="correa abajo"></i><i class="boton-reloj b1"></i><i class="boton-reloj b2"></i><i class="boton-reloj b3"></i>
        <div class="reloj-caja" role="img" aria-label="Bambú en un reloj Garmin: rutina, hábitos, gastos y carrera"><div class="rj rj-abre"><img src="${AQUI}../icon.svg" alt=""><b>Bambú</b><small>Abriendo</small></div><div class="rj rj-serie on"><svg class="rj-aro" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="93"/><circle class="va" cx="100" cy="100" r="93" pathLength="1"/></svg><small id="r-serie">Serie 2 de 3</small><b>Lagartijas</b><p><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg></i><strong id="r-reps">12</strong><i class="mas"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg></i></p><em><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.600 4.600L19 7.500"/></svg>Hecho</em></div><div class="rj rj-habitos"><svg class="rj-aro" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="93"/><circle class="va" cx="100" cy="100" r="93" pathLength="1"/></svg><small id="r-habitos">Hábitos, 1 de 4</small><ul><li class="on"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.600 4.600L19 7.500"/></svg></i><b>Inglés</b></li><li class="toca"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.600 4.600L19 7.500"/></svg></i><b>Estiramiento</b></li><li><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.600 4.600L19 7.500"/></svg></i><b>Leer</b></li></ul></div><div class="rj rj-gasto"><svg class="rj-aro" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="93"/><circle class="va" cx="100" cy="100" r="93" pathLength="1"/></svg><small>Nuevo gasto</small><p><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg></i><strong id="r-gasto">$120</strong><i class="mas"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg></i></p><b id="r-cuenta">¿Cuánto fue?</b><em><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.600 4.600L19 7.500"/></svg><span id="r-sigue">Siguiente</span></em></div><div class="cara-corre"><small>Correr</small><b id="r-km">0.00</b><small>km</small><b class="t" id="r-tiempo">0:00</b></div></div>
      </div>
      <div class="llego tarjeta" id="llego"><img src="${AQUI}../icon.svg" width="46" height="46" alt=""><p><b id="ll-que">Lagartijas</b><small id="ll-dato">12 repeticiones</small></p><span class="sello"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5 15 4l3.800-.3.9 3.700 3 2.300-1.600 3.500.9 3.800-3.600 1.400-1.800 3.400-3.800-.7L9 23.200l-2.600-2.900-3.800-.5-.1-3.900L0 12.900l2.400-3-.1-3.900 3.800-.8L8 1.800Z"/><path class="pal" d="m7.500 12.400 3 3 6-6.400"/></svg><span id="ll-sello">Desde el reloj</span></span></div>
    </div></div>
<div class="vista" data-e="amigos"><div class="liga tarjeta" id="liga">
      <header><b>Liga de la semana</b><span id="liga-hoy">hoy 0 de 6</span></header>
      <ol>
        <li data-u="vale" data-p="22"><i class="lugar"></i><span class="cara"><img class="solo-k" src="${AQUI}monstruos/1.svg" alt="" loading="lazy"><b class="solo-g">V</b></span><span class="quien"><b>Vale</b><small class="medido">90% medido</small></span><span class="pts"><b>22</b> pts</span></li>
        <li data-u="tono" data-p="19"><i class="lugar"></i><span class="cara"><img class="solo-k" src="${AQUI}monstruos/2.svg" alt="" loading="lazy"><b class="solo-g">T</b></span><span class="quien"><b>Toño</b><small class="medido">55% medido</small></span><span class="pts"><b>19</b> pts</span></li>
        <li data-u="tu" data-p="17" class="tu"><i class="lugar"></i><span class="cara"><img class="solo-k" src="${AQUI}monstruos/0.svg" alt="" loading="lazy"><b class="solo-g">T</b></span><span class="quien"><b>Tú</b><small class="medido">100% medido</small></span><span class="pts"><b>17</b> pts</span></li>
        <li data-u="majo" data-p="13"><i class="lugar"></i><span class="cara"><img class="solo-k" src="${AQUI}monstruos/3.svg" alt="" loading="lazy"><b class="solo-g">M</b></span><span class="quien"><b>Majo</b><small class="medido">75% medido</small></span><span class="pts"><b>13</b> pts</span></li>
      </ol>
      <p class="liga-frase" id="liga-frase">Te faltan 2 puntos para alcanzar a Toño.</p>
    </div></div>`

export function montar(host, avisa) {
  const sr = host.shadowRoot ?? host.attachShadow({ mode: 'open' })
  sr.innerHTML = `<link rel="stylesheet" href="${AQUI}escenas.css"><div class="raiz" data-estilo="kiki" data-tono="verde" style="visibility:hidden"><div class="capa"></div>${MARCADO}</div>`
  const R = sr.querySelector('.raiz'), capa = sr.querySelector('.capa'), $ = (s, c = sr) => c.querySelector(s), $$ = (s, c = sr) => [...c.querySelectorAll(s)]
  sr.querySelector('link').onload = () => R.style.removeProperty('visibility')
  let vivo = true
  const calmado = matchMedia('(prefers-reduced-motion: reduce)').matches, G = null
  const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mez = (a, b, t) => a + (b - a) * t, tramo = (p, a, b) => lim((p - a) / (b - a))
  const pon = (el, t) => { if (el && el.textContent !== t) el.textContent = t }
  let LIBRES = 60
  const hojas = (x, y, n = 14) => {
    if (calmado) return
    const H = host.getBoundingClientRect(); x -= H.left; y -= H.top
    for (let i = 0; i < n; i++) {
      const h = document.createElement('i'), a = Math.PI * (1.12 + Math.random() * .76), f = 90 + Math.random() * 150, s = .6 + Math.random() * .8, g = Math.random() * 360, x2 = x + Math.cos(a) * f, y2 = y + Math.sin(a) * f
      h.className = 'hoja-suelta'; capa.append(h)
      h.animate([{ transform: `translate(${x}px,${y}px) scale(${s}) rotate(${g}deg)` }, { transform: `translate(${x2}px,${y2}px) scale(${s}) rotate(${g + 60}deg)`, offset: .26 }, { transform: `translate(${x2 + Math.random() * 90 - 45}px,${y2 + 190}px) scale(${s}) rotate(${g + Math.random() * 400 - 200}deg)`, opacity: 0 }], { duration: 2000 + Math.random() * 700, easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => h.remove()
    }
  }
  const desde = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * .3] }
  const rad = g => g * Math.PI / 180, cam = $('#camara'), capas = ['.cuerpo-sombra', '.cuerpo-linea', '.cuerpo-punto'].map(s => $(s, cam))
  const pose = (d, ox = 0, oy = 0) => {
    const f = [190 + ox, 650 + oy], sh = rad(mez(4, 30, d)), th = rad(mez(2, 90, d)), to = rad(mez(3, 35, d)), b1 = rad(mez(14, 66, d)), b2 = rad(mez(24, 148, d))
    const r = [f[0] + 126 * Math.sin(sh), f[1] - 126 * Math.cos(sh)], c = [r[0] - 132 * Math.sin(th), r[1] - 132 * Math.cos(th)]
    const s = [c[0] + 150 * Math.sin(to), c[1] - 150 * Math.cos(to)], e = [s[0] + 80 * Math.sin(b1), s[1] + 80 * Math.cos(b1)], m = [e[0] + 74 * Math.sin(b2), e[1] + 74 * Math.cos(b2)]
    const q = [s[0] + 62 * Math.sin(to * .5), s[1] - 62 * Math.cos(to * .5)]
    return { f, p: [f[0] + 44, f[1] + 8], r, c, s, e, m, q }
  }
  const li = (...p) => `M${p.map(v => v.map(n => n.toFixed(1)).join(' ')).join('L')}`
  const LAGARTIJA = [{ f: [46, 624], p: [58, 648], r: [112, 602], c: [178, 578], s: [282, 542], e: [290, 596], m: [294, 648], q: [336, 520] }, { f: [46, 626], p: [58, 648], r: [112, 622], c: [180, 616], s: [286, 606], e: [240, 576], m: [294, 648], q: [342, 596] }]
  const PLANCHA = { f: [46, 626], p: [58, 648], r: [112, 610], c: [178, 594], s: [282, 572], e: [286, 642], m: [340, 648], q: [336, 556] }
  const DOMINADA = [{ f: [134, 612], p: [112, 638], r: [204, 580], c: [194, 474], s: [206, 350], e: [212, 284], m: [214, 218], q: [218, 300] }, { f: [128, 502], p: [104, 526], r: [200, 476], c: [188, 372], s: [196, 252], e: [246, 298], m: [214, 218], q: [208, 198] }]
  const JUNTAS = ['f', 'p', 'r', 'c', 's', 'e', 'm', 'q'], entre = (a, b, t) => Object.fromEntries(JUNTAS.map(k => [k, [mez(a[k][0], b[k][0], t), mez(a[k][1], b[k][1], t)]]))
  const suave = t => t * t * (3 - 2 * t), onda = t => (1 - Math.cos(2 * Math.PI * t)) / 2
  const MUESTRA = [[d => entre(...LAGARTIJA, d), .66, 12, -8, 1], [d => entre(...DOMINADA, d), .74, 16, -6, .88], [() => PLANCHA, .66, 12, -8, 1], [pose, 1, 30, -16, .86]]
  const dibuja = (A, g, lx, ly) => {
    const n = v => (v * g).toFixed(1), B = Object.fromEntries(['f', 'p', 'r', 'c'].map(k => [k, [A[k][0] + lx, A[k][1] + ly]]))
    capas[0].innerHTML = `<path stroke-width="${n(46)}" d="${li(B.c, B.r, B.f)}"/><path stroke-width="${n(34)}" d="${li(B.f, B.p)}"/><path stroke-width="${n(52)}" d="${li(A.c, A.r, A.f)}"/><path stroke-width="${n(34)}" d="${li(A.f, A.p)}"/><path stroke-width="${n(84)}" d="${li(A.c, A.s)}"/><path stroke-width="${n(32)}" d="${li(A.s, A.e, A.m)}"/><path stroke-width="${n(66)}" d="${li(A.q, [A.q[0] + 3, A.q[1] - 8 * g])}"/>`
    capas[1].innerHTML = `<path class="lejos-l" d="${li(B.c, B.r, B.f, B.p)}"/><path d="${li(A.c, A.r, A.f, A.p)}"/><path d="${li(A.q, A.s, A.c)}"/><path d="${li(A.s, A.e, A.m)}"/>`
    capas[2].innerHTML = [A.q, A.s, A.e, A.m, A.c, A.r, A.f].map(v => `<circle cx="${v[0].toFixed(1)}" cy="${v[1].toFixed(1)}" r="${n(9)}"/>`).join('')
  }
  const REPS = [1, 1, .7, 1, 1], FASES = [0, .27, .42, .88, 1], ePasos = $$('#e-pasos li'), elige = $$('#cam-elige b'), cuerpo = $('.cam-cuerpo', cam), barra = $('.cam-barra', cam)
  const entrena = p => {
    const k = p < FASES[1] ? 0 : p < FASES[2] ? 1 : p < FASES[3] ? 2 : 3, u = tramo(p, FASES[k], FASES[k + 1])
    ePasos.forEach((l, i) => { l.classList.toggle('on', i === k); l.classList.toggle('ya', i < k) }); cam.dataset.paso = k
    const lejosC = innerWidth < 861 ? .86 : 1
    let zoom = lejosC, d = 0, malo = false, hechas = k === 3 ? 4 : 0
    if (k === 0) {
      const x = u * 3.75, n = Math.min(3, Math.floor(x)), t = x - n, m = n ? suave(lim(t / .3)) : 1, [fig, g, lx, ly] = MUESTRA[n], antes = MUESTRA[Math.max(0, n - 1)]
      const A = fig(onda(tramo(t, n ? .3 : 0, 1)) * (n === 3 ? 0 : 1)), Z = n ? entre(antes[0](0), A, m) : A
      dibuja(Z, mez(antes[1], g, m), mez(antes[2], lx, m), mez(antes[3], ly, m)); barra.style.opacity = n === 1 ? m : n === 2 ? 1 - m : 0; zoom = mez(antes[4], MUESTRA[n][4], m)
      elige.forEach((e, i) => e.classList.toggle('on', i === n)); cam.style.setProperty('--cual', n)
    } else {
      barra.style.opacity = 0; elige.forEach((e, i) => e.classList.toggle('on', i === 3)); cam.style.setProperty('--cual', 3)
      let t = 0
      if (k === 1) zoom = u < .34 ? mez(.86, 1.5, suave(u / .34)) : mez(1.5, lejosC, suave(lim((u - .34) / .4)))
      if (k === 2) {
        const x = tramo(u, 0, .96) * REPS.length, n = Math.min(REPS.length - 1, Math.floor(x)), pico = REPS[n]; t = x >= REPS.length ? 1 : x - n
        d = pico * onda(t); hechas = REPS.filter((r, i) => r === 1 && (i < n || (i === n && t > .88))).length; malo = pico < 1 && t > .46
      }
      dibuja(pose(d), 1, 30, -16)
      pon($('#cam-voz'), k === 1 ? zoom > 1.04 ? 'No te veo completo. Aléjate un poco.' : u > .74 ? '¡Listo!' : 'Ponte en posición.' : hechas === 4 ? '¡Cuatro!' : malo ? 'Te faltó bajar. No cuenta.' : t > .88 ? `¡Así! Llevas ${hechas}.` : d > .95 ? '¡Abajo! Ahora sube.' : t > .5 ? 'Sube completo.' : 'Baja despacio.')
    }
    { const s = zoom.toFixed(3), y = zoom > 1 ? 650 + (zoom - 1) * 200 : 650; cuerpo.setAttribute('transform', `translate(195 ${y.toFixed(1)}) scale(${s}) translate(-195 -650)`) }
    cam.classList.toggle('cabe', k > 1 || (k === 1 && u > .74)); cam.classList.toggle('mal', malo); cam.style.setProperty('--h', d.toFixed(3)); pon($('#cam-pct'), `${Math.round(d * 100)}%`)
    if ($('#cam-num').textContent !== String(hechas)) { const b = $('#cam-num'); pon(b, String(hechas)); if (G && !calmado && hechas) G.fromTo(b, { scale: 1.3 }, { scale: 1, duration: .5, ease: 'back.out(3)', transformOrigin: '0 60%' }) }
    pon($('#cam-falta'), hechas < 4 ? `Meta 4 · ${hechas === 3 ? 'falta 1' : `faltan ${4 - hechas}`}` : '¡Meta cumplida!')
    pon($('#cam-min b'), hechas === 4 ? '+1 min' : '+0 min')
  }
  const cortina = $('#cortina'), feed = $('.ct-feed'), cortinas = $$('.ct-canas i'), pasos = $$('#pasos li'), avisoC = $('#ct-aviso')
  const pantallas = p => {
    const a = tramo(p, .03, .27), b = tramo(p, .28, .4), c = tramo(p, .5, .72), d = tramo(p, .76, .87), e = tramo(p, .88, .97), reps = Math.floor(c * 10.99), cierra = b * (1 - d)
    feed.style.setProperty('--y', (a * .62 + e * .14).toFixed(4))
    cortinas.forEach(i => i.style.setProperty('--c', tramo(cierra, +i.style.getPropertyValue('--i') * .07, +i.style.getPropertyValue('--i') * .07 + .56).toFixed(3)))
    avisoC.classList.toggle('on', b > .75 && d < .16); avisoC.classList.toggle('listo', reps >= 10)
    pon($('#ct-titulo'), reps >= 10 ? '¡Cinco minutos!' : 'Se acabó tu tiempo'); pon($('#ct-reps'), String(reps)); pon($('#ct-gana'), reps ? `+${Math.floor(reps / 2)} min` : 'Haz 10 lagartijas y abre 5 minutos')
    const abre = d > .4, quedan = 300 - Math.round(e * 120)
    pon($('#ct-min'), abre ? `${Math.floor(quedan / 60)}:${String(quedan % 60).padStart(2, '0')}` : String(p < .5 ? Math.round(LIBRES * (1 - a)) : Math.floor(reps / 2)))
    pon($('#ct-que'), !abre ? 'min para hoy' : p > .975 ? 'vuelven a tu saldo' : 'y se cierra')
    cortina.classList.toggle('poco', p < .5 && a > .8); cortina.classList.toggle('vuelve', p > .975)
    const k = p < .28 ? 0 : p < .48 ? 1 : p < .76 ? 2 : 3; pasos.forEach((l, i) => { l.classList.toggle('on', i === k); l.classList.toggle('ya', i < k) })
  }
  const ruta = $('#ruta'), punto = $('#punto'), largo = ruta.getTotalLength?.() ?? 0, caras = $$('.reloj-caja > :not(.rj-abre)'), llego = $('#llego'), muneca = $('#muneca'), gPasos = $$('#g-pasos li')
  const reloj = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
  const LLEGA = [['Lagartijas', '12 repeticiones', 'Desde el reloj'], ['Estiramiento', 'Hábito cumplido', 'Desde el reloj'], ['$120', 'Gasto anotado', 'Desde el reloj'], ['5.20 km', 'En 31:14, a 6:00 por km', 'Garmin']], CORTES = [.02, .22, .42, .62, 1]
  let yaLlego = false
  const garmin = p => {
    const k = p < CORTES[1] ? 0 : p < CORTES[2] ? 1 : p < CORTES[3] ? 2 : 3, t = tramo(p, CORTES[k], CORTES[k + 1]), c = k === 3 ? tramo(t, .08, .72) : 0, ya = k === 3 ? t > .74 : t > .42
    const sube = k === 3 ? 0 : Math.min(2, Math.floor(tramo(t, .04, .3) * 2.999)); muneca.classList.toggle('hecho', k < 3 && t > .4)
    muneca.style.setProperty('--aro', [ya ? 2 / 3 : 1 / 3, ya ? .5 : .25, ya ? 1 : .5, 1][k])
    pon($('#r-reps'), String(k ? 12 : 10 + sube)); pon($('#r-gasto'), `$${k === 2 ? 100 + sube * 10 : 120}`); pon($('#r-habitos'), `Hábitos, ${k === 1 && ya ? 2 : 1} de 4`)
    pon($('#r-cuenta'), k === 2 && ya ? 'Efectivo' : '¿Cuánto fue?'); pon($('#r-sigue'), k === 2 && ya ? 'Anotado' : 'Siguiente')
    caras.forEach((e, i) => e.classList.toggle('on', i === k)); gPasos.forEach((l, i) => { l.classList.toggle('on', i === k); l.classList.toggle('ya', i < k) })
    muneca.classList.toggle('corre', k === 3); muneca.classList.toggle('pica', k === 3 ? t > .72 && t < .82 : t > .34 && t < .56)
    ruta.style.setProperty('--falta', (1 - c).toFixed(4)); const q = ruta.getPointAtLength(largo * c); punto.setAttribute('cx', q.x); punto.setAttribute('cy', q.y)
    pon($('#r-km'), (5.2 * c).toFixed(2)); pon($('#r-tiempo'), reloj(1874 * c))
    if (ya) { pon($('#ll-que'), LLEGA[k][0]); pon($('#ll-dato'), LLEGA[k][1]); pon($('#ll-sello'), LLEGA[k][2]) }
    if (ya && !yaLlego && !calmado) { const r = llego.getBoundingClientRect(); if (r.top > 0 && r.top < innerHeight) if (k === 3) hojas(r.left + r.width / 2, r.top, 8) }
    yaLlego = ya; llego.classList.toggle('on', ya)
  }
  const filas = $$('#liga li'), tu = filas.find(f => f.dataset.u === 'tu'); let puestoAntes = 2
  const amigos = p => {
    const g = Math.min(6, Math.floor(tramo(p, .06, .9) * 6.999)), pts = 17 + g
    pon($('.pts b', tu), String(pts)); pon($('#liga-hoy'), `hoy ${g} de 6`)
    const orden = filas.map(f => ({ f, n: f === tu ? pts - .5 : +f.dataset.p })).sort((a, b) => b.n - a.n)
    orden.forEach(({ f }, i) => { f.style.setProperty('--l', i); f.dataset.l = i; pon($('.lugar', f), String(i + 1)) })
    const mio = orden.findIndex(o => o.f === tu), arriba = orden[mio - 1]
    const falta = arriba ? +arriba.f.dataset.p - pts + 1 : 0
    pon($('#liga-frase'), arriba ? `Te ${falta === 1 ? 'falta 1 punto' : `faltan ${falta} puntos`} para pasar a ${$('.quien b', arriba.f).textContent}.` : '¡Vas en primer lugar!')
    if (mio < puestoAntes && !calmado) { const r = tu.getBoundingClientRect(); if (r.top > 0 && r.top < innerHeight) hojas(r.left + 60, r.top, mio ? 8 : 20) }
    puestoAntes = mio
  }
  const marcaPaso = (tel, ps, k) => { ps.forEach((l, i) => { l.classList.toggle('on', i === k); l.classList.toggle('ya', i < k) }); tel.dataset.paso = k }
  const guiada = $('#guiada'), partes = $$('#todo li'), delDia = $$('.cm-dia li'), premios = $$('.cm-gana li')
  const rollo = $('.cm-rollo'), tira = rollo.firstElementChild
  let vanAntes = -1
  const como = p => {
    const van = Math.min(8, Math.floor(tramo(p, .02, .74) * 8.999)), k = p < .8 ? 0 : 1, u = lim((p - .8) / .16)
    guiada.dataset.paso = k; partes.forEach((l, i) => { l.classList.toggle('on', i < van); l.classList.toggle('ahora', !k && i === van - 1) })
    delDia.forEach((l, i) => l.classList.toggle('on', i < van)); pon($('#cm-van'), van === 8 ? '¡Día cumplido!' : `${van} de 8`); $('#cm-barra').style.setProperty('--v', van / 8)
    if (van !== vanAntes) { vanAntes = van; const l = delDia[Math.min(7, van)]; const y = Math.max(0, l.offsetTop - delDia[0].offsetTop + l.offsetHeight - rollo.clientHeight); tira.style.translate = `0 ${-y}px`; rollo.classList.toggle('bajo', y > 0) }
    premios.forEach((l, i) => l.classList.toggle('on', k === 1 && u > i * .28))
  }
  const platoT = $('#plato'), dPasos = $$('#d-pasos li'), come = $$('.fz-come li'), enPlato = $$('.pl-va'), tiempos = $$('.fz-falta li')
  const comida = p => {
    const k = Math.min(2, Math.floor(p * 3)), u = k === 2 ? lim((p - .6667) / .28) : p * 3 - k
    marcaPaso(platoT, dPasos, k); come.forEach((l, i) => l.classList.toggle('on', k > 0 || u > .2 + i * .22))
    enPlato.forEach((g, i) => g.classList.toggle('on', k > 1 || k === 1 && u > .04 + i * .12))
    const c = k > 1 ? 1 : k ? suave(tramo(u, .1, .66)) : 0; pon($('#pl-kcal'), String(Math.round(379 * c))); pon($('#pl-prot'), `${Math.round(17 * c)} g`)
    const a = k === 2 ? suave(tramo(u, .1, .9)) : 0, n = Math.round(17 + 105 * a); platoT.style.setProperty('--a', (n / 122).toFixed(4)); pon($('#aro-n'), `${n} g`)
    pon($('#aro-falta'), n === 122 ? '¡Meta cumplida!' : `Te faltan ${122 - n} g`); platoT.classList.toggle('lista', n === 122); tiempos.forEach((l, i) => l.classList.toggle('on', [17, 66, 122][i] <= n))
  }
  const agenda = $('#agenda'), mPasos = $$('#m-pasos li'), hacer = $$('.fz-hacer li'), habitos = $$('.fz-habitos li')
  const mente = p => {
    const k = Math.min(2, Math.floor(p * 3)), u = k === 2 ? lim((p - .6667) / .28) : p * 3 - k
    marcaPaso(agenda, mPasos, k); const s = Math.round(300 * (k ? 1 : tramo(u, .06, .7)))
    agenda.style.setProperty('--l', (s / 300).toFixed(3)); pon($('#lee-t'), `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); agenda.classList.toggle('anotado', s === 300)
    const h = k > 1 ? 3 : k ? [.18, .4, .62].filter(v => u > v).length : 0, q = 3 - h; hacer.forEach((l, i) => l.classList.toggle('on', i < h)); pon($('#hacer-n'), q ? `${q} pendiente${q > 1 ? 's' : ''}` : '¡Todo listo!')
    habitos.forEach((l, i) => l.classList.toggle('on', k === 2 && u > .1 + i * .22))
  }
  const cartera = $('#cartera'), fPasos = $$('#f-pasos li'), cats = $$('.fz-anota li'), gastos = $$('.fz-mes li'), topes = $$('.fz-tope li'), GASTO = [820, 540, 400, 392], TOPE = [[820, 1000], [540, 800]]
  const pesos = n => '$' + Math.round(n).toLocaleString('en-US')
  let yaLista = false
  const finanzas = p => {
    const k = Math.min(3, Math.floor(p * 4)), u = k === 3 ? lim((p - .75) / .2) : p * 4 - k, anotado = k > 0 || u > .68
    fPasos.forEach((l, i) => { l.classList.toggle('on', i === k); l.classList.toggle('ya', i < k) }); cartera.dataset.paso = k
    cartera.classList.toggle('anotado', anotado); pon($('#fz-saldo'), anotado ? '$21,688' : '$21,773'); pon($('#fz-monto'), k > 0 || u > .26 ? '85' : u > .13 ? '8' : '0')
    cats[0].classList.toggle('on', k > 0 || u > .42); cartera.classList.toggle('pulsa', k === 0 && u > .58 && u < .7)
    const g = k > 1 ? 1 : k ? suave(tramo(u, .04, .62)) : 0
    pon($('#fz-salio'), pesos(2152 * g)); gastos.forEach((l, i) => { l.style.setProperty('--v', (GASTO[i] / GASTO[0] * g).toFixed(3)); pon($('span', l), pesos(GASTO[i] * g)) })
    const t = k > 2 ? 1 : k === 2 ? suave(tramo(u, .06, .7)) : 0
    topes.forEach((l, i) => {
      const [va, tope] = TOPE[i], n = Math.round(va * t), cerca = n / tope >= .8
      l.style.setProperty('--v', (n / tope).toFixed(3)); l.classList.toggle('casi', cerca); pon($('strong', l), pesos(n)); pon($('em', l), `${cerca ? 'Cuidado: te' : 'Te'} quedan ${pesos(tope - n)}`)
    })
    const a = k === 3 ? suave(tramo(u, .12, .86)) : 0, junto = 4600 + 3400 * a, lista = a === 1
    cartera.style.setProperty('--m', (junto / 8000).toFixed(4)); pon($('#fz-pct'), lista ? '¡Lista!' : `${Math.floor(junto / 80)}%`); pon($('#fz-falta'), lista ? 'Juntaste $8,000' : `Te faltan ${pesos(8000 - junto)}`); cartera.classList.toggle('lista', lista)
    if (lista && !yaLista && !calmado) { const r = cartera.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) hojas(r.left + r.width / 2, r.top + r.height * .45, 18) }
    yaLista = lista
  }
  const camHueco = $('#hueco-camara'), camCasa = $('#casa-camara'), vistas = $$('.vista'), redesV = $('.vista[data-e=redes]')
  const ejercicio = q => {
    if (cam.parentElement !== camHueco) camHueco.append(cam)
    cam.dataset.paso = '2'; cam.classList.add('cabe'); cam.classList.remove('mal'); cam.style.setProperty('--cual', 0); elige.forEach((e, i) => e.classList.toggle('on', i === 0)); barra.style.opacity = 0
    const x = tramo(q, 0, .9) * 10, n = Math.min(9, Math.floor(x)), t = x >= 10 ? 1 : x - n, d = q >= .9 ? 0 : onda(t), h = Math.min(10, n + (t > .88 ? 1 : 0))
    dibuja(entre(...LAGARTIJA, d), .66, 12, -8); cuerpo.setAttribute('transform', 'translate(195 650) scale(1) translate(-195 -650)')
    cam.style.setProperty('--h', d.toFixed(3)); pon($('#cam-pct'), `${Math.round(d * 100)}%`); pon($('#cam-num'), String(h))
    pon($('#cam-falta'), h < 10 ? `Meta 10 · faltan ${10 - h}` : '¡Meta cumplida!'); pon($('#cam-min b'), `+${Math.floor(h / 2)} min`); pon($('#cam-min span'), 'de redes · 2 = 1 min')
    pon($('#cam-voz'), h === 10 ? '¡Diez! Ganaste 5 minutos.' : d > .95 ? '¡Abajo! Ahora sube.' : t > .88 ? `¡Así! Llevas ${h}.` : 'Baja despacio.')
  }
  const abre = q => {
    garmin(0); caras.forEach(e => e.classList.remove('on')); $('.rj-abre').classList.add('on'); $('.rj-abre').classList.toggle('lista', q > .35)
    muneca.classList.remove('hecho', 'corre', 'pica'); llego.classList.toggle('on', q > .55); pon($('#ll-que'), 'App Bambú'); pon($('#ll-dato'), 'Lista en tu reloj'); pon($('#ll-sello'), 'Garmin')
  }
  const tramos = (f, paradas, dice, x = 1.25) => { let de = 0; return paradas.map(([a, dura], i) => { const s = { f, de, a, dura: dura * x, pausa: i === paradas.length - 1 ? 3 : 1.5, dice: dice[i] }; de = a; return s }) }
  const ESC = {
    como: { tono: 'verde', s: [{ f: como, de: 0, a: .795, dura: 5.6, pausa: 1.4, dice: 'Lo que registras va llenando tu día' }, { f: como, de: .795, a: 1, dura: 2, pausa: 3.4, dice: 'Y cumplirlo te da minutos, racha y puntos' }] },
    entrena: { tono: 'azul', s: tramos(entrena, [[.265, 5.2], [.415, 2.6], [.875, 6.6], [1, .9]], ['Sigue tu rutina o elige tú: más de 50 ejercicios', 'Recarga el teléfono donde se te vea todo', 'Entrena y te va contando en voz alta', 'Queda guardado con sello de cámara']) },
    comida: { tono: 'oro', s: tramos(comida, [[.332, 1.8], [.665, 2.2], [1, 2.4]], ['Elige lo que comiste', 'La cuenta se hace sola', 'Ve cuánto te falta en el día']) },
    finanzas: { tono: 'verde', s: tramos(finanzas, [[.249, 2.4], [.499, 2.1], [.749, 2.2], [1, 2.4]], ['Anota lo que gastas', 'Mira tu mes completo', 'Ponle un tope', 'Ahorra para algo']) },
    mente: { tono: 'azul', s: [{ f: mente, de: .667, a: .667, dura: .1, pausa: 1, dice: 'Tus hábitos del día' }, { f: mente, de: .667, a: 1, dura: 3.4, pausa: 3, dice: 'Un toque y listo' }] },
    garmin: { tono: 'brasa', s: [{ f: abre, de: 0, a: 1, dura: 3.2, pausa: 1.4, dice: 'Bajas la app Bambú en tu reloj y la abres' }, ...tramos(p => { $('.rj-abre').classList.remove('on', 'lista'); garmin(p) }, [[.219, 2.2], [.419, 1.9], [.619, 2.2], [1, 3.8]], ['Empiezas tu rutina y marcas Hecho', 'Palomeas tus hábitos sin sacar el teléfono', 'Anotas un gasto en segundos', 'Sales a correr y llega solo con tiempo, distancia y ritmo'])] },
    amigos: { tono: 'cielo', s: tramos(amigos, [[.5, 2.4], [1, 2.6]], ['Cumplir tu día te da puntos', 'Cada lunes empiezan de cero']) },
    redes: { tono: 'azul', s: [
      { f: pantallas, de: 0, a: .275, dura: 2.8, pausa: 1.2, dice: 'Empiezas el día con tu tiempo libre' },
      { f: pantallas, de: .275, a: .475, dura: 2.2, pausa: 2.2, dice: 'Se acaba y se cierran tus redes' },
      { f: q => { ejercicio(q); pantallas(.5 + .22 * q) }, de: 0, a: 1, dura: 8, pausa: 1.6, dice: 'Te mueves y ganas más: 10 lagartijas son 5 minutos', camara: true },
      { f: pantallas, de: .72, a: .755, dura: .6, pausa: 1.8, dice: '¡Ganaste 5 minutos!' },
      { f: pantallas, de: .755, a: 1, dura: 3.4, pausa: 3.2, dice: 'Abres un rato y lo que sobra vuelve a tu saldo' }] }
  }
  let actual = null, i = 0, t = 0, antes = 0, fuera = 0, antesL = 0
  const cuenta = () => avisa?.({ dice: actual.s[i].dice, paso: i, pasos: actual.s.length })
  const pinta = () => { const s = actual.s[i], u = calmado ? 1 : lim(t / s.dura), p = mez(s.de, s.a, suave(u) * .25 + u * .75); s.f(p); redesV.classList.toggle('ver-camara', !!s.camara) }
  const elige1 = h => {
    const [e, n] = decodeURIComponent(h.replace('#', '')).split('-')
    if (!ESC[e]) { actual = null; vistas.forEach(v => v.classList.remove('on')); return }
    LIBRES = +n > 0 ? +n : 60
    if (actual === ESC[e] && LIBRES === antesL) return
    antesL = LIBRES
    if (cam.parentElement !== camCasa) camCasa.append(cam)
    actual = ESC[e]; i = 0; t = 0; R.dataset.tono = actual.tono; vistas.forEach(v => v.classList.toggle('on', v.dataset.e === e)); R.classList.remove('fuera')
    entrena(0); pinta(); cuenta()
  }
  const late = ms => {
    if (!vivo) return
    const dt = Math.min(.05, (ms - antes) / 1000 || .016); antes = ms
    if (actual && !document.hidden) {
      const s = actual.s[i]; t += dt
      if (t <= s.dura || !calmado) pinta()
      if (t > s.dura + s.pausa) {
        if (i === actual.s.length - 1 && !fuera) { fuera = 1; R.classList.add('fuera'); setTimeout(() => { i = 0; t = 0; entrena(0); pinta(); cuenta(); R.classList.remove('fuera'); fuera = 0 }, 380) }
        else if (!fuera) { i++; t = 0; cuenta() }
      }
    }
    requestAnimationFrame(late)
  }
  const ro = new ResizeObserver(() => { const r = host.getBoundingClientRect(); R.style.setProperty('--k', Math.min(r.width / 880, r.height / 1000).toFixed(4)) })
  ro.observe(host)
  requestAnimationFrame(late)
  return { elige: h => elige1(h), quita: () => { vivo = false; ro.disconnect() } }
}
