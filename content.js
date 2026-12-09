/* =========================================================
   content.js — Base de conocimiento (criterios FMS, natación, ejercicios)
   Fuente primaria: FMS Level 1 Manual v3.0 (Functional Movement Systems).
   Las asociaciones con lesiones y la relevancia por estilo son HIPÓTESIS DE TRABAJO
   (criterio experto del Sport Scientist), no diagnósticos ni predicciones validadas.
   ========================================================= */
(function (root) {
  'use strict';

  /* ---------- Criterios de puntuación del manual (resumen) ---------- */
  const TEST_INFO = {
    ds: {
      measures: 'Movilidad bilateral y simétrica de tobillos, rodillas y caderas, con extensión torácica y elevación de brazos (barra sobre la cabeza).',
      criteria: { 3: 'Torso paralelo a la tibia, fémur bajo la horizontal, rodillas alineadas, barra sobre los pies.', 2: 'Mismos criterios pero con talones elevados (cuña).', 1: 'Tibia y torso no paralelos, fémur sobre la horizontal, valgo de rodillas o barra desalineada.', 0: 'Dolor en cualquier parte del movimiento.' },
      swim: 'Empuje de pared en salidas y virajes, posición de streamline (brazos sobre la cabeza) y patada de braza dependen de tobillo + cadera + hombro. Es el patrón "global" de calidad de movimiento.',
      low: 'Limitación de dorsiflexión de tobillo, flexión de cadera, extensión torácica o elevación del brazo (dorsal/pectoral). Colapso en valgo = control de cadera deficiente.',
      injuries: ['Dolor femoropatelar / "rodilla del braceador" (estrés en valgo)', 'Compensación lumbar en la salida/viraje', 'Sobrecarga de hombro por streamline incompleto (compensación en extensión lumbar)'],
      adapt: ['Priorizar movilidad de tobillo y extensión torácica antes de añadir carga', 'Limitar sentadilla con barra y saltos hasta alcanzar ≥2 sin cuña', 'Trabajar empuje de pared con rango controlado y streamline sin arqueo lumbar']
    },
    hurdle: {
      measures: 'Estabilidad de cadera y control del tronco en apoyo monopodal mientras la otra pierna pasa la valla (disociación pelvis–fémur).',
      criteria: { 3: 'Cadera, rodilla y tobillo alineados en el plano sagital; sin movimiento lumbar; barra paralela a la valla.', 2: 'Pierde alineación, hay movimiento lumbar o la barra no queda paralela.', 1: 'No pasa la valla o pierde el equilibrio.', 0: 'Dolor.' },
      swim: 'Patada de crol/espalda/mariposa: disociar la cadera del tronco con la pelvis estable. Fundamental en la fase de pierna de braza (apoyo asimétrico en el viraje y salida).',
      low: 'Déficit de estabilidad del glúteo medio/core en una pierna, o falta de flexión de cadera con la pelvis estable. La asimetría indica un lado dominante en control.',
      injuries: ['Pubalgia / sobrecarga de aductores', 'Dolor lumbar por compensación pélvica', 'Tendinopatía glútea / dolor lateral de cadera'],
      adapt: ['Control pélvico en semi-arrodillado y puentes con miniband antes de ejercicios monopodales cargados', 'Evitar (luz roja) ejercicios a una pierna cargados hasta simetría ≥2']
    },
    lunge: {
      measures: 'Estabilidad de cadera/tronco y movilidad de tobillo, cadera y cuádriceps en apoyo reducido y en plano sagital (rotación y asimetría de caderas).',
      criteria: { 3: 'Mantiene contacto con la barra; tronco estable; rodilla toca la tabla; pies en plano sagital.', 2: 'Pierde contacto con la barra, mueve el torso o los pies salen del plano.', 1: 'Pierde el equilibrio o no completa el patrón.', 0: 'Dolor.' },
      swim: 'Es el patrón más cercano al reparto de carga de la patada de braza y a la salida desde el poyete (pierna adelantada/atrasada). La asimetría de caderas se traduce en patada asimétrica.',
      low: 'Rigidez de flexor de cadera/cuádriceps (pierna atrasada) o aductores (pierna adelantada); control de valgo; limitación de tobillo.',
      injuries: ['Rodilla de braceador (estrés medial) y dolor femoropatelar', 'Distensión de aductores / ingle', 'Tendinopatía aquilea / fascitis (si falla el descarte de tobillo)'],
      adapt: ['Movilidad de tobillo y flexor de cadera semi-arrodillado con barra (3 puntos de contacto)', 'Trabajo isométrico en zancada antes de añadir dinámica', 'Corregir lado limitado antes de aumentar volumen de patada de braza']
    },
    sm: {
      measures: 'Movilidad combinada del hombro (rotación interna/aducción vs rotación externa/abducción), escápula y columna torácica. Se compara la distancia entre puños con la longitud de la mano.',
      criteria: { 3: 'Puños separados menos de 1 longitud de mano.', 2: 'Menos de 1,5 longitudes de mano.', 1: 'Más de 1,5 longitudes de mano.', 0: 'Dolor, o descarte de hombro positivo (pinzamiento).' },
      swim: 'El hombro soporta el 60–90 % de la propulsión de crol/espalda/mariposa. La asimetría de movilidad entre hombros altera la entrada y el recobro (rotación del cuerpo compensatoria).',
      low: 'Pérdida de rotación interna / aducción en un hombro (cápsula posterior, dorsal, pectoral menor) o escápula discinética. Muy frecuente en nadadores y fácilmente asimétrica.',
      injuries: ['Tendinopatía del manguito rotador / pinzamiento subacromial ("hombro de nadador")', 'Tendinopatía bicipital', 'Inestabilidad anterior por laxitud (si hay mucha movilidad y poco control)'],
      adapt: ['Movilidad torácica + serrato + rotadores externos en cada calentamiento', 'Reducir/ajustar palas y volumen de mariposa mientras exista dolor o asimetría ≥1', 'Evitar (luz roja) press por encima de la cabeza y trabajo de dominadas con carga alta hasta mejorar']
    },
    aslr: {
      measures: 'Flexibilidad activa de isquiotibiales/gemelo de la pierna elevada y movilidad del flexor de cadera de la pierna contraria, con estabilidad pélvica.',
      criteria: { 3: 'Maléolo entre la mitad del muslo y la EIAS.', 2: 'Maléolo entre la mitad del muslo y la línea media de la rótula.', 1: 'Maléolo por debajo de la línea media de la rótula.', 0: 'Dolor.' },
      swim: 'Extensión de cadera en la patada y línea corporal (streamline); isquiotibiales muy expuestos en salidas/virajes. Un flexor de cadera rígido impulsa la hiperlordosis en mariposa y braza.',
      low: 'Isquiotibiales cortos o poco controlados, flexor de cadera contralateral acortado o control pélvico insuficiente.',
      injuries: ['Distensión de isquiotibiales en salidas/virajes', 'Dolor lumbar por anteversión pélvica', 'Pinzamiento anterior de cadera (compensación)'],
      adapt: ['Movilidad de isquiotibiales activa-asistida y flexor de cadera semi-arrodillado', 'Reducir (luz roja) peso muerto/bisagra de cadera y balísticos hasta alcanzar ≥2 simétrico']
    },
    tspu: {
      measures: 'Estabilidad del tronco en el plano sagital: capacidad de transferir fuerza sin pérdida de rigidez (anti-extensión) con cintura escapular estable. En mujeres y hombres cambia la posición de partida de los pulgares.',
      criteria: { 3: 'Una repetición con el cuerpo en bloque: hombres con pulgares a la frente, mujeres a la barbilla.', 2: 'Una repetición en bloque: hombres con pulgares a la barbilla, mujeres a la clavícula.', 1: 'No puede realizar la repetición en la posición del nivel 2.', 0: 'Dolor, o descarte de extensión positivo.' },
      swim: 'Streamline rígido, transmisión de la patada al brazo, ondulación de mariposa y estabilidad de tronco al salir del agua. Protege la columna lumbar de la hiperextensión.',
      low: 'Core anterior y estabilizadores escapulares insuficientes; hundimiento lumbar al empujar.',
      injuries: ['Dolor lumbar por hiperextensión repetida (mariposa/braza)', 'Espondilolisis/espondilolistesis en deportistas jóvenes con dolor de extensión', 'Sobrecarga de hombro por escápula inestable'],
      adapt: ['Anti-extensión (plancha, hollow, dead bug) antes de aumentar volumen de mariposa', 'Evitar (luz roja) press de pecho/encima de la cabeza y balísticos hasta dominar el patrón', 'Control de la ondulación con core activo, no con hiperextensión lumbar']
    },
    rs: {
      measures: 'Estabilidad multiplano y coordinación contralateral entre cadera, columna y hombro (disociación en cuadrupedia).',
      criteria: { 3: 'Mano y rodilla se levantan a la vez, brazo y pierna alineados y paralelos a la tabla, tocan el maléolo lateral con extensión completa de codo y rodilla.', 2: 'Cumple lo anterior con alguna pérdida: no se levantan a la vez o no se mantienen alineados/paralelos a la tabla (toca el maléolo y extiende por completo).', 1: 'Pérdida de equilibrio, no toca el maléolo o no extiende por completo; incapacidad de colocarse.', 0: 'Dolor, o descarte de flexión positivo.' },
      swim: 'Rotación del cuerpo en crol/espalda (disociar hombros y caderas), ondulación y transferencia entre tren superior e inferior. La asimetría se manifiesta como respiración o rotación sólo hacia un lado.',
      low: 'Control motor contralateral ineficiente, rigidez torácica o mala sincronización brazo–pierna.',
      injuries: ['Dolor lumbar por cizalla/rotación no controlada', 'Sobrecarga unilateral de hombro por rotación asimétrica', 'Dolor sacroilíaco'],
      adapt: ['Cuadrupedia con báculo, bird-dog, dead bug diagonal', 'Evitar (luz roja) ejercicios asimétricos cargados (snatch con mancuerna, swing) hasta lograr 2/2', 'Drills de rotación de crol con control del lado débil']
    }
  };

  const CLEARING_INFO = {
    ankle: { n: 'Descarte del tobillo', note: 'Positivo (+) = dolor. Si hay dolor derivar a un profesional sanitario. La rodilla debe pasar por delante del maléolo interno con el talón apoyado (semáforo del manual: verde/amarillo/rojo).', zone: 'tobillo', inj: 'Tendinopatía aquilea, pinzamiento anterior de tobillo, sobrecarga plantar.' },
    shoulder: { n: 'Descarte del hombro', note: 'Positivo (+) = dolor en el "impingement" (palma al hombro opuesto, codo arriba). Anula la Movilidad del hombro (0) y requiere evaluación del hombro.', zone: 'hombro', inj: 'Pinzamiento subacromial / tendinopatía del manguito.' },
    ext: { n: 'Descarte de extensión', note: 'Press-up desde prono. En el Excel del equipo "(+)" = SIN dolor. Si hay dolor anula la Flexión con estabilidad de tronco (0).', zone: 'zona lumbar', inj: 'Dolor lumbar por extensión (faceta / espondilolisis).' },
    flex: { n: 'Descarte de flexión', note: 'Balanceo hacia atrás desde cuadrupedia. En el Excel del equipo "(+)" = SIN dolor. Si hay dolor anula la Estabilidad rotatoria (0).', zone: 'zona lumbar', inj: 'Dolor lumbar por flexión (disco / musculatura paravertebral).' }
  };

  /* ---------- Semáforo de ejercicio (manual FMS, Brett Jones, p.59–64; traducido) ---------- */
  const SEMAFORO = {
    aslr:   { red: ['Bisagra de cadera (peso muerto y variantes)', 'Swing de kettlebell y ejercicios balísticos', 'Saltos', 'Carrera'], amber: ['Step-ups', 'Zancadas', 'Posiciones split', 'Sentadillas'], green: ['Entrenamiento de tren superior', 'Core (excepto sit-ups)', 'Chop/lift en alto y medio arrodillado'] },
    sm:     { red: ['Press por encima de la cabeza', 'Tracciones / dominadas, carries y trabajo con mazas', 'Parada de manos', 'Barra alta/baja a la espalda'], amber: ['Press horizontal y remo', 'Get-up parcial', 'Rack walk / carries'], green: ['Peso muerto y swings', 'Tren inferior', 'Core (excepto roll-outs)', 'Farmer\'s walk'] },
    ankle:  { red: ['Zancadas', 'Get-up completo', 'Posiciones split', 'Carrera, comba y saltos', 'Trineo', 'Sentadillas'], amber: ['Peso muerto', 'Swing de kettlebell', 'Peso muerto a una pierna', 'Elíptica'], green: ['Half get-up', 'Chop/lift semi-arrodillado', 'Tren superior'] },
    rs:     { red: ['Ejercicios asimétricos cargados (snatch con mancuerna, swing)'], amber: ['Get-up parcial', 'Press/chop/lift en alto y semi-arrodillado', 'Peso muerto y sentadillas simétricas'], green: ['Floor press', 'Tren superior simétrico'] },
    tspu:   { red: ['Press (sobre la cabeza y de pecho de pie)', 'Swing de kettlebell y balísticos', 'Carrera', 'Trineo', 'Carries sobre la cabeza'], amber: ['Peso muerto', 'Sentadillas', 'Core', 'Progresiones de flexión', 'Zancadas', 'Rack / farmer\'s walk'], green: ['Step-ups', 'Posiciones split', 'Peso muerto a una pierna', 'Half get-up'] },
    lunge:  { red: ['Zancadas', 'Get-up completo', 'Posiciones split', 'Carrera, comba y saltos', 'Trineo'], amber: ['Peso muerto', 'Sentadillas (rojo si falla el tobillo)', 'Swing de kettlebell', 'Peso muerto a una pierna'], green: ['Half get-up', 'Chop/lift semi-arrodillado', 'Tren superior'] },
    hurdle: { red: ['Ejercicios a una pierna', 'Get-up completo', 'Carrera', 'Trineo', 'Carries'], amber: ['Peso muerto y sentadillas simétricas'], green: ['Half get-up', 'Chop/lift semi-arrodillado', 'Peso muerto "maleta"', 'Tren superior', 'Core'] },
    ds:     { red: ['Sentadilla y variantes', 'Saltos'], amber: ['Sentadilla a una pierna', 'Split y zancadas', 'Remo en máquina', 'Carrera'], green: ['Get-up', 'Peso muerto', 'Peso muerto a una pierna', 'Chop/lift semi y alto arrodillado', 'Tren superior'] }
  };

  /* ---------- Estilos de nado: demandas y relevancia de cada patrón (1–3) ---------- */
  const STROKE_INFO = {
    back: { n: 'Espalda', demands: 'Entrada y tracción con rotación de tronco; recobro con el hombro en elevación máxima; patada de delfín subacuática y salida desde el agua con empuje de pared.', risks: 'Hombro (pinzamiento por elevación sostenida), zona lumbar en la subacuática, cadera/tobillo en el viraje.', rel: { sm: 3, aslr: 2, rs: 3, tspu: 2, ds: 2, hurdle: 1, lunge: 1 }, ex: ['wall_angels', 'thor_ext_roller', 'er_band', 'dead_bug'] },
    fly: { n: 'Mariposa', demands: 'Ondulación completa (cadera-columna), recobro simultáneo de ambos brazos y gran volumen de patada de delfín con extensión de cadera repetida.', risks: 'Lumbar (hiperextensión repetida), hombro (recobro simultáneo), cadera (flexores).', rel: { sm: 3, aslr: 3, rs: 2, tspu: 3, ds: 2, hurdle: 1, lunge: 1 }, ex: ['hollow', 'dead_bug', 'y_t_w', 'hip_flexor_hk'] },
    free: { n: 'Libre (crol)', demands: 'Rotación del cuerpo hacia ambos lados, patada continua de pequeña amplitud y un gran número de ciclos de brazada.', risks: 'Hombro (volumen), asimetría de respiración/rotación, cuello.', rel: { sm: 3, aslr: 2, rs: 3, tspu: 2, ds: 2, hurdle: 2, lunge: 1 }, ex: ['bodyroll_drill', 'er_band', 'thread_needle', 'dead_bug'] },
    breast: { n: 'Braza', demands: 'Patada simultánea con rotación externa de cadera, flexión de rodilla y dorsiflexión de tobillo; extensión lumbar al respirar; gran estrés en rodilla medial.', risks: 'Rodilla (medial/femoropatelar), ingle/aductores, lumbar.', rel: { sm: 2, aslr: 2, rs: 1, tspu: 2, ds: 3, hurdle: 3, lunge: 3 }, ex: ['ankle_dorsi', 'adductor_rockback', 'hip_9090', 'hk_dowel'] },
    im: { n: 'Estilos (combinado)', demands: 'Carga acumulada de los cuatro estilos: exige tanto movilidad global como control multi-plano.', risks: 'Suma de riesgos: hombro, lumbar y rodilla según el estilo con más volumen.', rel: { sm: 3, aslr: 2, rs: 2, tspu: 2, ds: 2, hurdle: 2, lunge: 2 }, ex: ['thor_ext_roller', 'dead_bug', 'er_band', 'ankle_dorsi'] }
  };

  /* ---------- Zonas corporales (mapa semáforo) ---------- */
  const ZONES = {
    shR:   { n: 'Hombro derecho',   inj: 'Pinzamiento subacromial, tendinopatía del manguito o bicipital ("hombro de nadador").' },
    shL:   { n: 'Hombro izquierdo', inj: 'Pinzamiento subacromial, tendinopatía del manguito o bicipital ("hombro de nadador").' },
    thor:  { n: 'Columna torácica', inj: 'Rigidez dorsal que limita la elevación de brazos y obliga a compensar con la zona lumbar y el hombro.' },
    core:  { n: 'Core / abdomen',   inj: 'Menor transferencia de fuerza entre tren inferior y superior; sobrecarga secundaria de lumbar y hombro.' },
    lumbar:{ n: 'Zona lumbar',      inj: 'Dolor lumbar por hiperextensión repetida (mariposa/braza) o control motor insuficiente; vigilar espondilolisis si hay dolor en extensión.' },
    hipR:  { n: 'Cadera derecha',   inj: 'Sobrecarga de aductores/ingle, isquiotibiales, dolor lateral o anterior de cadera.' },
    hipL:  { n: 'Cadera izquierda', inj: 'Sobrecarga de aductores/ingle, isquiotibiales, dolor lateral o anterior de cadera.' },
    kneeR: { n: 'Rodilla derecha',  inj: 'Dolor femoropatelar y "rodilla del braceador" (estrés medial) por valgo dinámico.' },
    kneeL: { n: 'Rodilla izquierda',inj: 'Dolor femoropatelar y "rodilla del braceador" (estrés medial) por valgo dinámico.' },
    ankR:  { n: 'Tobillo derecho',  inj: 'Limitación de dorsiflexión: tendinopatía aquilea, sobrecarga plantar y compensación de rodilla/cadera.' },
    ankL:  { n: 'Tobillo izquierdo',inj: 'Limitación de dorsiflexión: tendinopatía aquilea, sobrecarga plantar y compensación de rodilla/cadera.' }
  };
  /* contribuyentes: p = primario, s = secundario. {S} = lado de la zona */
  const ZONE_MAP = {
    shR:   { p: [['sm', 'R'], ['clr:shoulder', 'R']], s: [['tspu'], ['ds']] },
    shL:   { p: [['sm', 'L'], ['clr:shoulder', 'L']], s: [['tspu'], ['ds']] },
    thor:  { p: [['sm'], ['ds']], s: [['rs']] },
    core:  { p: [['tspu'], ['rs']], s: [['hurdle'], ['lunge']] },
    lumbar:{ p: [['clr:ext'], ['clr:flex'], ['rs'], ['tspu']], s: [['aslr'], ['hurdle']] },
    hipR:  { p: [['hurdle', 'R'], ['lunge', 'R'], ['aslr', 'R'], ['ds']], s: [['rs', 'R']] },
    hipL:  { p: [['hurdle', 'L'], ['lunge', 'L'], ['aslr', 'L'], ['ds']], s: [['rs', 'L']] },
    kneeR: { p: [['lunge', 'R'], ['hurdle', 'R'], ['ds']], s: [] },
    kneeL: { p: [['lunge', 'L'], ['hurdle', 'L'], ['ds']], s: [] },
    ankR:  { p: [['clr:ankle', 'R'], ['lunge', 'R'], ['ds']], s: [['hurdle', 'R']] },
    ankL:  { p: [['clr:ankle', 'L'], ['lunge', 'L'], ['ds']], s: [['hurdle', 'L']] }
  };

  /* ---------- Biblioteca de ejercicios ----------
     cat: mov = movilidad · est = estabilidad/control motor · pat = patrón · swim = específico natación · rehab = sin dolor/tras valoración */
  const CAT = { mov: 'Movilidad', est: 'Estabilidad / control motor', pat: 'Reentrenar patrón', swim: 'Específico de natación', rehab: 'Sin dolor (tras valoración)' };
  const E = (id, n, cat, tests, how, dose, cue) => ({ id, n, cat, tests, how, dose, cue });
  const EX = [
    E('ankle_dorsi', 'Movilidad de tobillo en semi-arrodillado (rodilla a la pared)', 'mov', ['lunge', 'ds', 'hurdle'], 'Pie a 8–12 cm de la pared, talón pegado al suelo; lleva la rodilla hacia la pared siguiendo la línea del 2.º dedo. Progresa alejando el pie o añadiendo una banda de tracción.', '2×10 por lado, pausa 2 s al final', 'Talón siempre apoyado; rodilla sin colapsar hacia dentro.'),
    E('calf_roll', 'Liberación de gemelo/sóleo con foam roller + estiramiento', 'mov', ['lunge', 'ds'], 'Rueda gemelo y sóleo 45–60 s por pierna y después estira con la rodilla flexionada (sóleo) y extendida (gemelo).', '1–2 min por pierna', 'Respira lento; busca tensión tolerable, no dolor agudo.'),
    E('hip_flexor_hk', 'Estiramiento de flexor de cadera en semi-arrodillado (con báculo)', 'mov', ['aslr', 'lunge', 'ds'], 'Báculo tocando nuca, columna y sacro. Rodilla trasera en el suelo; contrae glúteo de la pierna trasera y desplaza la cadera hacia delante sin arquear la espalda.', '2×30–40 s por lado', 'Glúteo apretado y costillas abajo: el estiramiento se nota en el muslo, no en la lumbar.'),
    E('hamstring_strap', 'Isquiotibiales en supino con cinta (activo-asistido)', 'mov', ['aslr'], 'Tumbado, pierna contraria estirada y apoyada. Eleva la pierna con la rodilla extendida y ayúdate de la cinta unos grados más; vuelve con control.', '2×8 por lado', 'La pierna que no se mueve permanece neutra y pegada al suelo.'),
    E('aslr_band', 'ASLR con banda (patrón activo)', 'mov', ['aslr'], 'Banda en el pie de la pierna que se queda en el suelo. Eleva la pierna activa manteniendo la rodilla extendida; la banda ofrece feedback para no mover la pelvis.', '2×8 por lado', 'Dorsiflexiona el pie y mantén el talón de la pierna contraria en el suelo.'),
    E('thor_ext_roller', 'Extensión torácica sobre foam roller', 'mov', ['sm', 'ds', 'tspu'], 'Roller bajo la zona torácica (no la lumbar), manos tras la cabeza. Extiende sobre el roller exhalando y desplázalo un segmento cada 2–3 repeticiones.', '2×6–8 por nivel, 3–4 niveles', 'Costillas abajo: la extensión debe ocurrir en la espalda alta, no en la lumbar.'),
    E('thread_needle', 'Rotación torácica en cuadrupedia (thread the needle)', 'mov', ['sm', 'rs'], 'Cuadrupedia; pasa un brazo bajo el pecho y rota, después abre hacia el techo siguiendo la mano con la mirada. Pelvis quieta.', '2×8 por lado', 'Caderas sobre rodillas: gira desde el torso, no desde la lumbar.'),
    E('lat_stretch', 'Estiramiento de dorsal en postura del niño con alcance', 'mov', ['sm', 'ds'], 'Manos sobre un banco o pelota, caderas atrás, pecho hacia el suelo y pulgares hacia arriba. Sostén y respira hacia el costado.', '2×30 s', 'Sin arquear lumbar; siente el estiramiento en el costado.'),
    E('wall_slide', 'Wall slide con serrato (antebrazos en pared)', 'mov', ['sm', 'tspu'], 'Antebrazos en la pared con banda en muñecas. Empuja la pared (protracción) y desliza los brazos hacia arriba manteniendo costillas abajo.', '2×10', 'Escápulas "abrazan" las costillas; evita encogerte de hombros.'),
    E('pec_door', 'Estiramiento de pectoral en marco de puerta', 'mov', ['sm'], 'Codo a 90° y antebrazo en el marco; da un paso adelante hasta notar el pectoral. Prueba alturas de codo distintas.', '2×30 s por lado', 'Tensión tolerable en pecho, nunca dolor en la parte anterior del hombro.'),
    E('cross_body', 'Estiramiento posterior de hombro (cross-body)', 'mov', ['sm'], 'Lleva el brazo cruzado al pecho con ayuda del otro brazo, escápula fija. Úsalo solo si no hay dolor en el hombro.', '2×30 s por lado', 'Sin pellizco anterior; la tensión debe sentirse atrás.'),
    E('adductor_rockback', 'Rock-back de aductores en cuadrupedia', 'mov', ['lunge', 'ds', 'hurdle'], 'Una pierna extendida lateral con el pie apoyado; balancea la cadera hacia atrás manteniendo la columna neutra.', '2×8 por lado', 'Espalda neutra; el movimiento nace en la cadera.'),
    E('hip_9090', 'Movilidad de cadera 90/90', 'mov', ['hurdle', 'lunge', 'ds'], 'Sentado con ambas rodillas a 90°; inclina el torso sobre la pierna delantera y alterna lados con transición controlada.', '2×6 transiciones', 'Columna alta; sin ayuda de las manos si es posible.'),
    E('squat_assist', 'Sentadilla asistida (TRX/poste) en rango progresivo', 'mov', ['ds'], 'Agárrate a TRX o poste y desciende lo que puedas sin que los talones se despeguen, pausa 2 s abajo.', '2×8', 'Talones, rodillas y 2.º dedo alineados; pecho alto.'),
    E('goblet_heel', 'Sentadilla copa con talones elevados (cuña)', 'pat', ['ds'], 'Cuña de 2–3 cm bajo los talones; carga ligera al pecho; desciende con pausa y empuja el suelo.', '3×6, pausa 2 s', 'Rodillas siguen la línea de los pies; torso paralelo a las tibias.'),
    E('dead_bug', 'Dead bug (anti-extensión)', 'est', ['rs', 'tspu', 'aslr'], 'Boca arriba con cadera y rodillas a 90°. Baja brazo y pierna contrarios sin que la lumbar se despegue del suelo.', '3×6 por lado', 'Lumbar pegada; exhala al estirar.'),
    E('bird_dog', 'Bird-dog con báculo sobre la columna', 'est', ['rs'], 'Báculo en contacto con nuca, torácica y sacro. Extiende brazo y pierna contrarios sin perder el contacto.', '3×6 por lado, pausa 3 s', 'Pelvis horizontal; "largo" por la mano y el talón.'),
    E('bear_hold', 'Bear hold (cuadrupedia con rodillas elevadas)', 'est', ['rs', 'tspu'], 'Rodillas a 2–3 cm del suelo, espalda neutra; mantén y alterna toques de hombro sin mover caderas.', '3×20–30 s', 'Cuello neutro; respira sin perder la posición.'),
    E('plank', 'Plancha frontal con retroversión pélvica', 'est', ['tspu', 'rs'], 'Antebrazos y puntas, glúteos y abdomen contraídos, ligera retroversión de pelvis. Progresa con alcance de brazo.', '3×20–40 s', 'Línea recta de cabeza a talones; no dejes caer la lumbar.'),
    E('hollow', 'Hollow hold (posición streamline en seco)', 'est', ['tspu', 'aslr'], 'Boca arriba, brazos sobre la cabeza (streamline), lumbar pegada, hombros y piernas levemente elevados.', '3×15–25 s', 'Costillas abajo; progresa alargando la palanca.'),
    E('pushup_plus', 'Flexión con protracción escapular (push-up plus)', 'est', ['tspu', 'sm'], 'En plancha alta realiza una flexión y al subir empuja el suelo para separar las escápulas. Regresión: apoyar rodillas o manos elevadas.', '3×8', 'Cuerpo rígido; el movimiento final lo hacen las escápulas.'),
    E('side_plank', 'Plancha lateral (rodillas → completa)', 'est', ['rs', 'hurdle'], 'Codo bajo el hombro, cadera elevada formando línea recta. Progresa a pierna superior elevada.', '3×20–30 s por lado', 'Cadera arriba; sin rotar el torso.'),
    E('pallof_hk', 'Press Pallof en semi-arrodillado', 'est', ['rs', 'lunge', 'hurdle'], 'Banda lateral, posición semi-arrodillado; extiende las manos al frente resistiendo la rotación.', '3×8 por lado, pausa 2 s', 'Pelvis y torso cuadrados; glúteo de la pierna trasera activo.'),
    E('hk_chop', 'Chop/lift en semi-arrodillado', 'est', ['lunge', 'hurdle', 'rs'], 'Polea o banda; realiza el movimiento diagonal manteniendo la pelvis estable y la rodilla trasera en el suelo.', '3×6 por lado', 'Ritmo lento; el brazo no domina al tronco.'),
    E('hk_dowel', 'Semi-arrodillado con báculo (3 puntos de contacto)', 'est', ['lunge', 'hurdle'], 'Báculo en contacto con nuca, torácica y sacro; sube y baja o mantén la posición con 4–5 s de isométrico.', '3×6 por lado', 'No pierdas el contacto de ninguno de los 3 puntos.'),
    E('step_over', 'Paso de valla controlado (mini valla + banda)', 'pat', ['hurdle'], 'Con banda ligera en las rodillas, pasa la pierna sobre una mini valla manteniendo la pelvis nivelada y el torso quieto.', '3×6 por lado', 'Cadera, rodilla y tobillo alineados; no te inclines.'),
    E('bridge_band', 'Puente de glúteo con miniband (isométrico)', 'est', ['hurdle', 'aslr'], 'Banda sobre las rodillas, eleva la pelvis y mantén empujando las rodillas hacia fuera.', '3×10 s ×5 rep.', 'Costillas abajo; sin arquear la lumbar.'),
    E('clamshell', 'Apertura de cadera en decúbito lateral (clamshell) + abducción', 'est', ['hurdle'], 'Pelvis estable; abre la rodilla manteniendo los pies juntos y después eleva la pierna extendida.', '2×12 por lado', 'Pelvis sin rotar hacia atrás.'),
    E('split_iso', 'Isométrico en zancada en línea con báculo', 'pat', ['lunge'], 'Posición de zancada sobre la tabla/línea, báculo vertical con contacto; mantén la posición y la alineación.', '3×15–20 s por lado', 'Rodilla delantera sigue el 2.º dedo; tronco alto.'),
    E('hurdle_pattern', 'Patrón de paso de valla con báculo', 'pat', ['hurdle'], 'Báculo en la espalda, paso lento sobre cuerda/valla baja con retorno controlado.', '3×6 por lado', 'Equilibra primero; después sube la altura de la valla.'),
    E('y_t_w', 'Y-T-W-L en prono (control escapular)', 'est', ['sm', 'tspu'], 'Tumbado prono o con el pecho apoyado, eleva los brazos en Y, T, W y L con carga ligera y control de escápula.', '2×8 por posición', 'Baja trapecio superior; el brazo se mueve, el cuello no.'),
    E('er_band', 'Rotación externa con banda (codo al costado)', 'est', ['sm'], 'Toalla enrollada bajo el codo; rota externamente contra banda, vuelve lento.', '2×12–15 por lado', 'Muñeca neutra; sin compensar con el tronco.'),
    E('wall_angels', 'Ángeles de pared (wall angels)', 'mov', ['sm', 'ds'], 'Espalda, glúteos y cabeza contra la pared; sube y baja los brazos en "W→Y" manteniendo contacto.', '2×10', 'Costillas abajo; sin arquear lumbar. Útil en espalda (streamline).'),
    E('streamline_wall', 'Streamline contra pared (alineación en seco)', 'swim', ['ds', 'sm', 'tspu'], 'Posición de streamline contra la pared: talones, glúteos, espalda y cabeza en contacto, brazos sobre la cabeza con codos extendidos. Aguanta respirando.', '3×30 s', 'Sin separar costillas; si el brazo no llega, no fuerces la lumbar.'),
    E('bodyroll_drill', 'Drill de rotación 6-1-6 (crol) con control del lado débil', 'swim', ['rs', 'sm'], 'Seis patadas de lado sobre un costado y una brazada para cambiar de lado; trabaja especialmente el lado con peor puntuación.', '4×25 m', 'La rotación sale de la cadera y el torso, no del cuello.'),
    E('vertical_kick', 'Patada vertical (vertical kicking) con técnica', 'swim', ['hurdle', 'aslr', 'rs'], 'En agua profunda, brazos sobre el pecho o la cabeza, patada de delfín/crol manteniendo la columna neutra.', '4×20 s', 'Cadera estable; sin arquear lumbar.'),
    E('fly_wave', 'Ondulación de mariposa en seco (control de extensión)', 'swim', ['tspu', 'rs'], 'Cuadrupedia o posición de pie con báculo: ondula pelvis-pecho-cabeza sin hiperextender la lumbar; sólo si el descarte de extensión es negativo.', '3×8 lento', 'La onda empieza en la pelvis y la lumbar permanece neutra.')
  ];
  const EXMAP = Object.fromEntries(EX.map(e => [e.id, e]));

  /* ---------- Protocolos con dolor (derivación + opciones sin dolor) ---------- */
  const PAIN_PROTOCOL = {
    common: 'Manual FMS: un 0 por dolor se deriva a un profesional sanitario. No se entrena el patrón doloroso (principio "proteger → corregir → desarrollar"). Los ejercicios siguientes son OPCIONES SIN DOLOR a utilizar solo si el profesional sanitario lo autoriza y siempre en rango tolerable (EVA ≤ 2/10 que no empeore a las 24 h).',
    sm:    { zone: 'hombro', ex: ['scap_set', 'iso_er', 'thor_ext_roller', 'wall_slide'], avoid: 'Evitar pesos por encima de la cabeza, palas y volumen alto de mariposa/crol hasta valoración.' },
    shoulder: { zone: 'hombro', ex: ['scap_set', 'iso_er', 'thor_ext_roller'], avoid: 'Evitar arrastre de palas, press por encima de la cabeza y estiramientos pasivos en posición dolorosa.' },
    lunge: { zone: 'cadera/rodilla/tobillo', ex: ['iso_wall_squat', 'iso_adductor', 'iso_calf', 'bridge_band'], avoid: 'Evitar zancadas, sentadilla profunda y patada de braza con dolor.' },
    hurdle:{ zone: 'cadera/rodilla/tobillo', ex: ['iso_adductor', 'bridge_band', 'clamshell'], avoid: 'Evitar ejercicios monopodales cargados y carrera hasta valoración.' },
    ds:    { zone: 'cadera/rodilla/tobillo', ex: ['iso_wall_squat', 'iso_calf', 'breathing_9090'], avoid: 'Evitar sentadillas, saltos y empuje máximo de pared.' },
    aslr:  { zone: 'cadera/isquiotibiales', ex: ['bridge_band', 'breathing_9090', 'hamstring_strap'], avoid: 'Evitar bisagras cargadas y balísticos hasta valoración.' },
    tspu:  { zone: 'zona lumbar', ex: ['breathing_9090', 'dead_bug', 'plank'], avoid: 'Evitar extensión lumbar repetida (mariposa con ondulación exagerada, press-up) hasta valoración.' },
    rs:    { zone: 'zona lumbar', ex: ['breathing_9090', 'dead_bug', 'bird_dog'], avoid: 'Evitar flexión máxima cargada y ejercicios asimétricos cargados.' },
    ankle: { zone: 'tobillo', ex: ['iso_calf', 'ankle_dorsi'], avoid: 'Evitar carrera, saltos y empuje de pared hasta valoración.' },
    ext:   { zone: 'zona lumbar', ex: ['breathing_9090', 'dead_bug', 'plank'], avoid: 'Evitar extensión lumbar (mariposa, braza con respiración alta) y saltos hasta valoración.' },
    flex:  { zone: 'zona lumbar', ex: ['breathing_9090', 'bird_dog', 'bridge_band'], avoid: 'Evitar flexión cargada de columna y peso muerto hasta valoración.' }
  };
  [
    E('scap_set', 'Control escapular isométrico (retracción-depresión)', 'rehab', ['sm'], 'De pie o sentado, lleva las escápulas atrás y abajo suavemente y mantén sin elevar los hombros.', '5×10 s', 'Intensidad 20–30 %; sin dolor.'),
    E('iso_er', 'Isométrico de rotación externa en pared', 'rehab', ['sm'], 'Antebrazo contra una pared, empuja hacia fuera con 30–40 % del esfuerzo.', '5×30 s', 'Sin dolor; respira normal.'),
    E('iso_wall_squat', 'Sentadilla isométrica en pared (rango sin dolor)', 'rehab', ['ds', 'lunge'], 'Espalda en la pared, flexiona rodillas hasta un ángulo sin dolor y mantén.', '5×30 s', 'Rodillas alineadas con los pies.'),
    E('iso_adductor', 'Isométrico de aductores con balón', 'rehab', ['lunge', 'hurdle'], 'Balón entre las rodillas, aprieta al 30–50 % del esfuerzo.', '5×10 s', 'Pelvis neutra; sin dolor en ingle.'),
    E('iso_calf', 'Isométrico de gemelo (elevación de talones mantenida)', 'rehab', ['lunge', 'ds'], 'Eleva los talones a media altura y mantén; mismas pautas en rango sin dolor.', '5×30 s', 'Peso repartido entre ambos pies.'),
    E('breathing_9090', 'Respiración diafragmática 90/90 (pies en pared)', 'rehab', ['rs', 'tspu', 'aslr'], 'Tumbado con cadera y rodillas a 90° y pies en la pared; inhala por la nariz expandiendo costillas y exhala completamente.', '2×5 respiraciones lentas', 'Costillas abajo y lumbar neutra.')
  ].forEach(e => { EX.push(e); EXMAP[e.id] = e; });

  const info = { TEST_INFO, CLEARING_INFO, SEMAFORO, STROKE_INFO, ZONES, ZONE_MAP, CAT, EX, EXMAP, PAIN_PROTOCOL };
  if (typeof module !== 'undefined' && module.exports) module.exports = info; else root.CONTENT = info;
})(typeof window !== 'undefined' ? window : globalThis);
