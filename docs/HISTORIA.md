# La historia de Kalku · Pradera Uno

Guion de la primera región. Es la biblia de la historia: personajes, tono y capítulos. Los textos que se ven en el juego están en datos (`packages/content/src/story/`), en castellano y catalán; este documento explica qué pasa y por qué.

## La idea en una frase

Un monstruo de goma de borrar, el **Gran Borrón**, se está comiendo los números de Kalku. Sin números, el puente se cae, la cueva se apaga y las criaturas se asustan. El niño es un **aprendiz de Calculista**: con cada ejercicio bien hecho lanza una chispa que devuelve los números al mundo.

## Tono

- Aventura luminosa, con humor y sin miedo de verdad. Para niños de 6 a 12 años.
- Nadie muere ni sufre: a las criaturas no se las «mata», se les **devuelve la chispa** y vuelven a brillar.
- Fallar nunca castiga: si te quedas sin energía, Uni te lleva a casa a descansar y no pierdes nada.
- Frases cortas (una o dos líneas por globo), que se puedan leer en voz alta.
- El malo no es malo del todo: al final se descubre que el Borrón solo tenía hambre y estaba solo.

## Personajes

| Personaje | Quién es | Para qué sirve en el juego |
| --- | --- | --- |
| **Tú** (apodo del niño) | Aprendiz de Calculista. Su aspecto se elige al empezar. | Protagonista. Nunca se usa su nombre real. |
| **Uni** | Una lucecita con forma de 1 que flota a tu lado. Curiosa y un poco despistada. | Guía: explica, anima y da pistas. Habla en casi todas las escenas. |
| **Abuela Tecla** | La última Calculista del pueblo. Lleva un ábaco de collar. | Mentora: te enseña la chispa y te cuenta lo que pasa en el pueblo. |
| **Bruno** | Carpintero del pueblo, grandullón y despistado. | El puente de los cinco huecos. |
| **Lina** | Exploradora valiente con un casco con linterna (apagada). | La cueva, que resulta ser la guarida de los Tachones. Luego espera en la Torre de las Restas. |
| **Pedrolo** | Portero de piedra del Castillo de las Sumas. Habla con acertijos. | Explica cómo funciona un castillo y cuenta el punto débil de la Guardiana. |
| **Guardiana Aina** | Guardiana del Castillo de las Sumas, seria pero justa. | Jefa del castillo: duelo, prueba con nota y revanchas. |
| **Quito** | Guardián de la Torre de las Restas, un caballero que siempre quiere quitar algo. | Jefe de la torre. |
| **Capitán Tachón y los Tachones** | La banda del Borrón: gomitas pequeñas, torpes y traviesas que se comen lo que tiene números. | Los culpables que se ven de cada obstáculo: se comen los tablones, se llevan a Trufa, levantan la muralla de zarzas. |
| **Trufa** | La criatura glotona de la granja de la abuela: come zarzas. | Se la llevan los Tachones; rescatada, se come la muralla y se queda de compañera. |
| **Nora** | Otra aprendiz, un poco más avanzada (solo en Aventura). | Rival amable: va un castillo por delante y deja notas. |
| **El Gran Borrón** | Nube gris de goma de borrar, con ojos enormes. | Jefe final de Pradera Uno: el duelo imposible del primer minuto, ahora con revancha. |
| **Criaturas (kalkus)** | Sumus, Restus y Problemus. | Encuentros, rescates y colección. |

Los nombres nuevos (Aina, Quito, los Tachones, Trufa, Nora) son provisionales hasta que Luis los vea.

## Castillos por fuera, campanas por dentro

