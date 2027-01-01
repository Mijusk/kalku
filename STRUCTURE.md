# Estructura del proyecto

Monorepo con npm workspaces. Cada carpeta tiene una responsabilidad clara; si algo no encaja en ninguna, pregunta antes de crear una nueva.

```
kalku/
├── CLAUDE.md                 Guía para trabajar con Claude: reglas, comandos, convenciones
├── STRUCTURE.md              Este fichero
├── README.md                 Presentación corta y cómo arrancar
├── package.json              Workspaces y scripts de la raíz (dev, test, build, check)
├── tsconfig.base.json        Opciones de TypeScript comunes (estricto)
├── tsconfig.json             Referencias a los proyectos (tsc -b)
├── .coderabbit.yaml          Configuración de la revisión automática de PRs (CodeRabbit)
├── supabase/                 Servidor: config.toml, migrations/ (tablas y RLS), functions/answer/ (Edge Function que corrige respuestas), functions/child-session/ (el adulto entra como su niño en otro aparato), functions/class-session/ (el alumno entra en su clase con animal o código), functions/weekly-summary/ (resumen semanal por Brevo), functions/unsubscribe/ (baja en un clic) y tests/ (pgTAP: permisos, privacidad, familias, consentimiento, centros/docentes, alumnos de clase, entrar en clase, resumen semanal, dominio de la clase, rato de clase, reto de la semana, pruebas de jefe, informe de pruebas, prueba de clase, informe de la familia y «a mi ritmo»)
├── scripts/bundle-function.mjs Empaqueta la Edge Function con @kalku/exercises dentro (`npm run build:function`)
├── .github/
│   ├── workflows/ci.yml        CI: typecheck + tests + build en cada push y PR
│   ├── workflows/supabase.yml  CI de la base de datos: migraciones desde cero + tests pgTAP (si cambia supabase/)
│   ├── workflows/supabase-migrar.yml Aplica las migraciones y despliega las funciones al proyecto real (solo al fusionar en main o a mano)
│   ├── workflows/claude.yml    Claude desde las issues: etiquetas plan/dev, /revisar tras CodeRabbit, @claude
│   ├── ISSUE_TEMPLATE/tarea.md Plantilla de issue de tarea
│   └── pull_request_template.md Plantilla de PR (Closes #, cómo probar, criterios)
├── .claude/modo-github.md    Cómo pregunta y avisa Claude cuando lo lanza GitHub
├── .claude/skills/
│   ├── planificar/SKILL.md   Comando /planificar: crea y ordena issues, sin código
│   ├── desarrollar/SKILL.md  Comando /desarrollar: implementa una issue y abre un PR
│   └── revisar/SKILL.md      Comando /revisar: atiende CodeRabbit, CI y comentarios
│
├── docs/
│   ├── DESIGN.md             Resumen del documento de diseño del juego
│   ├── HISTORIA.md           Guion de la historia de Pradera Uno: personajes, tono y capítulos
│   ├── GUION-3.md            Guion del curso entero de 3.º: nueve castillos, combate, artilugios y currículo
│   ├── MISIONES-3.md         Las misiones de 3.º una a una: para quién es cada una, el Cero, Nora y los castillos 6 a 9
│   ├── CURRICULO.md          Qué parte del currículo oficial trabaja Kalku (Decret 175/2022), la prueba del jefe y cómo añadir habilidades o currículos
│   ├── SABIOS.md            Las sabias y sabios de los castillos para docentes: quiénes son, cómo salen, sus trucos, fuentes y lo que se dejó fuera
│   ├── DECISIONS.md          Registro de decisiones (qué y por qué), la más reciente arriba
│   ├── SALA-EN-CLOUDFLARE.md Cómo publicar la sala de prueba de «Mi clase en directo» y entrar con varios móviles
│   ├── ROADMAP.md            Fases y tareas hasta septiembre de 2027
│   ├── legal/                Plantillas del contrato de encargo para centros, su anexo de funciones de clase en línea y la EIPD de esas funciones (es/ca, borradores)
│   └── maquetas/
│       └── dibujos-por-codigo.html  Maqueta del generador de dibujos (mapa por reglas y semilla, criaturas por piezas)
│
├── packages/
│   ├── exercises/            @kalku/exercises: lógica de aprendizaje, TypeScript puro
│   │   ├── src/
│   │   │   ├── index.ts        Exporta todo el paquete
│   │   │   ├── types.ts        Tipos: Exercise, SkillId, Locale, Hint…
│   │   │   ├── rng.ts          Aleatorio con semilla (mulberry32)
│   │   │   ├── clock.ts        clockPhrase: la hora en palabras, en castellano y en catalán con quarts («dos quarts de deu»)
│   │   │   ├── skills.ts       Currículo: habilidades en orden, nombres es/ca, requisitos
│   │   │   ├── generators.ts   Un generador por habilidad + formato del ejercicio
│   │   │   ├── fractions.ts    Fracciones con dibujo (Molino de los Trozos): leer la parte pintada, parte de una cantidad, qué trozo es más grande; nombres es/ca, pistas y pasos de Uni
│   │   │   ├── geometry.ts     Geometría con dibujo (Castillo de los Espejos): lados y vértices, perímetro en cuadrícula, simetría y recorridos; pistas y pasos de Uni
│   │   │   ├── data.ts         Datos con dibujo (Observatorio de las Nubes): palitos, tablas, pictogramas, gráficos de barras, la moda y el azar (seguro, puede salir, imposible); pistas y pasos de Uni
│   │   │   ├── time.ts         La hora y el calendario (Torre del Reloj): en punto y y media, cuartos para tocar, minutos de 5 en 5, cuánto falta y días y meses; pistas y pasos de Uni
│   │   │   ├── choice.ts       Ejercicios de tocar una de tres (el azar y los cuartos): las palabras o frases y la respuesta como texto
│   │   │   ├── check.ts        Corrección de respuestas
│   │   │   ├── hints.ts        Pistas en 3 niveles y los pasos de «Uni la hace contigo» (comodín del duelo, con recta, bloques o grupos), es/ca
│   │   │   ├── mastery.ts      Dominio 0–100 por habilidad (+8/+5/−6/−3)
│   │   │   ├── placement.ts    Prueba de nivel: sube/baja por el currículo y da el dominio inicial (sin tiempo, sin quitar nada)
│   │   │   ├── selection.ts    Qué habilidad toca: 60 % actual, 25 % repaso, 15 % reto
│   │   │   ├── puzzles.ts      Puzles de números (puente, balanza, río, vagoneta): un ejercicio con semilla dibujado como piezas; solución, pistas de Uni y giro
│   │   │   ├── validate.ts     Validación en el servidor: regenera el ejercicio desde la semilla, corrige y aplica el dominio (respuesta y prueba de nivel)
│   │   │   ├── levels.ts       Nivel del personaje: curva de XP en datos, XP por acierto (sin rapidez ni racha) y nivel calculado solo desde la XP
│   │   │   ├── speech.ts       Texto para leer el ejercicio en voz alta («cinco más tres son…»), es/ca
│   │   │   ├── scoring.ts      Puntos (Cifras): dificultad, racha, rapidez sin penalizar
│   │   │   └── coinCap.ts      Límite diario de Cifras en lo ya dominado y extra por esfuerzo (nunca resta)
│   │   └── test/             Tests con vitest
│   ├── world/                @kalku/world: mundo generado por código con semilla, TypeScript puro
│   │   ├── src/
│   │   │   ├── index.ts        Exporta todo el paquete
│   │   │   ├── types.ts        Tipos: TileKind, WorldMap, TerrainSpec, RegionSpec (barrios, `keep`, borde), PieceSpec, RegionMap (parte de dentro, salidas, barrios)
│   │   │   ├── noise.ts        Ruido de valor con semilla (hecho a mano, sin dependencias)
│   │   │   ├── terrain.ts      generateTerrain: reparte casillas por proporción y agrupa agua y árboles
│   │   │   ├── pieces.ts       Lugares hechos a mano como texto (leyenda, pueblo y arena provisionales); roomPiece(id) para las salas (entrada `R`); TORRE_RELOJ y ARBOL_GIGANTE (casillas `M`)
│   │   │   ├── layout.ts       generateRegion por capas: terreno, borde, piezas, caminos, salidas, barrios con vueltas y mezcla, limpieza; isReachable, keepPoint
│   │   │   ├── route.ts        cheapestRoute (camino más barato, Dijkstra) y MinHeap con arrays tipados
│   │   │   ├── border.ts       Borde natural (#229): marco de 4 casillas (bosque, mar o montaña) y caminos de salida
│   │   │   ├── districts.ts    Barrios (#232): de quién es cada casilla, mezcla de cada barrio (espesar, hierba alta) y caminos más cortos que no se tapan
│   │   │   ├── loops.ts        Vueltas en los caminos (#231): un tramo nuevo por barrio que deja una vuelta
│   │   │   ├── rivers.ts       Río (#233): traceRiver (de borde a borde, con curvas y ruido) y riverCrossings (sitios rectos para un puente o el vado)
│   │   │   ├── heights.ts      Alturas (#234): hillLevels (colina con ruido), paintCliffs (barranco con cara de dos casillas al sur), addStairs (dos o más, una a la vista)
│   │   │   ├── posts.ts        Postas de Uni (#235): placePosts (una por barrio, a 15–30 casillas de los lugares) y walkFrom (pasos andando)
│   │   │   ├── shortcuts.ts    Atajos con sello (#237): placeShortcut (el tramo de agua o barranco que más ahorra, 30 % y 10 casillas como poco), openShortcut (sin mutar) y closeShortcuts
│   │   │   ├── hidden.ts       Secretos escondidos (#238): escondite tapado (árbol hueco, mirador, cascada) y túnel de dos bocas
│   │   │   ├── nooks.ts        Rincones (#254): claro con charca, flores o corro de piedras al final de un sendero corto (≤ 24 casillas) donde el mapa se veía vacío; siempre con una chispita
│   │   │   ├── report.ts       mapReport (#227): pantallas, lo que se pisa, puntas del camino, vueltas por barrio, lo más lejos y el borde
│   │   │   ├── regions.ts      Regiones como datos (con su semilla, barrios, borde y sitios de la historia que no se tapan); regionSpec(id)
│   │   │   ├── autotile.ts     Bordes de agua y camino: máscara de vecinas → variante, con tabla (16 o 47 variantes)
│   │   │   ├── gates.ts        Zonas cerradas: isGateClosed, openGate (sin mutar) y zoneInterior (el claro de detrás de la puerta)
│   │   │   ├── movement.ts     Andar casilla a casilla: canWalk, step, pathTo (ir hasta donde se toca), pathOn (lo mismo en cualquier rejilla, como el castillo por dentro) y waypointTo (el próximo puente, vado o escalera del camino, para la flecha)
│   │   │   └── wildlife.ts     Criaturas visibles en la hierba alta: aparecer, andar, combate al coincidir, reaparecer; como mucho 3 por barrio sin salir de él (#242)
│   │   └── test/             Tests con vitest
│   ├── art/                  @kalku/art: dibujos generados por código con reglas de estilo fijas, TypeScript puro
│   │   ├── src/
│   │   │   ├── index.ts        Exporta todo el paquete
│   │   │   ├── grid.ts         Rejilla de píxeles, contorno, luz desde arriba a la izquierda, paso a RGBA y tiras
│   │   │   ├── palette.ts      Escalas de color por material y por criatura (datos)
│   │   │   ├── tiles.ts        Casillas de 16 px: hierba, flores, hierba alta, piedra, árbol, jefe, agua animada y camino
│   │   │   ├── tileset.ts      Tileset del suelo (todos los paisajes) y del agua (al final, animado); fotograma de cada casilla del mapa (autotile de 47 variantes) y toTileSheet
│   │   │   ├── landscapes.ts   Paisajes de los barrios (#230) como datos: suelo, formas de árbol, adornos y piedras de cada uno
│   │   │   ├── buildings.ts    findBuildings (agrupa casillas) y drawBuilding: casa y tienda de cualquier tamaño
│   │   │   ├── landmarks.ts    drawLandmark: los grandes hitos (torre del reloj con sus 5 campanas, árbol gigante), del tamaño de sus casillas
│   │   │   ├── castles.ts      drawCastle: fachada de cada castillo (muralla, torres, campanario con su campana) por estilo, del tamaño de sus casillas
│   │   │   ├── castleInside.ts El castillo por dentro: casillas de suelo y muro por estilo, sus puertas (puerta, rastrillo, puente, escala, compuerta), la puerta del trono con las cerraduras en dado, la cosa contable de cada castillo (dormida o despierta) y el «Zz»
│   │   │   ├── castleSprites.ts Personajes y obstáculos de los castillos en el mapa: Guardianes, Trufa, Nora, Tachones, cuadros, zarzas, bloques y cuerda
│   │   │   ├── castlePortraits.ts Retratos de los Guardianes, Trufa, Nora y los Tachones para los diálogos
│   │   │   ├── scholars.ts     Las sabias y sabios de los castillos: retrato de 16 px, su objeto de verdad y el cromo del álbum (en silueta si aún no se conoce)
│   │   │   ├── reward.ts       Herramientas de la historia en grande para «¡Has conseguido…!» (tablón, Trufa, bloque, cuerda, botas, cesta)
│   │   │   ├── attic.ts        Desván de Tecla: la buhardilla, los tres trastos con y sin sábana y los fantasmas (sombrero, bufanda)
│   │   │   ├── gadgets.ts      Dibujos de los artilugios como filas de texto (12 × 12 los grandes, 9 × 9 los pequeños) y su silueta para lo que aún no se tiene
│   │   │   ├── creatures.ts    CreatureLook (piezas como datos) y drawCreature: 8 fotogramas de 32 px
│   │   │   ├── gems.ts         drawGem: gema de 16 px por operación, encendida o apagada
│   │   │   ├── objects.ts      drawGate (puerta de piedra de una zona) y drawChest (cofre cerrado y abierto)
│   │   │   ├── arena.ts        El suelo del Corro: losa de 16 px por pintar o pintada (tablón o rayas, se distinguen sin color) y el redondel del mapa
│   │   │   ├── gear.ts         La bici de lado (24×11, ruedas que giran, mejoras como detalles) y el personaje montado en ella
│   │   │   ├── furniture.ts    Muebles de la casa (drawFurniture) y la habitación vacía (drawRoom)
│   │   │   ├── character.ts    El personaje del niño por capas (espalda, piel, pelo, ropa, accesorio, sombrero)
│   │   │   ├── portraits.ts    Retratos de 16 px de los personajes de la historia (diálogos) y las tres caras de Uni (`drawUniMood`)
│   │   │   ├── icons.ts        Los 39 iconos de 12 px que sustituyen a los emojis (`drawIcon(id, { off, tint, dir })`), siluetas en texto con contorno y luz automáticos
│   │   │   ├── animals.ts      Los 6 animales secretos del login de clase, 16 px (`drawSecretAnimal`)
│   │   │   ├── npcs.ts         Personajes y objetos de la historia en el mapa: Tecla, Bruno, Lina, Pedrolo, Uni, el Gran Borrón, cristales, tablones y puente
│   │   │   ├── banner.ts       Los 42 banderines de la clase en directo (`drawBanner`) y los 6 faroles de aventurero (`drawLantern`), 16 px
│   │   │   └── title.ts        Portada: atardecer de Pradera Uno para cualquier tamaño (cielo con tramado, sol, montañas, lago, colinas), nubes, isla flotante y cifras de adorno
│   │   └── test/             Tests con vitest
│   ├── online/               @kalku/online: «Mi clase en directo», TypeScript puro (vale en el juego y en el servidor)
│   │   ├── src/
│   │   │   ├── protocol.ts     Todos los mensajes: lo único que un niño puede ver de otro. Seis frases, tres caritas, sin texto libre
│   │   │   ├── room.ts         La sala: quién ve a quién, latidos, límites para que nadie moleste y las órdenes de la maestra
│   │   │   ├── duel.ts         Un duelo del Corro entre dos aparatos: qué le toca a cada uno y qué puede saber del otro
│   │   │   ├── track.ts        Mover a un compañero suave entre latidos
│   │   │   ├── bots.ts         Compañeros simulados (normal, solo, pesado) para probar y medir sin niños
│   │   │   ├── banner.ts       Un banderín distinto para cada niño de la clase
│   │   │   └── badge.ts        Insignia de aventurero (nunca del nivel de mates)
│   │   └── test/             Tests con vitest
│   └── content/              @kalku/content: contenido del juego como datos, TypeScript puro
│       ├── src/
│       │   ├── index.ts        Exporta todo el paquete
│       │   ├── gems.ts         gemStatus: una gema por habilidad de SKILLS, ganada o no
│       │   ├── zones.ts        Zonas cerradas como datos (requisito de gemas y/o nivel, tesoro es/ca), isZoneOpen (nunca por monedas), missingForZone y lectura del guardado
│       │   ├── rooms.ts        Salas de una idea como datos (región, nombre e idea es/ca, familia de cada uno de los 3 puzles) y trocitos de corazón (4 = un corazón más, como mucho 2)
│       │   ├── sparks.ts       Chispitas perdidas: dónde están (una por cada 200 casillas que se pisan, de 12 a 20, más una en cada media pantalla vacía; con semilla), sus 5 acertijos por curso y el cambio de la abuela Tecla (1, 2, 3, 5 y 8)
│       │   ├── pizarra.ts      Modo pizarra: las tres cuentas de cada turno (repaso, la de hoy, reto), la vida del jefe según equipos y minutos, golpes y partida guardada
│       │   ├── classSession.ts Rato de clase con aparatos: vida del jefe por niños y minutos, qué habilidad juega cada niño (la del docente o la suya) y lectura de lo que da el servidor
│       │   ├── weeklyChallenge.ts Reto de clase de la semana: objetivo por alumnos, lo que queda, el jefe de cada semana y lectura de lo que da el servidor
│       │   ├── mapSpots.ts     Casillas a las que se llega desde la entrada, distancia a los lugares y medias pantallas (regla de «algo cada media pantalla»)
│       │   ├── districts.ts    Nombres es/ca de los barrios y de las regiones a las que llevan los caminos del borde; dónde va el nombre de cada barrio en la pantalla de mapa
│       │   ├── creatures.ts    Familias (sumus, restus, problemus) y criaturas de Pradera Uno con sus piezas (`look`); creaturesForSkill; validateCreatures
│       │   ├── collection.ts   Rescate y colección: canRescue (25 % de vida, nunca jefes), addToCollection sin mutar, parseCollection, collectionStatus
│       │   ├── classCodes.ts   Códigos de alumno «LUNA-47» (lista de palabras propia), 6 animales secretos y generateStudentCode sin repetir
│       │   ├── nicknameWords.ts Filtro de apodos: animales y adjetivos que se usan para insultar en el patio (es y ca, con plurales)
│       │   ├── uniCare.ts      Las tres cosas de Uni (#263): detector de frustración, campana de parar, caritas y la regla de textos «nadie te echa de menos con pena»
│       │   ├── coldOpen.ts     El primer minuto (entrada del 13 dic): las tres casas y sus pruebas de lógica, el elogio de Tecla y el recuerdo de las partidas viejas
│       │   ├── sameForAll.ts   Lo que abre el docente se ve igual para todos (#261): frases que no pueden señalar al que va por detrás
│       │   ├── classProgress.ts Dominio de la clase para el docente: tramos de color con icono y número, marca «varios días bajo el 70 %», fichas por alumno (alfabético, sin rankings)
│       │   ├── weeklySummary.ts Resumen semanal: buildWeeklySummary, selectRecipients, correo es/ca de texto plano y cuerpo para Brevo (sin seguimiento)
│       │   ├── summaryToken.ts Token firmado (HMAC) del enlace de baja del resumen
│       │   ├── legal.ts        Textos legales como datos: política es/ca, versión para niños, datos del servidor, subencargados, edad de consentimiento (CONSENT_AGE) y LEGAL_DRAFT
│       │   ├── weakness.ts     Debilidad por operación inversa (damageMultiplier ×1,5; los problemus no tienen) y contador de encuentros para el cartel
│       │   ├── duel.ts         Duelo de tres gestos: Escudo (elegir entre 3), dos cartas del motor (10/8/14), Chispómetro y Cadena (6, 8, 16), lo que anuncia la criatura (también su manía, que es su golpe del turno), los botones que caben (3 o 5), dos intentos gratis y los comodines de Uni por combate
│       │   ├── corro.ts        El Corro (arena, sin red): gestos, rondas, losas, Lupa, costumbres de Nora y topes del día (funciones puras con semilla)
│       │   ├── corroSpot.ts    Dónde está el Corro en cada mapa (redondel cerca del pueblo) y las casillas fijas que lo demás no puede tapar
│       │   ├── manias.ts       Manías de cada familia (#216): la recta de Sumus, la nube de Restus, la serie de Multiplus, los trozos de Repartus, la historia de Problemus y el orden de los Tachones, con números del nivel del niño y semilla
│       │   ├── rescueSpark.ts  Rescate exacto (#215): la chispa justa, las piedras (4 o 5), las formas buenas y la pista de cuánto falta o sobra
│       │   ├── guardianDuel.ts El Guardián ataca con su prueba (#217): pregunta, turno libre cada dos, remate y fin de fase; la campana de la parada perfecta
│       │   ├── hitFeel.ts      Sentir el golpe (#213): estados de la criatura, cómo encaja el golpe cada familia, la nota de la racha y el resumen del combate
│       │   ├── duelUpgrades.ts Mejoras de botón de cada castillo ganado (carta estrella, Escudo rojo y dorado, reserva del ábaco, Cadena en tabla) y duelKit (con el reto de Saber)
│       │   ├── gadgets.ts      Artilugios del guion de 3.º como datos: 10 grandes (engarce Mano, Escudo o Cadena), 34 pequeños (bolsillos de color), 9 combos, de dónde sale cada uno (castillo, revancha, secreto, álbum, medallas, fichas; nada se compra), mochila (huecos 1+1 o 2+2, uno por botón y por color), nivel reluciente y cuaderno de trucos
│       │   ├── duelGear.ts     Lo que hacen los artilugios en el duelo (funciones puras, las usan la escena y el jugador simulado): carta de tiza, lupa y tambor, Trazo, goma, Paraguas, pequeños, Borrón y Cuenta Nueva, Pizarra Llena, Aguacero y los topes (1 ♥ por combate, 2 turnos sin actuar, Trazo +10)
│       │   ├── hearts.ts       Corazones que se guardan entre combates, el escudo de un turno, curar 1 como mucho por combate y el corazón al subir de nivel (fuera del combate, al momento; en el jefe, el Guardián o una prueba, al acabar)
│       │   ├── knowledge.ts    💎 Saber: habilidades dominadas con la mejor marca (nunca baja) y el golpe del reto (14, 16, 18, 20)
│       │   ├── stats.ts        «Mis poderes»: las cinco filas (corazones, Escudo, Cartas, Cadena y Saber) con su barra y lo siguiente, y los comodines por combate
│       │   ├── outfit.ts       Piezas del personaje por capa (y cómo se consigue cada una) y lectura del guardado
│       │   ├── wardrobe.ts     Armario y tienda: qué piezas se tienen, candados con motivo, comprar con Cifras (solo estética)
│       │   ├── surprise.ts     Cofre sorpresa del día: sitio fijo por fecha y región, siguiente regalo de la lista (sin azar en el premio)
│       │   ├── companion.ts    Compañero: una criatura rescatada que acompaña (solo compañía, sin ventaja)
│       │   ├── gear.ts         Equipo para moverse por el mapa: bambas y bici por niveles (comprar con Cifras, velocidad con tope, correr ×1,35); solo el mapa
│       │   ├── home.ts         Casa del niño: muebles como datos, comprar, colocar y leer lo guardado
│       │   ├── sky.ts          Tiempo del día (igual para todos según la fecha) y luz según la hora (solo se ve)
│       │   ├── curriculum.ts   Currículo oficial como datos: criterios y saberes del Decret 175/2022 y del RD 157/2022 (criterios de los tres ciclos, sentido numérico de inicial y medio) y bloques de Kalku (habilidades → saberes → criterios)
│       │   ├── bossExam.ts     El jefe como prueba de bloque: cola fija de 12 preguntas por región, nota (90/75/50), estrellas y mejor marca (también para la prueba de clase que lanza el docente); «a mi ritmo»: cola a su nivel y prueba en dos mitades
│       │   ├── examReport.ts   Informe por criterio del docente y de la familia: junta las pruebas de jefe por bloque del currículo (última prueba de cada región, «aún no practicado» si no hay) y la nota de cada sello de castillo; palabras oficiales de Esfer@ (AE/AN/AS/NA) y la tabla «Para Esfer@» del docente
│       │   ├── paperExam.ts    Guardián en papel (#266): código de hoja (semilla), hojas A y B, las 12 preguntas igual que en el juego (`examExercise`), «a su nivel» y la tabla de conversión a AE/AN/AS/NA
│       │   ├── effortLine.ts   Frase para casa (#267): una frase de esfuerzo del último día jugado («Hoy has insistido con las restas») y la regla `COMPARES`
│       │   ├── homeLetters.ts  Carta a casa por castillo (#268): lo aprendido, un juego sin pantalla y una pregunta, es/ca
│       │   ├── classRoute.ts   Camino de clase (#269): por castillo, sesiones de unos 20 minutos con su escena para la pizarra, minutos por tipo de paso (60–90 por castillo) y extras
│       │   ├── castles.ts      Castillos (hito 11): salas con llave, Guardián, prueba con nota, revancha (con un comodín más y un golpe fuerte más flojo por derrota), golpe fuerte según los corazones de más esperados (`guardianSmash`), corazones tras el portero (`throneHearts`), sello con poder y campana; lo guardado y los castillos que la historia ya dejó atrás
│       │   ├── castlePlans.ts  Planos de los castillos por dentro como texto (una letra por casilla), con su lectura, su verbo de abrir, su cosa contable, cuántas hay por sección y lo que cuentan las cerraduras (ver docs/CASTILLOS.md)
│       │   ├── castleInside.ts El castillo por dentro a partir de su plano: secciones (lo que abre cada llave), caminos, quién está dónde, lo siguiente que toca, dónde se aparece al volver, el público del trono y validateCastleInside (las reglas del debate)
│       │   ├── castleMotifHint.ts Qué dibuja la pista en un castillo con su cosa contable (ramos, escalones, cajas de diez, bancales, canales; los panes del Molino no, porque las fracciones ya llevan dibujo) y desde qué pista sale según la edad
│       │   ├── scholars.ts     Sabias y sabios de los castillos como datos: quién vive en cada sitio, lo que cuenta (es/ca, Brote y Aventura), el truco del Guardián, fuentes y pistas de combos; meetScholar y validateScholars
│       │   ├── secrets.ts      Secretos de las regiones que se abren con una herramienta (botas, cesta o poder de un sello) y su tesoro
│       │   ├── attic/          Desván de Tecla: el juego de cada día, intentos y marca (`attic.ts`), El Número Fantasma (`ghost.ts`), El Camino Justo (`path.ts`) y A Ojo (`eye.ts`)
│       │   ├── shortcuts.ts    Atajos con sello (#237): la herramienta que abre cada uno (una de la región y otra de más adelante) y validateShortcuts
│       │   ├── hiddenSecrets.ts Secretos escondidos (#238): nombres es/ca, las Cifras del cofre, la cuadrícula de la pantalla de mapa y la pista de la veleta
│       │   ├── syllabus.ts     Temario de un centro: parseSyllabus (errores claros en castellano), preguntas propias como ejercicio
│       │   ├── quests.ts       Encargos de los personajes tras el final: plantillas, nextQuest con semilla, advanceQuest (también de llevar, contar y buscar)
│       │   ├── questSpots.ts   Dónde salen las cosas de contar y lo perdido de buscar (por semilla) y el texto de la pista de pasos
│       │   ├── study.ts        Ficha de estudio de cada criatura (tareas, dato curioso) y rango de exploración
│       │   ├── medals.ts       Medallas partidas: 3 por región, encajar mitades (suman 10, 100 o falta un factor) y su premio
│       │   ├── favors.ts       Cadena de favores entre vecinos de las tres regiones: eslabones, números por tramo y el adorno del final
│       │   ├── missions.ts     Misiones del día y de la semana: iguales para todos según la fecha (Europe/Madrid)
│       │   ├── events.ts       Eventos de temporada como datos: fechas, criatura invitada y misión propia
│       │   ├── shiny.ts        Criaturas brillantes: misma criatura con otra escala de color
│       │   └── story/          La historia (docs/HISTORIA.md) como datos, por regiones (docs/JUEGO-SIN-FIN.md)
│       │       ├── story.ts    Motor: advanceStory (nunca retrocede), objetivo de la tarjeta, zonas que abre, viajar entre regiones (travel, storyIn), herramientas (TOOLS: tablón, Trufa, bloque, cuerda, botas, cesta), guardar con el id del paso (serializeStory), validateStory
│       │       ├── stepIds.ts  Pasos por nombre (#196): cómo se traducen los guardados de antes del hito 11 (LEGACY_STEPS) y los renombrados después
│       │       ├── regions.ts  RegionStory: capítulos, pasos, personajes, luces, jefe, guardián y caminos de cada región; REGION_STORIES
│       │       ├── praderaUno.ts Capítulos y pasos de Pradera Uno
│       │       ├── bosqueDecenas.ts Capítulos y pasos del Bosque de las Decenas
│       │       ├── montesTablas.ts Capítulos y pasos de los Montes de las Tablas
│       │       ├── lagoReparto.ts Capítulos y pasos del Lago del Reparto (dividir)
│       │       ├── valleMercado.ts Capítulos y pasos del Valle del Mercado (medida y cambio)
│       │       ├── costaEspejos.ts Capítulos y pasos de la Costa de los Espejos (geometría)
│       │       ├── cumbresViento.ts Capítulos y pasos de las Cumbres del Viento (datos)
│       │       ├── scenesOlder.ts Diálogos de «Aventura» (8–12 años); sceneLines elige según el tramo
│       │       └── scenes.ts   Personajes y diálogos es/ca de cada escena, con {apodo}
│       ├── temarios/         Un JSON por centro (docs/TEMARIO.md); entran solos en el juego
│       └── test/             Tests con vitest (storyWalk.ts: el jugador que sigue la flecha, para walking y el informe del mapa)
│
└── apps/
    ├── class-room/           La sala de «Mi clase en directo» en un servidor (Durable Object de Cloudflare). Para pruebas entre adultos, con clave (docs/SALA-EN-CLOUDFLARE.md)
    │   ├── src/index.ts        Conexiones y latido; las reglas son las de @kalku/online
    │   └── scripts/medir.mjs   30 aparatos simulados de verdad: mensajes, KB, retraso y coste (`npm run dev` y luego `npm run medir`)
    └── game/                 @kalku/game: el juego, web instalable (PWA)
        ├── index.html          Contenedores #game (canvas) y #ui (HTML)
        ├── privacidad.html     Página /privacidad (entrada aparte de Vite, sin Phaser)
        ├── baja.html           Página /baja: darse de baja del resumen semanal desde el enlace del correo (entrada aparte, sin Phaser)
        ├── docentes.html       Página /docentes: alta de centro, unirse con código, clases y tarjetas (entrada aparte, sin Phaser)
        ├── papel.html          Página /papel: Guardián en papel, carta a casa y camino de clase para imprimir (entrada aparte, sin Phaser, sin cuenta)
        ├── vite.config.ts      Vite + PWA (manifest y service worker)
        ├── scripts/            Scripts con Playwright: accesibilidad (a11y), las doce versiones del Desván jugadas solas (`desvan`), jugadores simulados, partidas enteras del Corro (`corro`) y entre tres aparatos con la sala (`corro-en-red`), capturas del mapa (`capturas-mapa`) y rendimiento al andar con el procesador 4× más lento (`rendimiento-mapa`) y la entrada al juego paso a paso (`entrada`)
        ├── public/             Ficheros estáticos (icono, _headers de caché para Cloudflare Pages)
        └── src/
            ├── main.ts         Arranca Phaser y registra el service worker
            ├── i18n.ts         Textos de interfaz es/ca (un icono dentro de una frase se escribe `{icon:x}`)
            ├── iconText.ts     Marcas `{icon:x}` de los textos: partirlas y leerlas como palabra (`plainText`) para la voz
            ├── speech.ts       Envoltorio de speechSynthesis: hay voz, leer, parar (el texto sale de @kalku/exercises)
            ├── supabase.ts     Cliente de Supabase con clave pública; null si faltan las variables (copia apps/game/.env.example a .env). Segundo cliente, con otra sesión, para el adulto
            ├── family.ts       Cuenta de familia: enlace por correo, unir niños (código de 10 min), entrar como un niño; FamilyBackend falso en los tests
            ├── progress.ts     Progreso y ajustes: copia local (localStorage) y conversión a filas del servidor (toServerRows / fromServerRows)
            ├── placementRest.ts La escalera de nivel que sigue tras Tecla en la primera carta de los primeros combates (placementRestData.ts: lo que se guarda)
            ├── adultGate.ts    Cuenta con semilla (tipo 47 × 6) que da paso a «Para adultos»
            ├── sync.ts         Cuenta anónima y sincronización con Supabase: bajar al arrancar, migrar lo local una vez, subir tras cada guardado; sin red sigue en local
            ├── offlineQueue.ts Cola de respuestas pendientes (IndexedDB, con localStorage de reserva) para jugar sin conexión
            ├── teacher.ts      Cuentas de centro y docente: enlace por correo, alta de centro con contrato, código; TeacherBackend falso en los tests
            ├── classes.ts      Clases y tarjetas: alta de alumnos con código (hash sha-256), regenerar, ClassBackend falso en los tests
            ├── classProgress.ts ClassProgressBackend: lee `class_mastery` y `class_student_days` (solo totales); backend falso en los tests
            ├── classLogin.ts   Entrar en la clase: ClassLoginBackend (función class-session), enterClass y leaveSharedDevice (salir borra lo del alumno); backend falso en los tests
            ├── aula.ts         Partida de clase sin cuenta (?aula=3): sin servidor y en su propio cajón del aparato. Arranca en aulaStart.ts, antes que nada
            ├── classDevice.ts  Aparato compartido: ?clase del QR, marcas en localStorage/sessionStorage y borrado de lo que dejó una pestaña cerrada
            ├── docentes.ts     Arranca la página /docentes (TeacherPanel)
            ├── papel.ts / papel.css Página /papel: elegir castillo, código de hoja, copias…; lo elegido va en el enlace
            ├── paper.ts        El enlace de /papel (qué papel, castillo, código, copias), el de «Proyectar en la pizarra» y cómo se presenta una escena
            ├── baja.ts / unsubscribe.ts Página de baja del resumen: lee el token del fragmento y llama a la función `unsubscribe`
            ├── privacidad.ts   Pinta la política de privacidad (idioma, versión, tablas) desde @kalku/content
            ├── privacyLocale.ts Elige el idioma de /privacidad: ?lang=, ajuste guardado o navegador
            ├── nickname.ts     Apodos propuestos (es/ca) y validación (1–30 caracteres; avisa si parece nombre y apellido)
            ├── worldState.ts   Estado del mapa que sobrevive al combate (posición y criaturas) y resultado de la historia al volver
            ├── corroStore.ts   Lo del Corro que se guarda solo en este aparato (`kalku:corro`): cuentas para la Lupa y duelos de hoy
            ├── pairTable.ts    Lo común a dos en un aparato (jefe y Corro): curso, apodo y atuendo de cada uno, y apuntar cada respuesta a quien toca
            ├── regionMaps.ts   Mapa de cada región generado una vez por sesión (#227), con los fotogramas del suelo; una versión por cada juego de atajos abiertos y disguised (los escondidos se ven como lo que tapan)
            ├── storyFlow.ts    Avanzar la historia y guardarla, reproducir diálogos, ir a la escena que toca
            ├── scholarVisit.ts La sabia o el sabio del castillo habla (globos con voz y «Saltar») y, la primera vez, da su cromo
            ├── syllabus.ts     Temarios de packages/content/temarios, ?temario=<id> y el acertijo que toca
            ├── missions.ts     Misiones de hoy en la partida: avanzar con cada evento y dar las Cifras
            ├── items.ts        Objetos en la partida: Cifras con límite diario, texto del candado, personaje como canvas
            ├── mapNews.ts      Aviso «¡El mapa ha crecido!» (#252): versión del mapa guardada en la partida (`mapVersion`) y si toca avisar
            ├── gadgetNews.ts   Lo nuevo de la mochila: «¡Has conseguido…!» con cada artilugio (y la Bici de Bruno), entra solo si cabe, y el cartel de reluciente. En Brote, lo nuevo y las mejoras de los castillos se enseñan en casa (#260)
            ├── session.ts      Lo de esta sesión que nunca se guarda (#263): minutos de juego con la pestaña a la vista, lo hecho hoy, campana y caritas
            ├── ownPace.ts      «A mi ritmo» (#262): encendido por la familia o el docente (sí/no), voz siempre y lo que dice el servidor
            ├── atticStore.ts   Desván de Tecla: intentos, marcas y escalón, guardados solo en este aparato
            ├── diplomas.ts     Textos de los diplomas de la clase (a quién salvó, qué practicó, clase y fecha); el nombre del niño, en blanco
            ├── pizarra.ts      Lo que el modo pizarra guarda en el aparato del aula (jefe a medias, lo último elegido, sin o con aparatos, la escena de clase), ?pizarra, ?directo=<clase> y ?escena=<castillo:sesión>
            ├── classSession.ts Rato de clase (#127): llamadas del docente (empezar, terminar, total) y, en el aparato del niño, la sesión en marcha en sessionStorage y si hay prueba de clase por hacer
            ├── classSessionWatch.ts En el aparato de clase: pregunta cada 30 s si hay un rato en marcha y avisa al empezar y al acabar
            ├── weeklyChallenge.ts Reto de la semana (#128): encenderlo y ver el total (docente) y el total de su clase (niño)
            ├── events.ts       El evento de temporada de hoy (el panel DEV puede forzar uno en local y vistas previas)
            ├── online/         «Mi clase en directo» en el juego (prototipo, solo __DEV_TOOLS__): liveClass (estado), link (clase simulada o servidor), look, worldMates (dibujo), livePanels, CorroLiveScene (el Corro con otro aparato), start (`?clase-viva=demo`)
            ├── dev/            Panel de desarrollo (botón DEV): solo en local y en vistas previas, nunca en la web publicada (__DEV_TOOLS__)
            │   ├── devActions.ts Atajos sobre el progreso: pasar paso, terminar o saltar región, encargo, misiones, dominarlo todo
            │   ├── devTools.ts   El panel y «ganar de un toque» en combates y acertijos
            │   └── speed.ts      Velocidad de prueba x2/x4/x8 (`?velocidad=4` o el panel): el reloj de la página corre más deprisa
            ├── audio/
            │   └── sound.ts    Sonido por código (Web Audio): efectos y melodías como notas, ajustes de sonido y música
            ├── art/
            │   └── textures.ts Pasa los dibujos de @kalku/art a texturas de Phaser: tileset del suelo y del agua, criaturas, edificios, personaje, retratos y personajes del mapa
            ├── scenes/         Escenas de Phaser
            │   ├── BootScene.ts    Genera las texturas y va a la pantalla de inicio (o a la clase con ?clase, al modo pizarra con ?pizarra, o combate con ?combate)
            │   ├── TitleScene.ts   Pantalla de inicio: fondo animado, «Empezar/Seguir jugando», «Entro con mi clase», idioma y «Familias y docentes»
            │   ├── GradeScene.ts   «¿En qué curso estás?» (paso 1 de 3 del niño nuevo): elige el tono de la historia
            │   ├── PrologueScene.ts Prólogo y primer minuto: tres viñetas y dos cuentas; el Borrón se lleva las campanas (duelo en Aventura, contar estrellas en Brote)
            │   ├── entryArt.ts     Dibujos de la entrada por código: la campana, la tapa de olla de Tecla (en gajos para el entrenamiento), la torre del reloj y los cubos de los vecinos
            │   ├── hurry.ts        Un toque acelera las escenas entre pruebas de la entrada, sin saltárselas
            │   ├── worldCare.ts Uni en un buen sitio del mapa (#263): la campana de parar y, tras un combate, las caritas
            │   ├── CreateScene.ts  Crea tu personaje (también desde la Colección: «Cambiar mi personaje»)
            │   ├── SurpriseScene.ts Cofre sorpresa: una cuenta y se abre con su regalo
            │   ├── PuzzleScene.ts  Puzles de números: el dibujo en el canvas, los números en HTML; resuelto suma dominio como acierto con ayuda (también las salas de un castillo)
            │   ├── PickScene.ts    Puzle de elegir piezas (#197): huecos del puente, zarzas de Trufa, sacos, bloques y cuerda; varias respuestas buenas
            │   ├── CastleScene.ts  Un castillo por dentro que se anda (manta del Borrón, cada llave abre su sección en un solo momento, cosas contables que despiertan, «Ir», vuelta al principio de la sección, público del trono): su sabia o sabio (presentación y tarjeta), plano con salas y candados, llaves, salón del trono (con el truco de la sabia o el sabio, con lo que quita el golpe fuerte y el consejo de Uni tras perder), Guardián, revancha y nota de Nora; el portero cura en `RestScene` antes de cada duelo
            │   ├── CorroScene.ts   El Corro: sala, reglas, duelo contra Nora o de dos en un aparato, Lupa y entrenamiento
            │   ├── corroPanel.ts   El panel del Corro y la cuenta de cada ronda (pistas, Uni, ver cómo se hace); lo usan el duelo en un aparato y el de dos por la red
            │   ├── corroStage.ts   El dibujo del Corro: losas que se pintan, los dos jugadores, el público y el marcador
            │   ├── corroClash.ts   El choque de los dos gestos: cartas que vuelan, escudo que para, cadena que rompe
            │   ├── corroLayout.ts  Dónde va cada cosa del Corro según la pantalla (función pura) y los tiempos del choque
            │   ├── FinaleScene.ts  El final de 3.º tras la Torre del Reloj: el niño pone tres ceros, el Cero toca la décima campana y Tecla le nombra Trotamundos
            │   ├── HomeScene.ts    Casa del niño: decorar la habitación con muebles
            │   ├── AtticScene.ts   Desván de Tecla: la sala, los intentos y el final de cada minijuego; el dibujo en `atticStage.ts` y cada juego en `ui/attic/`
            │   ├── worldSky.ts     Cielo del mapa: velo de luz, nubes, lluvia, nieve, hojas, pétalos y luciérnagas
            │   ├── worldViewport.ts Tamaño del mapa según la pantalla (#253): el lado corto enseña 270 píxeles y el largo lo que quepa; las demás escenas vuelven a 480 × 270
            │   ├── battleLayout.ts  El combate y el prólogo llenan su hueco sin bandas (#265): tamaño del juego, dónde va cada luchador y lo que se ve del escenario del prólogo
            │   ├── worldGear.ts    Andar, correr (Mayúsculas o botón «Correr») y bici (B o botón «Bici»): duración de cada paso y dibujo a pie o en bici
            │   ├── RiddleScene.ts  Acertijos y cuadros de los castillos: problemas sin vida ni tiempo; salen del temario del centro si lo hay
            │   ├── ClassLoginScene.ts Entrada a la clase del QR: apodo, animal o código de la tarjeta
            │   ├── NicknameScene.ts Pantalla de apodo (paso 2 de 3; lista o escrito), solo si no hay cuenta
            │   ├── PlacementScene.ts Entrenamiento con Tecla: 3 golpes a su tapa en la plaza gris (las 3 primeras de la escalera de nivel)
            │   ├── WorldScene.ts   Mapa de Pradera Uno: tilemap con agua animada, edificios, personaje, criaturas visibles, teclado y toque, cámara; color según capítulos
            │   ├── worldStory.ts   La historia en el mapa: personajes, Uni, marca «!», flecha, tarjeta de misión, cristales y jefe
            │   ├── worldPosts.ts   Postas de Uni (#235), piedras del vado y pie de las escaleras: encender al pisar y el aviso de la colina
            │   ├── worldShortcuts.ts Atajos con sello en el mapa (#237): cerrados y abiertos, y qué punta se toca para abrirlos
            │   ├── worldHidden.ts  Secretos escondidos en el mapa (#238): el cofre del escondite y el paso por las bocas del túnel
            │   ├── worldRooms.ts   Salas de una idea en el mapa: portal de piedra gris, amarillo (vista) o azul (hecha); se descubren al acercarse
            │   ├── worldSparks.ts  Chispitas perdidas en el mapa: estrellitas que parpadean hasta que se recogen
            │   ├── worldMedals.ts  Medallas partidas en el mapa: mitades que brillan, media medalla sobre el vecino y el premio al encajar
            │   ├── worldQuests.ts  Lo que se cuenta en los encargos de contar: se marca al pisarlo
            │   ├── worldFavors.ts  Cadena de favores en el mapa: regalito sobre el vecino de ahora y cuándo se le ayuda
            │   ├── worldExits.ts   Caminos del borde (#229): cartel al final; lleva a la región de al lado o dice que aún está cerrada
            │   ├── BattleScene.ts  Combate por turnos: duelo de tres gestos, manías, rescate exacto con piedras, el Guardián que pregunta, el número que vuela y se convierte en el golpe, y la criatura que recupera el color
            │   ├── PizarraScene.ts Modo pizarra: toda la clase contra un jefe en la pantalla del aula; marca golpes (o los cuenta el servidor con aparatos), se encoge y se salva o se guarda para mañana
            │   ├── battleFx.ts     Escenario del combate, proyectiles con estela y ráfagas de partículas, dibujados por código
            │   └── CollectionScene.ts Colección: criaturas rescatadas y las que faltan en silueta (HTML), libro de sellos, sabias y sabios, gemas, tesoros y medallas; se abre desde el mapa; desde ella se abre «Mis poderes»
            └── ui/             Interfaz HTML encima del canvas (incluye el aviso «sin conexión»); `ui/icons.ts` pinta los iconos en pixel art como `<img>` (icon, withIcon, richText, iconButton, keypadKeys, heartRow)
                ├── ExercisePanel.ts  Ejercicio, altavoz, teclado numérico, pistas
                ├── fractionFigure.ts El dibujo de una fracción en HTML (barra, panecillos en grupos o dos barras) y el número de arriba sobre el de abajo
                ├── geoFigure.ts    El dibujo de geometría en SVG (figura, cuadrícula con eje, recorrido del faro a la barca)
                ├── dataFigure.ts   El dibujo de datos en SVG (palitos, tabla, pictograma, gráfico de barras, dados y el tarro del azar)
                ├── timeFigure.ts   La hora en SVG: reloj de agujas (números encima de las agujas), reloj digital, dos relojes con flecha y tiras de semana y meses
                ├── lidIcon.ts      La tapa de Tecla en el botón Escudo (azul lisa, roja con franja, dorada con remaches; vacía en la entrada)
                ├── corroViews.ts   Las pantallas del Corro en HTML (sala, reglas, elegir gesto, pasar el aparato, enseñar y final); estilos en corro.css
                ├── PuzzlePanel.ts    Panel de los puzles: la cuenta, las piezas, quitar, empezar de nuevo, pista
                ├── SparkPanel.ts     Acertijo de una chispita (contar, piedra distinta, serie, ordenar, platos), con pistas y sin tiempo
                ├── TeclaPanel.ts     El cambio de la abuela Tecla: chispitas por ropa, sin Cifras ni dinero
                ├── MedalPanel.ts     Probar las mitades de la mochila con la del vecino: cuánto dan y una pista si no encaja
                ├── CountPanel.ts     Encargo de contar: la pregunta, el teclado y el mapa a la vista para ir contando
                ├── FavorPanel.ts     Un eslabón de la cadena de favores: lo que dice el vecino, su problema y el teclado
                ├── PizarraPanel.ts   Modo pizarra en HTML: preparar (sin o con aparatos, clase, habilidad, minutos, equipos o niños, jefe), las tres cuentas en grande, soluciones, total en directo, final y diplomas
                ├── diplomaPrint.ts   Diplomas en A4 (dos por hoja) para imprimir con el navegador
                ├── paperSheets.ts    Hojas de /papel: la del niño y la plantilla del Guardián en papel, la carta a casa (dos medias hojas) y la guía del camino de clase
                ├── ClassScenePanel.ts Escena de clase en el modo pizarra (#269): elegir castillo y sesión, globos grandes que pasa el docente y una sola voz
                ├── spriteCanvas.ts   Un personaje del mapa dibujado en un canvas HTML (jefes de la pizarra, diplomas y reto de la semana) y gridCanvas para cualquier dibujo
                ├── motifHint.ts      El dibujo de la pista en un castillo (castleHintPicture), en HTML con letra clara
                ├── scholarCanvas.ts  Retrato y cromo de una sabia o sabio en un canvas HTML (castillo y álbum)
                ├── scholars.css      Estilos de la tarjeta del plano, el truco del trono y los cromos del álbum
                ├── MapPanel.ts       Pantalla de mapa: la región en pequeño (hierba del color de cada barrio), dónde estás, salas por colores, chispitas encontradas, nombres de los barrios, postas de Uni y botones para viajar a las encendidas
                ├── canvasTags.ts     Números en HTML colocados sobre puntos del dibujo (se recolocan solos)
                ├── Hud.ts            Cifras, gemas y dominio
                ├── fx.ts             Efectos en HTML sobre el canvas: números que saltan, carteles y confeti
                ├── DialogBox.ts      Diálogos con retrato, texto que se escribe solo, voz y «Saltar» (playDialog para la historia, playLines para cualquiera que hable)
                ├── SettingsPanel.ts  Ajustes: idioma, tiempo, texto, voz, historia, «Familias y docentes» y volver al inicio
                ├── MissionsPanel.ts  Misiones del día y de la semana, con lo que lleva cada una, y el reto de la clase si el docente lo ha encendido
                ├── PowersPanel.ts    «Mis poderes»: personaje y nivel, cinco barras, comodines y «Esto no se compra» (estilos en powers.css); de 5 a 8 años sin números y con voz
                ├── BackpackPanel.ts  🎒 Mochila: lo que lleva, lo que tiene y lo que no (en silueta, con dónde se gana), llevar o cambiar de un toque, y el cuaderno de trucos (estilos en backpack.css); desde el álbum y el trono
                ├── WardrobePanel.ts  Armario y tienda del pueblo: tarjetas con el personaje puesto, candados y comprar
                ├── itemToast.ts  Aviso de objeto nuevo (nivel, gema, tesoro)
                ├── items.css     Estilos del armario, la tienda y el aviso
                ├── dom.ts            Ayudas de HTML (texto, botón, estado, tarjetas de elección, pasos numerados, casillas) y la cuenta de la zona de adultos
                ├── TitleBackdrop.ts  Fondo animado de la portada en un canvas que cubre la pantalla: nubes, estrellas, criaturas y números que suben
                ├── mailStep.ts       Entrar con el correo en dos pantallas (para qué sirve → «Mira tu correo»), para familias y docentes
                ├── FamilyPanel.ts    Cuenta de familia por pasos: entrar con correo, tus hijos, añadir (¿dónde juega? → código → permiso), jugar como, opciones, resumen semanal
                ├── AdultsPanel.ts    Zona de adultos: cuenta de entrada y tarjetas Familia, Docentes, Datos de este aparato (descargar en JSON y borrar) y Privacidad
                ├── UniCare.ts        Tarjetas de Uni (#263): campana de parar, adiós, caritas, respirar con el globo y la suma fácil (con uniCare.css)
                └── styles.css
```

## Cómo fluye un turno de combate

1. `BattleScene` pide a `pickSkill` qué habilidad toca (o el reto, si es ataque fuerte).
2. `generateExercise` crea el ejercicio con el `Rng` de la escena.
3. `ExercisePanel` lo muestra y recoge la respuesta.
4. `checkAnswer` corrige. Si falla, `getHint` da la siguiente pista; al tercer fallo se enseña la respuesta.
5. Al acabar el ejercicio, `applyAnswer` actualiza el dominio y `scoreAnswer` calcula las Cifras, que se convierten en daño.
6. `saveProgress` guarda.

## Lo que vendrá (y dónde irá)

| Qué | Dónde | Fase |
| --- | --- | --- |
| Tienda de 5 objetos y datos de objetos | `apps/game/src/data/` | 1 |
| Servidor: cuentas, validación, sincronización | `supabase/` (migraciones y funciones) | 2 |
| Panel docente y de familias | `apps/panel/` | 2 |