Lo decidió Luis el 3 dic 2026 tras el debate de [los tres guiones](https://claude.ai/artifact/C1j1WmMqwPEFhQEPvEZkWy). Hasta ahora las cuatro regiones repetían el mismo molde (recoge 3 → enciende 3 → 3 acertijos → jefe) sin un porqué, y las misiones parecían «por la cara».

- **Un castillo por bloque del currículo.** Pradera Uno tiene dos: el Castillo de las Sumas y la Torre de las Restas. Cada castillo tiene portero, salas con llave, un Guardián y una prueba con nota.
- **A cada castillo se llega ayudando a alguien**, con unas mates que tienen varias respuestas buenas (el puente de Bruno, las zarzas de Trufa).
- **El Borrón se llevó las campanas de la torre del reloj.** Cada castillo guarda una. Al ganarla, suena en la torre al volver al pueblo. La torre no cambia el cielo ni la hora real.
- **Lo que te llevas de cada castillo:** un sello con estrellas (el docente ve su nota junto al bloque del currículo), un poder en el mapa y una campana.

### La regla de las cuatro preguntas

Toda misión tiene que contestar, por escrito, a estas cuatro preguntas antes de programarla:

1. **¿Quién lo necesita?** Alguien con nombre, nunca «el juego».
2. **¿Por qué está así?** Un culpable que se ve (casi siempre los Tachones).
3. **¿Qué cambia en el mapa al acabar?** Algo que se queda: un tablón puesto, una zarza menos, una campana.
4. **¿Qué te llevas que sirve después?** Un camino, una compañera, un poder, un sello.

### Dónde va la dificultad

- **Sí, en pensar:** la cuenta a su nivel (acierta entre el 70 % y el 85 %), el giro de la última vez, elegir entre varias soluciones, mezclar lo nuevo con lo de antes y un Guardián al que se gana por poco.
- **Nunca en leer ni en orientarse:** nada de pistas en clave para seguir la historia, ni encargos largos que recordar, ni perderse. Si un niño se para en «¿adónde voy?», la dificultad está mal puesta; si se para en «¿qué zarzas le doy?», está bien.
- **Brote (5–8 años):** flecha siempre, cada búsqueda cabe en una pantalla y las pistas son números o dibujos. En el plano del castillo brilla la sala que toca.
- **Aventura (8–12 años):** el mismo camino, más una veleta sospechosa que habla en clave y secretos que no hacen falta para terminar (cavar donde dice la veleta). Nora, la rival amable, va un castillo por delante.

### Las misiones del curso de 3.º

La historia entera del curso, misión a misión y en los dos tonos, está en [MISIONES-3.md](MISIONES-3.md) (debate del 10 dic 2026). Lo que ya está en el juego:

- **Cada misión de ayudar dice para quién es.** En los datos, `helps` (quién) y `why` (la escena que lo cuenta); la tarjeta de misión enseña «🙋 Olma · ¿por qué?» y, al tocarlo, se vuelve a oír. `validateStory` falla si una misión de puzle, objetos, luces o saltos no lo dice.
- **Globos cortos** (20 palabras en Brote y 22 en Aventura; en toda Pradera Uno, 12 y 14; en los dos idiomas), escenas de 5 globos como mucho y 4 antes de una misión, una frase a mitad de cada misión. Lo comprueba `test/storyMissions.test.ts`.
- **El reloj parado.** Desde que el Borrón se llevó las campanas, el reloj de la plaza está parado en las doce; cuando suenen todas, volverá a andar. La última campana la tiene quien firma con un cero: **el Cero**, el único número que no está en el reloj (se descubre en la Torre del Reloj, al final del curso).

### Un castillo por dentro

- Se entra por la puerta de la fachada y **se anda por dentro**. Lo que aún no se ha abierto duerme bajo la manta gris del Borrón; **cada llave abre la sección siguiente** (puertas en las Sumas, rastrillos en la torre de las Restas, puentes en las Decenas, escalas en las Tablas, compuertas en el Reparto) y lo de dentro recupera el color y sus números. Cada sección tiene una cosa que contar (ramos, escalones, cajas de diez, bancales, canales) que luego sale dibujada en la pista. «Plano» enseña el patio, las cuatro salas y el salón del trono, con candados en lo cerrado. Cómo se hace y qué reglas tiene: [CASTILLOS.md](CASTILLOS.md).
- **Cada sala da una llave de una forma distinta**, con un dibujo y una frase de alguien (nada de «aprendices» que son solo un ejercicio):
  - **Rescate:** una criatura lleva la llave colgada; se le devuelve la chispa.
  - **Cuadro que pregunta:** un retrato pone un problema con texto (si el centro tiene temario, sale de ahí).
  - **Sala:** una sala de una idea, con sus tres puzles.
  - **Puerta-pregunta o duelo:** elige el niño; las dos son cuentas.
  - **Vigía:** un duelo corto con quien vigila la torre.
- **Cada llave mezcla** la habilidad del castillo con una anterior que el niño ya tiene, sin salirse de su nivel. Solo se mezcla lo que ya sabe.
- **Fallar no quita la llave ni nada:** se puede volver a intentar al momento. Salir a mitad no quita llaves.
- Con todas las llaves se abre el **salón del trono**: duelo con el Guardián (el punto débil lo cuenta el portero) y la **prueba del castillo** (12 preguntas, primer intento sin pista, sin tiempo, cortes 90/75/50 y estrellas). Repetirla nunca baja nada.
- Después, el Guardián acepta **revanchas** con todo lo anterior mezclado: repaso espaciado sin que lo parezca.

## Cómo encaja con el aprendizaje

- **Cada chispa es un ejercicio.** «Chispa» (ataque rápido) usa un ejercicio de tu nivel; «Rayo» (ataque fuerte) usa el ejercicio de reto. El motor adaptativo sigue eligiendo qué toca (60/25/15).
- **Las misiones se cumplen acertando**, nunca pagando: puzles de varias soluciones, llaves del castillo, combates.
- **Cada castillo es la evaluación de un bloque sin que lo parezca**: su prueba da la nota que ve el docente. El Gran Borrón mezcla todo lo de Pradera Uno.
- **Los problemus y los cuadros que preguntan usan problemas con texto**, y ahí entran también las preguntas propias de un centro (ver [TEMARIO.md](TEMARIO.md)).

## Capítulos

Seis capítulos. Cada uno dura de 5 a 15 minutos para un niño de 1.º; juntos dan unas 3 o 4 sesiones de juego.

### Prólogo · La noche del Borrón (primer minuto)

Desde el debate de la entrada (13 dic 2026) y el de las casas (14 dic, `DECISIONS.md`): **se empieza perdiendo, pero pierde el mundo, no el niño.** Dos viñetas con voz en Brote y tres en Aventura y, enseguida, el Gran Borrón va a por el color de tres casas del pueblo: la panadería de Mía, la casa de Bruno y la torre del reloj, donde duerme el campanero (un búho viejo y sordo). **Cada casa se salva con una prueba de lógica, no de cuentas** (22 dic, la pidió Luis): con Mía, un laberinto (llevarla hasta Uni); con Bruno, un tres en raya contra el Borrón; en la torre, unas campanas que siguen un orden. Al resolverla, una chispa le da en los ojos, el vecino sale contento con un cubo de su color y solo entonces el Borrón borra la casa vacía. Aun así se lleva las campanas, porque todavía no hay escudo ni método. La revancha llega en el capítulo 6. En la entrada nadie dice sus nombres, porque el niño aún no los conoce: son «la vecina», «el vecino» y «el búho».

1. Kalku a todo color: el reloj de la plaza da las horas con sus campanas.
2. Llega el Gran Borrón, hambriento de números.
3. Solo en Aventura: es de noche y está delante de tu casa.

- **Aventura (8–12):** de noche. Tras la torre, silencio y «¡Que se borre TODO!»: tu chispa frena la ola y la tapa de olla de la abuela Tecla la para en tu puerta (¡CLONG!). Un salpicón te deja el pijama gris y te queda una gota de color en la mano. El Borrón se va con las campanas y tus muescas: «Me llevo las campanas… ¡Volveré!».
- **Brote (5–8):** al atardecer; al llegar Mía hasta Uni en el laberinto, Uni se enciende. El color se derrite despacio y el Borrón, torpe, se lleva las campanas rodando (¡DONG!).
- **Tecla dice la verdad:** si te salió todo a la primera, elogia lo que hiciste; si hizo falta una pista u otra partida, que seguiste aunque costaba. Al elogiar se presenta (en Brote: «Ven a verme luego») y en el mapa se anda hasta ella. Lo de buscar las campanas lo dice Uni tras el primer rescate, que es cuando hace falta.

La entrada no se puede saltar: es corta y es lo que engancha.

### Capítulo 1 · La chispa (minutos 1 a 5)

- **Crear personaje**: piel, pelo, ropa y un accesorio. Uni aparece y pregunta tu apodo si no lo tienes.
- **Andar hasta la abuela Tecla**: lo primero que se hace en el mapa, a cinco pasos por el camino.
- **Entrenamiento con la abuela Tecla**: al llegar junto a ella, en la plaza gris, tres golpes a su tapa de olla (¡CLONG!): cada cuenta pinta un tercio de azul y devuelve el color al árbol, la fuente o las flores. Tras el segundo, Tecla te pasa la tapa («¡Ahora tú!») y el último es tuyo; Tecla se sienta, agotada, y la tapa ya es tu Escudo. A lo lejos, el Borrón con las campanas. Sin tiempo y sin fallar de verdad: al segundo fallo se hace juntos. La prueba de nivel sigue, sin que se note, en la primera carta de los primeros combates.
- **Primer rescate guiado**: un Sumus Brote asustado en la hierba, al lado del pueblo. Uni explica cada botón (una vez).
- **Mates:** las de su nivel (la prueba decide por dónde empieza).
- **Qué cambia en el mapa:** el pueblo recupera un poco de color.
- **Brote / Aventura:** solo cambian los textos (en Aventura, Uni ya sospecha que el Borrón no actúa solo).

### Capítulo 2 · El puente de Bruno

| Pregunta | Respuesta |
| --- | --- |
| ¿Quién lo necesita? | Bruno, el carpintero: al otro lado del río está el castillo, y sin puente nadie llega. |
| ¿Por qué está así? | Los Tachones se han comido los tablones (son de goma: borran la madera). |
| ¿Qué cambia en el mapa? | Cada tablón que pones se queda puesto. Al cerrar el quinto hueco, el puente entero lleva a la isla del Castillo de las Sumas. |
| ¿Qué te llevas? | El camino al castillo y el cofre de la isla (Farol del puente). |

- **Qué hay que hacer:** el puente tiene **cinco huecos**. Cada hueco mide un número y Bruno tiene tablones de varios largos: hay que elegir tablones que sumen justo lo que mide el hueco. Valen muchas combinaciones (8 = 5 + 3 = 4 + 4 = 6 + 2…).
- En el **tercer hueco** hay un Tachón sentado: al cerrar el hueco, se cae al agua y huye.
- El **quinto hueco tiene giro**: solo quedan los tablones justos y hay que encontrar la única forma.
- **Mates:** descomponer un número de varias formas; sumas hasta 10, 20 o 100 según el nivel del niño.
- **Brote:** Bruno dice cuánto falta en números grandes; las pistas son dibujos («este hueco es tan largo como 8 cuadritos»). **Aventura:** en el tercer hueco el Tachón deja una nota firmada con un cero.

### Capítulo 3 · El Castillo de las Sumas

| Pregunta | Respuesta |
| --- | --- |
| ¿Quién lo necesita? | El pueblo: la Guardiana Aina guarda la primera campana de la torre del reloj. |
| ¿Por qué está así? | El Borrón escondió las campanas en los castillos. Aina solo la devuelve a quien demuestra que sabe sumar. |
| ¿Qué cambia en el mapa? | La primera campana vuelve a la torre del reloj y suena al volver al pueblo. El pueblo recupera color. |
| ¿Qué te llevas? | El **Sello de la Suma** (con estrellas; el docente ve su nota) y su poder: **el tablón**, que tiende un tablón sobre un hueco pequeño del río y abre un secreto de la pradera. |

- **Qué hay que hacer:** Pedrolo, el portero, explica el castillo y cuenta el punto débil de Aina. Dentro, cuatro llaves (rescate, cuadro que pregunta, sala y puerta-pregunta o duelo), el salón del trono, el duelo y la prueba.
- **Mates:** las sumas del bloque, mezcladas con lo de antes (contar, restas fáciles) si el niño ya lo sabe.
- **Brote:** en el plano brilla la sala que toca y la flecha la señala. **Aventura:** Nora ya ha pasado por aquí: en el patio hay una nota suya («Te espero en la torre»).

### Capítulo 4 · La muralla de zarzas

| Pregunta | Respuesta |
| --- | --- |
| ¿Quién lo necesita? | La abuela Tecla: los Tachones se han llevado a Trufa, la criatura glotona de su granja. |
| ¿Por qué está así? | Sin Trufa, que come zarzas, una muralla de zarzas ha crecido delante de la Torre de las Restas. Los Tachones la esconden en su guarida: la cueva de Lina, que está a oscuras. |
| ¿Qué cambia en el mapa? | La cueva se ilumina cristal a cristal. Luego las zarzas desaparecen capa a capa y se ve la torre. |
| ¿Qué te llevas? | **Trufa** como compañera: come zarzas también en otras regiones (abre un secreto en el Bosque). |

- **Qué hay que hacer:** Lina abre su cueva; se encienden los **tres cristales** (cada uno lo apagó un Restus: se le devuelve la chispa) y, con luz, Lina y tú liberáis a Trufa. El Capitán Tachón huye. Trufa tiene hambre: en cada capa de la muralla necesita comer **justo** lo que dice su barriga, y hay que darle zarzas que sumen eso (varias soluciones). Tres capas; la última, con giro.
- **Mates:** completar hasta un número («¿cuánto falta?»), que es restar sin decirlo, y sumas.
- **Brote:** Trufa enseña la barriga con su número; cada zarza lleva el suyo bien grande. **Aventura:** el Capitán Tachón huye y avisa de que «el jefe se va a enterar».

### Capítulo 5 · La Torre de las Restas

| Pregunta | Respuesta |
| --- | --- |
| ¿Quién lo necesita? | Lina, que espera en la puerta de la torre: Quito, su guardián, guarda la segunda campana. |
| ¿Por qué está así? | Quito siempre quiere quitar algo y no devuelve nada a quien no sabe restar. |
| ¿Qué cambia en el mapa? | La segunda campana suena en la torre del reloj. |
| ¿Qué te llevas? | El **Sello de la Resta** y su poder: **quitar bloques** (aparta un bloque de piedra que tapa un secreto). |

- **Qué hay que hacer:** como en el castillo, con otras llaves (rescate, cuadro que pregunta, puerta-pregunta o duelo y vigía) y Quito en el trono.
- **Mates:** restas del bloque, mezcladas con sumas.
- **Brote:** Lina repite el punto débil de Quito con un dibujo. **Aventura:** Nora sale de la torre justo cuando llegas: Quito no le ha dado la campana, por impaciente.

### Capítulo 6 · El Gran Borrón

| Pregunta | Respuesta |
| --- | --- |
| ¿Quién lo necesita? | Todo el pueblo: el Borrón sigue comiéndose los números del claro del este. |
| ¿Por qué está así? | Es el mismo Borrón del primer minuto, al que no se podía ganar. |
| ¿Qué cambia en el mapa? | El pueblo recupera todo el color y las dos campanas suenan juntas. |
| ¿Qué te llevas? | Borroncito, que se queda en el pueblo, y el camino al Bosque de las Decenas. |

- **Revancha:** al principio el Borrón era imposible; ahora, con dos sellos, se le gana por poco. Combate en tres fases y prueba del jefe con todo lo de Pradera Uno.
- Al ganar, el Borrón se encoge hasta ser un **Borroncito** que confiesa que solo tenía hambre. La abuela le da algo mejor que comer: ¡tachones de los cuadernos viejos! Los Tachones, sin jefe, se van con él.
- **Brote:** la abuela le da de comer. **Aventura:** el Borroncito confiesa que la idea no era suya: alguien que «firma con un cero» se lo pidió.

Después del final se sigue jugando: revanchas con los Guardianes, criaturas que rescatar, gemas que ganar y cofres que abrir.

### Lo que traducen los guardados de antes

Quien ya jugaba con la Pradera Uno de cinco capítulos no pierde nada: zonas abiertas, tesoros, objetos y Cifras se quedan. Su paso se traduce al más cercano del guion nuevo (por ejemplo, quien estaba con los acertijos de Pedrolo pasa a la puerta del Castillo de las Sumas) y quien había terminado sigue con la región terminada. Ver `packages/content/src/story/stepIds.ts`.

## Segunda región: el Bosque de las Decenas (números hasta 100)

Se abre al terminar Pradera Uno: aparece un cartel en la plaza del pueblo y, al pararse en él, se viaja al bosque. Desde el bosque se puede volver a la pradera por el cartel de la entrada. Los diálogos están en los dos tonos (Brote y Aventura); en Aventura sigue el misterio de la voz que «firma con un cero».

| Cap. | Título | Qué pasa |
|---|---|---|
| 1 | Las bellotas | Olma, la guardabosques, tiene los sacos de bellotas a medias: hay que llenar 3 sacos con bolsas que sumen justo lo que falta (puzle de elegir piezas, varias respuestas buenas). Con ellos abre el claro. |
| 2 | Las crías del bosque | Anochece y las crías del bosque no encuentran su madriguera: Olma pide encender los 3 farolillos del claro con combates. Con cada uno vuelve una cría; con el tercero se ve el camino al Árbol Hueco, donde espera Cuco (ya no hay que volver a contárselo a Olma). |
| 3 | El Castillo de las Decenas | Cuco, el búho, es el portero: cuenta el punto débil de Decimón, el Guardián. Dentro, salas con llave y el salón del trono. El sello da la cuerda de nudos. |
| 4 | El Gran Enredo | Una maraña de lianas que lía las decenas con las unidades. Al vencerle se desenreda: era Ovillo, que se queda en el campamento. |

Las habilidades nuevas (decenas y unidades, sumas y restas hasta 100 sin y con llevada, problemas hasta 100) van detrás de las de Pradera Uno en el currículo. Cada niño sigue con las cuentas de su nivel en cualquier región. Después del final, Olma, Cuco y Ovillo dan encargos.

## Tercera región: los Montes de las Tablas (multiplicar)

Se abre al terminar el Bosque: aparece un cartel junto al campamento de Olma y, al pararse en él, se viaja a los Montes. El mapa es más alto que ancho: se entra por abajo y se sube hasta la cima entre rocas grandes que no se pisan. Desde los Montes se vuelve al bosque por el cartel de la entrada. En Aventura, la voz que «firma con un cero» le dijo al Gran Alud que lo multiplicara todo por cero (y Uni le contesta que él no es un cero). Los nombres son provisionales hasta que Luis los vea.

| Cap. | Título | Qué pasa |
|---|---|---|
| 1 | La Fortaleza de las Tablas | La puerta de la Fortaleza es de muelles y el Gran Alud los hizo volar de un portazo. Cima, la del refugio, pide recuperarlos: hay 3 criaturas saltando con ellos (se les devuelve la chispa). Con los tres abre la Fortaleza de las Tablas, entre la Piedra de las Tablas y la cueva del Eco. Dentro, salas con llave y Multina, la Guardiana. El sello da las botas de saltos: Cima manda a probarlas en dos saltos de piedra del camino, contando de n en n (#140). Al subirlos se abre el paso de los cristales. |
| 2 | Las marmotas dormidas | Las marmotas se despiertan cuando brillan los cristales del paso, y el Alud los tapó de nieve. Encender los 3 cristales con combates: con cada uno sale una marmota y con el tercero se despierta Eco. |
| 3 | La cueva del Eco | Eco, la marmota recién despierta que lo repite todo («repetir es como multiplicar»), cuenta cómo romper el escudo del Gran Alud y abre su cueva, que sale a la cima. |
| 4 | El Gran Alud | Una bola de nieve enorme que baja rodando sin poder parar. Antes del combate se protege con un escudo de rocas: hay que subir dos veces por las piedras para romperlo, y lo roto se guarda (#141). Al calmarla se hace pequeña: era Bolita, que se queda en el refugio. |

Las habilidades nuevas (tablas del 2, 5 y 10; del 3 y 4; del 6 y 7; del 8 y 9; problemas de multiplicar) van detrás de las del Bosque en el currículo. Las criaturas son los multiplus (signo «×») y un problemus. Después del final, Cima, Eco y Bolita dan encargos. El gran hito es la Piedra de las Tablas: una losa con un «×» y 3 filas de 4 puntos grabados.

Las botas sirven también hacia atrás: en Pradera Uno (un saliente encima del lago) y en el Bosque (la copa de un árbol) hay piedras que solo se suben con ellas. Arriba hay un secreto con un tesoro para vestirse (una corona de margaritas y una de hojas). Sin botas, las piedras dicen que suben muy alto.

## Cuarta región: el Lago del Reparto (dividir)

Se abre al terminar los Montes: aparece un cartel junto al refugio de Cima y, al pararse en él, se baja al lago. El mapa tiene mucha agua: se cruza por pasarelas de madera entre islas y orillas, y el muelle de Remo entra en el lago. Desde el lago se vuelve a los Montes por el cartel de la entrada. En Aventura, la voz redonda que «firma con un cero» le dijo al Gran Remolino que girara sin parar para quedárselo todo, y Uni nota que cada vez está más cerca. Los nombres son provisionales hasta que Luis los vea.

| Cap. | Título | Qué pasa |
|---|---|---|
| 1 | El Palacio del Reparto | Remo, el barquero, reparte peces a todas las orillas, y el Gran Remolino le rompió la cesta. Las criaturas del lago se han hecho nidos con sus mimbres: al devolverles la chispa, le devuelven 3 mimbres y abre el Palacio del Reparto. Dentro, salas con llave y Mitad, la Guardiana. El sello da la cesta del reparto: Remo manda a abrir dos compuertas del muelle repartiendo peces en cestas a partes iguales (#167). Al abrirlas se llega a la cala. |
| 2 | Perdida en la cala | Nácar salió a buscar conchas y el Remolino le apagó las luces: se ha perdido en su propio lago. Encender los 3 farolillos de la cala con combates; con cada uno se acerca a la orilla y con el tercero llega a su gruta. |
| 3 | La gruta de Nácar | Nácar, que colecciona conchas brillantes («repartir es dividir»), cuenta cómo abrir las compuertas del remolino y abre su gruta, que sale junto al remolino. |
| 4 | El Gran Remolino | Un remolino que da vueltas en mitad del lago y lo revuelve todo. Antes del combate se encierra entre dos compuertas: hay que abrirlas con dos repartos justos, y lo abierto se guarda aunque se salga (#168). Al calmarlo se hace pequeño: era Rizo, que se queda en el muelle. |

Las habilidades nuevas (repartir hasta 30, tablas al revés, dividir con resto, problemas de dividir) van detrás de las de los Montes en el currículo. Las criaturas son los repartus (signo «÷») y un problemus. Después del final, Remo, Nácar y Rizo dan encargos. El gran hito es el faro de la orilla.

La cesta sirve también hacia atrás: en el Bosque (un arroyo junto al campamento) y en los Montes (un ibón bajo el refugio) hay compuertas que solo se abren repartiendo. Detrás hay un secreto con un tesoro para vestirse (un pez de la suerte y un gorro de pescador). Sin cesta, la compuerta dice que hace falta el sello del Palacio del Reparto.

## Los poderes de los sellos y sus secretos

Cada sello da un poder en el mapa que vale en todas las regiones, también en las de antes (#201). Con cada uno se abre al menos un secreto con un tesoro para vestirse; ninguno hace falta para terminar la historia.

| Sello | Poder | Secreto |
|---|---|---|
| Sello de la Suma | Tablones (puzle de elegir piezas) | Embarcadero roto, en la otra orilla del río del norte de Pradera Uno: gorra de marinero. |
| (Trufa, al comerse las zarzas) | Trufa come zarzas | Zarzal del campamento, encima del campamento del Bosque: corona de moras. |
| Sello de la Resta | Quitar bloques | Derrumbe del refugio, junto a las rocas de los Montes: casco de minero. |
| Sello de las Decenas | Cuerda de nudos | Claro de las cuerdas, entre los árboles del Lago: sombrero de explorador. |
| Sello de las Tablas | Botas de saltos | Saliente del lago (Pradera Uno) y copa del bosque (Bosque). |
| Sello del Reparto | Cesta del reparto | Compuerta del arroyo (Bosque) y del ibón (Montes). |

Quien ya tenía las botas o la cesta de antes las conserva: al leer su guardado, los castillos que la historia ya ha dejado atrás se dan por ganados, con su sello, su poder y su campana. Los sellos están en el libro de sellos de la Colección (fachada, estrellas y poder) y el docente los ve junto a su bloque del currículo («Sello de la Suma: Notable»).

## Lo que ve el niño en todo momento

- **La misión actual** en una tarjeta arriba a la izquierda («Cierra los huecos del puente con los tablones de Bruno · 1/5»).
- **Una flecha** que apunta hacia donde tiene que ir.
- **El pueblo en gris** que va recuperando el color capítulo a capítulo: el progreso se ve en el propio mundo.

## Reglas que la historia no puede romper

- Ninguna misión se puede saltar pagando ni viendo anuncios.
- Perder un combate no quita nada: ni tablones, ni cristales, ni monedas.
- Todo texto existe en castellano y catalán.
- Personajes y criaturas son propios; nada copiado de otros juegos.
