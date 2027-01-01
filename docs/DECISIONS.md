# Decisiones

Registro de decisiones del proyecto: qué se decidió, por qué y qué alternativas se descartaron. La más reciente arriba. Antes de cambiar algo de esta lista, habla con Luis y añade una entrada nueva en vez de borrar la vieja.


## 2027-01-01 · Una clase puede jugar con un enlace, sin cuenta y sin que salga nada del aparato

- **Contexto:** al poner el apodo, el juego abre una cuenta anónima y sube la partida. Para que una clase juegue cada uno en su aparato sin guardar nada fuera (Luis, 26 dic) hacía falta otra entrada.
- **Decisión:** `?aula=3` (el número es el curso; sin número, lo elige el niño). No pregunta curso ni apodo y la portada lo dice: «Partida de clase: se guarda solo en este aparato».
- **Se cierra en un solo sitio:** `createSupabaseClient` devuelve `null`, y de ahí salen todos los clientes (niño, adulto, clase y pareja). Además, el navegador corta cualquier conexión que no sea a la propia web (`connect-src 'self'`), aunque un cambio futuro se despiste. Tampoco se entra en salas en directo.
- **La partida de clase va en su propio cajón** del aparato, uno por curso (`aula:3:` delante de cada clave, `src/aula.ts`). Así no se mezcla con una partida de casa que ya hubiera, ni se sube cuando alguien abra el juego sin el enlace. Se hace cambiando `localStorage` y `sessionStorage` por ese cajón antes de arrancar: vale también para lo que se guarde en el futuro. Descartado usar la misma partida y solo apagar el servidor: al volver a entrar sin el enlace se habría subido todo.
- **No se sale sin querer.** La pestaña recuerda la clase, porque «Volver a la pantalla de inicio» y otras páginas abren `/`; el aparato también, salvo que tenga una partida de casa con apodo. La dirección lleva siempre el enlace y no se ofrece la app, que abriría `/`: así, quien guarda el juego en la pantalla de inicio guarda el enlace (en el iPad, lo guardado ahí no ve lo que recuerda Safari; **sin probar en uno de verdad**). La tarjeta de clase (`?clase`), la pizarra y el enlace del correo del adulto siguen siendo el juego de siempre.
- **Si dos niños del mismo curso usan el mismo aparato,** el segundo sigue la partida del primero. Un adulto la borra o sale de ella en «Familias y docentes» → «Partida de clase».
- **Cómo se comprueba:** `test/aula.test.ts`, con un servidor inventado, y `npm run aula -w @kalku/game` en un navegador de verdad (también Firefox y el motor de Safari).
- **Pendiente:** el enlace se reparte a mano; aún no sale en la página de docentes.

## 2026-12-28 · El Desván de Tecla / Les golfes de la Tecla: los tres primeros minijuegos

- **Contexto:** Luis pidió minijuegos que hagan trabajar la cabeza, no solo mates, y «no a ver quién hace el máximo». Reglas del debate de cuatro (`/mnt/project-files/debate-online-clase/debate.md`, apartado 3). Las pantallas acabadas se revisaron otra vez con cuatro profesionales simulados (maestra, diseñador, artista y psicóloga); no sustituye a verlo con niños.
- **Tres juegos, cuatro versiones de cada uno:** El Número Fantasma (recordar cifras: tal cual, del revés, dos fantasmas, ordenadas), El Camino Justo (unir casillas que sumen justo: libre, cruzar el río, bajar a 0, la trufa) y A Ojo (la recta: colocar, leer la flecha, recta que no empieza en 0, colocar una cuenta). Doce días sin repetir, y tampoco se repite para una clase que juegue siempre el mismo día de la semana.
- **Uno destacado al día, igual para todos, con tres intentos que cuentan.** El intento se gasta al empezar: salir a medias no regala otro, y se avisa. Lo hecho se guarda en cada ronda. Los juegos ya destapados se practican sin límite y sin marca.
- **La marca es solo suya y nunca baja.** No hay tabla, ni premio, ni Cifras, ni dominio: no cuenta para nada más. No se envía: se guarda en el aparato y se borra al salir de un aparato de clase. Por eso, en otro aparato se empieza de cero.
- **Sin reloj ni desapariciones:** el número está a la vista hasta que el niño dice «¡Ya lo tengo!». Si falla, lo ve otra vez en trozos. «No me acuerdo» vale para no tener que inventarse cifras.
- **Dificultad:** El Número Fantasma se alarga y se acorta solo. Los otros dos tienen siete escalones, uno por curso; bajar se nota al día siguiente y subir solo al empezar otra vuelta de doce días, para que cada versión se reencuentre con su marca. Quien lo deja tras atascarse baja un escalón.
- **Fallar aposta no compensa:** en A Ojo el segundo tiro, ya con marcas, da como mucho 3 anillas, lo mismo que quedarse cerca a la primera. Con dos fantasmas, tras fallar se vuelve a sortear por cuál se pregunta.
- **Sin ganchos:** el punto dorado sale solo hasta la primera visita y al acabar no se anuncia el juego de mañana, ni hay rachas de días. Nunca se dice que «entrena el cerebro».
- **Se abre** tras el primer rescate, desde la Mochila o hablando con la abuela Tecla. En un rato de clase, al final, como el armario.
- **Pendiente:** probarlo con niños y ver si 18 huellas en El Camino Justo se quedan cortas (es el máximo, y buscando sin prisa se llega).

## 2026-12-28 · En el Corro se ve el golpe, y las reglas se quedan como están

- **Contexto:** a Luis el duelo le pareció «un poco cutre», una especie de piedra, papel o tijera. La estrategia está (los gestos se gastan y se ve qué le queda al otro), pero en pantalla solo salían dos dibujos quietos encima de las cabezas.
- **Decisión:** los gestos chocan de verdad (`corroClash.ts`). Las Cartas vuelan y rebotan en el Escudo o cortan la Cadena; la Cadena se estira y parte el Escudo; con el mismo gesto, chocan en medio y vuelve cada uno a su mano. **Se rompe lo que se lanza, nunca se pega a nadie.**
- **Se sigue enseñando igual:** primero los dos gestos (medio segundo), luego el golpe, y quién gana sale en el panel justo al chocar. «Siguiente ronda» se puede tocar desde el principio. Con «Menos movimiento» no vuela nada: salen los dos dibujos, como antes.
- **Las reglas no se tocan** hasta ver a niños jugar. Descartado, de momento, añadir gestos o poderes.

## 2026-12-28 · El Corro entre dos aparatos: la sala lleva el duelo y nadie sabe cómo le va al otro

- **Contexto:** Luis probó la sala con sus móviles («parece que está funcionando, sigamos para adelante, con pruebas y todo»). Siguiente paso del acta del online: el Corro en red. Las reglas (`corro.ts`) no cambian.
- **Cómo se empieza:** «¿Jugamos?» y el otro contesta «¡Vale!» antes de un minuto. A quien está con otra cosa no se le saca de ella.
- **La sala lleva el duelo** (`packages/online/src/duel.ts`), no los aparatos: ninguno recibe el gesto del otro hasta que se enseñan los dos a la vez. A la sala solo llegan el gesto y «ya está»; **la cuenta, si ha salido bien y las ayudas se quedan en el aparato**.
- **No se nota quién tarda ni quién falla:** cuando el otro elige o acaba, a este aparato no le llega nada. La pantalla de espera dice «Tu gesto está listo», nunca a quién se espera.
- **La Lupa por la red** se pide junto con el gesto y mira cuando los dos han elegido; entonces se puede cambiar el propio. Si esperase a que el otro eligiera primero, dos Lupas a la vez se quedarían esperándose. Si la piden los dos, mira una y la otra se guarda.
- **Cortes:** a quien se le va la conexión se le guarda el sitio 45 s; al volver (o al recargar) sigue donde estaba. Salir, un corte largo o que la maestra cierre el mapa acaban el duelo **sin que nadie pierda**. «Ojos a la pizarra» lo para sin acabarlo, y cerrar solo el Corro deja terminar los que están en marcha.
- **Topes:** los mismos (3 al día con el mismo, 5 en total), ahora también en la sala y por apodo, para que salir y volver a entrar no los borre. En la sala de prueba están quitados para poder probar sin parar.
- **No se guarda con quién se ha jugado ni quién ganó.** La sala cuenta los duelos de cada pareja solo en memoria, para los topes, y lo olvida al vaciarse.
- **Pendiente antes de niños de verdad:** comprobar en la sala el curso (desde 3.º) y si se tiene Lupa, que hoy lo dice el aparato. Llegará con la tarjeta de clase, junto a la evaluación de impacto, el anexo y los permisos.
- **De paso:** «Sin conexión · se guardará al volver» salía en aparatos sin apodo aunque hubiera conexión, y tapaba cuántos hay en la sala.

## 2026-12-28 · El Corro / La Rotllana: una arena donde gana quien piensa mejor su gesto, primero sin red

- **Contexto:** Luis quiere batallas entre compañeros («voy a entrenar más para poder ganar a mi compañero»). Debate de cuatro (maestra, videojuegos, diseño visual, psicóloga) en `/mnt/project-files/debate-online-clase/debate.md`; Luis aprobó el planteamiento. Esta es la primera versión: contra Nora o dos en el mismo aparato, **sin red, sin servidor y sin datos nuevos de niños**.
- **Reglas** (`packages/content/src/corro.ts`): 4 rondas; cada uno tiene 2 Escudos, 2 Cartas y 2 Cadenas, y lo que le queda al otro se ve siempre. Se elige en secreto, cada uno hace una cuenta de su nivel (mezcla 60/25/15) y los gestos se enseñan a la vez. Se pintan **siempre** 2 losas y 2 más si tu gesto gana; la última ronda vale doble. Sin reloj. Artilugios, castillos y nivel no cuentan.
- **Fallar no se nota:** la cuenta no cambia el duelo y nadie ve si el otro ha fallado (tampoco se oye: en un duelo de dos suena siempre lo mismo). Al 2.º fallo, Uni la hace contigo sin gastar comodín; si tampoco, enseña cómo se hace y el gesto sale igual.
- **Entrenar se nota: la Lupa.** 5 cuentas de lo que aprendes, con ayuda o sin ella (en «Entrenar 5» o en los combates del mapa; las del propio duelo no cuentan), dan una: tacha un gesto que el rival no ha sacado. Nunca en la última ronda; no caduca ni se acumula.
- **Equilibrio comprobado con jugadores simulados** (`packages/content/test/corroSim.ts`): dos que juegan al azar, uno con el 70 % de aciertos y otro con el 85 %, ganan lo mismo (42 / 15 tablas / 42); fijarse en lo que le queda al otro, 53 / 13 / 34; con la Lupa, 50 / 17 / 33. La duda del debate (muchas tablas si los dos leen muy bien) solo pasa entre dos robots idénticos (34 %); con lectores normales, 14–21 %.
- **Nora** no ve lo que saca el niño ni calcula mejor: cada día tiene una costumbre que sigue 8 de cada 10 veces. Se avisa de que tiene un truco y, tras dos derrotas seguidas, lo cuenta. Entre dos niños, tras dos seguidas del mismo se propone jugar juntos contra un jefe. Descartadas las costumbres que castigaban a quien razonaba («abre siempre con Escudo», «saca dos iguales»).
- **Topes:** 3 duelos al día con el mismo rival y 5 en total; irse no es perder, pero gasta uno. **Desde 3.º**; en 1.º y 2.º, juntos contra un jefe. Los dos se llevan lo mismo: su dominio y su experiencia; ni Cifras, ni clasificación, ni marcador guardado.
- **Lo que se guarda** (`kalku:corro`, solo en el aparato): cuentas para la Lupa, si se tiene, y duelos de hoy. No se envía, no dice quién ganó, y se borra con la cuenta y al salir de un aparato de clase (en clase, de momento, la Lupa no pasa de un día a otro).
- **Dónde:** un redondel de losas con Nora en cada mapa, tras el primer rescate y nunca en un rato de clase, y en «Jugar con alguien» de la casa.
- **Revisión de cuatro perfiles simulados con la pantalla hecha:** sin confeti ni música de ganar cuando gana Nora; los gestos gastados casi borrados (la Cadena disponible ya es gris); primero los dos gestos y medio segundo después quién gana; última ronda al atardecer; ningún gesto enfocado de antemano (un Intro de más lo sacaba); el Escudo es la tapa de Tecla, como en el combate.
- **De paso, en todo el juego:** «Uni la hace contigo» en las divisiones pedía «Saltos de 3 hasta 15: __ · Escribe el último número» y el niño escribía 15 en vez de 5: ahora «Número de saltos: __ · Escribe el número que falta». Y «Ver cómo se hace» rellena la cuenta de arriba con su número.
- **Después:** cartas y losas para imprimir en `/papel`, y el Corro en red dentro de la clase (con los papeles de protección de datos antes).

## 2026-12-28 · «Mi clase en directo»: prototipo de la clase entera en el mismo mapa

- **Contexto:** Luis cree que sin online el juego no se venderá y pidió ver a toda la clase (30–40) en el mapa, frases fijas, batallas entre compañeros y más minijuegos. El 28 de diciembre aprobó el planteamiento. Debate de cuatro (maestra, diseñador, creativa visual, psicóloga infantil) en `/mnt/project-files/debate-online-clase/debate.md`. Cambia lo que se había aplazado el 2 y el 10 de diciembre.
- **Qué se ve de un compañero:** apodo, atuendo, bambas, criatura, artilugio, banderín e insignia de aventurero (seis faroles, sin número). **Nunca** el curso, el nivel de mates, los aciertos, las ayudas, los tiempos ni las derrotas: el protocolo (`packages/online/src/protocol.ts`) no tiene dónde ponerlos. Con cualquier ventana abierta sale el mismo cuaderno.
- **Banderín** de color y dibujo, distinto para cada niño (7 × 6 = 42) y puesto por el juego. Se pinta a 32 px en HTML y no a 16 px del mapa: a ese tamaño medía lo mismo que el personaje y tapaba a los demás.
- **Seis frases y ningún texto libre.** «¿Jugamos?» y «Ahora no, ¡luego!» solo las ve a quien van. A «¿Cómo vas?» se contesta, si se quiere, con una carita.
- **Límites en la sala, no en el aparato:** una frase cada 3 s, 3 recibidas por minuto, un «¿Jugamos?» por compañero cada 10 min y ninguno más tras «Ahora no». Quien pasa 20 s detrás de quien le ha dicho «Ahora no» deja de verle: se cuenta a 4 casillas y el rato baja despacio al irse, porque con 2 casillas el compañero pesado simulado se libraba siempre. «Descansar de este compañero» y «Avisar a mi maestra», con dos toques.
- **La maestra manda:** cerrado por defecto; abrir, cerrar, «¡Ojos a la pizarra!» y frases por separado.
- **Servidor:** un Durable Object de Cloudflare por clase (`apps/class-room`). Con Supabase Realtime cada mensaje se cobra una vez por cada niño que lo recibe; en Cloudflare los que salen no se cobran y la sala se puede fijar en la UE. Medido en local con 30 aparatos simulados: 0,7 mensajes por segundo de cada niño, menos de 1 KB por segundo de bajada y un paso se ve medio segundo después como mucho. **Luis eligió Cloudflare para empezar con pruebas (28 dic)**: quiere probarlo con tres móviles. La sala se publica con clave, solo desde Kalku y sus vistas previas, y para adultos; un solo aparato puede dar las órdenes de la maestra. Guía: [SALA-EN-CLOUDFLARE.md](SALA-EN-CLOUDFLARE.md). La web publicada sigue sin poder conectar con ella (solo cambia la CSP de las vistas previas).
- **Antes de un niño de verdad:** evaluación de impacto, anexo del centro, permiso de las familias, entrada con la tarjeta de clase y botones de la maestra en su panel. Mientras tanto solo existe en local y en las vistas previas: compañeros simulados, que nunca se hacen pasar por niños, o adultos con la clave.

## 2026-12-23 · Docentes: lo de cada día arriba, preguntar antes de quitar y un informe que se puede imprimir

- **Contexto:** Luis pidió probar la parte de docentes como si diéramos clase. Ensayo simulado en local con dos docentes inventados (2.º con 24 alumnos, 5.º con 26 en catalán); no sustituye a probarlo con docentes de verdad.
- **Página de la clase:** el apodo, las tarjetas, «Dominio» y la pizarra van arriba y la lista debajo. Antes, con 24 alumnos, «Añadir alumno» quedaba a siete pantallas y un Intro de más cambiaba el código del primero. «Quitar» pregunta antes, el aviso se queda a la vista y el navegador avisa si se cierra con tarjetas sin imprimir.
- **Volver otro día:** quien ya tiene clase ve «Mis clases» lo primero.
- **Entrar en clase:** la tarjeta explica lo que de verdad se hace (QR, apodo, animal); el docente puede copiar el enlace de la clase para ordenadores sin cámara; el bloqueo por fallos dice cuánto hay que esperar; «Salir» ya no tapa el encargo.
- **Informe del currículo:** una casilla sin prueba dice «Sin prueba», no «Aún no practicado» (podía llevar días practicando). Solo salen las columnas con alguna prueba y las demás se nombran debajo; en papel la tabla sale entera. Lo que Kalku no trabaja: álgebra, y medida, geometría y estadística fuera de 3.º y 4.º.

## 2026-12-15 · Cierre de temporada, proponer parar y Cifras para quien ya lo domina todo

- **Contexto:** los jugadores simulados ya se pasan las cuatro regiones programadas (2–3 h para un niño rápido). Al ganar al jefe del Lago no había sensación de final. Segunda ronda del debate de tres en `/mnt/project-files/partida-entera/debate/` (`*-2.md`).
- **Cierre de temporada** al salvar la última región programada (`season-close`, 5 globos, sin «Saltar»): suenan las campanas ganadas, Bruno dice lo aprendido (sumar, restar, multiplicar, repartir), Tecla da el **Sello de las cuatro tierras** (un objeto: sin género), una nota firmada con un cero sin fecha ni amenaza («La Torre aún no da la hora… ¿Quién la ayudará?») y la última frase es de logro: «¡Lo has conseguido! Continuará…». **«Trotamundos» se guarda** para el final de verdad en la Torre del Reloj.
- **Proponer parar al salvar cada región**, todos los cursos: lo hecho hoy, «es un buen momento para parar», qué le espera al volver, y dos botones iguales y sin marcar, «Parar por hoy» y «Seguir jugando». Sin «¿seguro?» ni pena. Si sigue, la campana de parar y «¿Cómo vas?» no vuelven a preguntar enseguida.
- **Cifras para los mayores:** si ya domina todas las habilidades programadas (5.º y 6.º, hasta que haya su temario), el tope diario de lo dominado sube de 150 a 600. El tope sigue para el resto (quitarlo premiaría repetir lo fácil). Fuera el aviso negativo: al llegar al tope no sale nada en cada cuenta, y en el combate sale una vez por sesión y en positivo («Hoy ya has ganado muchas Cifras. ¡Sigue, que aún hay criaturas por rescatar!»).
- **Para Luis y los colegios (del debate):** hoy, para 5.º y 6.º, Kalku es repaso y no temario nuevo; presentarlo de 1.º a 4.º hasta que exista ese temario.

## 2026-12-15 · Pasarse el juego entero: premio igual en todos los cursos, el portero cura, el Escudo se aprende y la flecha lleva a la región siguiente

- **Contexto:** Luis probó el juego en el móvil y pidió pulirlo de punta a punta. Claude puso jugadores simulados a pasarse el juego entero a velocidad x4 (`--velocidad 4 --hasta-el-final 1` en `jugador-simulado.mjs`; en el juego, `?velocidad=4` o el panel DEV, solo en local y vistas previas). Debate de tres (maestra, diseñador de juegos, psicóloga infantil) en `/mnt/project-files/partida-entera/debate/`.
- **Premio igual en todos los cursos:** la dificultad del premio era la posición de la habilidad en el currículo (1 a 25), así que un niño de 3.º ganaba 140–270 Cifras por acierto y uno de 1.º, 10–30; el de 3.º llevaba 9.000 Cifras y nivel 12 sin salir de Pradera Uno. Ahora `rewardDifficulty` = 1, +0,5 si es de completar el hueco y +0,5 si es un problema con enunciado; la experiencia pasa a 20 por punto de dificultad (el nivel 2 llega en unos 15 aciertos). Lo ya ganado no se toca. El reto ya da su +25 % con el límite diario. Las preguntas del centro valen 1,5.
- **Sin corazones dentro de un castillo:** antes «¡Vamos!» solo enseñaba un aviso de 2 s y el niño se quedaba atascado. Ahora, con uno o ningún corazón, el portero pide una cuenta y cura todos, como antes del Guardián. Las cuentas del portero son de repaso (la habilidad anterior), igual que las de Olivia: curarse nunca es otro muro.
- **El Escudo se aprende:** el Escudo late cada vez que la criatura avisa de un golpe hasta que el niño ha parado 3 (`progress.shieldParries`). Si pierde corazones sin parar, Uni lo recuerda (la primera vez mientras aún no lo domina; después, tras dos golpes seguidos), como mucho dos veces por combate, y el Escudo vuelve a latir. Los números del duelo no cambian.
- **El jefe sigue donde se quedó:** si el jefe de una región se escapa (sin corazones), se guarda su fase y la vida que le quedaba (`progress.bossLeft`) y el siguiente intento empieza desde ahí; se olvida al ganarle. Antes un niño justito repetía el jefe entero varias veces. Los Guardianes ya tenían su revancha y su media prueba. La prueba del jefe (las 12 preguntas con nota) no cambia.
- **Al salvar una región:** la tarjeta dice «¡Sigue la aventura! Sigue el camino: …» y la flecha lleva al cartel de la región siguiente mientras no se haya empezado; si acepta un encargo, manda el encargo. «¡Has salvado Pradera Uno!» salía en todas las regiones: ahora «¡Región salvada!».
- **De paso:** «+0 Cifras» al acertar algo ya dominado con el tope del día lleno → «Ya lo dominas: hoy no da más Cifras». Las capas eran un rectángulo y en «¡Has conseguido!» parecían un bloque: ahora son estrechas arriba y con vuelo abajo.
- **Para más adelante (del debate):** un golpe guiado al volver a un jefe; 8 preguntas en el jefe de Infantil a 2.º; premio fijo al dominar una habilidad; icono de la región en la tarjeta; proponer parar al salvar una región.


## 2026-12-14 · Entrenamiento con Tecla: 3 golpes a la tapa y la escalera sigue a escondidas; sin «Saltar»

- **Contexto:** Luis vio la entrada nueva y pidió quitar «Saltar» de toda la entrada, y que el entrenamiento con Tecla (la prueba de nivel) fuera más fluido, dinámico y épico: «que no sean solo preguntas y siguiente», o llevarlo tras el primer mundo, o dejarlo en 3 preguntas. Debate de cinco perfiles simulados en dos vueltas (maestra, creador de juegos, diseño visual, psicóloga y un guionista creativo); acta en `/mnt/project-files/debate-entrada/entrenamiento/debate.md`.
- **Sin «Saltar»** en el prólogo ni «Ahora no» en el entrenamiento: la entrada es corta y es lo que engancha. Se quitan `ui/holdSkip.ts` y la marca del aparato `kalku:entrada-vista`.
- **Al principio, no tras el primer mundo** (unánime): serían 1–2 h fuera de su nivel justo cuando el niño decide si engancha, y se rompe el puente «¡No tenemos escudo!» → ganar el Escudo.
- **3 cuentas con Tecla** en la plaza gris del pueblo (no el prado verde). Cada una es un golpe: la chispa (estrella en Brote) vuela a la tapa, ¡CLONG! cada vez más grande, se pinta un tercio y un anillo azul devuelve el color a una cosa pequeña (el árbol, la fuente, las flores); las casas y la torre siguen grises, son la misión. Tras la 2.ª Tecla te pasa la tapa («¡Ahora tú!») y el último golpe es tuyo. Tecla se sienta («Uf. Ya no tengo edad. Quédatela: es tu Escudo») y a lo lejos se ve al Borrón con las campanas. Sin título, sin contador, sin «¡Bien!» ni pantalla de resultado; nunca «prueba», «nivel» ni «examen». Sin racha visible.
- **Fallar:** la tapa hace «¡Tonc!» y llega la pista; al 2.º fallo (antes al 3.º) la hacen juntos, la chispa sale de los dos y el tercio se pinta igual.
- **El nivel se sigue midiendo igual** (6 en Brote, 8 en Aventura, `placementLengthFor`): las 3 de Tecla y el resto a escondidas en la primera carta de los primeros combates (`placementRest.ts`, `progress.placementRest`). Cuenta solo a la primera y sin ayuda. No se da dominio provisional: `applyPlacement` nunca baja, y un acierto de suerte se quedaría para siempre. Si el niño deja el combate, sigue en el siguiente. Al completarse se aplica y el servidor la repite con todas las respuestas, como antes.
- **Descartado:** llevarlo tras la Pradera, la ola gris que vuelve y Tecla sujeta (se lee como reloj y mete prisa), contador de racha, «casi», el «¡boing!» al fallar.
- **De paso:** la muesca amarilla del Borrón eran cuatro cuadritos junto a la boca y parecían dientes: ahora son estrellitas pegadas arriba a la derecha. El retrato de Tecla en los globos tenía las gafas dibujadas como tres cajas (parecía tener tres ojos): ahora son dos cristales plateados.

## 2026-12-14 · La entrada, más dramática: el Borrón borra las casas del pueblo

- **Contexto:** Luis pidió una entrada más épica: que el Borrón vaya borrando el color de cada casa, que el niño le lance chispas haciendo cuentas y que la tercera casa sea el momento dramático, con más o menos dificultad según el curso. Debate de cinco perfiles simulados (maestra, diseñador de juegos, directora de arte, psicóloga infantil y un guionista creativo), dos rondas; acta en `/mnt/project-files/debate-entrada/casas/debate.md`.
- **Se mantiene:** pierde el mundo, no el niño. Sin reloj, sin bonus de rapidez, sin barra de vida, sin corazones; las cuentas no cuentan para el nivel. La tensión la pone el Borrón: mientras el niño piensa amenaza en bucle, pero no avanza.
- **Tres casas con vecino:** la panadería de Mía (naranja), la casa de Bruno (azul; el mismo carpintero que luego está triste junto al río) y la torre del reloj, donde duerme el campanero, un búho viejo y sordo. Orden de cada golpe: acierto → chispa amarilla → el Borrón se frota los ojos → el vecino sale contento con un cubo de su color → y solo entonces el Borrón borra la casa vacía (queda el contorno, gris, sin la ventana encendida). Nunca se borra nada tras un fallo.
- **Cuentas:** Aventura 4 (Mía, dos para Bruno, la torre), siempre un curso por debajo y la de la torre la más fácil (`coldOpenStrikes`). Brote 3, contar estrellas quietas (`coldOpenCounts`); si en 15 s no toca nada, Uni se ofrece a contar juntos.
- **Clímax (Aventura):** tras la torre, un segundo de silencio y «¡Que se borre TODO!»: tu chispa frena la ola y la tapa de Tecla la para en tu puerta. Un salpicón te deja el pijama gris (por eso Uni pregunta luego «¿cómo eras?») y te queda una gota de color en la mano. El Borrón se va con las campanas y tus muescas: «Me llevo las campanas… pero me has dejado marca.» **Brote:** sin ola; el Borrón se lleva las campanas rodando (¡DONG!).
- **Cierre:** Tecla, «Lo que sabes no se borra.»
- **Móvil en vertical:** la cámara se acerca y sigue la casa que toca.
- **Descartado:** borrar la casa del niño o a personas, cronómetro o cuenta atrás, chispa más grande por ir rápido, la barra de 999.

## 2026-12-14 · Remates de la entrada: los gestos uno a uno, la tapa en el Escudo, el gris amable y el recuerdo de aquella noche

- **Contexto:** tras fusionar la entrada nueva (#282), quedaban cuatro ideas apartadas en su debate. Se decidieron en otro debate de cuatro perfiles simulados (acta en `/mnt/project-files/debate-entrada/remates/acta.md`).
- **Sin patio de Tecla** (unánime): nada de pantalla de reglas ni combate de práctica. En el primer combate se enseña un gesto cada vez y cuando hace falta: el Escudo la primera vez que la criatura anuncia un golpe, si no la carta, y la Cadena cuando aparece. Ese botón late y los demás se apagan un poco (siguen funcionando). Globos más cortos (`first-battle-tip`, `first-battle-shield`).
- **La tapa en el botón Escudo:** el 🛡️ pasa a ser la tapa de olla de Tecla dibujada por código (`ui/lidIcon.ts`), con el color del Escudo y un detalle de forma por color (el color nunca es la única pista). En la entrada, solo la silueta a trazos. La goma y el Paraguas siguen con su icono.
- **Gris del mapa:** en Brote empieza en 0,45 en vez de 0,7 (a los 5 años el gris no puede apagar el mundo). Cuando baja al terminar un capítulo, Uni: «¡Mira, vuelve el color! Lo has hecho tú.» El rastro dibujado por donde se fue el Borrón, para más adelante.
- **El recuerdo de aquella noche:** se guardan en el aparato las dos cuentas de la entrada tal como se vieron («7 + 5», o las estrellas en Brote) y si hubo ayuda (`progress.coldOpen`). No se suben al servidor (`toServerRows` las quita; test en `progress.test.ts`) ni cuentan para el nivel. Al ganar al Gran Borrón, antes de Borroncito, una frase recuerda el esfuerzo, nunca la derrota ni un fallo; con ayuda se dice con verdad («con ayuda, sin rendirte»), sin «hoy, tú solo». Sin recuerdo (otro aparato, saltó la entrada), una frase sin números. Test: `coldOpenMemory.test.ts`.
- **Descartado o después:** el patio con muñeco y bellotas, flechas o manos que señalan, el rastro dibujado hacia el castillo, el color que vuelve zona a zona, sacar al personaje del filtro gris, y la hoja de cuaderno animada con el número que vuelve.

## 2026-12-13 · La entrada al juego: se empieza perdiendo, pero pierde el mundo, no el niño

- **Contexto:** Luis pidió una entrada más épica: historieta, un par de ejercicios nada más empezar y perder para dar ganas de revancha. El duelo del primer minuto (PR #193) nunca llegó a entrar, y el 11 dic se había quitado de Brote («lo primero que vive un niño de 5 años no puede ser perder», #259). Se decidió en un debate de cuatro perfiles simulados, como pide Luis: una maestra, un diseñador de juegos, una directora de arte y una psicóloga infantil (acta en `/mnt/project-files/debate-entrada/debate.md`, dos rondas). La psicóloga revisa su postura del 11 dic: lo que no puede pasar es que el niño sienta que ha fallado; que el malo gane la primera vez es como empiezan los cuentos.
- **Regla de fondo:** el niño acierta (solo o con Uni), se le dice, y aun así el Borrón se lleva las campanas porque todavía no hay escudo ni método. Nunca corazones, ni «has perdido», ni la derrota justo después de un fallo. Las dos cuentas no cuentan para el nivel ni para el dominio. Test: `firstRescue.test.ts`.
- **Orden:** portada → curso → tres viñetas → dos cuentas → el Borrón se va con las campanas → Tecla → personaje → entrenamiento → mapa. Todo va dentro del paso `prologue` (no cambia ningún guardado). Primera cuenta unos 20 s después de elegir curso (antes, 2–3 minutos).
- **Aventura (8–12):** de noche, delante de casa, en pijama (gris: aún no se te ve). Duelo con solo la carta: chispa (−12) y Rayo (−40) contra 999. Le dan, se los come y crece, pero la muesca se queda en su vida (que se vea que la cuenta sirvió). «¡Que se borre TODO!»: el hueco del Escudo está vacío; la ola de goma avanza y la tapa de olla de Tecla la para antes de tocarte (¡CLONG!). El panel de la cuenta se va antes del gomazo. El Borrón se va con las campanas y Tecla te da la tapa.
- **Brote (5–8):** sin duelo ni barra de vida, al aire libre y al atardecer (nada de ventana ni sombra a la hora de dormir). Dos rondas de contar estrellas (de 3 a 5, nunca el mismo número seguido): la primera enciende a Uni, la segunda le hace cosquillas al Borrón. Si no es, se cuentan juntos. El Borrón, redondo y sin temblores, se lleva las campanas flotando. A los de 5–8 no se les «borra el color»: Uni solo dice «Con tanto gris casi no te veo».
- **Tecla dice la verdad:** sin ayuda, elogia lo que hizo («Dos cuentas bien hechas, y delante de eso»); con pista o ayuda, que siguió aunque costaba. Nunca «tienes buena cabeza» (elogiar la capacidad da miedo a fallar después).
- **Entrenamiento más corto (cambia una regla de producto):** la prueba de nivel pasa de 10 cuentas a **6 en Brote y 8 en Aventura** (`placementLengthFor`; tests en `placement.test.ts` y `validate.test.ts`). El juego le dice al servidor cuántas eran (`length`, de 6 a 10; un cliente antiguo sigue con 10). Fuera «Ejercicio 1 / 10»: una tapa de olla en gajos que se pinta **por cuenta hecha, no por acierto**, y siempre se entrega entera. Al fallar del todo, Tecla: «Esa la aprenderemos juntos».
- **«Saltar»** del prólogo se mantiene pulsado un segundo, con un anillo que se llena (un niño de 6 años toca todo lo que brilla). Con el teclado salta al momento.
- **Revancha sembrada y pagada:** el Borrón dice «Volveré»; el primer rescate devuelve «una chispa menos para el Borrón»; en el Gran Borrón de Pradera Uno vuelve su frase («¿Más chispas sueltas?» / «¿Me traes más estrellas?»), Uni recuerda que aquella vez no había escudo, su golpe fuerte se anuncia «💥 ¡Que se borre TODO!» y al pararlo sale «¡Esta vez sí!». El primer combate del mapa ya no puede quitar el último corazón (tutorial).
- **Para más adelante:** el patio de Tecla para enseñar Cartas, Escudo y Cadena con un muñeco y bellotas; el rastro gris en el mapa que recupera color; el recuerdo de las dos cuentas de aquella noche al ganar al Borrón; la tapa dibujada en el botón Escudo en vez del emoji.
- **Riesgo apuntado:** Brote se apoya en la voz y muchas tabletas de escuela no traen voz catalana; todo lo del primer minuto se entiende también por la imagen. Ya estaba entre las preguntas para Paula.

## 2026-12-11 · La escuela: Guardián en papel, palabras de Esfer@, frase para casa, carta a casa y camino de clase (#266–#269)

Ideas votadas «Entran» del debate de cuatro (`debate-historia-online/debate.md`, tabla del punto 4 y puntos 18–19 de «Escuela»). Las dudas que no cerraban las issues se decidieron en un debate corto entre una maestra de 3.º que pasa notas a Esfer@ y una psicóloga infantil de comunicación familia-escuela simuladas (`/mnt/project-files/debate-historia-online/debate-escuela.md`, seis dudas). **Nada nuevo se guarda de ningún niño:** sin migraciones.

- **Guardián en papel (#266, `paperExam.ts`, página `/papel`):** código de hoja de cuatro cifras (la semilla); hoja A y hoja B (código + 1) para que el de al lado no copie. Las 12 preguntas salen igual que en el juego: la cola del castillo y cada pregunta desde la semilla de la prueba (`examExercise`). **Cambio en el combate:** las preguntas del Guardián ya no tiran una semilla suelta cada una, salen de la semilla de la prueba (`examQuestionSeed`), así una prueba y una hoja con el mismo código son las mismas cuentas; el servidor las valida igual. Hoja del niño «La prueba de…», nunca «examen», sin nota ni tiempo y con hueco grande. Plantilla con soluciones de A y B, regla de corrección (bien a la primera y sin ayuda) y tabla 11–12 AE, 9–10 AN, 6–8 AS, 0–5 NA (sale de `levelFor`, 90/75/50 %). «A su nivel»: el docente marca habilidades del castillo y la cola usa la regla de «a mi ritmo»; la hoja se ve igual. El resultado del papel **no** entra en Kalku (sería un dato nuevo).
- **Palabras oficiales (#267):** el informe del docente dice código y palabra («AN · Assoliment notable · 75 % (9/12)»), con leyenda en el orden de Esfer@ (AE, AN, AS, NA). En castellano: Logro excelente / notable / satisfactorio / No logro, con los mismos códigos. Sin prueba es «—», nunca NA. Tabla «Para Esfer@» con solo los códigos y «Copiar la tabla» (texto con tabuladores al portapapeles del aparato; no se envía a nadie); «a mi ritmo» con asterisco. Orden de alumnos: alfabético por apodo (Kalku no sabe apellidos). **La familia no ve las palabras oficiales:** sigue con «Todavía no».
- **Frase para casa (#267, `effortLine.ts`):** una frase de esfuerzo en segunda persona al principio del informe de la familia («Léesela a Leo: “Hoy has insistido con las restas.”»). Sale de lo que ya lee la familia de `progress` (dominio, intentos y `updated_at`): del último día jugado (hora de Madrid), la habilidad con menos dominio. Hoy / esta semana / la última vez; si nunca ha jugado, no sale. Regla `COMPARES` (es/ca) con test: nunca compara ni lleva números.
- **Carta a casa (#268, `homeLetters.ts`):** una por castillo, igual para toda la clase (sin nombres ni notas): tres líneas de lo aprendido, un juego sin pantalla de 10 minutos con cosas de casa (sin comprar nada), una pregunta sobre cómo lo hace, «si un día no puede ser, no pasa nada» y «no hace falta ningún aparato». Media hoja A4, dos por hoja con línea de cortar; copias en ca, en es o una de cada. Desde el panel docente («Papeles para el aula», sin cuenta) y desde «Para adultos» (la misma página en otra pestaña).
- **Camino de clase (#269, `classRoute.ts`):** por castillo, los pasos de la historia desde el castillo anterior (el último de la región se lleva lo que queda hasta su jefe, que se juega en los aparatos), con minutos por tipo de paso en datos (`ROUTE_MINUTES`, estimados; se miden en el piloto), en sesiones de 25 minutos como mucho que empiezan con la escena de la semana. Hoy: Sumas 65, Restas 69, Decenas 67, Tablas 86 y Reparto 85 minutos; test entre 60 y 90. Extras en lista (chispitas, medallas, encargos, secretos, revancha, álbum, casa…). **No cambia el juego:** es una guía; el juego es el mismo para todos (#261). Guía en `/papel` (pantalla e impresa) con «Proyectar en la pizarra».
- **Escena de clase (#269):** botón «Escena de clase» en el modo pizarra (y `?pizarra&escena=castillo:sesión` desde la guía): castillo → sesión → escena, globos enteros en letra muy grande con retrato, los pasa el docente (botón, espacio o flechas), una sola voz (la del ordenador del aula, se puede apagar) y aviso claro si no hay voz en ese idioma. Brote o Aventura (por defecto Aventura, para 3.º). `{apodo}` → «Calculista». Lo elegido se recuerda en el aparato del aula (`kalku:pizarra-escena`). Los aparatos de los niños no cambian.
- **Pendiente para Paula:** comprobar que la tabla «Para Esfer@» le sirve tal cual y cómo la ordena; que los Chromebooks del aula tengan voz catalana; los minutos de verdad de cada camino en el piloto; y revisar el catalán de las cartas y los juegos sin pantalla.

## 2026-12-11 · Remate del duelo: manías, rescate exacto, el Guardián que pregunta, sentir el golpe y combate sin huecos (#213, #215–#218, #265)

Las dudas que no cerraban las issues ni el debate del 9 dic se cerraron con un debate corto entre una maestra de 2.º y un diseñador de combates simulados (`/mnt/project-files/debate-duelo/debate-remate.md`, nueve dudas).

- **Manías (#216, `manias.ts`):** Sumus salta por la recta, Restus se esconde en la nube que no da lo mismo, Multiplus crece según su tabla, Repartus se parte en trozos iguales, Problemus cuenta una historia y se elige la operación sin calcular, los Tachones se ordenan de menor a mayor (formato, generador y tests; aún no luchan). Números del nivel del niño, con semilla. **La manía es el golpe del turno** (`DUEL.hits.mania = 1`): el botón ocupa el sitio del Escudo, tres intentos con pista (los de número pasan al teclado tras el primer fallo; nubes y operaciones se tachan). Pillada: para el golpe, le hace 10 y, a la primera, +1 casilla. Si no, −1 ♥ como un ataque sin parar (la regla de siempre). Turno 2 y luego cada 3; nunca en el jefe, el Guardián, una prueba ni el rato de clase. Una manía inofensiva bajaba los viajes a Olivia del descuidado de 3–4 a 1–2 y rompía el test.
- **Rescate exacto (#215, `rescueSpark.ts`):** con el 25 % de vida o menos, rescatar es construir su chispa justa tocando piedras: Brote 4 piedras y 2 sumando; Aventura 5 piedras, 2 o 3 sumando o 2 multiplicando si sabe tablas. Varias soluciones; pista de cuánto falta o sobra; tras dos fallos, Uni ilumina una forma (gasta comodín) o «ver cómo se hace» acaba el turno sin efecto. +1 ♥ como antes.
- **Manías y rescate no tocan dominio, XP ni Cifras:** el servidor aún no sabe corregirlos; se contarán cuando pueda regenerarlos por semilla.
- **El Guardián ataca con su prueba (#217, `guardianDuel.ts`):** sus 12 preguntas con nota son su ataque (en el panel solo la cuenta y el teclado, sin Uni: tras dos fallos, «ver cómo se hace» sin gastar). A la primera: campana y le rebotan 6. Con ayuda la para; sin resolver, nada: **nunca quita corazones**. Un turno libre (cartas, Chispómetro, artilugios y sus golpes) cada dos preguntas, en las dos bandas. Fases atadas a las preguntas: si se le rompe la defensa antes, las que faltan son de remate; si se acaban y aguanta, turnos libres hasta romperla. Todos contestan las 12. La nota no cambia. «A mi ritmo» sigue igual (mitad a la sexta respuesta, pasar tras la duodécima).
- **Calibración del Guardián:** `GUARDIAN.phaseHp` 36 → 48 y `perfectBounce` 6. Con el kit esperado, quien acierta el 40 % gana del 73 al 90 % según cómo juegue (antes, del 56 al 63 %) y del 70 al 85 % gana el 98–100 %. Los tests de los castillos cambian de ventana: 40 % con el kit esperado entre el 60 y el 90 %; sin salas entre el 50 y el 80 %; revancha, nadie necesita más de 6 intentos (antes 5).
- **Sentir el golpe (#213, `hitFeel.ts`):** el número de la respuesta vuela del panel a la criatura y se convierte en el daño; a la primera, dorado, destello, parón de 60 ms y una nota que sube con la racha. Cada familia encaja el golpe a su manera; tres estados de la criatura (entera, tocada 💦, a punto 💫); el remate, medio segundo a cámara lenta y la criatura recupera el color. Fuera «+N Cifras» de la línea de acierto. Resumen al acabar («Has resuelto 7 cuentas, 5 a la primera.» y, de 8 a 12, «Lo que más: …»), que Uni lee con la voz automática (siempre con 🔊). Con «reducir movimiento», nada de vuelo, parones, destellos ni cámara lenta.
- **Topes en la CI (#218, `duelCaps.test.ts`):** 4–6 cuentas por combate de media (nunca menos de 3 ni más de 8 por política), al menos el 55 % de lo que aprende, viajes a Olivia (cuidadoso ≤0,5; descuidado de 2 a 5 cada 10 min), la manía en el 80 % de los combates de 2 turnos o más, y todos los Guardianes. El jugador simulado juega manías y Guardián con las mismas funciones que la escena.
- **Combate y prólogo sin huecos (#265, `battleLayout.ts`):** en horizontal el combate se ve al mismo tamaño que en 480 × 270 y lo que sobra es cielo y suelo; en vertical, 270 de ancho fijo (también con el teclado abierto, para que nada cambie de tamaño). Con el teclado abierto en vertical se quitan el Chispómetro y los letreros de la criatura. El prólogo enseña la viñeta entera y su fondo llega a los bordes.

## 2026-12-11 · Cómo lo siente el niño: burla, primer minuto, Brote limpio, docente, «a mi ritmo», Uni y nombres (#258–#264)

Correcciones 13 a 20 del debate de cuatro (`debate-historia-online/debate.md`, 10 dic). Las dudas de diseño se cerraron con un debate corto entre una maestra de 1.º, un psicólogo infantil, una diseñadora de juegos y una lingüista de catalán simulados (`/mnt/project-files/debate-historia-online/debate-correcciones.md`, ocho dudas).

- **La criatura no se burla (#258):** al fallar hace su gracia sin mirar al niño (estornuda, se da la vuelta o mira una estrella; al azar con semilla), nunca se acerca ni tiene sonido propio. Al escaparse se va trotando, sin reírse. Los textos dicen «Todavía no. Prueba otra vez.» / «Encara no. Torna-ho a provar.».
- **Primer minuto en Brote (#259):** el Borrón pasa volando y se va (sin temblor ni cara a cara) y el prólogo acaba con una quinta viñeta que se juega: contar de 3 a 5 estrellas y tocar el número entre tres botones de 76 px. No se puede fallar: si no es, se cuentan juntos una a una y se vuelve a tocar. No se guarda nada. Aventura no cambia y se queda su duelo épico (`coldOpenDuel('older')`, en `firstRescue.ts`, para cuando entre #193). Las cuatro líneas del prólogo siguen siendo cuatro en las dos bandas.
- **Combate de Brote limpio (#260):** de unos 15 elementos a 7 (personaje, criatura con su vida, bocadillo, corazones, Chispómetro, tres botones y Ajustes). Fuera el marcador (nivel, Cifras, diamantes y dominio), el aviso repetido en el panel, «¿Qué haces?», el nombre y la debilidad escritos al lado, el cartel de comodines al empezar, las Cifras al acertar y los carteles de racha, tope y misiones (las misiones se cuentan al volver al mapa). El aviso sale una vez, en el bocadillo, con lo que quita («−1 ♥»).
- **Ganar un castillo en Brote:** un solo momento con una cosa en la mano: «Ya tienes el Sello de la Suma» y lo que hace su poder. La mejora del botón, los artilugios y las estrellas de la prueba se enseñan luego en casa; mientras, «Mi casa» brilla. Los artilugios entran en la mochila al momento (para el combate siguiente); solo el «¡Has conseguido…!» espera. La bici de Bruno sigue llegando en el mapa.
- **Lo que abre el docente (#261):** se ve igual para toda la clase. Regla de textos `SINGLES_OUT` («abierto por tu maestra», listas de «pendientes», «te has saltado», «vas atrasado») con test sobre todas las escenas y toda la interfaz. Quien se salta un castillo ya recibía su mejora con `withCastlesSoFar`; ahora lo fija un test y en Brote se lo enseñan en casa. Más adelante, el aviso a la clase será «¡Tecla ha abierto un camino!».
- **«A mi ritmo» (#262):** un sí/no, sin motivo ni diagnóstico. Lo enciende el docente en la fila del alumno (columna `class_students.own_pace`, migración `20261211100000_a_mi_ritmo.sql`, con `set_student_own_pace` y `my_own_pace`) o la familia en «Para adultos» (en los ajustes de la partida). Por fuera se ve igual. Cambia: voz siempre; la prueba del Guardián se puede partir en dos mitades (a la sexta respuesta, «Descansar» guarda lo hecho en la partida y la próxima vez se sigue por la séptima, con el Guardián en su segunda fase); la prueba sale de lo que ya ha practicado (a su nivel) y el informe del docente lo dice; el Guardián no bloquea (con las doce respuestas hechas, «El Guardián te deja pasar», como un castillo saltado); y el golpe no quita corazones («¡Uf!»). La política de privacidad sube a la 0.9 para contarlo.
- **Las tres cosas de Uni (#263):** caritas tras un combate (como pronto a los 5 minutos, cada 10 o tras escaparse una criatura); la triste ofrece parar, una suma fácil o respirar con el globo. Detector de frustración: 3 fallos de menos de 4 s seguidos u 8 toques en 2,5 s → una cuenta más fácil para elegir y una victoria fácil (la criatura queda para rescatar); una vez por combate y nada se guarda. Campana de parar a los 15 min de juego en Brote y a los 30 en Aventura (solo cuenta el rato con la pestaña a la vista), en el primer buen sitio del mapa, con lo hecho hoy; «Un poco más» la vuelve a tocar a los 10 o 15. Regla de textos `MISSES_YOU_SADLY`: nadie te echa de menos con pena.
- **Nombres (#264):** «Castillo de la Balanza» pasa a «Castillo del Mercado» / «Castell del Mercat» (la Sala de la Balanza se queda). La hora en catalán se dice con quarts también en 2.º («dos quarts de deu», nunca «i mitja»): `clockPhrase`. Filtro de apodos con animales y adjetivos que se usan para insultar en el patio (es y ca, con plurales); el animal secreto «Ballena» pasa a «Delfín» con el mismo id (sin migración).
- **Pendiente para Luis:** el contrato de encargo del centro (`docs/legal/`) no menciona aún el sí/no de «a mi ritmo»; que lo mire el abogado (aunque no guarda motivo, podría leerse como dato de necesidades educativas).

## 2026-12-11 · Los corazones solo se pierden por no parar el golpe

- **Decidido por Luis** el 10 dic por la noche, en la tarjeta «¿Cambiamos cuándo se pierde un corazón en el combate?» (chat del proyecto, `cmsg_0169JnDFtssE6LSgXpBw9Jow4LxF1EuSHUEi1FJY44LumM`, desde el hilo del debate de cuatro `cmsg_0169JnDFtssE6LSgXpBw9JowQRBaEsjakPnS8iprgeV95G`; eligió «Solo si no paras el golpe»). Sustituye a «si no sale ni con Uni, se pierde un corazón» y a «nunca dos castigos en un turno», del mismo día (entradas de abajo).
- **Por qué** (acta `debate-historia-online/debate.md`, corrección 12): perder justo después de que Uni te enseñe fabrica indefensión («haga lo que haga, pierdo») y choca con «fallar nunca quita nada». Un castigo funciona cuando lo ves venir y pudiste evitarlo, y el golpe anunciado lo cumple. Si un niño acierta poco, lo arregla el motor bajando la dificultad.
- **Cómo:** fuera `DUEL.unsolvedHit`, `unsolvedHearts` y `turnHeartLoss`. Sin resolver ni con Uni, Uni enseña cómo se hace y el turno sigue sin perder nada. Lo demás de los corazones no cambia: Olivia cura, el portero cura antes del Guardián, subir de nivel cura 1.
- **Números:** quien acierta el 40 % y lee a la criatura vuelve a ganar del 84 al 95 % de los combates normales (con la regla anterior, del 60 al 69 % de 8 a 12). El test vuelve a pedir el 80 %. El jefe y el Guardián no cambian, porque ahí la regla ya no se aplicaba.

## 2026-12-11 · Pulido del mapa grande: aviso, móvil en vertical, rincones y jugador simulado (#252–#255)

Debate del pulido (`/mnt/project-files/debate-mapa/debate-pulido.md`, maestra de 1.º y diseñador de niveles simulados). Cierra tres preguntas abiertas de la parte 3.

- **Aviso «¡El mapa ha crecido!» (#252):** sí, una vez por partida, con dos globos de Uni («no has perdido nada» y «toca Mapa») y el botón «Mapa» brillando hasta que se toca. La partida guarda `mapVersion` (1 = mapa de antes del hito 13, 2 = el grande); sin ella se entiende 1. Se marca como visto antes de enseñarlo y no sale a quien no ha hecho la prueba de nivel. Quien empezó el 10 o 11 de diciembre sin `mapVersion` también lo verá una vez: se acepta.
- **Escondidos:** se quedan las **20 Cifras**. Menos que un cofre de medalla (30) y muy lejos del tope diario (150); 240 en toda la partida como mucho.
- **Chispitas:** se mantiene la fórmula sin tope a 20. Pradera 12, **Bosque 22** (una más, la del rincón), Montes 15 y Lago 23.
- **Móvil en vertical (#253):** el lado corto de la pantalla enseña siempre 270 píxeles del mundo y el largo lo que quepa (como mucho 2,4 veces): sin bandas negras de pie ni tumbado. El combate sigue en 480 × 270. Fuera el cartel de «gira el móvil». La tarjeta del encargo y los corazones van en una columna arriba a la izquierda, para que nunca se tapen.
- **Rincones (#254):** uno por región en la esquina que quedaba vacía: prado de flores (Pradera), charca (Bosque) y corro de piedras (Lago). Claro de 5 × 5 con una chispita, unido al camino por un sendero de como mucho 24 casillas, como ramal sin salida (no cambia distancias entre lugares), lejos de atajos y escondidos y a menos de 15 s de la entrada, un lugar o una posta (test). Están como dato (`nooks` en `regions.ts`).
- **Grieta del túnel:** más oscura y con borde claro y piedrecitas; se ve si se mira, sin brillo ni flecha.
- **Jugador simulado (#255):** no era el puzle de Bruno. El guion pulsaba «Seguir explorando» en vez de «¡Listo!», y en el juego el héroe se quedaba quieto para siempre si se salía del mapa a mitad de un paso. Arreglados los dos; además, tocar a alguien que está al lado habla con él.

## 2026-12-10 · Un mundo más grande, tercera parte: atajos, escondidos, regiones grandes y criaturas por barrio (#237–#242)

Debate de la parte 3 (`/mnt/project-files/debate-mapa/debate-parte-3.md`, maestra de 1.º y diseñador de niveles simulados).

- **Tamaños (#239–#241):** el Bosque mide 96 × 60 por dentro, los Montes 48 × 96 y el Lago 96 × 64 (con el borde, 104 × 68, 56 × 104 y 104 × 72). Bosque y Montes tienen colina (los Montes, dos niveles); el Lago no, para no quitarle las islas. La regla de la escalera a la vista se generaliza: desde cada borde de lo alto hay una escalera a media pantalla (en los Montes se acepta que falle hasta un 10 % de semillas al azar; la de verdad la cumple). Las postas quedan a 15–30 casillas de los lugares en todas las regiones (las puertas cuentan como camino y, si no hay trozo recto, vale una curva). La hierba alta a más de 60 casillas de una posta o de la casa del corazón se corta.
- **Atajos con sello (#237):** dos por región, uno con la herramienta de la región y otro con una de más adelante (en el Lago, los tablones, porque aún no hay región después). Se buscan entre todos los pares de sitios (entrada, lugares, postas, sitios de la historia y salidas): el tramo de agua (hasta 4 casillas) o de barranco (2 de frente o 1 de lado) que más ahorra, con un 30 % **y** 10 casillas como poco, medido al acabar el mapa. Puede quitar hasta 2 árboles o rocas a cada lado para aterrizar. En la Pradera y los Montes son de agua: con tantas escaleras, una cuerda nunca ahorraba un 30 %. Ninguno hace falta (test: con todos cerrados se llega a todo).
- **Abrir un atajo:** se choca contra él desde una punta o se toca. Sin la herramienta, un globo dice cuál falta; con ella, una sola vez, el reto de siempre de esa herramienta (elegir o trepar). Queda abierto en la partida (`shortcuts`).
- **Secretos escondidos (#238):** por región, 2 a la vista (el Lago gana el del faro, con la «Gorra de farero / Gorra de farer») y 3 escondidos: árbol hueco, mirador, cascada (en los Montes, un pino hueco) y túnel. El escondite es un hueco de 3 × 3 dentro de un bloque de árboles o rocas con un solo paso que parece lo de alrededor; el túnel une dos bocas de roca (o de árboles si no hay) a 6–18 casillas que andando quedan 24 casillas más lejos. Cofre o primer paso por el túnel: **20 Cifras**, menos que un cofre de medalla. Se guardan en `hidden`.
- **La veleta:** solo en Aventura (8 a 12), la pantalla de mapa tiene cuadrícula de medias pantallas (15 × 8, columnas A, B… y filas 1, 2…) y la veleta dice la casilla del siguiente escondido que falta. En Brote, nada nuevo que leer. En los dos sale «Escondidos: n de 3».
- **Criaturas (#242):** como mucho 3 por barrio y 6 en el mapa a la vez, y cada una se queda en su barrio.
- **Chispitas (#242):** una por cada 200 casillas que se pisan, entre 12 y 20, más una en cada media pantalla que se quedaría sin nada (Pradera 12, Bosque 21, Montes 15 y Lago 23). Están como dato en `SPARKS_BY_REGION` y se colocan con los atajos cerrados. El ancla de la misión de contar de Rizo pasa a `muelle-lago` (dx 12, dy 6), porque en el Lago grande ya no cabía.
- **Pendiente (preguntas para Luis):** el aviso «¡El mapa ha crecido!» para quien ya jugaba (no se ha hecho), las 20 Cifras de un escondido, la herramienta del segundo atajo del Lago cuando haya región siguiente y si pueden pasar de 20 chispitas.

## 2026-12-10 · Un mundo más grande, segunda parte: río, colina, postas y Pradera de 72 × 48 (#233–#236)

Actas: debate del mapa (`/mnt/project-files/debate-mapa/debate.md`), del Guardián (tema 4) y debate de la parte 2 (`debate-mapa/debate-parte-2.md`, maestra de 1.º y diseñador de niveles simulados).

- **Pradera Uno mide 72 × 48 por dentro** (no 84 × 56): solo crece si el piloto muestra que los de 1.º no se pierden. La isla del castillo sube un poco para que ningún tramo pase de 15 s.
- **Un río por región** (en los Montes, un arroyo de una casilla), con 2 puentes puestos a propósito lejos de los otros cruces y un vado de piedras. Los puentes y el vado se ponen solo donde sus dos orillas se unen al camino por tierra, para no crear puentes sin querer. El río se lleva las charcas de su orilla.
- **Una sola colina, solo en la Pradera**, con un nivel: barranco con cara de dos casillas al sur, suelo seco arriba, y como poco dos escaleras, con una siempre a media pantalla (15 × 8) de cualquier casilla de lo alto. Uni lo explica una vez por partida. Los demás tendrán alturas cuando crezcan.
- **Postas de Uni**, una por barrio, en un trozo recto del camino: se encienden al pisarlas (se guardan en `posts`) y desde la pantalla de mapa se viaja gratis a las encendidas. A 15–30 casillas andando del lugar más cercano (en las regiones que aún no han crecido, lo más lejos posible sin pasar de 30) y elegidas para que la hierba alta quede cerca de una posta o de la casa del corazón (60 casillas en los mapas de verdad).
- **Andar la historia:** 15 s por tramo para todos y 3 min por región como mucho. El «1,5 min como poco» del acta se cambia por «la historia pasa por todos los barrios, cruza el río y sube la colina»: no se alarga nada a propósito (test en `walking.test.ts`).
- La flecha apunta primero al puente, al vado o a la escalera del camino. Una posta cuenta como «algo que descubrir» en su media pantalla; si una media pantalla no tiene hierba corta, la chispita puede ir en hierba alta.

## 2026-12-10 · Castillos que se andan por dentro

- **Contexto:** idea de Luis: «un mapa dentro de los castillos, ir consiguiendo las llaves y que se abran puertas que desbloquean secciones». Pidió un debate de una profesional de videojuegos, un profesional de educación y una persona creativa (subagentes Opus 5.5 high, dos rondas, con un prototipo de cinco planos). Acta en la carpeta del proyecto (`debate-castillo-dentro/debate.md`). Decidido en modo autónomo tras el debate; el detalle está en [CASTILLOS.md](CASTILLOS.md).
- **Sí al castillo que se anda, con una crítica dura:** los cinco planos del prototipo eran el mismo castillo con otra ropa. Ahora cada castillo tiene su forma y su verbo de abrir: anillo con puertas (Sumas), torre con rastrillos (Restas), galería de columnas con puentes (Decenas), terrazas en zigzag con escalas (Tablas) e islas con compuertas (Reparto).
- **Siempre se lee igual:** la primera llave a la izquierda de la entrada y las demás como las agujas del reloj alrededor del trono; en la torre y las terrazas, cada llave más arriba. Una alfombra va de la entrada al trono. Un niño de 6 años no tiene que orientarse: la dificultad está en pensar (regla del hito 11).
- **Lo que duerme se ve:** la manta gris del Borrón respira y lo que duerme lleva «Zz». Cada llave abre la sección siguiente en **un solo momento** (1,5 s la primera de un castillo, 1 s las demás, se salta con un toque) y lo de dentro recupera color y números.
- **Una cosa contable por sección** (ramos, escalones, cajas de diez, bancales, canales) que despierta con su número y **sale dibujada en la pista** del castillo: en Brote desde la primera pista y en Aventura desde la segunda, solo si la cuenta es de su tipo y se pide el resultado. El dibujo nunca enseña la respuesta.
- **Andar poco y nunca perderse:** botón «Ir» de 64 px para todas las edades, con Uni volando delante; como mucho 20 casillas por tramo y menos de 20 s todo el castillo; al volver otro día, «Lo que llevas despertado» (menos de 2 s) y se aparece al principio de la sección que toca.
- **Cerraduras del trono como un dado** que cuentan al encenderse (1-2-3-4, 3-2-1-0, 10-20-30-40, 3-6-9-12). En el trono, quienes dieron las llaves miran al Guardián: **nunca reaccionan a un fallo**, solo celebran al ganar.
- **Para clase:** el panel solo se abre con quien lleva el «!» o al tocar; zona de toque de 3 × 3; un globo pequeño al chocar; candados con su símbolo en el plano. Una llave cabe en una sesión (12 cuentas como mucho, con test).
- **Descartado:** bloques que se empujan, palancas, laberintos, oscuridad, carteles que hay que leer, monedas por el suelo y un «Ir» solo para pequeños. **Para después:** el Tachón que huye, huellas de Nora, la torre con pisos de verdad y castillos con dos alas.
- **Ojo:** el profesional de educación del debate es simulado. Antes de dar por buena la versión de Brote, que la vea una maestra de 1.º de verdad (el piloto con Paula).

## 2026-12-10 · Un mundo más grande, primera parte: borde, barrios, vueltas, paisajes, una capa de suelo y mapa guardado (#227–#232)

- **Contexto:** acta del debate del mapa del 10 dic (`debate-mapa/debate.md`, apartados 3 a 6, en la carpeta del proyecto). Se hacen #227 a #232; el río, las alturas, las postas de Uni, cambiar el tamaño de las regiones, los atajos, los túneles y las criaturas por barrio (#233–#242) quedan para después, pero los datos ya tienen sitio para ellos (capas en `generateRegion`, barrios con id y paisaje).
- **La parte de dentro no cambia de tamaño; el borde se añade alrededor (#229).** Cada región gana un marco de 4 casillas por lado (`BORDER_TILES`): los 3 anillos de fuera no se pisan nunca (bosque, mar o montaña, según el lado: `RegionSpec.border`) y el de dentro hace la orilla irregular. Pradera, Bosque y Lago pasan de 60 × 40 a 68 × 48 y los Montes de 30 × 64 a 38 × 72. Los datos (lugares, entrada, anclas de la historia, centros de los barrios) siguen escritos en casillas de la parte de dentro: el mapa los mueve 4 casillas. El terreno de dentro (`generateTerrain`) sale igual que antes con cualquier semilla.
- **Caminos de salida (#229):** el de la entrada y uno por cada región vecina cruzan el borde hasta el final del mapa. Al final hay un cartel: si la región ya está abierta, pararse en él lleva allí (como los carteles de la historia, con `travel`); si no, dice «Camino a Valle del Mercado · Aún está cerrado.» (es/ca). El Lago tiene una salida al Valle del Mercado, que aún no existe (`UPCOMING_REGION_NAMES` en `districts.ts` de content).
- **Barrios (#232):** 3 por región (4 en el Lago), cada uno con su paisaje y su mezcla (`RegionSpec.districts`): parte que se tapa con árboles o rocas, hierba alta y flores; en los huertos, árboles en hileras. Cada casilla es del barrio con el centro más cercano, con el borde ondulado por ruido. Los nombres, es/ca, están en `packages/content/src/districts.ts` y salen en la pantalla de mapa en un sitio que no tapa los lugares; la hierba del mapa pequeño toma el color del suelo de cada barrio.
- **Espesar nunca alarga lo que se anda (#205):** antes de tapar, se guardan los caminos más cortos entre la entrada, los lugares, las puertas, las salidas, el jefe y los sitios de la historia (`keep` en cada región: medallas, secretos y piedras, copiados de content) y esos no se tapan. Un test de content comprueba que cada ancla de medalla, secreto y piedra está en `keep`. **Si se añade un ancla nueva lejos de los caminos, hay que añadirla a `keep`.**
- **Vueltas (#231):** en cada barrio sin vuelta se une un trozo de camino con otro que pasa cerca en el mapa pero lejos andando, sin cruzar piezas, el borde de fuera ni el agua (en el Lago, sí, con pasarela). Cuenta como vuelta del barrio si un tercio o más de lo que rodea es suyo. Se pisa entre el 50 y el 60 % de la parte de dentro (medido sin el borde: con él, el 39–45 % del mapa entero). Ninguna punta del camino acaba en nada.
- **Paisajes (#230):** 13 paisajes con 4 suelos (verde, oscura, seca, nieve), 9 formas de árbol (redondo, pino, pino nevado, frutal, abedul, roble, sauce, arbusto, juncos), 8 adornos y 3 piedras, todos por código con las reglas de siempre (`landscapes.ts` de art). Dos o tres formas de árbol por paisaje y cuatro o más por región.
- **Una sola capa de suelo (#228):** el tileset del suelo (todos los paisajes) y el del agua (3 imágenes, una por fotograma) van en un solo tilemap; el agua se anima cambiando la imagen de su tileset. Antes eran 3 copias del mapa entero.
- **Mapa guardado (#227):** cada región se genera una vez por sesión (`regionMaps.ts` del juego, solo en memoria). Generar un mapa de 96 × 64 tarda unos 21 ms en Node (test: menos de 50); se ha acelerado el generador (orden por ruido con claves, montículo con arrays tipados) sin cambiar el resultado.
- **Cambia el mapa de todos:** los mapas siguen siendo iguales para todos con su semilla, pero distintos de los de antes; las chispitas y las criaturas cambian de sitio. Las partidas guardadas siguen valiendo (las anclas de la historia van con los lugares); la posición guardada del personaje en el mapa no se guarda entre sesiones.
- **Herramientas:** `npm run capturas-mapa -w @kalku/game` (cada región entera, la vista en 1280×720, 844×390 y 390×844 y la pantalla de mapa) y `npm run rendimiento-mapa -w @kalku/game` (procesador 4× más lento: 60 imágenes por segundo al andar en las cuatro regiones). El informe de cada región sale en `mapReport.test.ts` de content.

## 2026-12-10 · Misiones con historia: para quién es cada una, globos cortos y el Cero

- **Contexto:** Luis pidió pasar al juego las historias del guion de 3.º (castillos por fuera, campanas por dentro). Debate simulado de una guionista de animación infantil y un maestro de 3.º, con los diálogos medidos: acta `debate-misiones/debate.md` en la carpeta del proyecto. La historia entera, misión a misión, queda en [MISIONES-3.md](MISIONES-3.md). Decidido en modo autónomo tras el debate.
- **Diagnóstico:** los Montes y el Lago repetían el molde de Pradera (3 objetos → 3 luces → acertijos → jefe) sin decir para quién eran las luces; el Bosque obligaba a volver a «contárselo a Olma»; los cinco porteros daban el truco del escudo con la misma frase; 12 globos de Brote y 18 de Aventura pasaban de 20 palabras.
- **Cada misión de ayudar dice para quién es.** Los pasos de puzle, objetos, luces y saltos llevan `helps` (el personaje) y `why` (la escena que lo cuenta); `validateStory` falla si falta. Al empezar el paso suena su escena `why` (si no acaba de sonar) y la tarjeta de misión enseña «🙋 Olma · ¿por qué?» / «🙋 Olma · per què?»: al tocarlo se vuelve a oír. Sin «Para», que en catalán pediría el artículo («per a l'Olma»).
- **Historias nuevas en las tres regiones**, en los dos tonos y los dos idiomas: en el Bosque las crías que no encuentran su madriguera (se quita el paso «Cuéntaselo a Olma»: los guardados que estaban ahí pasan a buscar a Cuco, sin perder nada; `STEP_RENAMES` y `LEGACY_STEPS`); en los Montes los muelles de la puerta de la Fortaleza y las marmotas dormidas que despiertan con los cristales; en el Lago los mimbres de la cesta de Remo y Nácar perdida en la cala. Cada luz y cada objeto tiene su frase a mitad (`beats`).
- **Reglas de escritura con test** (`test/storyMissions.test.ts`): como mucho 20 palabras por globo en Brote y 22 en Aventura, en castellano y catalán; 5 globos por escena y 4 antes de una misión; quien pide la misión sale en los dos primeros globos; el catalán no dice «a per»; cada portero da el truco del escudo a su manera. El prólogo queda fuera: lo rehace el PR del primer minuto (#193), que sigue abierto.
- **El hilo del curso:** el reloj de la plaza está parado en las doce desde que se llevaron las campanas. La voz que «firma con un cero» es **el Cero**, el único número que no está en el reloj: quiere un sitio y al final descubre que guarda el sitio (en punto, 12:00, 1.025). En Brote no hay pistas; en Aventura, una por región y nunca necesaria. Nora aprende paciencia y el niño la ayuda en el Castillo de la Balanza. Todo eso, y los castillos 6 a 9 con nombres provisionales, está escrito en MISIONES-3.md y se programa con cada región.
- **Artilugios y matemáticos, solo por su nombre:** cada Guardián nombra su artilugio al dar el sello (Varita de Tiza, Goma de Quito, Lupa de las Cifras, Tambor de las Tablas, Paraguas de Gotas) y Bruno regala su bici al salir de la Torre de las Restas (escena `bruno-bike`). Los objetos los da el hilo de artilugios; los matemáticos no dicen frases en la historia.

## 2026-12-10 · Una sabia o un sabio de verdad en cada castillo

- **Contexto:** idea de Luis del 7 dic, aprobada por Paula (la profesora del piloto): un matemático de la historia por castillo, la mitad o más mujeres, como pide el Decret 175/2022. Cómo sale en el juego se decidió en un debate de una maestra de 3.º y un historiador divulgador (acta en la carpeta del proyecto, `debate-matematicos/debate.md`), como pidió Luis. La lista, sus fuentes y lo que se dejó fuera están en `docs/SABIOS.md`.
- **Once personas, siete mujeres:** Casamayor (Sumas), al-Juarismi (Restas), Gerberto (Decenas, las Cifras del guion), Wang Zhenyi (Tablas), Agnesi (Reparto), y ya escritas para los sitios que aún no existen: Ahmes, Hipatia, Germain, Nightingale, Lovelace (Sala de los Autómatas) y Huygens (Torre del Reloj). Datos en `packages/content/src/scholars.ts`, dibujos en `packages/art/src/scholars.ts`.
- **Un retrato mágico, no un personaje que pasea:** vive en un cuadro del castillo. La primera vez que entras se presenta (2 globos de 5 a 8 años, 3 o 4 de 8 a 12, con voz y «Saltar») y te da su **cromo**; en el plano hay una tarjeta para volver a escucharla, y esa vez dice el truco; en el salón del trono, su truco sale junto al punto débil del Guardián (salvo justo después de perder sin parar el golpe fuerte: entonces habla Uni y el truco no sale, para que haya una sola ayuda en pantalla).
- **Nada inventado sobre personas reales:** en primera persona solo dicen hechos de su vida que están en una fuente seria; lo que pasó después (que su libro fue el primero, que de su nombre viene «algoritmo») lo dice Uni. Nada de gustos, sentimientos ni frases que no dijeron. Sin muertes ni leyendas (Hipatia, Germain, Nightingale, Gerberto papa: ver `docs/SABIOS.md`). La fuente sale escrita en el álbum, sin enlace.
- **El truco es del castillo, no suyo:** «un truco para el Guardián», al nivel de lo que pregunta hoy cada Guardián (castillos del hito 11, números más pequeños que el guion de 3.º). Solo se une a su historia cuando es verdad (el ábaco de columnas de Gerberto). Algunas dan la pista de un combo del hilo de artilugios (`comboHints`).
- **Misma cara que el resto de personajes**, porque de casi ninguna se conoce la cara: se reconocen por el pelo, la ropa de su época, el tono de piel y un objeto suyo de verdad. Se nombra a todas por el apellido (Lovelace, no «Ada») o por el nombre por el que se las conoce.
- **Álbum:** página «Sabias y sabios» con un cromo por cada castillo que ya existe (silueta si aún no la conoces) y su ficha: oficio, de dónde, cuándo, por qué importa, lo que te contó marcado «Es verdad», su fuente y el truco.
- **No da ventaja:** conocerla no suma dominio, Cifras ni daño. Se guarda solo la lista de ids conocidos (`scholars` en el progreso); ningún dato personal nuevo.
- **Regla para los castillos nuevos:** `validateScholars` falla si un castillo no tiene sabia o sabio o si dejan de ser la mitad mujeres. Los seis que aún no tienen castillo llevan un sitio provisional (`PLANNED_PLACES`).
- **Pendiente:** el visto bueno de Paula (dudas juntadas en la carpeta del proyecto, `matematicos-3/dudas-paula.md`) y que una maestra nativa revise el catalán.

## 2026-12-10 · Nunca dos castigos en un turno

- **Decidido por Luis** (tarjeta del 10 dic, la opción recomendada en el acta del Guardián): si en un turno la criatura ya te quita corazones con su golpe, la cuenta que no salió ni con Uni no suma otro. Si la criatura no ataca ese turno (descansa, carga, está aturdida o cortada), aprovecha y quita el corazón de la cuenta.
- **Cómo:** el corazón por no resolver ya no se cobra al tocar «Entendido», sino en el turno de la criatura, con `turnHeartLoss` en `duel.ts` (lo usan la escena y el jugador simulado). Si la criatura cae ese turno, no se pierde nada. En una Cadena con varias cuentas sin resolver, como mucho un corazón.
- **Por qué:** con dos castigos en un turno el niño que ya va mal pierde corazones el doble de rápido y no entiende de dónde vienen. Un golpe por turno se lee mejor.

## 2026-12-10 · El Guardián con corazones de más: golpe fuerte según lo esperado, portero que cura y subir de nivel en cualquier sitio

- **Contexto:** dudas de la entrada de los poderes (abajo). Reunión simulada de una maestra y un diseñador de equilibrio, con números del jugador simulado: acta `debate-guardian/debate.md` (y su simulación en `debate-guardian/simulacion/`), en la carpeta del proyecto. Decidido en modo autónomo tras el debate; «nunca dos castigos en un turno» lo decidió Luis después (entrada de arriba).
- **Arreglo: no resolver ni con Uni nunca quita corazones en el jefe de región ni en el Guardián**, en todo el combate: también después de las 12 preguntas de la prueba, en la revancha y al repetir la prueba. Tampoco en una prueba de clase, como antes. Antes, pasada la prueba, el juego sí lo quitaba y castigaba sobre todo al que se protege (tarda más turnos): al 40 % el cuidadoso ganaba el Guardián el 43–48 %, menos que quien persigue la debilidad. Lo dice una sola función, `unsolvedHearts` en `duel.ts`, que usan la escena (`howDone`) y el jugador simulado. Es la misma lista que la de subir de nivel.
- **El jugador simulado juega como el juego** (`test/duelSim.ts`): la regla con `unsolvedHearts`, el golpe fuerte de cada combate (`smash`) y el corazón guardado al subir de nivel en el jefe. Antes, en el Guardián no quitaba nunca el corazón y el test «el cuidadoso gana más» pasaba solo por eso.
- **Golpe fuerte del Guardián = 2 ♥ + los corazones de más que se esperan en ese castillo** (`guardianSmash` y `expectedExtraHearts` en `castles.ts`, `GUARDIAN.smashBase` y `smashDropPerLoss`). Se calcula de los datos: los trocitos de todas las salas de las regiones hasta la del castillo, con la regla de los trocitos. Hoy, **3 ♥** en el Castillo de las Sumas y la Torre de las Restas (4 salas en Pradera, 1 corazón de más) y **4 ♥** desde el Castillo de las Decenas (8 salas o más, 2). Nunca pasa de 4.
  - **Es el mismo para todos en ese castillo**, lleve el niño los corazones que lleve: si dependiera de lo que lleva, hacer salas no serviría (guion de 3.º: el Guardián se ajusta al equipo esperado, no al que lleva puesto). Los corazones de más siguen contando en el trono: «Mis poderes» dice la verdad. No cambian la vida (36 por fase), el patrón, los comodines ni la nota.
  - **Revancha de un Guardián aún sin ganar:** además del comodín de más, el golpe baja 1 por cada derrota, hasta 2 (con las derrotas que ya se guardaban, `losses`). Con el castillo ganado, la revancha sin nota tiene el golpe de lo esperado.
  - **Se dice con un número:** en el salón del trono, debajo del punto débil, «Su golpe fuerte quita 3 ♥. Si lo paras con el Escudo, no te quita nada.»; el aviso de la criatura dice «Si no paras: −3 ♥». Si pierde tras recibir el golpe fuerte sin parar, vuelve directo al trono y Uni le dice «Cuando coja carrerilla, toca el Escudo. Esta vez su golpe fuerte quita 2 ♥.» (es y ca).
- **El portero cura antes de cada duelo con el Guardián** (primero, revanchas y repetir la prueba). Si falta algún corazón, pide una cuenta de su nivel como Olivia (la misma pantalla, `RestScene` con `doorman`): fallar da pista y otra; a la tercera enseña la respuesta y sale otra. Cuenta para el dominio y da XP, no Cifras. Cura **todos**, también los de más (`throneHearts`), y el duelo empieza enseguida, tras los diálogos del trono: el corazón se guarda justo al entrar, así que no se sale del castillo curado. «Volver» deja como estaba. Con todos los corazones, «¡Listo! Tienes todos tus corazones. ¡Suerte!» y se entra directo. **Entrar al trono ya no pide un corazón.** No cura para las llaves ni fuera del trono: ahí sigue Olivia. Con esto, lo que se calibra del Guardián (entrar lleno) es lo que pasa en el juego.
- **Subir de nivel cura 1 ♥ en cualquier sitio** («Mis poderes»: «Al subir de nivel recuperas 1 ♥.» / «Quan puges de nivell recuperes 1 ♥.»):
  - En un combate normal, como antes: al momento, dentro del tope de 1 recuperado por combate.
  - Fuera del combate (puzles y salas, acertijos, cofre sorpresa, elegir piezas): al momento y sin tope, sin pasar del máximo; sale «+1 ♥» con la celebración del nivel (`healOnLevelUp` en `progress.ts`). En la casa de Olivia no hace falta.
  - En el jefe, el Guardián (también la revancha) y las pruebas (también la de clase): se guarda y se da **al acabar, gane o pierda** (`levelUpHeal` devuelve `saved`, `healSaved`). No cambia quién gana.
- **Comprobado con Playwright** en 1280×720, 844×390 y 390×844 (en castellano y catalán): el trono con la línea del golpe y el consejo de Uni cabe sin desplazar; entrar con 2 de 7 ♥ pide la cuenta del portero y el duelo empieza con 7 de 7 y golpe 3; en el Castillo de las Decenas el aviso dice «Si no paras: −4 ♥». La auditoría de accesibilidad (`npm run a11y`) incluye ahora el trono con el consejo y la cuenta del portero. De paso: los corazones de la pantalla de curar llevan `role="img"` (axe no deja `aria-label` en un `div` sin rol; también afectaba a Olivia).
- **No hecho: «nunca dos castigos en el mismo turno»** (tema 5, punto 2: el corazón de no resolver solo si la criatura no quita corazones ese turno). Lo decide Luis. No se ha dejado preparado detrás de una constante: hoy el corazón se quita al tocar «Entendido», antes de que actúe la criatura, y la regla obligaría a pasarlo al turno de la criatura en la escena. Sin ella, de 8 a 12 años el niño del 40 % que lee a la criatura gana menos combates normales que el que va a lo loco (ver la corrección de abajo).
- **Simulaciones** (jugador simulado del repo, como el juego, entrando al trono con todo lleno; 160 partidas por castillo; p = persigue la debilidad, c = cuidadoso, d = descuidado; 5–8 / 8–12 años):
  - **Con los corazones y el kit esperados:** al 40 %, p **56 / 61 %** en Pradera y **61 / 63 %** después (antes, 82–91 %); al 50 %, 77–83 / 88–91 %; al 70 %, 96–99 %; al 75 %, 98–100 %; al 85 %, 100 %. Al 40 %, c 71–81 / 72–78 % y d 28 / 43 %: se mantiene el orden cuidadoso > persigue > descuidado.
  - **Con 6 corazones (sin salas):** al 40 %, p 53–54 / 48–49 %; al 70 %, 95–96 %; al 75 %, 98–99 %. El descuidado con menos corazones de los esperados pierde la primera vez aunque acierte el 75 %: para eso baja el golpe en la revancha.
  - **Kit más fuerte** (5 mejoras, 8 ♥, reto a 20) en los castillos con golpe de 4: al 40 %, **76 / 70 %** (antes, 91–94 %); al 75 %, 100 %. En los dos de Pradera (golpe de 3) gana el 89–90 %, pero con todo el kit allí solo queda la revancha sin nota.
  - **Revancha** (5 castillos × 40 niños): al 40 % persiguiendo, de media 1,5 / 1,7 intentos y el 98–100 % gana en 3 o menos; al 30 %, 2,3 / 2,2; el descuidado del 75 % sin salas, siempre en 3 o menos; el peor caso, el descuidado del 40 % sin salas, **5 intentos**. Nadie necesita más de 5.
  - Con el Escudo azul de partida, el cuidadoso y quien persigue la debilidad quedan igual (59 % al 40 %, 6 ♥): la ventaja del cuidadoso llega con el rebote del Escudo rojo. Por eso el test del orden usa el kit esperado de cada castillo.
  - Los tests (`castles.test.ts`) piden: al 40 % con lo esperado, del 50 al 70 % por tramo de edad y grupo de castillos; al 70 y 75 %, 95 % o más; al 85 %, siempre; el orden c > p > d; con el kit más fuerte y golpe de 4, como mucho el 78 %; en la revancha, nadie más de 5 intentos, el descuidado del 75 % en 3 o menos y el del 40 % persiguiendo en 3 o menos al menos el 95 %. Unidades del golpe (3 y 4, nunca menos de 2 ni más de 4, baja con las derrotas, el Escudo lo para), del portero (`throneHearts`), de `unsolvedHearts` y de `levelUpHeal`.
- **Pendiente (issues aparte, del acta):** el jefe de región con corazones de más (según el acta, al 40 % gana el 76–78 % con 8 ♥); abrir «Mis poderes» desde «¡Mejora nueva!»; los cambios del mapa (Pradera a 72 × 48, colina con escalera a la vista, 15 s para todos, postas a 15–30 casillas); el mapa en el móvil en vertical; el aviso de mapa nuevo (si Luis lo aprueba), y el piloto.
- **Dudas para Luis:** «nunca dos castigos en el mismo turno» (arriba); si se avisa del mapa nuevo y se cambia el mapa de todos. Para el piloto: si un golpe que quita 4 de 8 ♥ asusta a los de 6 años, cuántos niños llegan sin hacer salas, si una cuenta del portero en cada revancha cansa y si entrar con 1 ♥ tras subir de nivel acaba en derrotas tontas.

## 2026-12-10 · Poderes del personaje: 💎 Saber, «Mis poderes» y curar al subir de nivel (#223, #224, #225)

- **Contexto:** Luis enseñó una pantalla de «Mejoras» de otro juego (vida, fuerza, armadura… que se compran con monedas). Diseño del debate del 10 dic (tema 2 del acta `debate-comodines-stats/debate.md`, en la carpeta del proyecto): enseñar en barras lo que ya se gana aprendiendo y un solo número nuevo. Nada se compra (regla 1), no hay poder de rapidez (regla 3) ni botones de «mejorar».
- **💎 Saber (#223, `packages/content/src/knowledge.ts`):** cuenta las habilidades dominadas, también las que dio por sabidas la prueba de nivel, y guarda la mejor marca (`progress.knowledge`, leído sin fiarse; al leer el guardado se queda con lo que sea más, la marca o lo dominado ahora). **Nunca baja**, aunque el dominio de una habilidad baje. Sube **solo la carta de reto**: 14 de partida, 16 con 4 habilidades dominadas, 18 con 10 y 20 con 16 (`KNOWLEDGE`, `challengeDamage`). Va en el kit del duelo (`DuelKit.challenge`, `duelKit(castillos, saber)`) y se ve en la cara de la carta. No toca el repaso, lo que aprende ni la Cadena (su eslabón de reto sigue en 16, o 18 con la Cadena en tabla). Si en un combate se domina una habilidad nueva, el reto sube ya en ese combate.
  - **La mezcla no cambia** (jugador simulado, acertando el 80 %, persiguiendo la debilidad, 10 minutos): lo que aprende del 67 al 74 % con el reto a 14 y del 68 al 73 % a 20; el reto, del 18 al 21 % en los dos casos. El test pide al menos 55 % y 10 % con el reto a 20, y menos de 5 puntos de diferencia.
  - **El Guardián no cambia:** las 12 preguntas de su prueba son siempre de su habilidad (nunca sale un reto) y la nota sale igual con el reto a 14 que a 20 (test). Si el combate sigue después de la prueba, ya salen cartas normales, pero las victorias no se mueven más de 3 puntos.
- **«Mis poderes» / «Els meus poders» (#224, `stats.ts` y `ui/PowersPanel.ts`):** se abre desde la Colección («💪 Mis poderes», junto a «Cambiar mi personaje», que es el menú del personaje). Arriba, el personaje, su nivel, la barra de experiencia y «Al subir de nivel en un combate recuperas 1 ♥». Cinco filas con icono, nombre, barra de casillas (sin porcentajes), lo que hace ahora y «Siguiente: …» (dónde se gana lo siguiente); debajo, la línea fija «🤝 3 comodines de Uni en cada combate» (2 de 8 a 12; no es una barra porque no sube ni baja) y «Esto no se compra: crece cuando aprendes».
  - ♥ **Corazones:** de 6 a 8 con los trocitos de corazón de las salas, que ya existían (#118, `rooms.ts`: 4 trocitos, un corazón; como mucho 2). No hacía falta inventar nada.
  - 🛡️ **Escudo**, 🃏 **Cartas** y ⚡ **Cadena:** las mejoras de botón de los castillos (`duelUpgrades.ts`) como barras, una casilla de partida y una por mejora de ese botón (Escudo azul → rojo → dorado; dos cartas → carta estrella; Cadena 6-8-16 → reserva del ábaco → Cadena en tabla). Hoy la de Cartas tiene 2 casillas porque solo existe la carta estrella; cuando un castillo nuevo dé otra mejora, su barra crece sola.
  - 💎 **Saber:** una casilla por habilidad del currículo (25), con marca dorada en la 4, la 10 y la 16.
  - **De 5 a 8 años, sin números:** iconos, casillas más grandes y voz («🔊 Escuchar» lo lee todo si el aparato tiene voz; en pantallas anchas, además, un 🔊 por fila). Los textos siguen ahí para el lector de pantalla.
  - Comprobado con Playwright en 1280×720, 844×390 y 390×844, de 5 a 8 y de 8 a 12, en castellano y catalán: todo cabe sin desplazar, sin huecos grandes, botones de 48 px o más. La auditoría de accesibilidad (`npm run a11y`) pasa también en «Mis poderes».
- **Subir de nivel cura 1 ♥ (#225, `levelUpHeal` en `hearts.ts`):** (ampliado el mismo día: ahora también fuera del combate y, en el jefe, el Guardián y las pruebas, al acabar; ver la entrada de arriba) solo dentro de un combate, **nunca en el jefe, el Guardián (también la revancha) ni una prueba** (del jefe, del castillo o de clase), y dentro del mismo tope de 1 corazón recuperado por combate que rescatar y el Escudo dorado. Sale «+1 ♥» como al rescatar. Con el jugador simulado (sube de nivel cada 20 cuentas resueltas, como al principio), el descuidado al 75 % va a curarse de 2,65 a 2,95 veces cada 10 minutos (antes, de 2,9 a 3,2); el test pide al menos 2.
- **Dudas para Luis** (cerradas el mismo día tras el acta del Guardián, ver la entrada de arriba):
  - **Con 8 corazones el Guardián vuelve a ser blando.** Cerrada: el golpe fuerte quita 2 más los corazones de más esperados en ese castillo (3 y 4) y baja en la revancha; con el kit más fuerte, al 40 % gana el 70–76 %. El acta pedía que con el kit más fuerte (cinco mejoras, 8 corazones y el reto a 20) el niño del 40 % no ganara más del 75 %. Gana del 91 al 94 %, igual con el reto a 14 que a 20: no es por Saber, es por los dos corazones de más de las salas (con 6 corazones, el mismo kit gana el 70–75 %; sin mejoras, el 60 %). El test comprueba que Saber no añade nada y deja apuntado esto. ¿Se deja así, se limitan los corazones de más en el Guardián o se le sube la vida?
  - **Subir de nivel fuera del combate** (acertijos, puzles, cofre, casa del corazón) no cura: el tope es por combate y el acta no dice nada. ¿Debería? Cerrada: sí, 1 ♥ al momento y sin tope (en la casa de Olivia no hace falta).
  - El acta decía que en el jefe y el Guardián la curación «se guarda para el final». La issue dice «nunca dentro»: no se guarda nada. ¿Se quiere curar 1 ♥ al acabar el combate del jefe si se subió de nivel dentro? Cerrada: sí, se guarda y se da al acabar, gane o pierda (también el Guardián y las pruebas).
  - El aviso «¡Mejora nueva!» al ganar a un Guardián es un cartel que se quita solo; el acta proponía abrir «Mis poderes» desde ahí. No se ha hecho: haría falta un botón en el final del combate. Sigue pendiente, en issue aparte.

## 2026-12-10 · Comodines de Uni por combate en vez de «doble ayuda» (#220, #221, #222)

- **Contexto:** Luis pidió quitar la «doble ayuda» (tres intentos y tres pistas gratis en cada cuenta) y poner X comodines por combate. Diseño del debate del 10 dic (tema 1 del acta `debate-comodines-stats/debate.md`, en la carpeta del proyecto). Cambia la regla de los intentos: **de 3 a 2**, y la pista 3 deja de ser una pista suelta en el combate.
- **Gratis siempre, en cada cuenta (regla 2):** dos intentos (`DUEL.freeTries`) y las pistas 1 (la estrategia) y 2 (la descomposición), que se piden con «Pista» o llegan solas al fallar. En el Escudo, fallar eligiendo sigue pasando a escribir. Los acertijos, los puzles y la prueba de nivel siguen con sus tres pistas.
- **El comodín: 🤝 «Uni la hace contigo»** (`uniGuide` en `packages/exercises/src/hints.ts`, #221). Uni hace la cuenta paso a paso y deja el último número para el niño, con un dibujo cuando se puede: recta numérica (sumas, restas, contar, saltos de las tablas y de dividir), bloques de diez (decenas y unidades, comparar) o grupos de puntos (tablas y repartir, hasta 50). Cada familia lo hace a su manera: llegar a la decena, primero las decenas, la estrategia de cada tabla (el doble, ×10 menos uno…), la tabla al revés, quitar lo que sobra. El último paso nunca enseña la respuesta (test con miles de cuentas de cada habilidad, en `es` y `ca`).
  - Se puede usar **desde el primer fallo**, nunca antes del primer intento, y **solo se gasta al pulsarlo**: fallar nunca gasta nada.
  - Si con Uni tampoco sale dos veces (`DUEL.uniMisses`), Uni enseña cómo se hace y el turno acaba sin efecto, como sin comodines. **Provisional, decidido al implementar:** el acta suponía que con Uni siempre sale; así nadie se queda atascado probando números.
- **Cuántos** (`DUEL.wildcards`, `startWildcards`): combate normal (también el primero) 3 de 5 a 8 años y 2 de 8 a 12; jefe de región y Guardián, 1 por fase (se rellena al cambiar de fase); prueba de clase y rato de clase, 3. Se rellenan en cada combate, **nunca se compran, nunca pasan al combate siguiente y no suben con el nivel ni con el dominio**.
  - **Revancha de un Guardián que aún no se ha ganado:** +1 por cada derrota en ese castillo, hasta +3, para todo el combate (se gastan después del de la fase). Las derrotas se guardan en el castillo (`losses` en `castles.ts`, leído sin fiarse, `loseGuardian` y `guardianLosses`); con el castillo ganado ya no cuentan. La revancha sin nota de un castillo ganado tiene 1 por fase.
- **Sin comodines (o con «Ver cómo se hace»):** tras el segundo fallo Uni enseña los pasos y el número y, al tocar «Entendido», el turno acaba sin efecto: la carta no pega, el Escudo no para y el eslabón no pega. Cuenta como fallo (−6 de dominio, −3 en un reto, nunca por debajo de 0), igual que antes al tercer fallo. No se pierde nada ganado y el turno siguiente trae otra cuenta.
- **Una cuenta con Uni** (`UNI_ANSWER`): la carta pega entero, el Escudo para sin rebote ni cura, el eslabón de la Cadena pega la mitad, el rescate vale, no carga el Chispómetro, dominio +5 y XP y Cifras «con ayuda», y **no cuenta como primer intento** para la nota. Al servidor va como `hintsUsed: 3` (lo que antes era la pista 3); el servidor no cambia.
- **Pantalla (#222):** en el panel de gestos no cambia nada. En el panel de la cuenta, nunca más de 3 botones además del teclado: antes de fallar, «Pista» y «Comprobar»; tras el primer fallo, «Pista» (si queda la 2), «🤝 Uni ●●○» (su cara y un punto por comodín) y «Comprobar»; tras el segundo, «🤝 Con Uni ●●○» y «Ver cómo se hace» (sin comodines, se abre solo). Con Uni, la caja de Uni con sus pasos y el dibujo, el último paso en grande con el hueco y «Comprobar». Al empezar el combate Uni lo dice una vez («Tienes 3 comodines. Si te atascas, llámame»; con la voz automática, en voz alta). En el jefe y el Guardián los puntos salen también junto al Chispómetro, porque ahí se planea. El primer combate lo explica Uni en el diálogo. Comprobado con Playwright en 1280×720, 844×390 y 390×844: todo cabe sin desplazar, los botones miden 48 px o más y la auditoría de accesibilidad (`npm run a11y`) pasa también en las tres pantallas nuevas.
- **Simulaciones** (jugador simulado de `test/duelSim.ts` con dos intentos, Uni al segundo fallo mientras queden comodines y Uni que siempre sale; las mismas cifras que el acta):
  - **Guardián** (5 castillos × 80 partidas, persiguiendo la debilidad y parando el golpe fuerte): al 40 % gana el **59 %** en los dos tramos (antes, 89 % y 68 %); al 50 %, 76 % y 89 %; al 70 %, 98 % y 99 %; al 75 %, **98 % y 100 %**; al 85 %, 100 %. Al 40 %, el cuidadoso gana el 79 % y el descuidado el 30 % (5–8) y 44 % (8–12). Los tests piden 45–70 % al 40 % y 95 % o más al 75 %.
  - **Revancha:** al 40 %, de media 1,6 intentos (5–8) y 1,4 (8–12) hasta ganar, y el 99–100 % gana en 3 o menos; al 30 %, como mucho 5.
  - **Combates normales** (sesiones de 10 minutos): el cuidadoso gasta 0,5–0,6 comodines por combate al 75 % y 1,8–2,4 al 40 %; al 40 % gana del 84 al 95 % de los combates (antes, 82–85 %). El descuidado al 75 % va a curarse de 2,5 a 3,2 veces cada 10 minutos; el cuidadoso, ninguna. El test de los viajes pasa a contarse en minutos (de 2 a 4 el descuidado, 0,5 o menos el cuidadoso), como pedía el acta (3d).
- **De paso:** el aviso grande (`banner`) ya no se sale por los lados del combate en el móvil en horizontal.
- **Dudas que quedan (para Luis o para el piloto):**
  - ¿El portero del castillo cura antes del Guardián? El modelo entra con 6 corazones (acta, «Lo que no tienen claro»). Cerrada el mismo día: sí, con una cuenta como Olivia, antes de cada duelo (entrada del Guardián, arriba).
  - ¿Qué pasa si con Uni no sale? Ahora, a los dos fallos Uni enseña cómo se hace y el turno acaba sin efecto (ver arriba).
  - Cuánto ayuda de verdad la pista al segundo intento, si Uni sale siempre a los 6 años y si los de 8 a 12 se guardan los comodines sin usarlos: piloto.

## 2026-12-10 · Duelo de tres gestos: Escudo, cartas y Cadena (#210, #211, #212, #214)

- **Contexto:** el debate del duelo (9 dic) y el guion de 3.º («El combate y los artilugios»). Sustituye al duelo de operaciones del 1 dic: fuera la recarga, el ⚡ Rayo como hechizo aparte y la bombilla de 5 a 8 años que decidía por el niño. Las reglas están en `packages/content/src/duel.ts` y `duelUpgrades.ts`, con tests que simulan combates y sesiones de 10 minutos (`test/duelSim.ts`).
- **Tres gestos por turno:** 🛡️ Escudo, una de dos cartas o ⚡ Cadena (si el Chispómetro está lleno), más «Rescatar» cuando toca. De 5 a 8 años se ven como mucho 3 botones (Escudo, la carta de lo que aprende y uno más: rescatar, la Cadena o la segunda carta, por ese orden); de 8 a 12, como mucho 5.
- **Cartas:** las reparte el motor en cada turno. La primera es siempre de lo que aprende; la segunda sale de la mezcla 60/25/15 y, si la mezcla dice «lo que aprende», es la misma habilidad con el otro formato (resultado o número que falta), para que siga habiendo algo que elegir. Daño: lo que aprende 10, repaso 8, reto 14. **Debilidad ×1,5** (antes ×2; `WEAKNESS_MULTIPLIER` solo lo usa el duelo). **La pista ya no quita daño.** Cada carta trae su semilla: el servidor regenera la misma cuenta.
- **Escudo:** una cuenta de lo que aprende eligiendo entre 3 (la respuesta, ±1, ±10…). Si falla eligiendo, desaparecen las opciones y la escribe (no se adivina probando las tres). Para el golpe anunciado **de ese turno** si sale, con pista o escribiendo; si no sale tras 3 intentos, no para. El Escudo azul de partida no devuelve nada.
  - **Elegir entre 3 cuenta para el dominio, las Cifras y la XP como «con ayuda»** (+5 en vez de +8). Así elegir nunca cuenta igual que escribir (debate, «Qué NO hacer», 11). Para el Chispómetro sí cuenta como «a la primera».
  - En las pruebas con nota (jefe, Guardián, prueba de clase) y el rato de clase, el Escudo **se escribe**, hay una sola carta de la habilidad obligada y no hay Cadena: la nota sigue contando solo el primer intento sin pista.
- **Corazones (#211):** solo se pierden si la criatura ataca y no se ha parado (1, o 2 con el golpe fuerte). Fallar una cuenta nunca quita corazones, tampoco en una pregunta con nota del Guardián. **Rescatar da +1 ♥** y el Escudo dorado cura 1 al parar a la primera un golpe fuerte; entre los dos, **como mucho 1 corazón recuperado por combate** (`HEARTS.healPerBattle`).
- **Chispómetro y Cadena (#212):** 3 casillas de 5 a 8 años y 4 de 8 a 12; +1 por gesto (Escudo o carta) acertado a la primera y sin pista. **Nunca baja y se guarda entre combates** (`progress.meter`), como en el debate («la carga pasa al siguiente»). Lleno, la Cadena son 3 cuentas seguidas: lo que aprende, otra que empieza por ese resultado cuando se encuentra (lo que aprende o un repaso) y un reto; pegan 6, 8 y 16. Si falla un eslabón, pista y sigue: pega la mitad con ayuda y nada si no sale. Corta la carga (cargar o el golpe fuerte de ese turno se quedan en nada) y aturde a la criatura el turno siguiente. **Tope:** nunca pasa más de 2 turnos seguidos sin actuar (descansar o aturdida).
- **Mejoras de botón (#214)**, como datos en `duelUpgrades.ts` y calculadas desde los castillos ganados, así que un guardado viejo las recibe solas (`withCastlesSoFar`):
  - Castillo de las Sumas → **carta estrella:** el reto acertado a la primera llena 2 casillas (la carta lleva ⭐).
  - Torre de las Restas → **Escudo rojo:** al parar a la primera devuelve 4 (10 si era golpe fuerte).
  - Castillo de las Cifras → **reserva:** con el Chispómetro lleno, los aciertos van al ábaco (1 de 5 a 8, 2 de 8 a 12) y al gastar la Cadena rellenan casillas, hasta la mitad como mucho.
  - Fortaleza de las Tablas → **Cadena en tabla:** 6, 12 y 18.
  - Palacio del Reparto → **Escudo dorado:** como el rojo y, además, parar a la primera un golpe fuerte cura 1 ♥ (dentro del tope).
  - Se ve en la cara del botón (escudo azul, rojo o dorado; la estrella; los números de la Cadena; las bolitas del ábaco) y al ganar al Guardián sale «¡Mejora nueva!».
- **Ritmo (#210):** el turno de la criatura dura unos 0,65 s y se salta tocando la pantalla o el panel; los números (vida, corazones) se ponen antes de la animación, así que saltar solo adelanta lo que se ve. Después de acertar sale «¡Bien! +N Cifras», sin frases sobre la debilidad ni la pista. Con la voz automática, lo que anuncia la criatura se dice en voz alta.
- **Familias:** descansan menos (de 5 a 8 años, 1 de cada 10 turnos; de 8 a 12, de 10 a 15 de cada 100), para que el que va a lo loco note los golpes.
- **Simulaciones** (acertando el 75–80 %, 10 minutos seguidos con los corazones y el Chispómetro del combate anterior):
  - Persiguiendo siempre la debilidad: del 67 al 79 % de las cuentas son de lo que aprende y del 19 al 22 % de reto (el test pide al menos 55 % y 10 %).
  - El cuidadoso (para cada golpe anunciado) casi nunca va a la casa del corazón (0 a 0,03 veces cada 10 minutos). El descuidado va cada 4,5 combates de 8 a 12 años y cada 5 de 5 a 8, contando el que pierde (el objetivo era 3–4; los pequeños luchan contra criaturas de menos vida). Se afina con los pesos de `BEHAVIOUR` en `duel.ts`.
  - Guardián (leyendo el patrón y parando el golpe fuerte): con un 75 % se gana siempre; con un 40 %, el 93 % de 5 a 8 años y el 70 % de 8 a 12 (antes, 41 %), porque la pista ya no deja el golpe a medias. La nota del sello no cambia.
- **Textos:** los porteros y la ficha del castillo decían que el golpe fuerte «rebota» en el escudo; ahora dicen que lo paras (con el azul no rebota). Las misiones y la ficha de estudio dicen «reto» en vez de «Rayo».
- **Sigue igual:** el primer combate (ataca y descansa, nunca baja de 1 corazón), el rescate con la cuenta de la criatura, la pizarra (no usa el duelo) y nada de esto toca Cifras, XP ni dominio salvo lo dicho del Escudo.
- **Si no sale ni con Uni, se pierde un corazón** (10 dic, Luis: «pierdes vida y tienes que ir a recuperarlas»). También cuando ya no quedan comodines y Uni enseña cómo se hace. Nunca en una pregunta con nota ni en una prueba de clase, y en el primer combate no se baja de 1. Con esto, un niño de 5 a 8 años que acierta el 40 % y lee a la criatura gana unos 3 de cada 4 combates normales (77–82 %), y de 8 a 12 **del 60 al 69 %** según la habilidad (antes, más de 8 de cada 10; **corregido el 10 dic** con el acta del Guardián, que da 65–68 %: aquí ponía «algo más de la mitad»). Ojo: de 8 a 12 es **menos que el que va a lo loco** (74–75 %), porque cuando falla el Escudo pierde el corazón del golpe y otro por la regla en el mismo turno; Luis decide si «nunca dos castigos en un turno». En el jefe y el Guardián, desde el mismo día, nunca se pierde por esta regla (entrada de arriba). Un niño que acierta tan poco ya está fuera del 70–85 % que busca el motor, que le bajará la dificultad. No se pierde nada ganado: los corazones se recuperan con Olivia.
- **Dudas cerradas el 10 dic** tras el debate de una maestra y un diseñador de juegos (acta en la carpeta del proyecto, `debate-comodines-stats/debate.md`), como pidió Luis:
  - (a) Elegir entre 3 sigue contando como «con ayuda» (+5). El cuidadoso gana menos por pregunta, pero hace muchas más de lo que aprende y acaba con más dominio en 10 minutos.
  - (b) El Chispómetro pasa entero: buscar criaturas fáciles no da más Cadenas, y pasar la mitad la dejaría casi sin salir de 8 a 12.
  - (c) El jefe de 5 a 8 años ataca dos veces cada cinco turnos (antes una cada cuatro). Al 40 % de aciertos gana el Guardián en torno a la mitad de las veces (antes el 89 %); al 75 %, más del 90 %. Lo demás llega con los comodines por combate que pidió Luis (issue aparte).
  - (d) Ir a Olivia cada unos 5 combates si no te proteges (unas 3 veces cada 10 minutos) se queda así.

## 2026-12-03 · Cómo funcionan los castillos por dentro (hito 11, #195–#208)

- **Contexto:** construir el hito 11 sin parar (modo autónomo de Luis). Decide Claude; aquí lo que se eligió y por qué.
- **Pasos por nombre (#196):** el guardado lleva el id del paso (`stepId`) además del número. Los guardados de antes se traducen con una tabla fija (`LEGACY_STEPS`, una por región): quien había terminado sigue con la región terminada, los tablones o bellotas ganados cuentan como huecos ya hechos, y quien estaba en un paso que ya no existe va al más cercano. Zonas, tesoros, objetos y Cifras no dependen del paso, así que nunca se pierden.
- **Castillos que ya quedaron atrás:** al leer un guardado, los castillos de antes del paso del niño se dan por ganados con todas sus llaves (`withCastlesSoFar`). Así quien ya tenía las botas o la cesta conserva su sello, su poder y su campana sin repetir nada.
- **Llaves:** cuatro por castillo para abrir el trono y cinco tipos (rescate, cuadro, sala de una idea, puerta de tres preguntas o duelo con la guardia, vigía). Las cuentas salen del motor de siempre (`pickSkill`) y, si el niño ya domina algo, al menos una es de repaso. Fallar o salir a mitad no quita llaves.
- **Guardián:** el duelo de operaciones del jefe en dos fases de 36 de vida, sin amigo que ayude, con las preguntas de la prueba del castillo (12, como la del jefe, cortes 90/75/50). Con el jugador simulado: acertando el 75 % se gana casi siempre con corazones llenos (100 % en 5–8 años, 99 % en 8–12); acertando el 40 % se pierde a menudo de 8 a 12 (gana un 41 %). La revancha mezcla lo de los castillos ganados, no da nota y nunca baja nada.
- **Sellos para el adulto:** la prueba del castillo se guarda en el servidor como cualquier prueba, con el id del castillo como región. El informe del docente y el de la familia la cuentan en su bloque y añaden «Sello de la Suma: Notable» en esa casilla. Sin cambios en la base de datos.
- **Poderes y secretos:** cada poder abre al menos un secreto con un tesoro para vestirse: el tablón en Pradera Uno, Trufa en el Bosque, los bloques en los Montes y la cuerda en el Lago (el primero que tiene). Ninguno hace falta para terminar.
- **Andar frente a calcular (#205):** un test sigue la flecha de cada paso por el camino más corto con las zonas abiertas y compara lo que se tarda andando (150 ms por casilla) con lo que se tarda calculando (5 s por cuenta, por lo bajo). En ninguna misión de ninguna región se tarda más andando, y ningún tramo con la flecha pasa de 15 s. El tramo más largo de Pradera es volver del Castillo de las Sumas a ver la campana con Tecla y luego ir a la cueva (88 casillas, unos 13 s).
- **Fortaleza de las Tablas:** se movió a entre la Piedra de las Tablas y la cueva del Eco porque tapaba un salto de piedra; una media medalla de Pradera se movió porque quedaba dentro de la muralla de zarzas.
- **Pendiente para más adelante:** la veleta de Aventura con pistas en clave (#205) y que la torre del reloj suene al volver al pueblo; las campanas ya se ven en la torre.

## 2026-12-03 · Castillos por fuera, campanas por dentro (hito 11)

- **Contexto:** las cuatro regiones repetían el mismo molde (recoge 3 → enciende 3 → 3 acertijos → jefe) y a Luis las misiones le parecían «por la cara». Pidió tres guiones inspirados en Zelda y los gimnasios de Pokémon (solo mecánicas, nada copiado), dudó entre el 1 (castillos) y el 2 (campanas) y, tras un debate entre una maestra y un investigador en juegos, eligió la mezcla. Guiones, debate y veredicto: https://claude.ai/artifact/C1j1WmMqwPEFhQEPvEZkWy
- **Columna del guion 1:** un castillo por bloque del currículo, con portero, salas con llave, Guardián y prueba con nota. El sello del castillo es la nota que ve el docente y da un poder en el mapa. El Guardián acepta revanchas.
- **Corazón del guion 2:** a cada castillo se llega ayudando a alguien con unas mates de varias respuestas buenas (puzle de elegir piezas que sumen lo que falta). Dentro, cada llave se gana de una forma distinta y mezcla lo nuevo con lo de antes. Cada castillo devuelve una campana a la torre del reloj (solo se ve y se oye: el cielo sigue con la hora real).
- **La dificultad va en pensar, nunca en leer ni en orientarse.** En Brote, flecha siempre y búsquedas de una pantalla; en Aventura, veleta en clave y secretos que no hacen falta para terminar.
- **Regla de las cuatro preguntas** para cualquier misión nueva: quién lo necesita, por qué está así, qué cambia en el mapa y qué te llevas. Está en `docs/HISTORIA.md`.
- **Pradera Uno pasa a seis capítulos:** la chispa, el puente de Bruno, el Castillo de las Sumas, la muralla de zarzas (rescatar a Trufa), la Torre de las Restas y el Gran Borrón como revancha del primer minuto. Los Tachones, la banda del Borrón, son el culpable que se ve de cada obstáculo.
- **Descartado:** el guion 3 («Kalku del revés», dos mundos) como estructura; de él se queda solo la revancha contra el Borrón. También se descarta que las llaves sean «aprendices» que solo son un ejercicio disfrazado.

## 2026-12-01 · Ir más rápido por el mapa: correr, bambas y bici

- **Contexto:** jugando, a Luis andar se le hacía pesado. Pidió bambas por niveles, botas con alas, una bici que empiece «justita» y se mejore hasta «súper chetada», y correr con Mayúsculas. Modo autónomo: decide Claude.
- **Correr desde el principio:** mantener Mayúsculas (o encender el botón «Correr», para móvil y tableta) va ×1,35 a pie. Así la queja de andar lento se arregla ya, sin esperar a comprar nada.
- **Dos caminos de mejora (`content/gear.ts`):** bambas ligeras ×1,15 (nivel 2, 150 Cifras), bambas de carrera ×1,3 (nivel 3, 350), botas con alas ×1,5 (nivel 5, 700). Bici justita ×1,7 (nivel 4, 500), ruedas nuevas ×1,95 (nivel 6, 700), bici con marchas ×2,25 (nivel 8, 1000) y bici relámpago ×2,6 (nivel 10, 1400). Cada pieza pide la anterior de su camino y un nivel, así que se va ganando jugando. Las bambas se ven en los pies; cada mejora de la bici cambia su dibujo.
- **En bici no se corre** y nada pasa de ×2,6 (más rápido no se ve el mapa ni se para a tiempo). La bici se sube y se baja con «Bici» o la tecla B.
- **Por qué no rompe la regla 1:** solo cambia lo rápido que se anda por el mapa. Los ejercicios, los encuentros, el combate, los puntos y el dominio son iguales vayas como vayas. Se paga con Cifras, que solo se ganan resolviendo; nunca con dinero ni con anuncios.
- **Las botas de saltos de Cima no cambian:** las sigue dando la historia de los Montes. Salen en la pestaña «Para moverte» de la tienda con su candado («Te las da Cima…»), pero no se compran.

## 2026-12-01 · Contar y comparar hasta 199, y euros

- **Contexto:** eran los saberes del ciclo inicial que faltaban. Modo autónomo: decide Claude.
- **Tres habilidades nuevas en el Bosque de las Decenas**, después de los problemas hasta 100 y antes de las tablas: `count-within-199` (el número de después o de antes, cruzando decenas y el 100, y series de 10 en 10), `compare-within-199` (¿cuál es mayor o menor?, a menudo con las cifras cambiadas: 147 y 174) y `money-within-50` (juntar una moneda o billete con otro, y pagar). Son preguntas con texto (operador `mixed`), con su criatura problemus (Hormiga, Ardilla y Hucha, nombres provisionales) y entran en la prueba del jefe del Bosque.
- **Se siguen respondiendo con el teclado de números.** Comparar no es una cuenta, pero se guarda como una para que la respuesta cuadre siempre (mayor = menor + diferencia), y tiene sus propias pistas (centenas, decenas, unidades) sin decir cuál gana.
- **Alcance:** hasta 199 y 50 € (lo de Cataluña); el estatal llega a 999 y 100 €, y el bloque lo dice. La voz ya lee hasta 999 y dice «veintiún euros».
- Quien ya jugaba y tenía dominadas las habilidades de antes pasa por estas antes de las tablas: es lo que pide el currículo.

## 2026-12-01 · Ciclos medio y superior, e informe para la familia

- **Contexto:** pendiente del currículo («seguimos»). Modo autónomo: decide Claude.
- **Criterios de los tres ciclos en los dos currículos** y saberes del sentido numérico del ciclo medio. Las tablas quedan ligadas a «CM 4.3, CM 5.1» (Cataluña: patrones y conexiones) y «C2 3.1, C2 5.1» (estatal). Textos resumidos; códigos oficiales.
- **Informe de la familia:** lo mismo que ve el docente, solo de su hijo (`family_exams`). Es del plan Familia, pero **mientras no haya pagos está abierto** a toda familia con cuenta: cobrar lo decide Luis cuando se monten los pagos. No compara con otros niños.

## 2026-12-01 · Currículo estatal (RD 157/2022), primer ciclo

- **Contexto:** pendiente del currículo. El anexo de Matemáticas del RD 157/2022 se cortaba en todas las copias; se ha leído el primer ciclo de una copia del anexo (competencias, 17 criterios y saberes del sentido numérico).
- **Datos con prefijo `es.c1.`** junto a los de Cataluña (`cat.ci.`); cada bloque cita los dos. Códigos oficiales; textos largos resumidos.
- **El informe sale con uno u otro**, con un botón para cambiar. Por defecto, Cataluña (donde empieza el piloto).
- Lo que aún falta: los otros ciclos del estatal y los criterios del ciclo medio de los dos (tablas).

## 2026-12-01 · Prueba de clase lanzada por el docente

- **Contexto:** pendiente del currículo (plan Docente gratis: «panel y pruebas de clase»). Modo autónomo: decide Claude.
- **Reutiliza el rato de clase (#127)** en vez de inventar otra cosa: el docente lanza la prueba de una región 20 minutos y el siguiente combate de cada alumno la empieza. Nada nuevo en el servidor salvo `classes.session_exam` (la región) y `start_class_exam`; las respuestas llevan la misma marca que la del jefe, así que salen solas en `class_exams` y en el informe.
- **Que todos lleguen a las 12 preguntas:** durante la prueba no se baja de un corazón (como en el primer combate), la criatura aguanta con 1 de vida y no se ofrece rescatarla. Fallar sigue sin quitar nada.
- **Una vez por rato y aparato** (`sessionStorage`). Descartado: guardarlo en el servidor por niño, porque no hace falta otro dato.

## 2026-12-01 · Currículo oficial, jefe como prueba y dos capas de estadísticas

- **Contexto:** una profesora le dijo a Luis que lo que más pedirán los colegios es que el juego siga el temario oficial, con pruebas con nota. Investigación en [docs/CURRICULO.md](CURRICULO.md). Luis aprobó las tres recomendaciones el 1 dic 2026.
- **Currículo como datos:** cada habilidad está en un bloque de Kalku ligado a saberes y criterios del Decret 175/2022 (ciclo inicial). Se habla de ciclos, no de cursos. Lo estatal (RD 157/2022) queda pendiente hasta leer su anexo: no se inventa.
- **Jefe = prueba de bloque:** 12 preguntas fijas de la región. Cuenta el primer intento sin pista; el tiempo nunca. Cortes 90/75/50 (excelente, notable, satisfactorio, «todavía no»). El niño ve 1–3 estrellas (3 desde 75 %, 2 desde 50 %), nunca 0, y la mejor marca no baja. Fallar sigue costando corazones dentro del combate como antes; no se quita nada ganado.
- **Prueba común frente a «cada niño a su nivel»:** al jefe solo se llega al terminar la región, así que ya es su nivel. En el informe, un bloque no practicado sale como «aún no practicado», no como «todavía no».
- **Dos capas:** el niño ve estrellas y ánimos (gratis). El adulto ve el resultado por bloque y criterio. Planes propuestos: Docente gratis (1 clase, panel y pruebas de clase), Centro 2 € por alumno y año con mínimo de 99 € (informe por criterio imprimible, histórico, dirección), Familia 4,99 €/mes o 39,99 €/año (informe de su hijo). Nada de esto da ventaja en el juego.

## 2026-11-27 · Tiempo y hora en el mapa

- **Contexto:** Luis pidió seguir («vale siguientes pasos»). El mapa era igual siempre; un mundo que cambia invita a volver cada día sin premiar las rachas. Modo autónomo: decide Claude.
- **Tiempo del día (`content/sky.ts`):** sol, nubes, lluvia, nieve, hojas o pétalos, según la estación (nunca nieve en verano ni hojas en primavera; casi siempre sol en verano). Sale de la fecha de Madrid y la región con semilla: **el mismo para todos el mismo día**, para que en clase lo vean igual. Una frase corta lo cuenta la primera vez del día («¡Hoy llueve! Las criaturas siguen jugando bajo la lluvia.»).
- **Luz según la hora de Madrid:** amanecer (7–8), día, atardecer (18–19) y noche con luciérnagas. Velos suaves: de noche se sigue viendo todo; la letra va en HTML y no cambia.
- **Solo se ve:** no cambia encuentros, ejercicios, Cifras ni nada del juego. Con «menos movimiento» solo queda el color (sin lluvia ni partículas).
- Panel DEV: forzar el tiempo y la hora para probarlos.

## 2026-11-27 · La casa del niño

- **Contexto:** tras el compañero, Luis pidió seguir con lo siguiente («no pares»). Las Cifras se acumulaban sin mucho en qué gastarlas y faltaba un sitio propio en el juego. Modo autónomo: decide Claude.
- **Qué es:** la primera casa del pueblo de Pradera Uno es la del niño. Se entra parándose en su puerta o con el botón «Mi casa» del mapa (desde cualquier región; al salir vuelve al mismo sitio). Dentro, una habitación vista de frente con su personaje y su compañero junto a la puerta.
- **Decorar:** se toca un mueble abajo (o uno ya puesto) y luego un sitio del suelo. Si no cabe, lo dice y no pasa nada. «Guardar en la caja» lo quita sin perderlo. Las alfombras van debajo de los demás muebles.
- **Muebles como datos (`home.ts`) y dibujados por código (`art/furniture.ts`):** 16 muebles de 14 dibujos. Cama y mesa desde el principio; 11 se compran con Cifras (60 a 400, algunos desde un nivel); copas con las gemas de sumar y restar hasta 10; telescopio al nivel 8. Mismas reglas que la ropa: **nada da ventaja**, lo de nivel o gema no se puede comprar antes, y un guardado con muebles que no se tienen o que no caben los devuelve a la caja.
- Se guarda como `home` (comprados y colocados). Un corazón encima del tejado marca cuál es su casa, y al ganar un mueble (nivel o gema) sale el aviso «¡Mueble nuevo!» como con la ropa.

## 2026-11-27 · Compañero y tienda del Bosque

- **Contexto:** tras los objetos, Luis pidió seguir con los siguientes pasos. Modo autónomo: decide Claude.
- **Compañero:** en la Colección, cada criatura rescatada tiene «Que me acompañe». La elegida anda un paso por detrás del personaje en el mapa (más pequeña que las salvajes para no confundirla) y en el combate se queda detrás y salta de alegría al acertar. Si se rescató brillante, va brillante. **No da ninguna ventaja:** no cambia daño, vida ni Cifras. Contra el jefe, el amigo que sale a ayudar entre fases (ya existía, #109) pasa a ser el compañero, para no duplicarlo. Se guarda como `companion` y se descarta si la criatura ya no está en la colección. *(Cambiado el 2026-12-13: el compañero crece y da una ayuda pequeña en los combates del mapa; ver «Tu equipo crece (#177)».)*
- **Tienda en el Bosque:** el campamento de Olma tiene una tienda pequeña con el mismo catálogo; se añaden dos objetos del bosque (gorro de bellota, nivel 6; capa de hojas, nivel 7).

## 2026-11-27 · Objetos: tienda, armario, cofre sorpresa y límite de Cifras (#12, #13, #72)

- **Contexto:** Luis pidió «tema items y cosas random». Las Cifras no servían para nada y los tesoros de las zonas eran solo un nombre. Modo autónomo: decide Claude, pensando en cómo lo vería un colegio.
- **Objetos = piezas del personaje, como datos (`outfit.ts`):** dos capas nuevas, **espalda** (capas, detrás del cuerpo) y **sombrero** (encima de todo). Cada pieza dice cómo se consigue (`get`): sin campo, desde el principio; `shop` (Cifras, con nivel o gema opcional); `treasure` (cofre de una zona); `level`; `gem`; `gift` (cofre sorpresa). Ninguna pieza tiene datos de combate (test): son solo dibujo y nombre (regla 1). La piel y el pelo nunca se compran.
- **Tienda del pueblo (#12):** se entra parándose delante de la puerta de la tienda de Pradera Uno. 9 objetos de 120 a 1000 Cifras. Tocar uno lo prueba en el personaje (gratis); «Comprar» solo sale si se puede comprar ya y se activa con Cifras suficientes. Lo que pide nivel o gema **no se puede comprar antes** (más claro para un niño de 6 años que comprar algo que no se puede poner).
- **Armario:** botón en el mapa, pestañas por capa (Sombrero, Capa, Ropa, Accesorio, Pelo, Piel) y tarjetas grandes con el personaje puesto. Lo que no se tiene sale con candado y el motivo en letra clara («Desde el nivel 6», «En el cofre de: Cueva», «En un cofre sorpresa»). Un guardado con piezas que no se tienen vuelve a la de por defecto.
- **Premios por aprender (#72):** los 5 tesoros de zona se llevan puestos (los recogidos antes cuentan solos), capa al nivel 3, diadema al 5, capa dorada al 10 e insignias con las gemas de sumar y restar hasta 10. Al ganarlas sale un aviso abajo («¡Nuevo objeto! … Póntelo en el Armario»).
- **Cofre sorpresa del día, pensado para que no parezca una apuesta:** uno al día, en una casilla fija para esa fecha y región (igual para todos, hora de Madrid), morado para distinguirlo. Se abre **resolviendo una cuenta** de su nivel (fallar da pista y otra cuenta, no quita nada). Dentro está **siempre el siguiente regalo de una lista fija** que aún no tiene: sin rarezas, sin probabilidades, sin repetidos y sin nada que comprar para tener más cofres. Cuando los tiene todos, da 30 Cifras. No se acumulan días ni se pierde nada por no entrar. Lo «sorpresa» es qué regalo toca hoy, no si toca.
- **Límite diario de Cifras (#13):** las habilidades ya dominadas dan como mucho **150 Cifras al día** (unas 10–15 respuestas); pasado el tope siguen dando dominio y experiencia, pero 0 Cifras, con un aviso amable («Esto ya lo dominas… ¡Prueba algo nuevo!»). Los ejercicios de reto y los de habilidades con menos de 40 de dominio dan un **25 % extra**. Nunca se quitan Cifras. Las preguntas propias de un temario no cuentan para el tope. Lógica pura en `@kalku/exercises` (`coinCap.ts`), con tests.
- **Descartado:** cajas de botín con rarezas, objetos que den vida o daño, comprar cofres, rachas de días que se pierden.

## 2026-11-27 · Pantalla de inicio y flujos guiados

- **Contexto:** Luis no entendía la pantalla de familia (código del niño sin explicar, casilla de consentimiento suelta, un error rojo antes de hacer nada, botones sin orden) y el juego empezaba directamente en «¿En qué curso estás?». Modo autónomo: decide Claude.
- **Pantalla de inicio (`TitleScene`):** siempre se entra por ella (salvo un alumno de clase ya dentro en la pestaña, `?clase` y `?combate`). Solo tres caminos: «Empezar a jugar» / «Seguir jugando» (con «¡Hola de nuevo, apodo!» y el nivel), «Entro con mi clase» y, arriba y pequeño, el idioma y «Familias y docentes». Lo de adultos sale de las pantallas del niño (el apodo ya no lleva botones de clase ni de familia).
- **Fondo por código, no con Phaser:** el atardecer de Pradera Uno se dibuja con `@kalku/art` (`title.ts`, con tests) en un `<canvas>` propio que cubre la pantalla con píxeles enteros, para que en un móvil vertical no salga una franja con bordes negros. Lo que se mueve (nubes, estrellas, criaturas, números que suben) se anima encima a 30 fps y se queda quieto con «reducir movimiento». El nombre «Kalku» va en letra redonda y gorda, no en fuente pixel; las cifras pixeladas que suben son adorno.
- **Una sola zona de adultos:** desde la portada y desde Ajustes, tras la cuenta, tarjetas grandes: «Soy madre, padre o tutor», «Soy docente», «Datos de este aparato» y «Privacidad».
- **Familia por pasos:** para qué sirve y correo → «Mira tu correo» con 3 pasos → tu familia → «Añadir un hijo»: ¿dónde juega? (este aparato / otro aparato con los pasos para sacar el código) → permiso explicado (qué guardamos, qué no, prueba y cómo retirarlo). «Siguiente» solo se activa con las 8 letras del código y «Dar permiso y añadir» solo al marcar la casilla: así no hay errores antes de hacer nada. Se dice «permiso» en vez de «consentimiento» en la interfaz (el texto legal sigue igual).
- **Docentes por pasos:** qué ofrece Kalku y correo → «¿Tu centro ya usa Kalku?» con tres tarjetas (tengo el código / darlo de alta / solo probar con mi clase), cada una en su pantalla. Renovar el código, dejar el centro y cerrar sesión pasan a «Más opciones».
- **Niño nuevo:** «Paso 1 de 3» (curso), «Paso 2 de 3» (apodo) y «Paso 3 de 3» (personaje).

## 2026-11-26 · Combate con gracia y sonido por código (#84, #85)

- **Contexto:** Luis vio la versión de piloto y le pareció que no había juego: todo lo hecho era invisible. Se abre el hito 3 (historia de Pradera Uno, guion en [HISTORIA.md](HISTORIA.md)) centrado en lo que ve y siente el niño. Modo autónomo: decide Claude.
- **Hechizos en vez de ataques:** «Ataque rápido» y «Ataque fuerte» pasan a llamarse **Chispa** y **Rayo**, con una línea debajo («fácil» / «reto · ×1,5»). A las criaturas no se las derrota: se les **devuelve la chispa**. Empiezan grises (filtro de color en WebGL) y recuperan el color con cada acierto.
- **Daño fijo por chispa (8, ×1,5 el rayo, ×1,5 la debilidad):** antes el daño eran los puntos del ejercicio y casi todos los combates acababan de un golpe. Ahora un combate dura 3–5 aciertos y la rapidez no cambia cuánto dura (regla 3). Las Cifras siguen saliendo de `scoreAnswer`.
- **Efectos:** escenario dibujado por código (cielo, nubes, colinas, tarimas), entrada animada, proyectil con estela, números que saltan (en HTML, letra clara), sacudida en el rayo, racha a partir de 3, burla amable al fallar y celebración con estrellas y confeti. Tras acertar se quita el teclado para que el combate se vea grande. Con «reducir movimiento» no hay sacudidas, partículas ni confeti.
- **Sonido sin ficheros (`apps/game/src/audio/sound.ts`):** efectos y cuatro melodías como datos (notas), tocados con Web Audio. Sin dependencias. Arranca en el primer toque (política de los navegadores). Ajustes «Sonido» y «Música», guardados en el progreso. El fallo suena como un «uy» suave, nunca como un zumbido de error.
- **`applyTextSize` pasa a `applySettings`:** ahora también aplica el sonido.

## 2026-11-27 · Dominio de la clase para el docente (#55)

- **Decisiones (25 nov, Claude en modo autónomo por encargo de Luis):** (1) el docente nunca ve las respuestas: solo totales por día (intentos y aciertos) y dominio por habilidad, con las funciones `class_mastery` y `class_student_days` (`security definer`, solo para quien lee la clase: su docente y la dirección del centro; `answers` sigue sin política para docentes); (2) «varios días» = 3 días con actividad seguidos por debajo del 70 %, contando solo días con al menos 5 respuestas (`FLAG_DAYS`, `FLAG_MIN_ANSWERS`); un día sin jugar o con pocas respuestas ni cuenta ni rompe la racha; (3) cuatro tramos con icono y número (0–39 «empezando», 40–69 «avanzando», 70–89 «bien», 90–100 «dominada») y casilla vacía si no ha empezado.
- **La marca se calcula en `@kalku/content` (`classProgress.ts`), no en SQL:** el servidor solo da los totales por día de los últimos 14 días; así la regla es un dato con tests y se puede cambiar sin migración.
- **Sin rankings:** la tabla va siempre por orden alfabético de apodo, nunca por dominio. Los días se cuentan en hora de Madrid.
- **Sin probar en local:** el test pgTAP (`panel_dominio.test.sql`) lo ejecuta la CI de Supabase; el panel HTML no tiene test de DOM (el proyecto no usa jsdom), se comprueba a mano.

## 2026-11-26 · Resumen semanal por correo para las familias (#56)

- **Decisiones (25 nov, Claude en modo autónomo por encargo de Luis):** (1) activado por defecto, solo para adultos con correo confirmado y al menos un niño con consentimiento, con baja en un clic en cada correo; (2) el idioma se guarda en la familia (`families.summary_locale`, por defecto `es`) y se elige en «Familia»; (3) la clave de Brevo y el remitente los pone Luis como secretos de Supabase, nunca en el repo; sin ellos el envío queda inactivo; (4) las funciones `weekly-summary` y `unsubscribe` se despliegan con `supabase-migrar.yml`; la app de Claude no puede editar workflows, así que **Luis añade a mano** al final de ese fichero: `supabase functions deploy weekly-summary --project-ref nxaehojnwutxpshqwzeo --yes --no-verify-jwt` y lo mismo con `unsubscribe` (sin `--no-verify-jwt` la baja no abriría desde el correo).
- **Cálculo en `@kalku/content` (`weeklySummary.ts`), función pura:** por niño, días jugados (día natural en Europe/Madrid), ejercicios y aciertos de la semana. «Avanza» una habilidad con al menos 3 aciertos esa semana (`ADVANCE_MIN_CORRECT`). No se guarda el historial de dominio, así que no se puede restar «dominio al final − al inicio»; esta regla se calcula solo con `answers`. El correo nunca habla de fallos (regla 2) y no se manda si nadie ha jugado.
- **Sin rastreo (regla 5):** correo de solo texto (`textContent`, sin HTML: no hay píxel posible), con un único enlace, el de baja, directo a nuestro dominio. El token va en el fragmento (`baja.html#<token>`), que el navegador no envía a ningún servidor. **Luis: confirma en Brevo (Transactional → Settings) que el seguimiento de aperturas y de clics está apagado**; la API de envío no tiene un ajuste por correo.
- **Baja sin guardar nada:** el token es `<id de familia>.<HMAC-SHA256>` con el secreto del servidor (`KALKU_JWT_SECRET`); la función `unsubscribe` (sin inicio de sesión) comprueba la firma y marca `summary_opt_out_at`. También se puede desactivar en «Familia».
- **Servidor:** `weekly_summary_data` (solo `service_role`) devuelve las familias a las que toca enviar y solo los niños con consentimiento. La tarea `weekly-summary` de `pg_cron` (lunes 07:00 UTC) llama a la función con `pg_net`; la dirección y la clave están en Vault (`weekly_summary_url`, `weekly_summary_secret`) y, si faltan, no hace nada. La función comprueba esa clave contra el secreto `SUMMARY_CRON_SECRET`.
- **Para activarlo (lo hace Luis):** secretos `BREVO_API_KEY`, `SUMMARY_SENDER`, `SUMMARY_CRON_SECRET` (y `SITE_URL` si el dominio no es kalkujuego.com) en Edge Functions; y en Vault `weekly_summary_url` (`https://<proyecto>.supabase.co/functions/v1/weekly-summary`) y `weekly_summary_secret` (el mismo valor que `SUMMARY_CRON_SECRET`).
- **Política de privacidad 0.4:** el correo del adulto se usa también para el resumen semanal; Brevo lo envía sin seguimiento.

## 2026-11-26 · Entrar en la clase con apodo + animal o con el código (#53)

- **Decisiones (25 nov, Claude en modo autónomo por encargo de Luis):** (1) límite de intentos en el servidor por alumno: tras 3 fallos seguidos, 30 s, luego 1 min y 5 min como tope; un acierto lo pone a cero y un fallo de hace más de una hora no cuenta; sin pantalla de desbloqueo (el docente regenera la tarjeta si hace falta); (2) con el QR o el id de la clase solo se ven apodos, nunca hash, pista ni animal; (3) al salir se sube lo pendiente 3 s como mucho y luego se borra todo lo local, haya red o no (la última partida sin subir se pierde); (4) `class-session` firma con `KALKU_JWT_SECRET` y se despliega sola desde `supabase-migrar.yml`.
- **Quien comprueba es el servidor.** La función SQL `class_login` (solo `service_role`) mira el animal o el hash, cuenta los fallos con la fila bloqueada (sin carreras) y devuelve el niño del alumno. La Edge Function `class-session` solo valida la petición, calcula el hash y firma la sesión (un día, sin refresco). Sin `verify_jwt`: el niño aún no tiene sesión. El mismo mensaje para «no existe» y «no es tu animal».
- **El niño nace al primer acceso:** `class_students.child_id` se rellena entonces, y se crean su cuenta anónima, su `children` y su `class_children`; así el docente ve su progreso con los permisos de #51. Regenerar la tarjeta no cambia su niño: conserva el progreso.
- **Código de la tarjeta:** además del límite por alumno, hay otro por clase (`class_login_limits`) para los códigos que no existen: tras 10 seguidos, 30 s, 1 min y 5 min; sin él, quien tuviera el QR podría probar los 5.400 códigos. 10 y no 3 para que un error de tecleo de un niño no frene a la clase.
- **Aparato compartido:** si la dirección lleva `?clase` (QR o «Entro con mi clase»), la sesión de Supabase se guarda en `sessionStorage`, no en `localStorage`. La copia local del progreso sí va en `localStorage` (jugar sin red) y se marca con `kalku:class-device`. «Salir» la borra (y la sesión). Si cierran la pestaña sin salir, la copia queda marcada pero sin sesión: al abrir el juego se borra. Entrar un alumno distinto borra siempre lo del anterior.
- **Sin código corto de clase:** las clases no tienen un código corto escribible (solo su id). Si no hay QR se pide el enlace de la tarjeta o el id de la clase. Un código corto de clase pediría esquema y pantalla del docente: queda como idea para una issue aparte.
- **Animales con dibujo:** cada animal secreto lleva un emoji (dato en `SECRET_ANIMALS`) para que los reconozca un niño que lee poco; la tarjeta impresa sigue con el nombre.

## 2026-11-25 · Zonas del mapa que se abren con gemas o nivel (#71)

- **Decisiones (25 nov, Claude en modo autónomo por encargo de Luis):** (1) el cofre de cada zona da un «tesoro» cosmético (id en los datos, guardado en `treasures` y visible en la Colección); se conectará al personaje cuando existan #11/#12 y nunca da ventaja en combate; (2) dentro salen las criaturas existentes con la habilidad de reto (`challengeSkill`); las raras nuevas irán aparte, como datos; (3) requisitos provisionales, en datos: puente roto = gema de restas llevando, cueva = nivel 3, puerta de piedra = gema de sumas llevando + nivel 5.
- **Una zona = una entrada en `ZONES` (`@kalku/content`) + un lugar con `zone` en `regions.ts` (`@kalku/world`).** La pieza se escribe como texto con `G` (puerta, no se pisa) y `K` (cofre). El mapa generado sale con la puerta cerrada y `openGate` devuelve uno nuevo con ella abierta. Las zonas salen en ramal del último lugar que no es zona, no en el camino principal.
- **`isZoneOpen(requisito, { gems, level })` no recibe monedas:** no hay forma de abrir una zona con ellas (regla 1). La prueba de nivel no da gemas ni XP, así que no abre nada; se gana jugando.
- **Se abre al acercarse (≤ 2 casillas) si se cumple el requisito**, con una animación de la puerta una sola vez; queda guardado en `zonesOpened` (en `children.extra`, sin migración de SQL) y no se repite. Sin «reducir movimiento» desaparece sin animar.
- **Cartel:** HTML con letra clara y la gema dibujada («Necesitas la gema de …», «Necesitas el nivel N»), es/ca.
- **Criaturas:** no salen ni andan dentro de una zona cerrada (filtro opcional en `wildlife.ts`); `assign` recibe la casilla para decidir la habilidad.
- **Provisional:** las tres puertas usan el mismo dibujo de piedra y el mismo claro; falta distinguir puente, cueva y puerta con dibujos propios. El nivel no se valida en el servidor todavía (ver #69).

## 2026-11-25 · Clases con tarjetas imprimibles (#52)

- **Decisiones (25 nov, tomadas por Claude en modo autónomo por encargo de Luis):** (1) del código solo se guarda el hash y una pista (sus dos primeras letras); el docente no puede volver a verlo y, si se pierde la tarjeta, regenera e imprime; (2) el QR se genera con `qrcode-generator` (MIT, sin dependencias, versión fija 2.0.4) y solo lleva `/?clase=<id>`, sin datos del alumno; (3) la tarjeta lleva impreso el apodo del docente y la hoja no se guarda en el servidor.
- **Alumnos de clase aparte de `children`:** un alumno con tarjeta aún no ha entrado nunca, así que tiene su propia tabla `class_students` (apodo de 1 a 20 letras, hash, pista, animal). Entrar con la tarjeta (siguiente issue) lo enlazará con un niño. Mismo límite de 30 con trigger. RLS forzada: lee quien lee la clase; escribe solo el docente que la creó, por funciones (`create_class`, `add_student`, `regenerate_student_code`, `remove_student`). La dirección ve, no escribe. El cliente no puede leer el hash.
- **Códigos:** `PALABRA-NN` con una lista propia de 60 palabras sin tildes (`packages/content/src/classCodes.ts`, con test de vetadas y repetidas) y 90 números: 5.400 códigos por clase. Se generan con `createRng(randomSeed())` en el aparato del docente; el hash es sha-256 de `<id de la clase>:<CÓDIGO>` (la clase hace de sal) y es único por clase. Si el servidor dice `code-taken`, se prueba con otro. 6 animales secretos como datos con nombre es/ca.
- **Regenerar** cambia código y animal; el anterior deja de existir porque ya no hay nada que lo reconozca.
- **Impresión:** hojas A4 de 8 tarjetas (2×4, 105×74,25 mm) con CSS `@media print`, cada tarjeta en castellano y catalán. Los códigos en claro solo viven en memoria hasta cerrar la página: hay que imprimir antes de salir.
- **Privacidad:** el apodo avisa si parece nombre y apellido (el docente puede seguir). `class_students` está en la política de privacidad; no se cambia su versión porque solo afecta a datos de docentes y alumnos de centro, cubiertos por el contrato del centro.

## 2026-11-25 · Nivel del personaje (#69)

- **Decisiones de Luis (25 nov):** (1) acierto con pista = la mitad de XP, nunca 0; la rapidez y las rachas no dan XP; (2) XP por acierto = 10 × dificultad, niveles 2 → 400, 3 → 900, 4 → 1.500, 5 → 2.300 y luego ~30 % más por nivel hasta el 30; (3) la XP la escribe el cliente en `children.extra`, sin validar en el servidor por ahora (se validará en `answer` cuando un nivel desbloquee cosas, #71).
- **Curva en datos:** `LEVELS` en `packages/exercises/src/levels.ts` (XP acumulada por nivel). El nivel **no se guarda**: `levelForXp(xp)` lo calcula siempre. Solo se guarda `xp`.
- **Reglas:** fallar da 0 XP y nunca resta; `xpForAnswer` no recibe el tiempo. Tests: 1.000 respuestas con semilla fija nunca bajan XP ni nivel.
- **Subida de nivel:** estrella en pixel art generada por código (`drawStar`) y mensaje en letra clara, es/ca; con voz si «Voz automática» está activa; sin animación con «reducir movimiento».

## 2026-11-25 · Cuentas de centro y de docente (#51)

- **Decisiones de Luis (25 nov):** (1) la pantalla es una página aparte dentro de `apps/game` (`docentes.html`, sin Phaser) y se moverá a `apps/panel/` en el bloque 9; (2) aquí solo van las tablas `classes` y `class_children`, con permisos y límite de 30; crear clases desde la pantalla, tarjetas y QR van en #52; (3) el código del centro no caduca solo: el director lo renueva y el anterior deja de valer; (4) el borrado a los 30 días (#48) no toca a los niños que están en `class_children`.
- **Mismo patrón que la familia:** el docente es un adulto con enlace de correo (cliente de adulto, `is_adult()`); las tablas tienen RLS forzada, el adulto solo lee y todo cambio va por funciones `security definer` (`create_school`, `rotate_school_code`, `join_school_with_code`, `leave_school`). Un niño (anónimo) no puede ejecutar ninguna.
- **Tablas:** `schools` (nombre y hash del código; el cliente no puede leer el hash), `teachers` (un adulto está en un solo centro o en ninguno; rol `director` o `docente`), `school_contracts` (versión del contrato, fecha y quién lo aceptó, por id), `classes` (de un docente, con o sin centro) y `class_children` (clave primaria = niño: una sola clase; máximo 30 con un trigger que bloquea la fila de la clase). Ninguna guarda correo ni nombre real.
- **Alta de centro:** exige correo confirmado, nombre y aceptar el contrato de encargo (`CONTRACT_VERSION` en `@kalku/content`, enlazado desde la pantalla al texto de `docs/legal/`, borrador pendiente de revisión legal). Quien lo crea es director. El código (8 caracteres, como el de los niños) solo se muestra una vez, al crearlo o renovarlo; en la base solo queda el hash.
- **Permisos:** el docente lee sus clases, y de sus alumnos la ficha y el dominio; nunca las respuestas. El director lee además las clases de los docentes de su centro. Un docente sin centro tiene sus clases igual. Un docente no puede estar en dos centros, y el director no puede dejar el suyo (nadie renovaría el código); un docente que sale conserva sus clases.
- **Un niño, una clase.** Si más adelante hace falta que esté en varias, se cambia la clave de `class_children`.
- **Política de privacidad 0.3** (borrador): tablas nuevas, el centro como responsable y Kalku como encargado, y el correo del docente en el sistema de acceso. La exportación del niño incluye su fila de `class_children`.
- **Pendiente de Luis:** el contrato del centro sigue siendo una plantilla sin revisar por un abogado; hasta entonces no hay que dar de alta centros reales.

## 2026-11-24 · Consentimiento de los padres (#48)

- **Decisiones de Luis (24 nov):** (1) sin segundo correo: basta el enlace de acceso; al unir, el adulto marca «Soy su madre, padre o tutor» y acepta la política, y el servidor exige el correo confirmado; (2) los 30 días se cuentan **sin jugar** desde `children.last_active_at`, y «Para adultos» avisa de que sin familia el progreso caduca; (3) el correo del adulto solo en `parental_consents.adult_email`, sin lectura salvo funciones del servidor.
- **Unir = consentir:** `join_family_with_code(código, versión_política, es_tutor)` falla (`email-not-confirmed`, `consent-required`) si falta algo, y en la misma transacción une e inserta el consentimiento (fecha, versión, correo). Volver a unir al mismo niño no cambia el consentimiento original.
- **`parental_consents`:** RLS forzada y sin permisos para nadie desde el cliente. El test de #47 ahora admite una única columna de correo en `public`: esa. La exportación del niño incluye el consentimiento sin el correo.
- **Retirar el consentimiento** (`withdraw_consent`, solo el adulto de la familia): borra la cuenta del niño en `auth.users` y todo cae por `on delete cascade`, incluida la fila con el correo. **Soltar al niño** de la familia (`leave_family`) también borra su consentimiento y el correo: el niño vuelve a ser una cuenta sin consentimiento y caduca a los 30 días sin jugar. Borrar la cuenta del adulto borra sus consentimientos por cascada (misma consecuencia).
- **Borrado automático:** `purge_unconsented_children()` borra a los niños sin consentimiento con `last_active_at` de hace más de 30 días; `pg_cron` la lanza cada día a las 03:00 UTC (la migración lo programa si la extensión existe; si no, avisa). `last_active_at` se actualiza con triggers al guardar respuestas o dominio, como mucho una vez por hora.
- **Política de privacidad 0.2** (borrador para el abogado): consentimiento, correo del adulto, 30 días sin consentimiento.
- **Pendiente de Luis:** comprobar en el panel de Supabase que existe el trabajo `purge-unconsented-children` (Database → Cron) y que `pg_cron` está activo en el proyecto real.

## 2026-11-24 · Cuenta de familia (#47)

- **Decisiones de Luis (23 nov):** (1) el adulto entra como niño en otro aparato con la Edge Function `child-session`, que crea una sesión del mismo niño (su `id` no cambia, no se copian filas); (2) ese niño juega como en su aparato, sin acceso al correo ni a los otros hijos; (3) un niño que ya está en otra familia se rechaza: solo se suelta desde su familia (`leave_family`) o borrando su cuenta (#63).
- **El adulto es un usuario no anónimo de Supabase** (enlace de correo, sin contraseña, Brevo). El correo vive solo en `auth.users`; un test pgTAP falla si alguna tabla de `public` tiene una columna de correo, y el test de integración comprueba que ni la ficha ni la exportación del niño lo llevan. `is_adult()` lee `is_anonymous` del token: las funciones y las políticas de adulto lo exigen, y las de niño lo prohíben.
- **Tablas:** `families` (un adulto, una familia), `family_children` (clave primaria = niño: solo una familia; máximo 4 con un trigger que bloquea la fila de la familia) y `link_codes` (hash sha-256 de un código de 8 caracteres, 10 minutos, un solo uso). RLS forzada; el adulto solo lee `families`, `family_children`, `children` y `progress` de su familia (no las respuestas) y nunca escribe: todo cambio va por funciones `security definer` (`create_link_code`, `join_family_with_code`, `leave_family`).
- **Dos clientes de Supabase en el navegador:** el del adulto usa otra clave de `localStorage` (`kalku-adult-auth`) y es el único que lee el enlace de la URL. Así entrar como adulto no pisa la sesión del niño de ese aparato, y «unir desde este aparato» es: el niño pide un código con su sesión y el adulto lo usa con la suya. Por eso no existe una función SQL «unir desde este aparato».
- **Unir no copia ni mueve nada:** solo inserta una fila en `family_children`; el progreso del niño no se toca. Volver a unir al mismo niño no cambia nada (ni siquiera con la familia llena).
- **`child-session` firma un JWT del niño** (HS256, 7 días, `sub` = id del niño, `is_anonymous: true`) con el secreto `KALKU_JWT_SECRET`, que solo existe en el servidor. No hay token de refresco: pasados 7 días el adulto vuelve a entrar como él. **Pendiente de Luis:** `supabase secrets set KALKU_JWT_SECRET=<JWT secret del proyecto>` y comprobar en el proyecto real que el proyecto acepta tokens HS256 (clave heredada); la CI no arranca el runtime de funciones, así que esta función solo tiene test de la firma, no de extremo a extremo.
- **Clave heredada (23 nov):** el proyecto real firma con una clave ECC (P-256) y conserva la HS256 heredada en «Previously used keys», así que sigue aceptando los tokens de `child-session`. **No revocar la clave heredada** mientras `child-session` firme con ella. `supabase-migrar.yml` despliega `answer` y `child-session`.
- **Cambio de niño en un aparato:** la copia local lleva su dueño (`kalku:owner`). Si la sesión es de otro niño, la copia se borra antes de leerla: dos niños nunca comparten monedas, apodo ni ajustes. Si el servidor falla al entrar como un niño, el aparato queda como estaba.
- **«Para adultos» y la pantalla de apodo:** la sección Familia va detrás de la cuenta 47 × 6; en la pantalla de apodo, el enlace «Ya tengo cuenta de familia» pasa por la misma cuenta.
- **Correo:** en local lo recoge Inbucket. El SMTP de Brevo se configura en el panel de Supabase (Auth → SMTP), sin claves en el repo (pendiente de Luis). La política de privacidad y el contrato ya dicen que Brevo está activo y que el correo del adulto se guarda solo en el sistema de acceso.
- **Fuera de alcance:** consentimiento parental (#48), plan de pago, informes por correo.

## 2026-11-23 · Exportar y borrar los datos de un niño (#50)

- **Dos funciones SQL** (`export_my_data`, `delete_my_account`, `security definer`) que solo actúan sobre `auth.uid()`. El cliente no puede borrar `auth.users` ni `answers`, por eso hace falta función. `anon` no puede ejecutarlas.
- **El borrado es borrar la fila de `auth.users`:** `on delete cascade` se lleva `children`, `progress` y `answers`. Una tabla futura con `child_id` debe tener también `on delete cascade`, y el export usa `to_jsonb(fila)`, así que incluye las columnas nuevas. Un test pgTAP falla si una tabla con `child_id` no está en el export.
- **«Para adultos» en Ajustes** (decidido con Luis), tras una cuenta tipo 47 × 6 con semilla. No es seguridad, solo evita borrados por error. Confirmación en dos pasos, con «No, volver» como botón principal.
- **Si el servidor falla, no se borra nada local** y se avisa; no se finge un borrado.
- **Tras borrar** se vuelve a la pantalla de apodo como un niño nuevo (cuenta anónima nueva).
- **Fuera de alcance (decidido con Luis):** un adulto sin el aparato del niño necesita cuentas de familia; mientras, la política ofrece el correo.

## 2026-11-23 · Respuestas validadas en el servidor (#46)

- **Edge Function `answer`** (`supabase/functions/answer/`): el niño manda habilidad + semilla + lo que respondió; el servidor regenera el ejercicio con `createRng(seed)`, corrige con `checkAnswer`, aplica `applyAnswer` y guarda. La lógica pura está en `packages/exercises/src/validate.ts` (con tests); la función solo identifica al niño por su token, lee el perfil y llama a `record_answers`.
- **El navegador ya no escribe `progress` ni `answers`** (solo lee). Escribe únicamente `record_answers`, que solo puede ejecutar `service_role` (clave que solo existe en el entorno de la función). `children` (apodo y `extra`) se sigue guardando desde el navegador.
- **Semilla del cliente (decidido con Luis)** + `unique (child_id, seed)`: una semilla no se responde dos veces. Un tramposo podría generar ejercicios y resolverlos con un script (acelerar, no inventar progreso); se revisa en el bloque 8.
- **Ejercicio manipulado:** el cliente manda también `a, b, c` y el hueco que vio; si no coinciden con lo regenerado, se rechaza (422) y no se guarda nada. Semillas solo como entero de 32 bits en forma canónica (`"5"`, nunca `"05"`), para que `unique` no se esquive.
- **Cifras fuera (decidido con Luis):** monedas, gemas y colección siguen en el cliente (`children.extra`); se validarán cuando haya tienda (no dan ventaja en el juego, regla 1).
- **`helped` y `slot` los declara el cliente (decidido con Luis):** el servidor no puede comprobarlos; se guarda `hints_used` en `answers` para revisar patrones raros.
- **Regla 3:** el tiempo no se envía ni se usa en el dominio; ser lento no puede restar. **Regla 2:** `applyAnswer` no baja de 0 ni quita intentos o aciertos.
- **Prueba de nivel:** se manda entera al terminar y el servidor la repite desde el principio (cada ejercicio tiene que ser el que tocaba, la prueba debe estar acabada) y aplica `applyPlacement`, que nunca baja nada.
- **El servidor manda:** el juego sigue aplicando la respuesta en local para verse al instante y, cuando llega la respuesta del servidor, pone su dominio. Sin red o con error se queda la copia local (el reintento sin conexión es del bloque 8). **Consecuencia:** el dominio local de antes de las cuentas ya no se sube (migración de prototipo); la primera respuesta validada de cada habilidad lo sustituye por el del servidor.
- **Empaquetado:** Deno no resuelve los imports `.js` → `.ts` de `@kalku/exercises`, así que `npm run build:function` (rolldown) genera `supabase/functions/answer/dist/index.js`, que es el `entrypoint` de `config.toml`. Despliegue: `supabase functions deploy answer` tras `db push` en «Supabase · aplicar migraciones» (pendiente de añadir a mano, ver PR #62); el token necesita permiso de «Edge Functions».
- **Despliegue de la función:** el workflow manual «Supabase · aplicar migraciones» empaqueta `answer` (`npm run build:function`) y la sube con `supabase functions deploy` tras las migraciones. El token `SUPABASE_ACCESS_TOKEN` necesita el permiso «Edge Functions» además de «Migrations». Hasta que se despliega, el juego sigue con la copia local. **Desde el 25 nov** se lanza solo al fusionar en main cualquier cambio de `supabase/` o `packages/exercises/` (sigue pudiendo lanzarse a mano sobre la rama de un PR para probar su vista previa). Así nadie tiene que acordarse de aplicarlas.

## 2026-11-22 · Política de privacidad y contrato para centros (#49)

- **Los textos son datos** (`packages/content/src/legal.ts`, es/ca) y la página `/privacidad` (`privacidad.html`, entrada aparte de Vite, sin Phaser) solo los pinta. Se enlaza desde Ajustes. El service worker no la sustituye por `index.html` (`navigateFallbackDenylist`).
- **Borrador:** `LEGAL_DRAFT = true` muestra «Borrador pendiente de revisión legal» en la página; las plantillas de `docs/legal/` llevan el mismo aviso. Para quitarlo, cuando el abogado dé el visto bueno: `LEGAL_DRAFT = false` y borrar el aviso de las plantillas.
- **Responsable y contacto** (decidido con Luis): marcadores `[PENDIENTE: …]` visibles; nadie inventa datos. Luis los rellena antes del piloto.
- **Conservación** (decidido con Luis): la cuenta del niño se borra tras 12 meses sin jugar y siempre a petición de la familia o del centro; los datos de un centro, al terminar el contrato. Es texto: el borrado automático aún no existe.
- **Subencargados:** Supabase (Frankfurt) y Cloudflare; Brevo marcado «cuando existan cuentas de familia» (hoy no se guarda ningún correo).
- **Un test cruza la política con `supabase/migrations/`:** si una migración añade una columna que no está en `SERVER_DATA`, falla. Así la política no se queda atrás.
- **Pendiente para el abogado:** ubicación exacta del alojamiento de Cloudflare Pages, plazo de aviso de brechas (48 h, propuesto) y jurisdicción del contrato.

## 2026-11-22 · Progreso en el servidor con cuenta anónima (#45)

- **Se guarda todo el progreso (decidido con Luis):** el dominio en `progress` y el resto (monedas, gemas, colección, encuentros, ajustes, idioma, `placementDone`) en `children.extra jsonb`, con límite de 8 KB en la base de datos. Sin datos personales; el test de privacidad ahora espera esa columna.
- **Cuenta:** al empezar, pantalla de apodo (lista o escrito) y `signInAnonymously()`; la sesión la guarda Supabase en el aparato. El apodo también queda en `localStorage` (`kalku:nickname`) para crear la cuenta más tarde si no había red.
- **Conflicto local/servidor (decidido con Luis):** gana el servidor, salvo que no tenga ningún intento y el local sí; entonces se sube el local, una sola vez (`kalku:migrated`, solo se marca si la subida confirma).
- **Apodo de varias palabras (decidido con Luis):** solo un aviso corto, sin bloquear.
- **Sin conexión:** `localStorage` es la copia; los fallos de red se ignoran y se reintenta en la siguiente guardada (subida con 1,5 s de retardo). Al arrancar se espera como mucho 4 s al servidor. Mientras haya guardados sin confirmar (`kalku:pending`), al arrancar se sube lo local en vez de bajar el servidor, para no perder lo jugado sin conexión.
- **Test de integración** con Supabase local (`sync.integracion.test.ts`) en la CI de `supabase.yml`; fuera de ella no se ejecuta porque no hay servidor local.

## 2026-11-19 · Servidor: Supabase en Frankfurt, tablas y permisos (#44)

- **Proyecto** `nxaehojnwutxpshqwzeo` (eu-central-1, plan gratis en el piloto). Migraciones en `supabase/migrations/`; la CI aplica las migraciones desde cero con Supabase local y lanza los tests pgTAP (`.github/workflows/supabase.yml`).
- **Un niño es un login anónimo de Supabase:** `children.id` = `auth.uid()`. La futura cuenta de familia conserva el mismo id.
- **Tablas mínimas:** `children` (id, apodo, fecha), `progress` (dominio por habilidad, como `SkillProgress`) y `answers` (respuesta con su semilla, para que el servidor regenere el ejercicio). Sin nombre real, correo ni ubicación; un test falla si aparece otra columna.
- **RLS activado y forzado:** cada niño solo lee y escribe lo suyo; `anon` no tiene permisos; `answers` no se edita ni se borra.
- **El navegador escribía `progress` y `answers`** (solo lo suyo); en #46 se retiraron esos permisos.
- **Migraciones al proyecto real:** workflow manual `.github/workflows/supabase-migrar.yml`, solo para Luis, con los secretos `SUPABASE_ACCESS_TOKEN` y `SUPABASE_DB_PASSWORD`. La `service_role` no se usa en ningún sitio.
- **Cliente** (`apps/game/src/supabase.ts`): solo clave pública vía `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`; sin ellas devuelve `null` y el juego sigue con el guardado local.

## 2026-11-09 · Problemas con enunciado y familia problemus (#28)

- **Operador `'mixed'`** para la habilidad `word-problems-within-10` y la familia problemus. Cada ejercicio lleva su operación real (`+` o `−`) y un `story` en es/ca con el enunciado; `validateCreatures` exige que habilidad y familia coincidan (mixed con mixed) y que el símbolo sea `±`.
- **Resultados hasta 10**, operandos de 2 o más (el texto nunca dice «1 manzanas»), siempre preguntando por el resultado: el niño decide la operación. Va **al final de `SKILLS`** para no mover la dificultad de las demás; la prueba de nivel la trata como la más difícil, pero sigue empezando en «Sumas hasta 20 sin llevar» (`START_LEVEL`).
- **Problemus sin debilidad** (daño ×1), porque sus ejercicios mezclan operaciones. Pistas: nivel 1 ayuda a elegir la operación, el 2 la nombra, el 3 ayuda a calcularla.
- **Cuentín** (`problemus-cuentin`) es un nombre provisional pendiente de aprobar por Luis.

## 2026-11-09 · Leer el ejercicio en voz alta (#14)

- **El texto sale de una función pura** (`speakExercise` en `@kalku/exercises`), con tests; el navegador solo lo pronuncia con `speechSynthesis` (`apps/game/src/speech.ts`). Signos y números van en palabras («cinco más tres son…», «siete más ¿cuánto falta para doce?») para que el motor de voz no los lea mal. En una resta con hueco no se dice «cuánto falta», sino «¿cuánto?» y el resultado.
- **Sin voz, sin botón:** el altavoz solo aparece si el navegador tiene voz `es`/`ca`; si las voces cargan tarde (`voiceschanged`), aparece al llegar (y, con voz automática, se lee entonces una vez).
- **«Voz automática» conectada (decidido con Luis):** si está activa y hay voz, el ejercicio se lee solo al aparecer; si no, solo con el botón. Cambiarla en Ajustes aplica desde el siguiente ejercicio.
- **Sin grabaciones ni reconocimiento de voz**, fuera de alcance. No se envía nada a terceros: la voz es la del propio dispositivo (regla 5): se ignoran las voces remotas (`localService: false`), que enviarían el texto a un servidor.

## 2026-11-06 · Rescatar criaturas débiles (#37)

- **Cuándo sale «Rescatar»:** con el 25 % de vida o menos (`RESCUE_HP_RATIO`) y más de 0, y nunca con un jefe (`boss: true` en la criatura; hoy no hay ninguno, un test avisa si cambia).
- **Rescatar es un ejercicio normal** de la habilidad de la criatura, con las mismas pistas y tres intentos. Al acertar, la criatura entra en la colección y el combate termina como victoria, con las monedas normales del ejercicio (decidido con Luis). Al fallar: pista y otra oportunidad; el enemigo no contraataca en un rescate fallido, así que el niño no puede perder el combate (y la criatura) por intentarlo.
- **Solo coleccionar:** la colección se escribe desde el combate pero no se lee en él, así que no da ventaja (regla 1). Guarda solo id y fecha en el perfil local (`collection`); `parseCollection` descarta ids desconocidos y datos corruptos.
- **Repetidas:** una criatura ya rescatada se puede volver a encontrar y el botón sigue saliendo (siempre hay combate que practicar), pero no se duplica y conserva la fecha del primer rescate.
- **Dónde se ve:** botón «Colección» en el mapa (no en el combate). Las que faltan salen en silueta y sin nombre.

**Por qué:** que el niño tenga ganas de seguir explorando y practicando. Idea tomada del rescate de Prodigy, con mecánica propia. **Pendiente (fuera de alcance):** combatir con las criaturas rescatadas, equipos y guardar la colección en el servidor.

## 2026-11-05 · Prueba de nivel al empezar (#36)

- **Una sola vez, corta, como un juego:** «¡Vamos a ver qué sabes!», barra de avance, sin notas, sin tiempo. 10 ejercicios, tope duro de 12 (`PLACEMENT_LENGTH`, `PLACEMENT_MAX`). Termina antes si el nivel rebota entre dos habilidades vecinas o toca techo o suelo dos veces seguidas.
- **Cómo avanza:** empieza a mitad del currículo; sube un puesto en `SKILLS` al acertar y baja uno al fallar. Cuenta como acierto solo si se responde sin fallos ni pistas; fallar da la pista habitual y no quita nada. La lógica no recibe el tiempo de respuesta: ser lento no cambia el resultado.
- **Dominio inicial (decidido con Luis):** por debajo del nivel detectado, 80 con 10 intentos «de prueba»; el nivel, 40; por encima, 0. El nivel detectado es la habilidad siguiente a la más alta en la que se acertó más de lo que se falló. Si no se acierta nada, todo queda en 0. `applyPlacement` nunca baja nada y no muta el perfil.
- **Sin gemas:** la gema se da al cruzar el umbral de dominio jugando, no por tenerlo ya (`BattleScene` mira si ya estaba dominada antes de responder), así que la prueba no las otorga (regla 1).
- **«Ahora no»:** botón discreto que deja todo en 0 y marca la prueba como hecha.
- **Solo la primera vez:** `placementDone` en el progreso. Un guardado antiguo sin el campo y con intentos cuenta como hecho, para no molestar a quien ya juega. `?combate` se salta la prueba.

**Por qué:** que cada niño empiece a su nivel (regla 4) y no por «sumas hasta 10». Idea tomada de la prueba de nivel de Prodigy, pero en una sola sesión corta para niños de 6 años.

**Pendiente (fuera de alcance):** repetirla en enero o septiembre, que el docente cambie el nivel (fase 2) y guardarla en el servidor.

## 2026-11-05 · Encuentros con criaturas visibles, no al azar por paso

Los combates de la hierba alta empiezan al tocar una criatura que se ve en el mapa, en vez de tirar un dado en cada paso. Se sigue la mecánica de los juegos recientes del género, sin copiar nada suyo (nombres, criaturas, dibujos ni sistemas reconocibles).

- Las criaturas salen solo en casillas `tallGrass`, con un máximo por región (3 en Pradera Uno), y andan despacio sin salir de la hierba alta.
- Cada criatura lleva la habilidad elegida con `pickSkill` al aparecer (60/25/15) y el sprite de una criatura de esa habilidad: esquivarlas no sirve para saltarse lo que le cuesta al niño.
- El combate empieza cuando personaje y criatura coinciden en la misma casilla. Después la criatura desaparece, otra sale a los 6 s lejos del personaje (8 casillas o más) y hay 2 s de margen sin combates.
- Los valores (`max`, `moveEveryMs`, `respawnMs`, `graceMs`, `minSpawnDistance`) están en `RegionSpec.wildlife`, en `regions.ts`.
- Ganar o perder vuelve a la casilla donde saltó el combate y perder no quita nada. No se puede huir.
- La lógica es pura y con semilla (`packages/world/src/wildlife.ts`). El estado del mapa (posición y criaturas) se guarda en memoria entre mapa y combate; no se persiste al cerrar el juego.

**Por qué:** el niño ve lo que viene y decide a qué se acerca, y no hay combates por sorpresa. **Descartado:** probabilidad por paso con pasos de gracia (el plan inicial de #8).

## 2026-11-05 · Paquete `@kalku/art`: cómo se generan los dibujos

Implementa la decisión de abajo (#10). Los dibujos salen de `packages/art` (TypeScript puro, sin Phaser) y `apps/game` solo los pasa a texturas.

- **Casillas de 16 px a tamaño real** (antes eran sprites de 8 px al doble). Cada material tiene su escala de 4–5 tonos en `palette.ts`; luz desde arriba a la izquierda; contorno oscuro.
- **Agua y camino con 47 variantes** (autotile en modo 8, tablas `WATER_TILES_8` y `PATH_TILES_8`), para que las esquinas de la orilla salgan bien. Las tablas de 16 variantes siguen existiendo, pero el juego ya no las usa.
- **Agua animada con 3 tilemaps iguales** y un tileset por fotograma; solo se ve uno y un temporizador cambia cuál (cada ~340 ms). Así no se toca ninguna casilla por fotograma. Con «reducir movimiento» del sistema el agua y las criaturas se quedan quietas.
- **Casas y tienda como edificio entero**, no casilla a casilla: `findBuildings` agrupa las casillas `house`/`shop` en rectángulos y `drawBuilding` dibuja cada uno a su tamaño (el pueblo tiene casas de 3×2). Debajo hay hierba. Dos casas del mismo tipo pegadas se dibujarían como una sola grande.
- **Hierba con variantes** elegidas por casilla y semilla, y alguna piedrecita (sin obstáculo: se puede pisar). No hay un tipo de casilla «roca» en el mundo.
- **Criaturas por piezas en datos:** `CreatureDefinition.look` (cuerpo, cabeza, ojos, color, símbolo). `validateCreatures` comprueba que las piezas existen y que el símbolo (+/−) es el de su familia. 8 fotogramas: respirar, mecer la pieza de la cabeza y parpadear.
- **El personaje del jugador sigue siendo un sprite en texto** (pixelArt.ts): va por capas en otra tarea.

## 2026-11-04 · Dibujos generados por código, sin pack

Sustituye a la idea de comprar un pack de pixel art (#10). El mundo y las criaturas se dibujan por código con unas reglas de estilo fijas:

- **Pocos colores:** cada material (hierba, agua, tierra, hojas, tejado…) y cada criatura tiene su escala de 4 o 5 tonos.
- **Luz desde arriba a la izquierda** en todo, y **contorno oscuro** en criaturas y objetos.
- **Tamaños fijos:** casillas de 16 px y criaturas de 32 px (dos casillas de alto). Sin letras dentro de los dibujos.
- **Criaturas por piezas:** cuerpo, algo en la cabeza, ojos, colores y el símbolo de su familia (+ o −) en la tripa. Añadir una criatura es una línea de datos. La respiración y el parpadeo también salen del código.
- **Mundo por reglas con semilla:** orillas, bordes del camino, árboles, hierba alta, flores y piedras con variaciones.

**Por qué:** Luis vio la maqueta (`docs/maquetas/dibujos-por-codigo.html`) y le gustó todo menos la casa, que hay que rehacer. Así se pueden crear muchos mapas y criaturas a medida que crece el juego, con un estilo coherente y criaturas propias.

**Descartado:** comprar un pack (mezclar packs no pega y sus criaturas no serían nuestras) y encargar un ilustrador por ahora.

## 2026-11-05 · Debilidades por operación inversa en el combate

- Una criatura es débil a la operación inversa a la de su familia (restus → suma, sumus → resta). El ataque de esa operación hace ×1,5 de daño (`WEAKNESS_MULTIPLIER`, un solo sitio), que se multiplica con el ataque fuerte (×2,25 como máximo). Es un bonus: nunca resta.
- `pickSkill` y `challengeSkill` no cambian: el niño no elige la habilidad.
- El cartel «Débil a la suma» y el aviso al golpear salen solo las 5 primeras veces (`WEAKNESS_HINT_ENCOUNTERS`) que el niño se encuentra con una criatura de esa familia. Después se retira a propósito, para que se acuerde de que suma y resta son inversas; el daño extra se sigue aplicando. El contador por familia se guarda en el progreso (`encounters`).
- Esto sustituye a lo apuntado antes de que las debilidades quedaban para las criaturas compañeras y como bonus no obligatorio.

**Por qué:** Luis, 5 nov 2026, al planificar la issue #9.

## 2026-11-04 · Claude trabaja desde las issues de GitHub

- Las etiquetas hacen de cola: `plan` (Claude comenta un plan, sin código) y `dev` (implementa con `/desarrollar` y abre el PR). Lo lanza el workflow `.github/workflows/claude.yml` con la Claude Code GitHub Action.
- Cuando hace falta una decisión, Claude la pregunta en la issue, pone `necesita a Luis` y para. Al contestar Luis en la issue, retoma. Así a Luis solo le llegan notificaciones cuando le toca decidir o revisar.
- Tras cada revisión de CodeRabbit en una rama `tarea/…`, Claude sigue `/revisar`, con un máximo de dos rondas de arreglos.
- Solo las acciones de Luis (y las revisiones de CodeRabbit) lanzan el workflow; los comentarios de Claude no, para que no se encadene solo. Cada ejecución tiene tope de turnos y de tiempo.

**Por qué:** Luis tiene unas 3 horas al día y quiere avanzar desde el móvil sin abrir Claude Code ni vigilar cada paso.

**Descartado:** que Claude coja la siguiente issue sola al fusionar un PR (se puede añadir más adelante si el flujo funciona bien).

## 2026-11-03 · Criaturas por familias (sumus, restus)

- Las criaturas se agrupan en **familias**, y la familia decide la operación: a un **sumus** se le gana sumando y a un **restus**, restando. El nombre es invariable (un sumus, dos sumus), igual en castellano y catalán.
- Hay **una criatura por habilidad** (6 en Pradera Uno, no 5 como decía la issue #7), con nombre propio: Sumus Brote, Restus Gota, Sumus Trébol, Restus Bruma, Sumus Roble y Restus Sombra. Luis aprobó los nombres el 2026-11-04.
- El niño no elige la operación: la habilidad que toca (`pickSkill`) decidirá qué criatura aparece, para que nunca pueda esquivar lo que le cuesta practicar. Pendiente: `BattleScene` todavía elige `creature-add` o `creature-sub` al azar.
- Los nombres de elementos (brote, gota, sombra…) son solo variedad: no dan habilidades ni debilidades. Las debilidades por operación inversa de DESIGN.md quedan para cuando haya criaturas compañeras, y entonces darán un bonus, no serán obligatorias para ganar.
- Los **problemus** (problemas con enunciado) esperan a tener su habilidad.

**Por qué:** que el nombre diga qué hay que hacer es lo más fácil de entender con 6 años, y una tabla de elementos sería algo que memorizar sin aprender nada.

## 2026-11-03 · Mapa en pantalla y movimiento (`WorldScene`)

- Pradera Uno se genera con la **semilla fija 42** (`PRADERA_UNO_SEED` en `WorldScene`): todos ven el mismo mapa. Con esa semilla el camino no cruza agua.
- El mapa es un tilemap de Phaser creado por código. El tileset es una tira generada desde los sprites de texto (`tiles.ts`): primero las casillas de un dibujo, luego las 16 orillas de agua y las 16 de camino (sustituye a las texturas sueltas `tile-water-<n>` / `tile-path-<n>`). Casillas de 16 px en pantalla (sprites de 8 px a doble tamaño), hasta el pack de 32 px (#10).
- Se anda casilla a casilla (150 ms por paso). Qué se pisa lo decide `isWalkable` de `@kalku/world`: árboles, agua, casas y tienda no.
- Tocar la pantalla lleva al personaje andando por el camino más corto (`pathTo`). Si se toca algo que no se pisa, va a la casilla más cercana a la que se puede llegar. El teclado manda sobre un camino a medias, y un toque rápido de tecla da al menos un paso.
- El juego arranca en el mapa. El combate de prueba sigue en `?combate` (también en la web publicada).

**Por qué:** casilla a casilla es más fácil de controlar para un niño de 6 años y encaja con los encuentros por paso en hierba alta (#8).

## 2026-11-03 · Bordes de agua y camino (autotiling)

- Cada casilla de agua o camino tiene una **máscara** de vecinas del mismo tipo: N=1, E=2, S=4, W=8 y, en modo 8, NE=16, SE=32, SW=64, NW=128.
- En modo 8 una esquina solo cuenta si sus dos lados están unidos. Así salen 47 máscaras en vez de 256, que es como vienen la mayoría de packs.
- Fuera del mapa cuenta como unido: el agua y el camino que tocan el borde no dibujan orilla contra la nada.
- Solo se une con el mismo tipo de casilla (el camino no se une al agua).
- Una **tabla** por pack traduce máscara → número de casilla del pack, con una variante de reserva. Cambiar de pack es escribir otra tabla. Las de ahora (`WATER_TILES`, `PATH_TILES`) son **provisionales**: modo 4, la variante es la propia máscara, y en el juego cada una es la textura `tile-water-<n>` / `tile-path-<n>` generada desde texto.

**Por qué:** separar la máscara (lógica, con tests) de la tabla (datos del pack) deja elegir el pack (#10) sin tocar código.

## 2026-11-03 · Camino y lugares hechos a mano (`generateRegion`)

- Los lugares (pueblo, arena del jefe) son piezas de texto con una leyenda de una letra por casilla (`PIECE_LEGEND`). Se colocan encima del terreno y quedan exactamente como están escritos: el camino y la limpieza no los tocan.
- Cada pieza tiene un **enlace**, una casilla de su borde por la que entra el camino. El camino va de la entrada al primer lugar, de ahí al segundo…, en el orden de `RegionSpec.places`. Las piezas no se atraviesan.
- Antes de trazarlo se abre un **claro** de hierba de radio 3 (en cruz) alrededor de la entrada y de cada enlace. Sin él, en un tercio de las semillas el camino tenía que cruzar el agua justo al salir.
- El camino es el más barato (Dijkstra): hierba 2, camino ya hecho 1, árbol 8 (se tala) y agua 1.000.000. El agua solo se cruza, como **puente**, si no hay ninguna otra forma de llegar. El test comprueba que pasa en menos del 3 % de las semillas.
- Casas, tienda y jefe son tipos de casilla nuevos (`house`, `shop`, `boss`) que solo salen de piezas. Las dos piezas de Pradera Uno son **provisionales**.

**Por qué:** un lago puede cerrar el paso al jefe. Antes que dejar un mapa sin salida, mejor un puente. Y antes que el puente, talar árboles.

## 2026-11-03 · Cómo se genera el terreno (`@kalku/world`)

- Cada tipo de casilla (agua, árboles, hierba alta, flores) tiene su propio ruido de valor con semilla. Se reparten en ese orden: cada capa coge, entre las casillas que siguen libres, las de más ruido hasta cubrir su proporción. Así las proporciones salen exactas (redondeadas a casillas) y las manchas son naturales.
- «Suelto» significa sin ninguna casilla igual arriba, abajo, a la izquierda o a la derecha (las diagonales no cuentan). Agua y árboles sueltos vuelven a hierba y se recolocan pegados a un grupo.
- El «±5 %» de las proporciones se entiende como 5 puntos sobre el total del mapa (pedir 8 % de agua acepta entre 3 % y 13 %). En la práctica sale exacto.
- Los cupos de las capas se calculan juntos (restos del redondeo a las capas con más decimales), para que nunca sumen más casillas que el mapa.
- La semilla del mapa se pasa a `generateTerrain`; de ella salen las semillas de cada capa.

**Por qué:** cortar el ruido por un umbral fijo da proporciones distintas en cada semilla; ordenar por ruido las garantiza sin perder la forma de las manchas.

## 2026-11-04 · Estilo visual: pixel art con letra clara

Se mantiene el pixel art para el mundo, pero todo lo que hay que leer va en letra redonda y clara, nunca en fuente pixel: números del ejercicio, nombres, vida, mensajes y botones. La fuente pixel queda solo para detalles decorativos cortos. Escala de píxel grande y criaturas grandes y animadas en el combate.

**Por qué:** Luis temía que el pixel art pareciera antiguo y comparó una maqueta pixel con otra cartoon. Ganó el pixel porque se genera mucho mejor por código y hay muchos packs coherentes; el problema que vio fue la claridad de letras y números, y se resuelve separando la letra del arte. Maqueta: https://claude.ai/artifact/TPKQ9cesx3rHzgZCEgPoWn

**Descartado:** estilo cartoon vectorial (difícil mantener un estilo igual sin ilustrador y peor para mapas generados).

## 2026-11-03 · Tareas en GitHub Issues y revisión con CodeRabbit

Sustituye a la entrada siguiente («Trabajo por tareas…»). Las tareas pasan de ficheros en `tasks/` a issues de GitHub (#2 a #20), con etiquetas de fase, bloque y tamaño, y un hito por fase. Los comandos usan `gh`. Cada PR lo revisa CodeRabbit; `/revisar` atiende sus comentarios.

**Por qué:** Luis prefiere ver y comentar las tareas en GitHub (también desde el móvil), y que se cierren solas al fusionar. El coste es instalar GitHub CLI una vez.

## 2026-11-03 · Trabajo por tareas con /planificar y /desarrollar

Las tareas viven como ficheros en `tasks/` (no en GitHub Issues). `/planificar` las crea sin tocar código; `/desarrollar` implementa una por rama y pull request y la marca como hecha en el propio PR.

**Por qué:** Luis quiere lanzar desde Claude Code un Claude que solo planifica y otro que solo implementa. Con ficheros en el repositorio no hace falta instalar ni configurar nada más, y la tarea viaja con el código que la cumple.

**Descartado:** GitHub Issues (necesita `gh` con sesión en el ordenador de Luis y separa la tarea del código).

## 2026-11-03 · Interpretación del motor de dominio (+8/+5/−6/−3)

El documento de diseño da los números pero no a qué corresponde cada uno. Se interpreta así:

- +8 acierto a la primera; +5 acierto tras pista o fallo.
- −6 fallo en ejercicio de su nivel o de repaso; −3 fallo en ejercicio de reto.
- El dominio se aplica **una vez por ejercicio** (no por intento). Si acierta tras fallar, cuenta como +5.
- Habilidad dominada: dominio ≥ 80 y al menos 10 respuestas. Da una gema de dominio.

**Por qué:** fallar un reto es arriesgarse, y el diseño dice que arriesgarse no debe castigar igual.

## 2026-11-03 · Estructura: monorepo con paquete de ejercicios puro

`packages/exercises` (TypeScript sin dependencias del navegador) + `apps/game` (Phaser). npm workspaces, Vite, Vitest.

**Por qué:** el servidor tendrá que validar respuestas con la misma lógica; separarla desde el principio evita duplicarla.

## 2026-11-03 · Phaser 3.90 y TypeScript 5.9

Phaser 4 ya existe, pero la mayoría de ejemplos y documentación siguen siendo de Phaser 3, y 3.90 es estable. TypeScript 5.9 en vez de 7 para evitar sorpresas con las herramientas.

**Revisar:** cuando el prototipo esté hecho, valorar migrar a Phaser 4.

## 2026-11-03 · Progreso en localStorage (provisional)

En la fase 1 el progreso se guarda en el navegador para poder probar sin servidor. En la fase 2 pasa a Supabase en la UE con validación en el servidor.

## 2026-11-02 · Pixel art, mapas por código, sin editor visual

- Pixel art visto desde arriba, casillas de 32×32 cuando haya pack de gráficos.
- Mapas generados por código por región, con semilla fija (todos ven el mismo mundo). Lugares especiales escritos como texto. Sin Tiled.
- Criaturas y objetos como datos; personaje por capas de PNG.
- Ejercicios en HTML con letra grande, no en píxeles.

**Por qué:** Luis no quiere colocar cosas a mano en un editor; lo quiere todo en código. Hay muchos packs de pixel art y Phaser trabaja bien con casillas.

**Descartado:** Tiled (editor visual), estilo de dibujo animado (necesita ilustrador).

## 2026-11-02 · Web primero, apps después

Web instalable (PWA) primero; apps de Android e iPhone con Capacitor cuando el juego funcione. Los pagos, en la web (Stripe).

**Por qué:** los colegios tienen de todo (Chromebooks, tablets, pizarras); un único código; actualizaciones al momento; sin la comisión del 15–30 % de las tiendas.

## 2026-11-02 · Modelo de negocio: gratis para el niño, pagan los adultos, sin anuncios

Planes Gratis, Familia (4,99 €/mes o 39,99 €/año), Docente gratis y Centro (2 €/alumno/año). Todo online, sin comerciales.

**Por qué (decisión de producto):** los anuncios rendirían unos 50 €/mes con 600 alumnos, los colegios no los aceptan, y ver un anuncio para ganar XP rompe el principio 1.

**Contexto legal (no es lo que decide, pero lo complica):** la DSA (art. 28) prohíbe a las plataformas mostrar a menores anuncios basados en perfiles, así que solo cabría publicidad contextual, que rinde menos. Y la LOPDGDD (art. 7) exige el consentimiento de los padres para tratar datos de menores de 14 años, lo que afecta a cualquier red de anuncios que use datos del niño.

**Descartado:** anuncios recompensados (idea inicial de Luis); venta colegio a colegio.

## 2026-11-02 · Nombre: Kalku

Nombre provisional anterior: Mundo Cifra. «Kalku» viene de cálculo / càlcul; las criaturas son «kalkus». Dominio previsto: kalkujuego.com (aún sin comprar). Marca sin registrar; en TMview no aparece «Kalku» en España/UE para software o educación (ojo con KALKUM, OEPM M2131696, clase 9).

## 2026-11-04 · Ajustes del jugador: tiempo, tamaño de texto y voz

Los ajustes (`settings`) viven en el progreso: tiempo sí/no, texto normal/grande y voz automática. Sin tiempo, `BattleScene` no mide y llama a `scoreAnswer` sin `elapsedMs`: sin bonus de rapidez y con los mismos puntos que responder despacio (principio 3). No se sube `version` del progreso: al cargar se completan los valores que falten o que no sean válidos. El idioma no está en `settings`: sigue en `locale`, aunque se cambia desde la misma pantalla. El ajuste de voz solo se guarda; la lectura en voz alta irá en otra tarea.

## Cola de respuestas sin conexión (#54)

- **Toda respuesta pasa por una cola** (IndexedDB; `localStorage` si el navegador no la ofrece) antes de enviarse, y sale solo cuando el servidor la acepta o la rechaza. Se envían de una en una y en el orden jugado; se vacía tras cada respuesta, al arrancar (antes de bajar el dominio, para no pisar lo pendiente) y al evento `online`.
- **`409 repeated` cuenta como hecha**: el servidor ya la tenía (`unique (child_id, seed)`), así reenviar una cola no duplica nada.
- **Rechazo (400/422):** sale de la cola y el dominio local se sustituye por el del servidor, solo el dominio (monedas y ajustes siguen locales). No se avisa al niño. Otros errores (red, 5xx, 401/404) paran el envío y la cola se conserva.
- **Aviso «Sin conexión · se guardará al volver»** (es/ca), sin contador, mientras no haya red o queden respuestas pendientes. No bloquea el juego.

## 2026-11-26 · La historia de Pradera Uno (hito 3)

La historia está en [HISTORIA.md](HISTORIA.md) y como datos en `packages/content/src/story/`: 13 pasos en 5 capítulos. Un paso solo avanza aprendiendo (combates ganados, acertijos acertados) o hablando con quien toca; ningún evento hace retroceder y perder un combate de la historia no quita nada (Uni te lleva a descansar).

- **Las zonas las abre la historia**, no las gemas ni el nivel: el puente con los tablones de Bruno, la cueva con Lina y la Puerta de Piedra con los acertijos de Pedrolo. Así el niño siempre sabe qué hacer (tarjeta de misión, marca «!» y flecha). Las gemas siguen saliendo en la colección.
- **El pueblo empieza gris** y recupera color con cada capítulo (`greyFor`).
- **Jefe final, el Gran Borrón:** 3 fases de 32 de vida; entre fases encoge y una criatura rescatada ayuda con una chispa gratis. El niño tiene el doble de vida contra él. Al final se convierte en Borroncito y vive en el pueblo.
- **Daño fijo** en los combates (Chispa 8, Rayo ×1,5): ya no depende de las monedas ganadas, para que el primer combate no se acabe de un golpe.
- **Acertijos sin vida ni tiempo:** tras 3 fallos se enseña la respuesta y sale otro, sin perder nada.

## 2026-11-26 · Temario del centro como JSON

Un fichero por centro en `packages/content/temarios/` ([TEMARIO.md](TEMARIO.md)), validado por los tests con errores en castellano. Se activa con `?temario=<id>`. Las preguntas propias no cuentan para el dominio porque no pertenecen a una habilidad. Se eligió JSON a mano antes que un editor en `/docentes` porque Luis puede rellenarlo ya con lo que le manden los centros; el editor vendrá después.

## 2026-11-26 · Dos inicios por edad: se pregunta el curso, no la edad

Luis pidió una historia para 5–8 años y otra para 8–12. Mismas mates y mismos pasos; solo cambian los diálogos («Brote» tierno y «Aventura» con humor y misterio, `SCENES_OLDER`). La primera pantalla de un niño nuevo pregunta «¿En qué curso estás?» (Infantil 5 años a 6.º): hasta 2.º, Brote; desde 3.º, Aventura. Se guarda el curso (`grade`) y el tramo (`band`) en la partida; nunca la edad ni la fecha de nacimiento (regla 5), y se añade a la lista de datos de la política. Se cambia en Ajustes («Historia»). Quien ya jugaba sigue con Brote.

## 2026-11-26 · Encargos y misiones para seguir jugando tras la historia (hito 4)

- **Encargos de los personajes** (`quests.ts`): al acabar la historia, Bruno, Lina, Pedrolo y Tecla piden cosas (ganar combates, rescatar, acertijos, chispas). Se acepta hablando con quien lo pide y se elige con semilla, sin repetir personaje seguido. El premio son Cifras (cosmética), nunca XP ni ventajas: la XP solo sale de acertar.
- **Misiones del día y de la semana** (`missions.ts`): 3 del día y 1 de la semana, iguales para todos los niños según la fecha en Europe/Madrid (una clase entera ve las mismas). Solo cuentan aciertos, combates y rescates; fallar no resta nada. Cada misión da su premio una sola vez.
- **Sin rachas ni castigos por no entrar**: no hay días seguidos que se pierdan. Así no hay presión ni ansiedad y encaja con lo que piden los centros.

## 2026-11-26 · Bosque de las Decenas: la segunda región (#99)

- **Habilidades hasta 100** detrás de las de Pradera Uno en `SKILLS` (decenas y unidades; sumas y restas sin y con llevada; problemas). Así la dificultad de las de antes no cambia. Migración que amplía la lista de habilidades de la base de datos; un test avisa si una habilidad nueva no está en ella.
- **La prueba de nivel solo recorre Pradera Uno** (`PLACEMENT_SKILLS`): diez preguntas no dan para trece habilidades. Quien lo acierta todo empieza con lo de la pradera dominado y llega a los números hasta 100 jugando.
- **Las regiones no limitan las cuentas**: en el bosque cada niño sigue con las de su nivel (regla 4). La región cambia el mapa, la historia y los personajes.
- **Se viaja por carteles**: el del bosque aparece al terminar la historia de Pradera Uno (nunca con Cifras) y hay que pararse en él (pasar por encima no cuenta). Se puede volver a la pradera. `story` guarda la región más avanzada y `at` dónde está el niño; una región anterior se ve terminada (`storyIn`).
- **Encargos por región**: los da quien vive en la región donde está el niño. Un encargo ya aceptado no se pierde al cambiar de región.
- Nombres nuevos (Olma, Cuco, Gran Enredo/Gran Embolic, Ovillo/Cabdell y las seis criaturas): **aprobados por Luis el 2026-11-27**.

## Panel de desarrollo (2026-11-27)

- Luis pidió poder pasar todo rápido para probar: un botón **DEV** abajo a la izquierda abre atajos (ganar un combate o un acertijo de un toque, pasar un paso de la historia, terminar la región, ir a cualquier región, completar el encargo y las misiones, dominarlo todo, +1000 Cifras y borrar la partida). Código en `apps/game/src/dev/`.
- **Nunca lo ve un niño:** solo existe con `npm run dev` y en las vistas previas de Cloudflare (ramas que no son `main`). La constante `__DEV_TOOLS__` se decide al compilar (`vite.config.ts`, con `CF_PAGES_BRANCH`); en la web publicada vale `false` y el código ni se incluye en el paquete. No hay clave secreta: en un repositorio público no habría forma de esconderla.
- Es una herramienta de adulto y va solo en castellano (no es interfaz del juego).
- Lo que se gana con los atajos no pasa por el servidor como respuestas; solo cambia el progreso guardado de quien lo usa.

## Brillantes, álbum y eventos de temporada (#101, 2026-11-27)

- **Brillantes:** 1 de cada 25 criaturas del mapa (rng con semilla del mapa) sale con otra escala de color (`SHINY_RAMP` en `@kalku/content`). Solo cambia el dibujo: vida, familia, debilidad, ejercicios y rescate son los de siempre (regla 1, con test). Al rescatarla se apunta su pegatina brillante en la colección (`shiny` con la fecha) sin tocar la fecha del primer rescate. *(Cambiado el 2026-12-13: ya no tocan al azar, se ganan rescatando; ver «El mapa sorprende (#180)».)*
- **Álbum:** la colección se ve por páginas, una por región (`album` en cada criatura) y otra de invitados de temporada. Al completar una página sale su pegatina «¡Página completa!».
- **Eventos como datos** (`packages/content/src/events.ts`): Castañada (25 oct–5 nov), Navidad (15 dic–7 ene), Sant Jordi (20–26 abr) y fin de curso (15–30 jun). Cada uno trae una criatura invitada (1 de cada 5 criaturas del mapa mientras dura), un cartel al entrar al mapa y una misión del día propia. Fuera de fechas no existen (test). Nunca se solapan (test recorre un año entero).
- La invitada no tiene habilidad propia: sus ejercicios, también al rescatarla, son los que le tocan al niño. Es de la familia problemus (sin debilidad) para no dar ventaja a ninguna operación.
- Nombres de las invitadas (Castaña/Castanya, Copito/Floquet, Roseta, Solete/Solet) **pendientes de aprobar por Luis**.
- En el panel DEV se puede forzar un evento (o ninguno) y poner brillantes todas las criaturas del mapa.


## Corazones y escudo en el combate (2026-11-27)

Petición de Luis: «la gracia de un juego es que también tenga un toque de dificultad». Antes no se podía perder de verdad.

- **Corazones** por combate: 4 en el inicio de 5–8 años y 3 en el de 8–12 (`HEARTS` en `packages/content/src/hearts.ts`). Contra el jefe, uno más. Se ven abajo a la izquierda, en HTML; el personaje ya no tiene barra de vida.
- **El primer fallo de cada cuenta** hace que la criatura ataque y quita un corazón. Luego llegan la pista y otra oportunidad, como siempre: los siguientes intentos de esa cuenta no quitan más. Así un niño que se equivoca no se hunde en una sola cuenta difícil.
- Acertar ya no tiene contraataque: la criatura solo ataca cuando fallas.
- **Sin corazones, la criatura se escapa:** se enseña la respuesta, se va corriendo y el combate termina sin victoria ni rescate. **No se pierde nada de lo ganado** (Cifras, XP, dominio por debajo de 0, colección, historia). La regla 2 se lee así: fallar puede hacer que pierdas *este* combate, nunca lo que ya tienes.
- **Escudo (comodín):** cada 3 aciertos seguidos ganas uno (como mucho uno a la vez). Para el siguiente golpe. Se gana solo resolviendo: no se compra (regla 1).
- **Ayuda silenciosa:** tras perder 2 combates seguidos, el siguiente empieza con un corazón más, sin avisar. Se cuenta en la sesión (no se guarda).
- **Primer combate (tutorial):** nunca baja de un corazón, para que el primer rescate siempre salga. Uni explica los corazones en su primer consejo.
- **Combate perfecto** (28 nov): ganar (o rescatar) sin perder ningún corazón da 10 Cifras de más (25 contra el jefe) y los corazones brillan en dorado. Parar un golpe con el escudo no cuenta como perder. Es un premio por acertar, nunca resta nada.

## Hito 5 «El mundo es un puzle»: decisiones de partida (2026-12-01)

Luis dijo «seguimos» al documento «Kalku: ideas para hacerlo muy chulo». Con su regla de modo autónomo, Claude tomó la opción recomendada en las seis decisiones abiertas:

1. **Se empieza por el hito 5** (puzles, salas, chispitas y pantalla de mapa).
2. **Los puzles suman dominio y nunca restan.** En un puzle probar y equivocarse es parte del juego, así que solo se envía al servidor el puzle resuelto.
3. **Corazones extra por piezas de corazón:** 4 fragmentos dan un corazón más en los combates, como mucho 2.
4. **Montes de las Tablas (multiplicar) va antes del piloto,** en el hito 7, después de «Juntos en clase».
5. **Modo pizarra (hito 6):** la cuenta es de toda la clase, con 3 dificultades por mesa. Toca la regla 4 («cada niño a su nivel»): se compensa con las tres dificultades.
6. **Nombres provisionales** en es/ca hasta que Luis los cambie.

## Puzles de números (#117, 2026-12-01)

- **Un puzle es un ejercicio de siempre dibujado como algo que se hace con las manos** (`packages/exercises/src/puzzles.ts`). Sale de `pickSkill` y `generateExercise` con semilla, así que el servidor lo regenera y lo corrige como una respuesta del combate. No hay contenido nuevo que validar.
- **Cuatro familias:** puente de tablones (falta una parte: se completa el hueco), balanza (falta el total hasta 20: se equilibra), piedras del río (cuentas hasta 20 que piden el resultado: la rana salta de uno en uno) y vagoneta de la mina (decenas y unidades, y totales hasta 100, con barras de 10 y cubos de 1). Los problemas con enunciado salen como su cuenta sin texto, de la misma edad.
- **Resuelto = acierto con ayuda (+5 de dominio), siempre.** El dibujo ya ayuda a contar, así que un puzle no puede subir el dominio como una cuenta de cabeza (+8). Cifras y XP también como acierto con ayuda.
- **Fallar no resta nunca:** solo se envían los puzles resueltos. Tras 3 intentos fallidos con «¡Listo!» o «¡Aquí!», o al pedir la tercera pista, se enseña cómo se hace y sale otro puzle de la misma familia, sin premio y sin quitar nada.
- **Pistas en tres pasos:** una frase (las pistas de siempre), Uni pone (o quita) una pieza o da el primer salto, y al final se enseña la solución.
- **Sin reloj, empezar de nuevo es gratis y nunca se queda bloqueado:** se puede quitar la última pieza, empezar de nuevo o salir en cualquier momento.
- **El puente y la balanza se resuelven solos** al cerrar el hueco o equilibrarse (el dibujo ya dice si está bien). La vagoneta sin cartel y el río piden «¡Listo!» o «¡Aquí!», porque ahí el niño tiene que decidir cuándo ha llegado.
- **Vagoneta:** al poner 10 cubos se cambian solos por una barra («¡10 cubos son 1 barra!»): es «llevar» hecho con las manos.
- **El giro** (la tercera parte de una sala, #118): la pieza que es la respuesta no está y solo se pueden usar las piezas justas; en el río hasta 20, solo tienen número las piedras de 5 en 5.
- Las salas que los ponen en el mapa son la siguiente tarea (#118). Mientras tanto se prueban desde el panel DEV («Puzles»).

## Salas de una idea y trocitos de corazón (#118, 2026-12-01)

- **8 salas**, 4 en Pradera Uno y 4 en el Bosque de las Decenas (`packages/content/src/rooms.ts`). En el mapa son un portal de piedra entre árboles (`roomPiece` en `@kalku/world`, entrada `R`), con su ramal de camino como las zonas.
- **Dentro, tres puzles de la misma idea:** el primero con ayuda (Uni dice la idea y la primera pista ya está puesta), el segundo normal y el tercero con el giro. La última sala de cada región mezcla las ideas («las tres pruebas»).
- **Cada niño a su nivel (regla 4):** las cuentas siguen saliendo de `pickSkill`. Si una cuenta no encaja con la familia de la sala, sale la familia que le va. Para que el Bosque tenga balanza, la balanza ya admite totales hasta 100 (con pesas de 10 y de 1).
- **El portal brilla según el estado:** gris sin descubrir, runa amarilla con chispas si ya la ha visto (a 6 casillas o menos) y runa azul si la ha terminado.
- **Trocitos de corazón** (no «piezas de corazón», para no copiar el nombre de otro juego): uno por sala terminada, la primera vez. Con 4, todos los combates empiezan con un corazón más; como mucho 2 (las 8 salas). Se ganan solo resolviendo (regla 1).
- **Salir no quita nada:** se puede salir a mitad de sala; los puzles resueltos ya han dado sus Cifras y su dominio. Al volver se empieza la sala desde el primero. Repetir una sala hecha se puede (repaso), pero no da otro trocito.
- Las salas del mapa añaden ramales de camino: con un terreno al azar, el camino tiene que cruzar agua en el 4,2 % de las semillas (antes, 2,4 %). El test de «puentes raros» pasa del 3 % al 5 %; los mapas de verdad (semilla fija) no tienen ningún puente, con test.

## Chispitas perdidas y el cambio de la abuela Tecla (#119, 2026-12-01)

- **12 chispitas por región**, colocadas por código con la semilla de la región (`packages/content/src/sparks.ts`): todos los niños las ven en el mismo sitio. Se reparten lo más lejos posible unas de otras, de la entrada y de los lugares hechos a mano, para que los rincones vacíos tengan premio. Siempre en hierba o flores a las que se llega andando sin abrir zonas, y el cofre sorpresa nunca cae encima de una.
- **Siempre se ven:** una estrellita amarilla en el mapa (también con «reducir movimiento»; si se puede, parpadea y suelta chispas por turnos). Se recoge una vez y desaparece.
- **Cinco plantillas de 30 segundos:** contar, la piedra distinta, la serie, ordenar de menos a más e igualar platos. Cada sitio tiene su plantilla fija (cada una sale al menos dos veces por región) y los números dependen del curso: Infantil hasta 10 con puntos, 1.º hasta 20, 2.º hasta 100 con bloques de base diez, 3.º–4.º hasta 1000 con tablas de multiplicar, 5.º–6.º con ceros en medio, cuentas mezcladas y series que doblan. Sin curso, el de su historia (1.º o 3.º). Tests con miles de muestras: siempre hay una sola respuesta buena y los números son del tramo.
- **Fallar no quita nada:** la opción mala se apaga y sale una pista de esa plantilla; con 3 opciones, como mucho hay 2 fallos. Se puede salir («Ahora no») y volver.
- **No cuentan para el dominio** (son de explorar, no de practicar), ni dan Cifras ni experiencia: solo la chispita.
- **La abuela Tecla las cambia por 5 objetos de ropa** (pulsera, lupa, boina, chaleco y capa) a 1, 2, 3, 5 y 8 chispitas: 19 en total, y hay 24 entre las dos regiones, así que sobran. Nada se compra con Cifras ni con dinero (regla 1): la tienda no los vende, con test. Al cambiar, el niño se lo pone y se ve en el mapa.
- Se habla con ella pisando su casilla en el pueblo de Pradera Uno (cuando no es la que toca en la historia). Si le llegan las chispitas para algo, flota una estrellita encima de ella.
- Lo que se guarda es la lista de chispitas recogidas (`sparks`, `región:número`); las que quedan se calculan restando los precios de lo ya cambiado, así que nunca bajan de 0.

## Pantalla de mapa, grandes hitos y algo cada media pantalla (#120, 2026-12-01)

- **Un gran hito por región** que se ve de lejos y no se pisa: la torre del reloj en el centro de Pradera Uno y el árbol gigante en mitad del Bosque de las Decenas. Son piezas de texto (`TORRE_RELOJ`, `ARBOL_GIGANTE` con la casilla nueva `landmark`, letra `M`) y el dibujo se genera por código (`packages/art/src/landmarks.ts`), del tamaño exacto de sus casillas. Salen en ramal de camino, como las zonas y las salas. La primera vez que el niño pasa al lado, un cartel le cuenta que existe el mapa.
- **Pantalla de mapa** (botón «Mapa» o tecla M): la región en pequeño (un píxel por casilla), dónde está el niño, las salas por colores (gris por descubrir, amarillo por hacer, azul hecha), las chispitas que ya ha encontrado, el pueblo o el campamento y el gran hito con su nombre, y la cuenta de chispitas, salas y trocitos de corazón. Las chispitas que faltan **no** salen: hay que buscarlas. Se cierra con «Cerrar», Escape o M y el personaje sigue en su casilla (lo que se pulse con el mapa abierto no lo mueve).
- **Regla del generador: algo que hacer o descubrir cada media pantalla.** La pantalla del juego es de 30 × 17 casillas; la media pantalla, de 15 × 8. Cada media pantalla por la que se anda (al menos un 10 % de casillas pisables desde la entrada) tiene que tener un lugar hecho a mano o una chispita. Las chispitas se colocan primero en las medias pantallas que se quedarían vacías y luego se reparten. Test con las semillas fijas y con 40 semillas más por región.

## Modo pizarra: toda la clase en una pantalla (#125, 2026-12-01)

- **Por qué.** Varias comunidades no dejan un aparato por niño en los primeros cursos (Madrid, Galicia hasta 4.º, Cataluña salvo 6.º, Valencia con un 5 % del horario en 1.º y 2.º). Sin un modo para la pantalla del aula no hay piloto en esos colegios.
- **Sin cuenta ni conexión.** Se abre desde «Familias y docentes» → «Modo pizarra», desde la página de docentes o con `?pizarra`. Todo vive en el aparato del aula (`kalku:pizarra`): el jefe a medias y lo último que eligió el docente. No se envía nada al servidor ni toca la partida ni el dominio de ningún niño de ese aparato.
- **La cuenta es de la clase.** El docente elige la habilidad; cada turno hay tres cuentas: ⭐ repaso (la habilidad anterior de la misma operación), ⭐⭐ la de hoy y ⭐⭐⭐ reto (completar el hueco; en los problemas, otro problema). Cada equipo escoge la suya. **Cada acierto es un golpe, sea cual sea la cuenta**: si la difícil valiera más, los equipos elegirían por presión y no por su nivel (regla 4). Fallar no quita nada.
- **El jefe cae a tiempo si la clase va bien.** Su vida es equipos × turnos × 0,6, con un turno cada 2,5 minutos (10 min = 4 turnos, 15 = 6, 20 = 8). Acertando el 70 % se salva siempre en el tiempo elegido (test con 1 a 30 equipos). A mitad de vida se encoge, como en la historia, y al salvarlo se convierte en Borroncito u Ovillo.
- **Final claro, sin reloj para los niños.** El docente ve los minutos que quedan, discretos, arriba a la derecha. Al acabar el rato no se corta: se termina el turno y el jefe se guarda para mañana con la vida que le queda. Se puede seguir 5 minutos más o terminar antes.
- **Sin marcador de quién acierta.** Solo la barra de vida del jefe y cuántos golpes le quedan. Sin nombres. El sonido se puede quitar y no hay música.
- **Letra para el fondo de la clase.** En la pizarra el jefe va arriba y las cuentas debajo a todo lo ancho, con los números tan grandes como quepan (hasta 6 rem). Con teclado o mando, un número marca cuántos equipos acertaron.
- **Lo que no entra aquí** (espera a que Luis decida, ver el doc del currículo): jefes como prueba con estrellas o nota por criterio. El modo pizarra no guarda resultados por niño, así que no choca con nada de eso.

## Diplomas de la clase (#126, 2026-12-01)

- Al salvar al jefe en el modo pizarra, «Imprimir diplomas»: el docente elige cuántos (de 1 a 30, por defecto 25) y, si quiere, el nombre de la clase («2.º B»). Salen dos por hoja A4, para recortar, con la impresión del navegador (sin PDF ni servicios de fuera).
- **El nombre de cada niño se escribe a mano** en una línea en blanco: no se pide ni se guarda ninguno (regla 5). El nombre de la clase y el número se recuerdan en el aparato del aula para la próxima vez.
- Cada diploma lleva el dibujo del jefe ya salvado (Borroncito u Ovillo), «ha ayudado a salvar al Gran Borrón resolviendo cuentas con su equipo», lo que se practicó y la fecha, en el idioma del juego. No lleva nota ni resultado: eso espera a la decisión sobre jefes como prueba.

## Rato de clase con los aparatos de los niños (#127, 2026-12-01)

- El docente, con su cuenta, empieza desde la pizarra («Con los aparatos de la clase») o desde «Mis clases» un **rato de clase**: una habilidad y 10, 15 o 20 minutos. Solo puede quien ve la clase (su docente y la dirección del centro).
- **Cada niño juega en su aparato, a su nivel.** Durante el rato, los ataques normales de los combates usan la habilidad del docente si el niño ya la tiene abierta (es de su nivel o más fácil, o ya domina lo que pide antes); si no, sigue con la suya. Así nadie baja del 70–85 % de acierto (regla 4) aunque el docente elija algo difícil. Los ataques fuertes y los rescates no cambian.
- **La pizarra solo ve totales**: cuántos aciertos lleva toda la clase desde que empezó el rato y cuántos alumnos tiene. Nunca quién acierta ni cuánto lleva cada uno (regla 5): la función del servidor no devuelve nada por niño, y un test lo comprueba.
- El jefe en directo tiene de vida un golpe por niño y minuto (como mínimo 10). Con un acierto y medio por niño y minuto, que es un ritmo tranquilo, la clase lo salva a tiempo. Fallar no le devuelve vida (regla 2) y ser lento no resta (regla 3): solo cuenta el total.
- La pizarra pregunta el total cada 5 segundos (no hace falta tiempo real ni otro servicio). El aparato del niño pregunta cada 30 segundos si hay un rato en marcha y avisa con un cartel que no corta nada. El rato vive en `sessionStorage`, como la sesión del alumno: al cerrar la pestaña se va.
- Al salvarlo, se termina el rato para todos y se pueden imprimir los diplomas. Si se acaba el tiempo, «Habéis dado N golpes»: con aparatos el jefe no se guarda para mañana; el jefe a medias del modo sin aparatos no se toca.
- No es una nota ni una prueba: no cambia nada de lo que se decida sobre jefes como prueba con estrellas ni sobre el informe por criterio para adultos.

## Reto de clase de la semana (#128, 2026-12-01)

- Un jefe de toda la clase por semana, de lunes a domingo en hora de Madrid (se alternan el Gran Borrón y el Gran Enredo). Cada acierto de un alumno de la clase, en clase o en casa con su tarjeta y a su nivel, es un golpe. **Viene apagado**: lo enciende el docente (o la dirección) en «Mis clases».
- Vida del jefe: 30 golpes por alumno (como mínimo 30). Es lo que da jugar dos ratos de unos 15 minutos a un acierto por minuto, por lo bajo.
- **Solo totales.** El niño ve en sus misiones «¡Tu clase lleva 340 golpes esta semana!» y lo que le queda al jefe; el docente ve «340 de 750 golpes». Nadie ve quién ha acertado ni cuánto cada uno (regla 5), y las funciones del servidor solo devuelven el total (tests de base de datos).
- Fallar no resta golpes (regla 2) y no hay ranking ni comparación entre niños ni entre clases. El lunes llega otro jefe y no se pierde nada.
- No da Cifras ni nada que dé ventaja: es un objetivo compartido, no una recompensa. Si más adelante se decide premiar algo, será cosmético y para toda la clase.

## Papeles de las funciones de clase (#129, 2026-12-01)

- **Borradores para el abogado**, en castellano y catalán, en `docs/legal/`: el anexo 1 al contrato de encargo (funciones de clase en línea: solo funcionan si el docente las pone en marcha, el reto viene apagado y solo se ven totales de la clase) y la evaluación de impacto (EIPD) del modo pizarra, los diplomas, el rato de clase y el reto de la semana. Riesgo que queda: bajo. Llevan el aviso de borrador y marcadores `[PENDIENTE: …]`.
- **La edad de consentimiento es un dato** (`CONSENT_AGE = 14`, LOPDGDD art. 7, en `packages/content/src/legal.ts`). Todos los textos que la mencionan la toman de ahí, y unos tests fallan si alguien vuelve a escribir el número a mano.
- La política de privacidad pasa a la versión 0.6: explica el rato de clase y el reto de la semana.
- Como medida de la EIPD, al terminar un rato con aparatos la pizarra recuerda salir de la cuenta del docente si el ordenador lo usan también los niños.
- **«Jugar con mi clase» (permiso de las familias) queda para más adelante.** Lo de este hito solo enseña totales de la clase y está cubierto por el contrato con el centro. Cualquier función que enseñe algo de un niño a otros niños (por ejemplo, duelos entre alumnos) necesitará además ese interruptor en Familia, un anexo nuevo y otra EIPD. No entra en este hito.

## Tablas de multiplicar y Montes de las Tablas (#138, #139, 2026-12-01)

- **Cuatro habilidades de tablas y una de problemas**, detrás de las del Bosque: tablas del 2, 5 y 10 (2.º–3.º), del 3 y 4, del 6 y 7, del 8 y 9, y problemas de multiplicar (3.º). Van de la más fácil de pensar a la más difícil, como se enseñan en clase. Los factores van de 2 a 10 (el 0 y el 1 no enseñan nada) y la tabla sale a veces delante y a veces detrás (3 × 7 y 7 × 3).
- **Se escribe «×»** en pantalla (`operatorSign`), se lee «por» / «per» y en los datos es `'*'`. Con hueco (4 × _ = 20) se piensa como saltos: «¿cuántos saltos de 4 hay que dar para llegar a 20?».
- **Pistas por tabla**, siempre con el factor más fácil de los dos: por 10 se pone un 0; por 2, el doble; por 5, de 5 en 5; por 3, tres veces; por 4, el doble del doble; por 9, por 10 menos una vez; por 6, por 5 y una vez más; por 8, por 10 menos dos veces; por 7, por 5 y dos veces más. Ninguna pista con el resultado oculto dice el resultado (test con miles de cuentas).
- **Los problemas de multiplicar** son grupos iguales 6 de cada 10 veces; el resto, sumas o restas hasta 100, para que el niño piense qué operación es (la primera pista lo dice: «Si hay grupos iguales, multiplica…»).
- **Los multiplus no tienen debilidad** hasta que llegue dividir: la debilidad es siempre la operación inversa y multiplicar todavía no la tiene en el juego.
- **Los puzles de las tablas** fueron al principio sumas y restas hasta 100; desde #140 son las piedras de saltos (ver la sección siguiente).
- **Mapa de los Montes**: 30 × 64 casillas, más alto que ancho, con rocas grandes que no se pisan (una capa nueva del terreno que va la última, para que los mapas de Pradera Uno y del Bosque salgan exactamente igual que antes).
- **Nombres provisionales** (Cima, Eco, Gran Alud y Bolita, y las criaturas multiplus Roca, Nieve, Carámbano y Cumbre y el problemus Mochila): pendientes de que Luis los vea, como los del Bosque.
- La base de datos acepta las habilidades nuevas en el progreso, las respuestas y el rato de clase del docente (migración `20261204200000_tablas_de_multiplicar.sql`).

## Botas de saltos, escudo del Gran Alud y tablas en clase (#140–#142, 2026-12-01)

- **Piedras de saltos**: el puzle de las tablas. Cada piedra está un salto más arriba (de 4 en 4: 4, 8, 12…). Con el resultado oculto (4 × 5 = _) se sube piedra a piedra escribiendo el número de la siguiente con el teclado de pantalla; con un factor oculto (4 × _ = 20) se ve la cima y se escribe cuántos saltos hacen falta. Con giro, las piedras de abajo no llevan número y hay que llevar la cuenta.
- **Fallar hunde la piedra un momento y ya está**: no se baja ninguna piedra ni se pierde lo subido. Las pistas van por piedra: primero «cada salto sube 4», luego la suma exacta (12 + 4 = ?) y a la tercera Uni te sube a la siguiente. Contar saltos tiene la misma escalera, y la última es que Uni sube contigo enseñando los arcos.
- **Los peques suben de 2 en 2, de 5 en 5 o de 10 en 10.** Si el niño todavía no va por las tablas (un secreto de Pradera Uno, por ejemplo), las piedras son siempre de la tabla del 2, 5 o 10 y con el resultado oculto: es contar de n en n, que ya se trabaja en 1.º y 2.º. Si ya va por las tablas, sale una al azar de las que le tocan por nivel.
- **Las botas se ganan en la historia, no se compran.** Cima las da en el capítulo 1 de los Montes y el paso siguiente es probarlas en dos saltos de piedra del camino; al subirlos se abre el paso de los cristales. Sin botas, las piedras dicen que suben muy alto y no hacen nada más.
- **Secretos**: un saliente encima del lago de Pradera Uno y la copa de un árbol del Bosque, con piedras que solo se suben con las botas. Arriba hay un tesoro cosmético (una corona de margaritas y una de hojas) para volver a regiones ya terminadas. Son datos en `packages/content/src/secrets.ts`; un test comprueba que se puede llegar andando a cada uno.
- **El escudo de rocas del Gran Alud** va antes del combate: hay que subir dos veces por las piedras para romperlo. Cada parte rota se guarda, así que si el niño lo deja a medias sigue donde estaba. Es una fase de puzle aparte, no cuenta para la prueba del jefe ni para la nota: el combate empieza igual que el de los otros jefes.
- **Salas de los Montes**: la sala de los saltos son tres puzles de piedras y la de las tres cimas mezcla piedras, filas de carro y piedras.
- **Tablas en clase**: el modo pizarra, el rato de clase y el reto de la semana ya sacan las habilidades de la lista de habilidades, así que las tablas salen solas. En la pizarra, la cuenta de repaso de una tabla es la tabla anterior (las del 3 y 4 repasan las del 2, 5 y 10) y el jefe de las tablas es el Gran Alud.
- **Las tablas en el currículo** (al juntarlo con #143): bloque «Tablas de multiplicar» con el saber del ciclo medio «les quatre operacions… taules de multiplicar», todavía sin criterios (los del ciclo medio no se han leído y no se cita nada sin verificar). Los problemas de multiplicar van al bloque de problemas, que suma ese saber. El Gran Alud tiene su prueba con las cuatro tablas y los problemas de multiplicar. En el informe, un bloque sin criterios enseña solo su nombre.
- **Temario con multiplicaciones**: las preguntas del temario del centro aceptan `"operator": "×"` (también `"*"` o `"x"`); si no se pone, se mira si el texto lleva «×». Hay un ejemplo de 3.º en `packages/content/temarios/colegio-de-prueba-tablas.json`.

## Preparar Kalku para centros públicos (#153–#157, 2026-12-01)

Luis quiere poder vender Kalku a colegios públicos y administraciones. La investigación (doc «Kalku en la escuela pública: qué falta») concluye que la vía es el contrato menor del director, y que lo que falta es el papeleo de confianza: ENS, accesibilidad, protección de datos firmable y fin de curso. Modo autónomo: decide Claude.

- **Cabeceras de seguridad (#153):** `_headers` pone a todas las rutas CSP, HSTS de un año, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` sin cámara, micrófono ni ubicación, y `Cross-Origin-Opener-Policy`. La CSP solo deja hablar con el propio dominio y con `*.supabase.co` (https y wss), y ningún script de terceros ni en línea. Los estilos en línea se permiten porque Phaser y los paneles ponen `style` desde JS; `data:` y `blob:` en imágenes y sonido, por las texturas generadas por código y «Descargar mis datos». Nadie puede meter Kalku en un iframe. Probado con la web compilada y esas cabeceras: título, partida, /docentes, /privacidad, /baja y la pizarra sin errores.
- **Accesibilidad (#154):** prueba en CI con axe y Playwright (`npm run a11y -w @kalku/game`, tras compilar) sobre título, combate (elegir ataque y teclado), ajustes, zona de adultos, /docentes, /privacidad, /baja, /accesibilidad y pizarra, también en catalán. Falla con cualquier problema «serious» o «critical» de WCAG 2.0/2.1 A y AA. Va en la CI y no en `npm run check` porque necesita el navegador. `playwright` y `@axe-core/playwright` son solo de desarrollo y no llegan al juego. Arreglado: la barra de dominio no tenía nombre, el texto pequeño de los ataques no tenía contraste y no había foco visible con teclado (ahora un contorno azul en todos los controles). Declaración de accesibilidad en `/accesibilidad` (modelo del RD 1112/2018, «parcialmente conforme»: el mapa y algunos puzles son dibujo; todo lo que hay que leer o pulsar para aprender está en HTML), enlazada desde /privacidad. El correo de contacto es el mismo `[PENDIENTE]` que el de privacidad.
- **Registro de accesos (#157):** tabla `adult_access_log` (solo ids, acción, hora, clase y números en `detail`; sin clave ajena al centro para que el apunte de borrarlo sobreviva). Se escribe solo con funciones: el panel apunta `panel_open` (como mucho una vez por hora) y `report_view` al abrir el progreso de una clase; el servidor apunta solo `class_export`, `class_end` y `school_delete`. `my_access_log` da a la dirección el registro de su centro y a un docente el suyo, con una etiqueta de 4 letras del id en vez del correo. Se borra a los 2 años (pg_cron, 03:20 UTC). Los niños nunca generan registro. Política de privacidad a la versión 0.7 por la tabla nueva.
- **Fin de curso (#156):** `export_class` (apodos y dominio por habilidad, sin respuestas ni ids de niños; CSV con cabecera en el idioma y sin fórmulas, o JSON), `end_class` (borra la clase y las cuentas de sus alumnos con su progreso y respuestas) y `delete_school_data` (solo la dirección: todas las clases de sus docentes y el centro; los docentes conservan su cuenta). Puede borrar una clase su docente o la dirección del centro. **Un alumno que también está en una cuenta de familia no se borra**: solo sale de la clase, porque esa cuenta la decide su familia. Para confirmar hay que escribir BORRAR (ESBORRAR en catalán) y el botón que recibe el foco es «No, volver». Al acabar se imprime un justificante con los números y la fecha en hora de Madrid, para el expediente del director.
- **Borrado a los 12 meses sin jugar:** el contrato lo prometía, pero nada lo hacía con los alumnos de clase. `purge_inactive_class_children` (pg_cron, 03:40 UTC) borra las cuentas de alumnos de clase que llevan 12 meses sin jugar; las que también están en una cuenta de familia no se tocan.
- **Dosier para centros (#155):** en `docs/legal`, en castellano y catalán: ficha de una página para la dirección y el DPD, EIPD del servicio entero, registro de actividades del encargado (art. 30.2), texto para la PGA con carta y oposición de las familias, y la documentación del ENS de categoría básica (categorización, política, riesgos, declaración de aplicabilidad y borrador de declaración de conformidad). El contrato pasa a la versión 0.2 (datos del profesorado, registro de accesos, ENS, borrados y Cloudflare con el Marco de Privacidad UE-EE. UU. pendiente de comprobar). Todos llevan el aviso de borrador y `[PENDIENTE]` para el abogado; un test comprueba que la EIPD y el registro nombran todas las tablas del servidor. El panel de docentes tiene una tarjeta «Para centros públicos» con los enlaces en el idioma del panel. Las copias diarias necesitan el plan de pago de Supabase: queda como `[PENDIENTE]` antes del primer centro.
- **Las migraciones se probaron en local** con PostgreSQL 16 y un sustituto mínimo de `auth` y de pgTAP (no hay Docker en el entorno de Claude); la CI las prueba con Supabase de verdad.

## Hito 8 «Coleccionar e investigar»: ficha de estudio, medallas, encargos nuevos y cadena de favores (#145–#148, 2026-12-01)

- **Ficha de estudio de cada criatura** (`packages/content/src/study.ts`): de 4 a 6 tareas con cosas que el juego ya tiene (verla, rescatarla, ganarle varias veces, acertar un Rayo o una cuenta de su debilidad, con lluvia o nieve, al atardecer o de noche, con un compañero). Solo se apunta al ganar o rescatar: perder no apunta ni borra nada. Nada depende de la suerte (las brillantes) ni de lo rápido que se responde, y como mucho hay una tarea de tiempo o de hora por criatura. Las invitadas de los eventos solo tienen tareas que se pueden hacer en los días del evento.
- **Completar la ficha** da un dato curioso de la criatura y una pegatina dorada en el álbum. No da ninguna ventaja en el combate (regla 1).
- **Rango de exploración**: cada tarea da 1 punto y cada ficha completa 2 más. Las lupas son madera (0), bronce (6), plata (18), oro (40) y cristal (70). El rango guardado nunca baja, aunque cambien las tareas.
- **Medallas partidas** (`packages/content/src/medals.ts`): 3 por región. El vecino guarda media medalla con un número y la otra mitad está escondida en el mapa, con un destello dorado. En Pradera Uno se juntan para hacer 10, en el Bosque para hacer 100 y en los Montes falta un factor (3 × ? = 27). Cada mitad del niño solo encaja con la de su vecino, también probando las de otras regiones (con test).
- **Salen al terminar la historia de la región**, como los encargos: así no se cruzan con los primeros pasos de la historia. Las regiones de atrás siguen teniendo las suyas.
- **Equivocarse no quita nada**: la mitad que no encaja se apaga y dice cuánto da («7 + 6 = 13, se pasa de 10») y una pista («cuenta desde 7 hasta 10»). Si ninguna de las que lleva encaja, dice que la suya sigue escondida. Sin tiempo, y se puede salir con «Ahora no».
- **Al encajar cambia el mapa**: la cámara mira dónde ha aparecido el premio. Es un cofre con 30 Cifras (se queda abierto) o una criatura brillante que espera en su sitio. La criatura es un combate normal, con ejercicios de su nivel; solo se da por recogida al rescatarla, así que si se le gana sin rescatarla o se escapa, sigue esperando.
- **No cuenta para el dominio**: los números son fijos, como las preguntas del temario. En el álbum se ven las medallas hechas, las mitades que lleva en la mochila (con quién tiene la otra) y dónde buscar las demás.
- **Encargos de llevar, contar y buscar** (#147): cada personaje tiene ahora dos tipos de encargo y el siguiente es de otro personaje y, si puede, de otro tipo. Son datos en `packages/content/src/quests.ts`; dónde salen las cosas, en `questSpots.ts`, por semilla (con la misma semilla salen igual en el mismo mapa).
  - **Llevar**: un personaje da algo para otro de la misma región. Se cumple al llegar a quien lo recibe, que es quien da las gracias.
  - **Contar**: las cosas (mariquitas en Pradera Uno, setas rojas en el Bosque, bolas de nieve en los Montes) salen alrededor de quien lo pide, en la hierba y a la vista. Para Brote son de 4 a 9, sueltas; para Aventura, de 12 a 24, en filas de 5 y unas sueltas, para contar de 5 en 5. Al volver con quien lo pide se escribe el número con el teclado de pantalla, con el mapa a la vista (la pregunta arriba y el teclado abajo en el móvil; en una columna al lado en pantallas anchas, y la cámara se mueve para que se vean todas). Si no es, «cuenta otra vez», si hay más o menos y una pista; nunca se pierde nada. Pisar una cosa la marca (se queda más clara) para no contarla dos veces, pero no cuenta por el niño. La tarjeta del encargo no enseña «0/7», que sería decir la respuesta.
  - **Buscar con pistas**: lo perdido no se ve. La pista sale desde el personaje («desde Bruno, 3 pasos a la derecha y 1 hacia abajo»): primero en horizontal y luego en vertical, siempre por casillas que se pisan (con test). Para Brote, de 3 a 6 pasos; para Aventura, de 5 a 10. Se encuentra al pisarlo.
  - **Premios**: Cifras (20 por llevar, 30 por contar o buscar), nunca XP. Contar no cuenta para el dominio. Ninguno pide rapidez.
  - **El encargo va antes que la medalla**: si un vecino tiene algo de la historia o del encargo, eso sale primero. Sin mitades en la mochila, su media medalla solo se cuenta al ponerse encima de él (una vez por partida); con mitades, basta con acercarse.
  - **Un encargo de buscar de otra región** no tiene pista donde se está (sale desde la casa de quien lo pidió): la tarjeta dice adónde ir para seguir.
- **Cadena de favores** (#148, `packages/content/src/favors.ts`): 7 vecinos de las tres regiones, uno detrás de otro. Cada uno pide un problema de una operación (dividir en cajas, cuánto queda, juntar dos trozos, multiplicar filas…) y da lo que necesita el siguiente: huevos → bizcocho → cuerda → bellotas → gorro → mapa. Los números son fijos por tramo (más pequeños para Brote, más grandes para Aventura); no cuentan para el dominio.
  - **Empieza al terminar la historia de Pradera Uno** y cada eslabón espera a que su región esté abierta: si toca uno de los Montes y aún no se ha llegado, la tarjeta dice «sigue cuando se abra Montes de las Tablas». El guardado nunca pasa del eslabón al que se puede llegar con la historia que hay.
  - **Se ve en el mapa** con un regalito sobre el vecino de ahora y una línea 🔗 en la tarjeta (si es en otra región, dice cuál). Se le ayuda al acercarse, sin tiempo; si un vecino tiene algo de la historia o del encargo, eso va primero.
  - **Fallar no quita nada**: «todavía no», una pista con los mismos números y otra vez. Se puede salir con «Ahora no» y volver cuando se quiera.
  - **El premio es un mueble para Mi casa**, el Árbol de los favores, con regalitos y una estrella. Solo se puede tener con la cadena terminada (el guardado lo comprueba) y no se vende (regla 1). No da XP ni Cifras: el premio es cerrar la historia de los vecinos.
- **Los avisos grandes** («¡Cadena de favores completa!», «¡Encargo cumplido!») pasan a dos líneas en el móvil en vez de salirse por los lados.

## Hito 9 «Lago del Reparto»: dividir, la cesta del reparto y el Gran Remolino (#165–#169, 2026-12-01)

- **Cuatro habilidades de dividir**, detrás de las tablas: repartir por igual (hasta 30, entre 2, 3, 4 o 5, siempre exacta; 3.º), dividir con las tablas (la tabla al revés: divisor y cociente de 2 a 10; 3.º), dividir con resto (hasta 99, divisor de 2 a 9; 4.º) y problemas de dividir (3.º–4.º). Repartir pide antes las tablas del 2, 5, 10, 3 y 4; con las tablas, todas las tablas. Son cuentas de cabeza: la división por escrito (la «caja») no entra.
- **Se escribe «÷»** (`operatorSign`), se lee «entre» / «entre» y en los datos es `'/'`. El resto va detrás con palabras: «23 ÷ 5 = 4 y sobran 3» («y sobra 1» en singular). Con el hueco en el resultado se pregunta cuánto toca; con el hueco al final, cuánto sobra. El servidor regenera la cuenta igual que las demás (habilidad + semilla).
- **Pistas de dividir**, de menos a más ayuda y sin decir nunca el resultado (test con miles de cuentas): qué es dividir (repartir de uno en uno o la tabla al revés), la multiplicación que hay que buscar y, al final, los saltos de b en b hasta llegar. Con resto: cuántas veces cabe sin pasarse, o lo que queda después de repartir.
- **Los problemas de dividir** son repartir o agrupar (exactos) y, a veces, grupos iguales de multiplicar o una resta, para que el niño decida qué operación es, como en los de multiplicar.
- **Debilidades**: los repartus (signo «÷») son débiles a multiplicar y los multiplus pasan a ser débiles a dividir: la debilidad sigue siendo la operación inversa.
- **Currículo**: bloque «Dividir» con los saberes y criterios de cuatro operaciones del ciclo medio (Cataluña y España); los problemas de dividir van al bloque de problemas. El Gran Remolino tiene su prueba con las cuatro habilidades. La base de datos acepta las habilidades nuevas (migración `20261209100000_dividir.sql`, con la lista completa en progreso, respuestas y rato de clase).
- **La ficha de estudio solo guarda las tareas de la ficha de cada criatura**: con una región más, el guardado de las fichas pasaba del tamaño que admite el servidor. Lo que no está en la ficha no se apuntaba para nada.
- **Mapa del lago**: 60 × 40 con mucha agua. Los caminos que cruzan el agua salen como pasarelas de madera (tablones dibujados sobre el camino cuando tiene agua a los dos lados); es la única región con pasarelas, y el test de «ningún puente» la deja fuera a propósito y comprueba que sí las tiene. El muelle de Remo entra en el agua y el gran hito es un faro.
- **Herramientas, no solo botas**: cada región dice su herramienta (`tool`) y cada herramienta qué paso la da y qué puzle usa (`TOOLS`). Las botas de saltos usan las piedras; la cesta del reparto (la da Remo en el capítulo 1), el puzle nuevo de repartir. Los sitios de la herramienta en el mapa, los secretos y el escudo del jefe usan el puzle de su herramienta. Así una región futura con otra herramienta es solo datos.
- **La cesta del reparto** (#167): peces en el muelle y cestas en una barca. Con el cociente oculto se reparte «uno a cada cesta» vuelta a vuelta; con el divisor oculto se llenan cestas de n en n sin ver cuántas harán falta; con resto, se reparte hasta que no hay para otra vuelta y se cuenta lo que queda en el muelle. Con giro, no se reparte: hay que pensarlo con la tabla. Fallar no quita nada: «No es ese número» y una pista; a la tercera, Uni reparte con el niño. Cuenta como un acierto con ayuda, como los otros puzles.
- **Los peques reparten entre 2 o entre 5.** Si el niño todavía no va por dividir (un secreto del Bosque, por ejemplo), el reparto es siempre pequeño: hasta 20 entre 2 o entre 5, con el resultado oculto. Si ya va por dividir, sale de la habilidad que le toca.
- **Compuertas**: en el capítulo 1 hay dos en el muelle; al abrirlas se llega a la cala. Sin cesta, dicen que hace falta la de Remo. Hay una compuerta secreta en el Bosque y otra en los Montes, con un tesoro cosmético detrás (un pez de la suerte y un gorro de pescador).
- **El escudo del Gran Remolino** (#168) son dos compuertas: dos repartos justos antes del combate. Como el del Gran Alud, lo abierto se guarda si el niño lo deja a medias y no cuenta para la prueba del jefe ni para la nota.
- **Zonas**: la cala pide la gema de repartir y la gruta de Nácar la de dividir con las tablas y nivel 12, con un tesoro cada una (sombrero de barquero y collar de nácar). Salas del lago: dos de repartos, una que mezcla piedras y repartos y otra con repartos y balanza.
- **Medallas del lago**: falta el divisor (24 ÷ ? = 6). Si la mitad no encaja porque la división no es exacta, lo dice («24 entre 5 no se reparte justo: sobra algo»).
- **Nombres provisionales** (Remo, Nácar, Gran Remolino y Rizo, y las criaturas repartus): pendientes de que Luis los vea, como los de las otras regiones.
- **Dividir en clase** (#169): el modo pizarra, el rato de clase y el reto de la semana sacan la división de la lista de habilidades. El jefe que toca en la pizarra es el de la región cuya prueba tiene esa habilidad (dividir → Gran Remolino) y el reto de la semana suma el Gran Remolino a la rotación. En la pizarra, «y sobran 3» va en una segunda línea para que quepa en la tarjeta; en el combate y en los puzles, una cuenta larga sale algo más pequeña y en dos líneas si hace falta.
- **Temario con divisiones**: las preguntas aceptan `"operator": "÷"` (también `":"` o `"/"`); si no se pone, se mira si el texto lleva «÷». Ejemplo de 4.º en `packages/content/temarios/colegio-de-prueba-dividir.json`.

## Duelo «Leer al bicho» y álbum a pantalla completa (2026-12-01)

Luis vio que el duelo siempre era elegir entre Chispa y Rayo («muy justito»), y pidió estrategia. De tres propuestas eligió la A: ver lo que hará la criatura y elegir el hechizo que mejor le contesta. Las reglas están en `packages/content/src/duel.ts`, con tests.

- **Lo que anuncia la criatura** sale en un bocadillo encima de ella (HTML, letra clara) y repetido en el panel con lo que significa:
  - **Atacar**: si fallas, pierdes un corazón.
  - **Cargar**: no hace nada ahora, pero en el turno siguiente da un golpe fuerte.
  - **Golpe fuerte**: si fallas, pierdes 2 corazones.
  - **Curarse**: al acabar el turno recupera 8 de vida.
  - **Esconderse**: ese turno la Chispa y el Rayo no le dan.
- **Hechizos**. Cada uno es un ejercicio a su nivel, sin reloj:
  - **Chispa**: 8 de daño, con la habilidad de ahora.
  - **Rayo**: 12 de daño, con un ejercicio de reto (como antes).
  - **Escudo**: sin daño, con un repaso de algo que ya domina. Para el siguiente golpe, y el golpe fuerte rebota en él y le hace 12 de daño a la criatura.
  - **Enredo**: solo de 8 a 12 años. Hace 4 de daño y le frena el plan: no carga, no se cura y no se puede esconder.
  - La debilidad (×1,5) sigue igual. Cada botón dice en pequeño lo que hará ahora; por ejemplo, «escondida: no le da» o «¡lo hace rebotar!».
- **Acertar nunca cuesta un corazón.** Solo lo cuesta el primer fallo de cada cuenta, como antes (regla 2). El golpe anunciado se esquiva acertando. Lo que cambia según lo que elijas es cuánto dura el combate y el riesgo: lanzar un Rayo de reto contra un golpe fuerte arriesga 2 corazones, y el Escudo es seguro. Nada de esto toca Cifras, XP ni dominio.
- **Cada familia se comporta distinto**:
  - Los Sumus cargan.
  - Los Restus se esconden.
  - Los Multiplus cargan y se curan.
  - Los Problemus cambian de plan.
  - El primer turno siempre es un ataque, y nunca se cura con la vida llena. Tras cargar siempre llega el golpe fuerte, salvo que la frene el Enredo.
- **Jefes**: un patrón fijo por fase que se repite y se puede aprender. Con el Enredo, el golpe fuerte que se ha quedado sin carga pasa a ser un ataque.
- **De 5 a 8 años** hay solo tres hechizos (sin Enredo), y la criatura solo ataca, carga y da el golpe fuerte. Una bombilla marca el hechizo que mejor contesta cuando no es la Chispa.
- **Primer combate (tutorial)**: solo Chispa y Rayo, y la criatura solo ataca. Sin bocadillo.
- **Pendiente para más adelante**: los escudos por operación («solo lo rompe una resta»). Pedirían elegir qué operación sale en el ejercicio y eso toca la mezcla 60/25/15, así que se deja para hablarlo.

**Álbum**: era una columna a la derecha y la mitad de la pantalla se quedaba vacía. Ahora es un libro de pegatinas a pantalla completa:

- Tiene pestañas por región, invitados, gemas, tesoros y medallas.
- A la izquierda están las pegatinas. A la derecha se ve en grande la que has tocado, con su ficha de estudio y «Que me acompañe».
- En el móvil en vertical se ve una sola página y la pegatina se abre encima.
- Revisando las demás pantallas salieron dos huecos más:
  - La casa en horizontal (el panel no llegaba abajo).
  - El mapa en el móvil en vertical (se queda en una franja estrecha; sale un aviso para girarlo).

## Duelo de operaciones (2026-12-01)

Sustituye al duelo «Leer al bicho». Luis vio dos fallos. Como acertar nunca costaba nada, el Escudo siempre convenía. Y el cartel «débil a la resta» no servía de nada, porque era el juego quien elegía la operación. Pidió estudiar cómo combaten Pokémon y Prodigy; la propuesta y el prototipo están en https://claude.ai/artifact/25kyefBNkwcx9nC5KhTATr. Luis aprobó cambiar las dos reglas que hacía falta tocar. Las reglas están en `packages/content/src/duel.ts`, con tests que simulan combates enteros.

- **Los hechizos son las operaciones que ya sabe el niño**: ➕ ➖ ✖️ ➗ y, si lo que está aprendiendo es de pensar (problemas, decenas, euros…), 💡.
  - Cada hechizo pide un ejercicio a su nivel en esa operación: lo que está aprendiendo si es de esa operación y, si no, lo más alto que ya domina de ella (repaso).
  - Además están el **⚡ Rayo**, con un ejercicio de reto y 15 de daño, y el **🛡️ Escudo**, con lo que está aprendiendo.
  - Las operaciones hacen 10 de daño.
- **La operación contraria hace el doble** (×2; antes ×1,5). El botón lo dice («¡doble! · 20», con un «×2»), para que la debilidad se pueda usar.
- **La criatura actúa cada turno** y lo avisa antes en el bocadillo:
  - Atacar: −1 ♥.
  - Cargar: no ataca, pero el turno siguiente da un golpe fuerte, que quita 2 ♥.
  - Descansar: no hace nada.
  - Protegerse de una operación: esa operación no le hace nada, y además ataca (−1 ♥). Solo de 8 a 12 años, solo de operaciones que tenga el niño y solo si le queda otra. Se protege más de su debilidad.
  - **Cambio de regla aprobado por Luis:** se pueden perder corazones aunque se acierte. Nunca se pierde nada de lo ganado.
- **Escudo**: ese turno no atacas, pero para el siguiente golpe. Si es un golpe fuerte, rebota y le hace 10 de daño a la criatura. Ahora tiene un coste, y conviene usarlo en el momento justo.
- **Fallar ya no quita corazones** (cambia la regla del 27 de noviembre). Da la pista y otra oportunidad, como siempre. Si se acierta con ayuda, el hechizo sale a medias. Tras tres intentos se enseña la respuesta y se pierde el turno.
- **Los repasos y el Rayo se recargan.** Después de usar uno, el turno siguiente toca lo que está aprendiendo o el Escudo.
  - **Cambio de regla aprobado por Luis:** la mezcla 60/25/15 depende de lo que elija el niño.
  - La recarga y la guardia hacen que, aunque busque siempre la debilidad, en las simulaciones al menos un 40 % de los ejercicios sea de lo que está aprendiendo. El resto son repasos y retos, que también cuentan para el dominio.
- **Corazones**: 6 para todas las edades (antes 4 y 3), porque ahora la criatura ataca cada turno.
  - Contra el jefe hay uno más, y se rellenan en cada fase.
  - El escudo de regalo (3 aciertos seguidos) solo cuenta aciertos a la primera.
  - El combate perfecto pide no perder ningún corazón en todo el combate.
- **Se gana acertando.** Lo peor que puede hacer una criatura es un golpe por turno, y ninguna necesita más de 6 hechizos, así que acertándolo todo con hechizos normales se gana siempre. El test lo comprueba con todas las criaturas.
  - Con un 75 % de aciertos se gana más del 95 % de los combates.
  - Con un 60 %, alrededor del 90 %.
- **Rescatar**: un golpe nunca deja a 0 de golpe a una criatura que aún no estaba casi sin chispa; la deja con 1 de vida. Así siempre hay ocasión de rescatarla.
- **Familias** (8 a 12 años):
  - Los Sumus y los Multiplus cargan golpes fuertes.
  - Los Restus y los Repartus se protegen.
  - Los Problemus cambian de plan.
  - De 5 a 8 años solo atacan, cargan y descansan, y una bombilla marca el Escudo ante un golpe fuerte o la operación que más daño hace.
- **Pruebas del jefe y de clase, y rato de clase**: hay un solo hechizo con la habilidad que toca, más el Escudo con la misma, para que la nota y el temario del docente no cambien.
- **Primer combate**: la criatura ataca y descansa por turnos y nunca deja al niño sin corazones. Uni explica el bocadillo, el Escudo y que equivocarse no quita nada.
- Se arregló de paso que el golpe de la criatura caía dos veces en la animación: el rebote hacía el doble de daño.

## Corazones que se guardan y duelo más claro (2026-12-01)

Luis probó el duelo de operaciones y lo vio demasiado fácil y confuso: «si pierdes, pierdes», los corazones no deberían llenarse solos en cada combate, y no entendía el Rayo («doble, 30») ni el Escudo. Pidió que los corazones se llenen en la casa.

- **Los corazones se guardan entre combates** (`progress.hearts`, `null` = llenos). En el mapa se ven arriba a la izquierda, y laten cuando quedan 2 o menos.
- **Sin corazones no se puede luchar**: tocar una criatura (o la historia, o una medalla) avisa de que hay que ir a casa a descansar. El primer combate es la excepción. No se pierde nada de lo ganado: la criatura solo se escapa.
- **Ya no hay escudo de regalo** por aciertos seguidos ni corazones de más contra el jefe, y no se rellenan entre fases. Para compensar, cada fase del jefe tiene 32 de vida (`DUEL.bossPhaseHp`).
- **El combate perfecto** es no perder ningún corazón en ese combate.
- **El Rayo ya no es una operación**: es «cuenta difícil · 15 de daño», siempre igual. No tiene debilidad ni la criatura se protege de él.
- **La criatura solo se protege de repasos**, nunca de lo que se está aprendiendo, para que siempre quede un hechizo que haga daño.
- **La debilidad se explica en palabras** bajo los hechizos («Es débil a la resta: le hace el doble.»), y el botón pone «20 de daño (doble)».
- Simulaciones con todas las criaturas, de 60 % a 100 % de aciertos: se gana entre el 97 % y el 100 % de los combates empezando con los corazones llenos, se pierden de 2 a 3 corazones por combate, y hay que volver a casa cada 2 o 3 combates (3 o 4 si se usa bien el Escudo). Con los corazones llenos, el jefe se gana entre el 93 % y el 100 %. Lo difícil es decidir cuándo volver a casa: entrar en un combate con 1 o 2 corazones se puede perder.

### La casa del corazón (2026-12-01)

Luis no quería que los corazones se llenaran solos ni con un botón: «tienes que ir andando», a un sitio «como un hospital», con «una enfermera que te pide un cálculo para recuperarte» y una animación.

- **Hay una casa del corazón en cada región**, con un corazón flotando sobre el tejado. En Pradera Uno es la segunda casa (la primera sigue siendo la del niño, que ya no lleva corazón); en las demás regiones, su única casa. Así siempre hay dónde curarse sin cruzar todo el mapa.
- **Se llega andando** hasta la puerta. Dentro está **Olivia, la enfermera**, un personaje propio hecho con las piezas del atuendo (pelo largo, ropa verde y diadema). No se parece a ningún personaje de otros juegos.
- **Pide una cuenta de su nivel** (misma mezcla que los combates). Al acertarla, cura todos los corazones: salen uno a uno de la enfermera y vuelan hasta el niño, con confeti. Fallar da pista y otra oportunidad; tras tres intentos se enseña la respuesta y sale otra, sin perder nada. Cuenta para el dominio y da experiencia, pero no Cifras.
- **Su casa ya no cura**: se entra a decorar (andando o con «Mi casa») y se le recuerda que tiene que ir a la casa del corazón.


## Presupuesto para centros y entrar con Google o Microsoft (#158, #159, 2026-12-02)

Cierra el hito 10 en lo que depende del código. Modo autónomo: decide Claude.

- **Presupuesto sin tarjeta (#158):** tarjeta «Pedir presupuesto» en `/docentes`. El centro escribe su nombre, NIF (opcional), alumnos, curso y correo (opcional), y sale al momento un presupuesto para imprimir o guardar en PDF: 2 € por alumno y curso (mínimo 99 €) más IVA del 21 %, del 1 de septiembre al 31 de agosto, sin renovación automática, pago por transferencia contra factura electrónica, con el contrato de encargo incluido y un hueco para la firma de la dirección. **No se guarda nada**: no hay formulario que envíe datos al servidor; si hay correo de Kalku, un enlace `mailto:` abre el correo del propio centro con el presupuesto. El número (`K-AAAAMMDD-XXXX`) sale del nombre del centro, los alumnos y el curso, así que se puede rehacer igual. Hasta junio se puede pedir el curso en marcha o el siguiente; desde junio, solo el siguiente. **Los datos del titular (`SUPPLIER` en `packages/content/src/schoolQuote.ts`) están vacíos** hasta que Luis se dé de alta: mientras tanto la tarjeta no sale a los centros (solo en la vista previa con `?presupuesto`, marcada como borrador). El IVA lo confirma su gestor.
- **Google y Microsoft para docentes (#159):** botones en la pantalla de entrar de `/docentes`, con Supabase Auth (Microsoft es el proveedor `azure`, con el inquilino `organizations` para cuentas de centro). Vienen **apagados** y se encienden con `VITE_TEACHER_OAUTH=google,microsoft` en Cloudflare cuando Luis cree las aplicaciones (guía en `docs/ENTRAR-CON-GOOGLE-MICROSOFT.md`). Solo para adultos: los alumnos siguen con tarjeta y animal. Google y Microsoft mandan también el nombre y la foto: un disparador en `auth.users` y `auth.identities` los borra antes de guardarse (regla 5), y solo quedan el correo y el identificador del proveedor. Se piden solo los permisos `openid` y `email`. Política de privacidad a la versión 0.8.
- LTI 1.3 para Moodle y Google Classroom queda para más adelante, en otra issue.

## La mochila y los artilugios del guion de 3.º (2026-12-10)

Encargo de Luis: montar los artilugios del guion («seguimos en otros hilos montando los items»). Antes de decidir, debate de dos profesionales simulados (Laia, didáctica de las mates; Marc, equilibrio de juegos): `/mnt/project-files/debate-mochila/debate.md`.

- **Qué se puede conseguir ya:** los 5 grandes de los castillos que existen (Varita de Tiza, Goma de Quito, Lupa de las Cifras, Tambor de las Tablas y Paraguas de Gotas), 13 pequeños cuyo sitio y efecto existen y 3 combos (Borrón y Cuenta Nueva, Pizarra Llena y Aguacero). Los demás están como datos con `source: later` y `ready: false`: no se ven en el juego hasta que exista su castillo o su mecánica (manías, rescate exacto).
- **Nada se compra ni sale al azar** (regla 1): cada pieza sale siempre del mismo sitio para todos (castillo, revancha, secreto, página del álbum, medallas, fichas de estudio). Lo que se tiene no se guarda: sale de lo que ya ha hecho (`gadgetsOwned`), así un guardado tocado a mano no puede llevar lo que no ha ganado.
- **Mochila:** de 5 a 8 años, un grande y un pequeño; de 8 a 12, dos y dos tras la Fortaleza de las Tablas. Un grande por botón (Mano, Escudo o Cadena) y un pequeño por color. Combos activos: 1 de 5 a 8 y 2 de 8 a 12. Lo nuevo entra solo si cabe; si choca con uno, se cambia de un toque.
- **La carta del artilugio de la Mano** sale en el sitio de la segunda carta la primera vez que esa carta es un repaso o, como tarde, en el tercer turno; una vez por combate (por fase en el jefe). **Nunca en una pregunta con nota:** en la prueba del Guardián y la de clase no hay carta especial, el Escudo se escribe y su cuenta es la de la prueba (solo la goma sigue curando).
- **El tambor** son tres cuentas de la misma tabla con el otro número seguido; si lo que aprende es dividir, la tabla al revés (21 ÷ 7, 28 ÷ 7, 35 ÷ 7), para que siga siendo lo que aprende. El jugador simulado vio que con tres multiplicaciones de repaso lo que aprende bajaba al 38 %.
- **Reluciente** (no «brillante», que ya son las criaturas): cuando domina lo de su castillo; no baja nunca (`gadgetsShiny`). La Lupa reluciente pega 10 en vez de 8 hasta que exista el rescate exacto.
- **Topes con test:** 1 ♥ recuperado por combate (la goma, el botón y rescatar pasan por `healHeart`), un solo multiplicador por golpe (lo de los artilugios solo suma), la criatura nunca más de 2 turnos sin actuar (el Eslabón de hierro y Borrón y Cuenta Nueva están dentro), Trazo de la tiza hasta +10. Nada mira el tiempo.
- **Jugador simulado con las mismas funciones que la escena** (`duelSim.ts` con `gear`): con cualquier mochila realista se gana igual o más, el combate dura al menos un 70 % de lo de siempre, lo que aprende sigue por encima del 55 % y el Guardián con la mochila que se espera sigue midiendo (al 40 % de aciertos gana como mucho un 70 %; medido: 65 % de 5 a 8 y 49 % de 8 a 12).
- **La Bici justita pasa a ser la Bici de Bruno**, regalo al ganar la Torre de las Restas (`giftFrom`); quien la compró la sigue teniendo. Bruno la trae con su escena (`bruno-bike`) la primera vez que se vuelve al mapa; en el combate o dentro del castillo espera.
- **«¡Has conseguido…!»** con cada artilugio nuevo: al ganar al Guardián (después de los carteles), al volver al castillo o al mapa si no salió, y al encajar medallas. Como mucho 4 seguidos; lo demás, en un cartel.

## Dos jugadores en el mismo aparato (#182, 2026-12-11)

Debate de tres profesionales simulados (educación, juegos y diseño) antes de decidir: `/mnt/project-files/debate-dos-en-un-aparato/debate.md`. Luis eligió guardar los perfiles del compañero en el aparato.

- **Entrada:** «👫 Jugar con alguien» en Mi casa. Solo en horizontal: en un móvil en vertical se pide girarlo.
- **Quién juega:** el compañero puede ser **un perfil guardado** (como mucho 3) o **un invitado** que no se guarda. Un perfil nuevo es un apodo de la lista segura (nunca el del jugador principal) y un curso; empieza con el dominio de su curso. Del compañero se guarda solo apodo, curso, experiencia y dominio, **solo en este aparato** (`kalku:pareja`), nunca en la cola ni en el servidor. En un aparato de clase no se guardan compañeros (solo invitado). Los adultos los borran en Ajustes → Para adultos, y «Borrar los datos» también los quita. Política de privacidad a la versión 0.10.
- **Cómo se juega:** turnos alternos enteros, empieza el de curso más bajo. Cada uno hace cuentas de su nivel con sus propias cartas y su Escudo (el `BASE_KIT`, sin la mochila de nadie), y el que espera puede pulsar «💡 Dar una pista». Cada uno tiene sus 2 intentos y un 🤝 Uni por fase. El Chispómetro (3) es compartido y la Cadena la lanza quien tiene el turno.
- **El jefe de pareja:** una criatura gigante de práctica (3 partes de 40), sin rescate ni historia. Test de calibración: una pareja de 40 % y 85 % de aciertos gana al menos el 85 % de las veces (medido: 98 %).
- **Corazones:** 6 compartidos, que no tocan los guardados; solo se pierden por no parar el golpe anunciado. Si se acaban, «El jefe se va a descansar», sin perder nada.
- **Qué se gana:** cada uno su dominio y su experiencia (el principal, en su guardado normal; el compañero, en su perfil si está guardado). Sin Cifras ni pasos de historia. La pantalla final es la misma para los dos y ningún texto culpa a nadie (test en `i18n.test.ts`).
- **Diferencias con el debate:** de momento solo se entra desde Mi casa (no desde el menú del mapa) y hay un teclado central que se tiñe con el color de quien tiene el turno, no uno por lado. «Pareja de clase» con dos tarjetas va en una issue aparte.

## El mapa sorprende (#180, 2026-12-13): brillantes por mérito, Bartola, Brinco y el cofre con mapa

Debate de tres profesionales simulados (Carme, maestra; Álex, diseño de juegos; Elena, psicóloga infantil) antes de decidir: `/mnt/project-files/debate-sorpresas/debate.md`. Mucho de lo que pedía la issue ya existía (cofre del día, escondidos, túneles con grieta, chispitas, eventos), así que solo se añade lo que faltaba. Va en dos partes: brillantes y Bartola primero; Brinco y el cofre con mapa después.

- **Brillantes por mérito** (decisión de Luis del 9 dic: por mérito, no al azar). Cada criatura de la colección cuenta sus rescates (`rescues`; sin el campo, 1). Al llegar a `SHINY_RESCUES = 10`, la próxima de esa especie que salga en el mapa sale brillante, hasta rescatarla. Desaparecen `SHINY_CHANCE` y `rollShiny`: ya no hay nada al azar. Las brillantes ganadas antes se quedan. En la ficha se ve la meta («Rescátala 10 veces… llevas 7»; de 5 a 8 años, diez puntitos) y al décimo rescate sale «¡10 rescates! La próxima … que veas brillará ✨». El número 10 es una sola constante: si en el piloto tarda demasiado para los de 6 años, se baja.
- **Bartola, la viajera, y su caracol Calma.** Viene los miércoles y sábados (fecha de Madrid, igual para todos) y pone su carro junto al pueblo de cada región (`merchantSpot`). Se habla con ella pisando la casilla de delante. Vende 6 piezas de ropa propias por Cifras (200, 250, 300, 350, 450 y 550; 2.100 en total), sin nivel mínimo y sin nada de combate. Trae 4 en cada visita, en una rueda fija de 3 visitas: **ninguna pieza tarda más de 7 días en volver** (14 si solo se juega uno de los dos días; test que recorre un año) y dice qué traerá la próxima vez. No se anuncia, no sale en un rato de clase y no usa cuenta atrás ni «rara». La tienda del pueblo no vende sus piezas; en el Armario su candado dice «Lo trae Bartola, la viajera (miércoles y sábados)».
- **Nada mete prisa:** lista nueva `HURRIES` (es y ca: «solo hoy», «date prisa», «última oportunidad», «edición limitada»…) junto a `MISSES_YOU_SADLY`, con un test que repasa todos los textos de la interfaz.
- **Muros con grieta: descartados** como sistema nuevo, porque ya están (grieta del túnel, derrumbe del Sello de la Resta, escondidos y rincones).
- **Panel DEV:** 9 o 10 rescates a la compañera, quitarle la brillante y «Bartola viene hoy».

### Segunda parte: Brinco y el cofre con mapa

- **Brinco / Saltiró** (en vez de la «criatura dorada»: dorado ya es el Escudo y los artilugios). Un visitante naranja con nombre propio (`visitor: true`): no sale en la hierba, no se combate con él, no brilla y no tiene ficha de estudio. Está en una región la mitad de los días (semilla `brinco:región:día`, igual para todos), solo después del primer rescate y una vez al día por niño (`brincoDay`). **No huye: salta y espera.** Cuando el personaje se acerca a 3 casillas, da un salto de 5 a 8 casillas a un sitio nuevo y deja huellas; tras 3 saltos se queda quieto. Nunca va a la hierba alta, a una chispita ni al cofre. Sin reloj ni reflejos. Al tocarlo, 3 cuentas de su nivel (dominio y Cifras como siempre, sin corazones; fallar da pista). La primera vez se une a la colección (página de invitados); después regala 4 piezas en orden fijo (orejas, capa de pelusa, bufanda de cascabeles y jersey de huellas) y luego 20 Cifras. No se anuncia. Se puede elegir de compañero.
- **El cofre del día viene con mapa** (no hay un tesoro aparte). El cofre es un montoncito de tierra, sin chispas ni balanceo, y la pantalla de mapa da la pista. De 8 a 12: «columna D, fila 2 × 7 − 10», con la fila como una cuenta de su tramo (`sparkTier`, test con miles de muestras). De 5 a 8: tres montones con piedras puestas como en un marco de diez, un círculo rojo en el mapa y «el montón de 6 + 1 piedras»; pisar uno que no es dice cuántas tiene y repite la pista. La pista no cuenta para el dominio; la cuenta de abrir el cofre sigue igual, y el montón bueno se abre aunque no se mire el mapa.
- **Diferencias con el debate:** la pista de 8 a 12 es siempre de casilla (los «pasos desde la posta» quedan para más adelante) y no hay que escribir la respuesta para marcar una X: basta con encontrar el montón.
- **Panel DEV:** «Brinco en todas las regiones» y «Brinco otra vez hoy».

## Torre del día (#181, 2026-12-13)

Debate de cuatro profesionales simulados (educadora, creador de juegos, creativa visual y psicóloga infantil): `/mnt/project-files/debate-torre/debate.md`. Un motivo para volver hoy sin castigar a quien no vuelve.

- **Dónde y cuándo.** «Torre del día» / «Torre del dia». Una sola torre (un solo progreso) que se ve junto al sitio principal de cada región (`towerSpot`: siempre el mismo sitio, en un claro, con la puerta en un sitio al que se llega andando; el cofre, Bartola y Brinco nunca caen debajo). Sale al ganar el Castillo de las Sumas, en las dos edades, y no sale en un rato de clase. Uni la presenta hasta la primera vez que se entra.
- **Diez pisos, iguales para todos ese día.** `towerPlan(día)` (semilla `torre:<día>`, fecha de Madrid) elige 9 de las 10 reglas para los pisos 1–9 y una criatura por piso; arriba espera el **Vigía de la torre** (el Guaita), una criatura de práctica más grande, sin rescate. Orden con tres condiciones: el piso 1 es de respiro, el golpe fuerte no sale antes del 4 y nunca hay dos reglas duras seguidas (test que recorre un año).
- **Las reglas solo cambian gestos o criatura, nunca qué cuentas tocan** (la regla 4 manda: «solo restas» queda fuera). 😴 Dormilona, ⚡ Cadena lista, 🛡️ Con escudo, 💥 Golpe fuerte, 🃏 Una carta, 🔁 Repaso, 🌟 Reto, 🌀 Manía ya, 🔗 Eco (una carta empieza con el resultado de la cuenta anterior) y 🪞 Escudo prestado. Si el niño no tiene repaso o reto, sale lo de siempre. Descartadas: niebla (convierte en suerte lo que aprendió a leer) y contrarreloj (regla 3).
- **Pisos cortos**: vida 20 (5–8 años) / 28 (8–12); con Repaso 16 / 24; el Vigía 30 / 40 en una fase. Unos 12–15 minutos la torre entera. Entre piso y piso se vuelve al rellano; en el **Mirador** (piso 5) se ofrece descansar. Se puede salir cuando se quiera y seguir ese día desde el piso siguiente.
- **Corazones propios de la torre** (4 / 3, llenos en cada piso) que no tocan los guardados: se puede entrar con 0 corazones guardados. Sin corazones se repite el piso con otras cuentas, sin límite, y nunca se baja; tras 2 intentos perdidos el piso va sin regla y con un comodín más. Comodines por piso: 2 / 1. El Chispómetro es el de la torre: pasa de piso a piso y se vacía al salir. El compañero no pega (la torre es igual para todos) y no hay Cifras de combate perfecto.
- **Premio cosmético:** cada cumbre da el siguiente de 6 regalos en orden fijo (gorro de veleta, capa de banderines, bufanda de ladrillos, peto de peldaños, banderín de la cumbre y corona de almenas); con todos, 30 Cifras. Sin Cifras por piso: cada cuenta da las suyas, como siempre. **Diferencia con el debate:** la maqueta para Mi casa y la bandera del tejado pasan a ser piezas de ropa, para no tocar ahora la casa.
- **Qué se guarda:** solo `tower: { day, floor, losses }` (otro día empieza abajo) y `towerSummits`. Sin rachas, historial ni calendario. Nada de la torre resta Cifras, piezas, corazones guardados ni dominio. `towerPlan` es una función pura en `@kalku/content` para que el servidor la pueda usar cuando se haga la vista de clase online; **eso queda para Luis**: subiría el piso de hoy de cada niño (dato nuevo de niños). La recomendada: solo totales de la clase, borrado cada día y política de privacidad actualizada antes.
- **Textos** con icono, frase de como mucho 6 palabras (5–8 años) o 10 (8–12) y voz siempre de 5 a 8 años; pasan los tests de prisa, de echar de menos y de señalar al que va detrás. Al llegar arriba: «Mañana habrá pisos nuevos».
- **Panel DEV:** torre abierta sin el castillo, subir un piso, al piso 9, empezar abajo e ir a la torre.

## Tu equipo crece (#177, 2026-12-13)

Debate de tres profesionales simulados (Carme, maestra; Álex, diseño de juegos; Elena, psicóloga infantil) antes de decidir: `/mnt/project-files/debate-evolucion/debate.md`. Lógica en `packages/content/src/growth.ts` (con tests), dibujo en `packages/art/src/creatures.ts`.

- **Cómo crece:** cada criatura guarda `grown` (0 a 700) en la colección. Suma 1 por cada cuenta resuelta en un combate en el que va de compañera, y nunca baja (perder, fallar o cambiar de compañera no quita nada). Niveles a 0, 30, 60, 100, 150, 240, 350, 460, 580 y 700. Con unas 5 cuentas por combate, la segunda forma llega hacia el combate 30 y la tercera hacia el 140.
- **Tres formas:** Cría (Cria), Valiente (Valent) y Gigante (Gegant). Se hacen con piezas, no con dibujos sueltos: la segunda lleva un pañuelo en la frente del color de acento de su escala; la tercera, además, una medalla dorada y la pieza de la cabeza más grande (orejas y cuernos más altos, el brote con flor, dos antenas…). La silueta y el nombre no cambian: sigue siendo la misma amiga. En el mapa y en el combate se ve algo más grande en cada forma. No se usa la palabra «evolución» (test en `i18n.test.ts`).
- **«¡Ha crecido!»:** al acabar el combate (o al volver al mapa o al castillo), el personaje levanta a la compañera ya con la forma nueva. Al llegar a 700, un aviso: ya es todo lo grande que puede ser y sigue a su lado.
- **Ayuda en el combate:** tras la 3.ª y la 6.ª cuenta resueltas, la compañera da un saltito y pega **3, 4 o 5** según su forma. Como mucho 2 veces por combate, **nunca el último golpe** (deja al menos 1 de vida), no se multiplica (ni debilidad, ni Cadena, ni artilugios), no cura, no para golpes y no da Cifras ni experiencia. **Solo en los combates del mapa:** nunca en el jefe, el Guardián, las pruebas con nota, la prueba de clase ni el juego en pareja, así ninguna nota depende de ella. Topes medidos con el jugador simulado (`duelCaps.test.ts`): con la tercera forma, la media sigue en 4 cuentas o más por combate y por encima del 90 % de las de sin compañera; el jefe y el Guardián salen igual con ella que sin ella.
- **De 5 a 8 años sin números:** ni nivel ni daño. Se ven hojitas (4 o 5 por forma) y, al ayudar, unas estrellas en vez del número. De 8 a 12, el nivel, una barra y cuánto pega.
- **Colección:** en la ficha de cada criatura rescatada, «🌱 Cómo crece», con las tres formas (las que faltan, en silueta) y «Nunca se hace pequeña». La primera criatura que se rescata se pone de compañera sola si no había ninguna.
- **Cambia la decisión del 2026-11-27** («el compañero no da ninguna ventaja»), que tomó Claude en modo autónomo. La regla 1 pide que las ventajas se ganen aprendiendo, y esta se gana con cuentas resueltas. **Pendiente de Luis** en una tarjeta: ayuda pequeña con topes (lo hecho, recomendado) o solo de adorno (bastaría con dejar `GROWTH.strikesIn` vacío).

## Golpes que se notan (#178, 2026-12-11)

Mucho ya estaba desde #213 (número que vuela, destello y parón a la primera, reacción por familia, remate a cámara lenta). Se añade, sin tocar daño ni puntos (los tests del duelo no cambian):

- **Golpe a su debilidad:** además del número, sale el dibujo de la operación con «×1,5» en azul a la izquierda de la criatura (donde no pisa el número ni lo que anuncia), un corro de estrellas y un sonido propio que sube.
- **Tres seguidas (y seis, nueve…):** ataque especial de verse y oírse: el personaje da una vuelta en el aire, le sale un corro de estrellas, «⭐⭐⭐» encima y un arpegio. También de 5 a 8 años (no hay que leer nada). Sin reloj: cuentan aciertos seguidos, no rapidez.
- **Última fase del jefe y del Guardián:** la música del jefe sube un tono y va más deprisa, con un aviso que sube al empezar. En el juego en pareja, igual en la tercera parte.
- **Con «menos movimiento»:** sin vueltas, sacudidas, destellos ni estrellas; el «×1,5» y las «⭐⭐⭐» se quedan quietos y se oye lo mismo.
- No hizo falta debate: la issue ya decía qué hacer y no quedaban dudas de diseño.

## Transiciones entre pantallas (2026-12-11)

Luis: «que la transición de pantalla y pantalla sea fluida, agradable, que se cierre el menú y veo cómo se me desplaza a la derecha, que no me desaparezca y me haga un movimiento raro». Antes de decidir, debate de tres profesionales simulados (Álex, videojuegos; Elena, psicóloga infantil; Lucía, diseño de movimiento): `/mnt/project-files/debate-transiciones/`. Código en `apps/game/src/ui/transitions.ts` y reglas en `transitionPlan.ts` (con test).

- **Cortina entre escenas:** todo `this.scene.start(…)` pasa por una cortina HTML verde oscuro (el color del fondo, nunca negro) que tapa a la vez el canvas y el panel. Se cierra en 140 ms, la escena cambia detrás y **no se abre hasta que la nueva ha terminado su `create`** (200 ms), así no se ve el tirón de montar el mapa ni el panel colocándose. Si tarda más de 0,4 s, salen tres puntos que botan: el juego no se ha colgado. La primera carga no se anima.
- **Combate:** al entrar andando (mapa o castillo) un círculo se cierra sobre el personaje en 280 ms; al volver se abre desde él. **Se quita el destello blanco** del principio del combate (sobresalta y no conviene por fotosensibilidad).
- **Los toques no atraviesan la cortina:** la escena vieja se pausa y la cortina se traga los toques mientras se cierra y se abre; un doble toque en «Seguir» ya no pulsa nada de la pantalla nueva. Si dos cosas piden cambiar de escena a la vez, gana la primera; si la escena nueva salta enseguida a otra (redirecciones en `create`), la cortina la espera.
- **Ventanas de pantalla entera** (Misiones, Mapa, Armario, Mochila, Poderes, Ajustes, adultos…): entran desde la derecha (48 px y fundido, 180 ms) y **al cerrar se van hacia la derecha** (160 ms). Dejan de recibir toques al momento: lo de debajo responde ya. El panel del lado que aparece a mitad de escena entra deslizándose (220 ms).
- **El juego no hace zoom:** cuando el hueco del juego cambia (sale o se va el panel), el canvas se recoloca en el mismo fotograma. Phaser solo lo miraba cada medio segundo y por eso el juego se quedaba con el tamaño viejo y luego saltaba.
- **Nada pasa de 0,3 s en un sentido** y nunca hay cortina entre un ejercicio y su corrección. Solo se animan `transform` y `opacity` (y el radio del círculo), por los Chromebooks.
- **Reducir movimiento:** con `prefers-reduced-motion` **o el nuevo ajuste «Menos movimiento»** (en los Chromebooks de clase casi nunca se puede cambiar el del sistema), todo es un fundido de opacidad de 110 ms: sin círculo ni deslizamientos. El ajuste también para el agua, la respiración de las criaturas y los efectos que ya miraban «reducir movimiento».
- **Descartado:** «whoosh» en cada cambio (cansa en un aula), que el juego encoja suavemente al salir el panel (es un zoom y marea), deslizar pantallas enteras.

## Cada niño con sus números (revisión con niños simulados, 2026-12-13)

La revisión con 18 niños simulados y el comité de 4 (`/mnt/project-files/revision-ninos-simulados/`) vio que el curso no cambiaba las cuentas: la prueba de nivel paraba en «Problemas hasta 10» y un niño de 5.º sumaba hasta 20 durante 15 minutos. Luis aprobó los seis cambios del comité («Sí, los seis en orden»). Este es el primero:

- **La prueba de nivel recorre todo el currículo** (antes, solo Pradera Uno) y **empieza según el curso**: dos habilidades por debajo de la de su curso, como calentamiento para entrar acertando. Habilidad de cada curso: P5 y 1.º sumas hasta 10, 2.º sumas hasta 20 llevando, 3.º sumas hasta 100, 4.º tablas del 2, 5 y 10, 5.º tablas del 8 y 9, 6.º reparto. Sin curso, el inicio de siempre (sumas hasta 20 sin llevar).
- **Baja al fallar sin decirlo** (como antes) y **dos fallos seguidos bajan dos**, para que quien empieza alto encuentre su sitio en 10 ejercicios. Sigue sin tiempo y con tope de 12.
- **El servidor repite la prueba desde el mismo inicio:** el juego manda `start` con las respuestas; un cliente antiguo sin `start` usa el de siempre y un número raro se rechaza.
- **Castillo y jefe con los números de cada niño** (`liftSkills`): misma historia y misma operación para todos, pero si el niño ya domina las habilidades de una familia (sumas, restas, problemas…) que pide la prueba, se cambian por las más altas de esa familia hasta su nivel. La Torre de las Restas sigue siendo de restas: hasta 20 para uno, hasta 100 para otro. Nunca baja ni pasa de su habilidad actual. La prueba de clase que lanza el docente no cambia (es la unidad que ha elegido) y «a mi ritmo» sigue igual.
- Las cartas, Olivia, los acertijos y las llaves ya salían del motor (`pickSkill`), así que suben solas con la prueba de nivel.
- **El Guardián en papel** (fichas imprimibles) hoy es una sola versión con las habilidades del castillo. Para que valga para toda la clase necesitaría **2 o 3 niveles** (por ejemplo, hasta 20, hasta 100 y con llevadas); queda apuntado para cuando se rehaga.
- **Pendiente:** «empezar en» elegido por el docente para su clase. Se hará con «lo de esta semana» (cambio 4), que ya toca la configuración de la clase.

## Arreglos pequeños de pantalla (revisión, 2026-12-13)

- El aviso del mapa («Hoy hay un cofre sorpresa…») sube por encima de «Correr» y «Bici».
- En el móvil en horizontal, el enunciado de un problema tiene tope de letra y los puzles compactan piezas y botones: el teclado, «¡Listo!», «Quitar» y «Empezar de nuevo» caben sin desplazar.
- «Salir de casa» se queda pegado abajo en la casa; el armario lleva sombra encima de «Volver» para que se note que hay más piezas.
- **Letra mínima de 14 px** en todo el juego (antes había textos de 12 y 13 px, como «×1,5» o los barrios del mapa).
- Mientras sale un aviso grande en el combate («¡Sumus Brote!»), el bocadillo de lo que va a hacer la criatura espera.
- Las pestañas del álbum se deslizan un poco y vuelven la primera vez si no caben (sin «Menos movimiento»).
- El modo pizarra carga arriba (el foco en «¡Empezar!» ya no baja la página).
- Los Ajustes abiertos en un combate o en la prueba de nivel no llevan el cambio de historia.
- **Un solo «Comprobar»:** se quita el botón «Comprobar» de debajo del teclado; comprueba la tecla ✓ (verde, con «Comprobar» como nombre para lectores de pantalla).

## Una cosa por pantalla (revisión, 2026-12-13)

- **Celebraciones en fila** (`ui/celebrations.ts`): avisos grandes, la gema y subir de nivel salen uno detrás de otro, nunca dos a la vez, y **nunca encima de un fallo** (mientras el panel enseña «Así se hace» o el atasco, esperan). Lo que espera más de 6 s se pierde (era del momento), salvo la gema y subir de nivel. La racha «×N» no hace cola. Al cambiar de escena solo siguen la gema y subir de nivel.
- **La gema sale sobre el juego**, no a pantalla entera: nunca tapa el teclado.
- **Uni habla sobre el juego en el combate** (el bocadillo de la escena): los consejos del primer combate ya no tapan el panel ni se tragan los toques.
- **Cartas que se distinguen sin leer:** si las dos son de lo que aprende, una lleva «= ?» (el resultado) y la otra «? +» (el número que falta); el lector de pantalla dice las palabras. **Nunca dos cartas iguales:** si no hay otro formato (los problemas), la segunda es un repaso o un reto, y si no hay ninguno, sale una sola carta.

## Menos lectura, más voz (revisión, 2026-12-13)

En 15 minutos un niño simulado leía de 800 a 1.240 palabras y la voz venía apagada.

- **«¿Te leo yo?»** justo después de elegir curso, con dos botones grandes («🔊 Sí, léemelo» y «📖 Leo yo»). La pregunta se dice en voz alta. **Hasta 2.º viene marcado el sí** (lo aprobó Luis con los seis cambios); de 3.º en adelante, «Leo yo». Se guarda en el ajuste «Voz automática» y se cambia en Ajustes.
- **Dos globos antes de jugar en el primer combate:** el consejo de 5 globos se parte. Al empezar, qué tocar y el bocadillo/Escudo; al primer fallo, que fallar no quita nada y que Uni ayuda; a la segunda casilla del ⚡, la Cadena (en la historia de 8 a 12, la debilidad sale con «Recupera color»). Cada regla, cuando aparece. Si hay otro globo en pantalla, espera a la siguiente vez.
- **Lo ya visto, en un globo:** una escena que ya se vio entera en ese aparato se enseña solo con su último globo (el que dice qué hacer). Se apunta en `kalku:escenas-vistas` (no es progreso; se borra con los datos).
- **Instrucciones de puzle de 12 palabras como mucho** (puente, zarzas, sacos, muro, cuerda, piedras, peces).
- **Un solo icono de «repetir»** (🔊) en la esquina de arriba a la derecha de cada globo, si el aparato tiene voz.
- **Queda para más adelante:** recortar a 2 globos el resto de escenas de la historia (41 de 105 tienen 3 o más). Es texto de la historia en dos idiomas y conviene hacerlo con Luis.

## Modo aula y «lo de esta semana» (revisión, 2026-12-13)

- **En clase, sin música:** al entrar con la tarjeta de clase se apaga la música (se puede encender en Ajustes). Los sonidos cortos siguen. La voz va con «¿Te leo yo?»; el juego no sabe si hay auriculares, así que no se enciende sola en clase.
- **La tienda, el armario y la casa se abren al final de la clase:** durante un rato de clase esperan a los últimos 5 minutos («se abren al final de la clase») y entonces sale un aviso. Sin rato en marcha, siempre abiertos.
- **«🧺 Recogemos»:** el botón del docente para acabar el rato en la pizarra se llama así, y el aviso del final en los aparatos dice «¡Recogemos!».
- **«Lo de esta semana»** (migración `20261213100000_lo_de_esta_semana.sql`): en «Mis clases» el docente elige una habilidad y hasta qué día (de hoy a 3 semanas; por defecto, el viernes). Mientras dura, **esa habilidad va en el sitio de «lo que aprende»** en la mezcla 60/25/15 (primera carta, Escudo, criaturas del mapa), siempre a su nivel: si aún no la tiene abierta, sigue con la suya (`classSessionSkill`). No obliga como el rato de clase, que sigue mandando cuando está en marcha. El servidor solo guarda la habilidad y la fecha de la clase.
- **Hoja «Quién necesita ayuda»:** imprime los apodos en cuatro grupos para esa habilidad: necesitan ayuda (5 intentos o más y menos de la mitad bien), aún no lo han practicado, van bien y ya lo dominan.
- **Pendiente:** «empezar en» por clase (la clase aún no guarda curso) y que el personaje se haga en un minuto al entrar con la tarjeta.

## Red de corazones (revisión, 2026-12-13)

El niño despistado de la revisión se quedaba sin corazones en dos golpes, no sabía ir a curarse y volvía a perder contra el mismo Guardián. Lo aprobó Luis con los seis cambios del comité (tarjeta «¿Empiezo a programar los seis cambios que propone el comité?», opción «Sí, los seis en orden»). **Cambia la regla del 10 dic** («el corazón solo se pierde por no parar el golpe anunciado»): esa regla sigue, pero ahora con red.

- **Un golpe nunca te deja a cero si tenías 3 o más corazones** (`HEARTS.safetyFrom`, `takeHit` en `hearts.ts`): te quedas en 1. Con 1 o 2, el golpe quita lo que quite. Así hacen falta al menos dos golpes sin parar para que la criatura se escape. Las tolerancias del simulador de castillos se ajustan un punto (Saber 0,03 → 0,04; tope del 40 % ante el Guardián 0,92 → 0,93).
- **El Escudo late en los primeros combates** cuando la criatura anuncia un golpe y no lo tienes puesto: el del prólogo y los seis primeros encuentros contados. Con «Menos movimiento», un borde blanco quieto.
- **Sin corazones, la flecha del mapa apunta a la casa del corazón** (`healTarget` en `worldStory.ts`) hasta que te curas, en vez de al siguiente objetivo.
- **Olivia pide una cuenta fácil:** la habilidad anterior a la suya (`easierSkill`), como en «una cuenta fácil» de Uni. El portero del castillo sigue pidiendo una de su nivel.
- **Castillo ya ganado:** el trono pregunta «¿Revancha o seguimos la historia?» y el botón principal es «🧭 Seguir la historia»; la revancha y repetir la prueba quedan al lado.
- **Aina sin presión:** su frase de la segunda ronda ya no dice que «la mayoría se rinde», sino «vamos a ver lo que sabes».

## Mundo de cerca y mapa limpio (revisión, 2026-12-13)

En la tableta y el Chromebook el personaje medía unos 40 px y en el iPhone 23; Ona daba vueltas sin ver adónde ir y en el castillo había bandas negras. Aprobado por Luis con los seis cambios del comité.

- **Cámara de cerca** (`worldCloseSize` en `worldViewport.ts`): en el mapa y dentro del castillo, el personaje mide al menos 56 px en pantalla en tableta y ordenador, y 48 px (×3) en el móvil. Nunca se ven menos de 8 casillas en el lado corto ni más lejos que antes. El combate, los puzles y el prólogo siguen con su tamaño (`worldGameSize`).
- **Flecha en el borde:** si el objetivo queda fuera de la pantalla, una flecha dorada en el borde, en la línea hacia él (`placeEdge` en `worldStory.ts`). La flecha pequeña junto al personaje sigue.
- **Castillo sin bandas negras:** el castillo toma la forma de la pantalla como el mapa (los castillos pequeños quedan centrados). Para verlo entero está «Plano».
- **«Ir» siempre a la vista** abajo a la derecha del castillo; si ya no queda nada que hacer dentro, lleva de vuelta al mapa (a seguir la historia).
- **Un solo botón, «🎒 Mochila»,** arriba a la derecha, en vez de cinco. Despliega Artilugios, Colección, Misiones, Armario, Mi casa y Mapa. Si algo nuevo espera (en casa o en el mapa), un punto dorado en la Mochila, sin número. La tienda, la casa del corazón y el cofre siguen en el mundo con su letrero.
- **Tarjeta de misión más corta:** objetivo y contador en la misma fila; el capítulo queda para el lector de pantalla; los corazones van al lado si caben.
- **Queda para más adelante:** acortar los textos de objetivo a una frase de 3–5 palabras («Habla con Bruno»), que es texto de la historia en dos idiomas; el barrido de cámara de 2 s hasta el objetivo nuevo; y el creador de personaje a ×6 sin bandas.
- **Arreglo tras repetir la prueba con los 18 niños:** las llaves del castillo y los acertijos seguían en sumas de repaso para 4.º–6.º. Con una sola cuenta, `keyPicks` ya no obliga a que sea de repaso (manda la mezcla 60/25/15) y los problemas de los acertijos suben con `liftSkills` a lo más alto que el niño alcanza.

## Historia más corta (revisión, 2026-12-13)

Lo que quedaba del cambio 3 del comité («menos lectura»), con el «sigamos» de Luis tras fusionar el PR #277.

- **Las 39 escenas de 3 o más globos de cada historia pasan a 2 globos** (los finales de región, a 3). Se queda lo que hace falta para jugar (el consejo del Escudo de cada portero, qué poder da cada sello, adónde ir) y el hilo de la historia (el cero que firma, Nora, «alguien muy redondo»). El prólogo no cambia: sus 4 globos van con las viñetas.
- **Ningún globo pasa de 20 palabras en Brote ni de 22 en Aventura**, en los dos idiomas (lo pide `storyMissions.test.ts`).
- **Objetivos de la tarjeta de misión de 2 a 6 palabras** («Arregla el puente de Bruno», «Calma al Gran Alud»). El detalle lo cuentan la escena y la pista.

## Crea tu personaje para todo el mundo (2026-12-14)

Luis vio el creador de personaje «muy dirigido hacia los chicos»: 4 filas de flechas, 3 peinados que eran el mismo casquete y 2 ropas. Debate de 4 a dos vueltas (educadora, videojuegos, creativa visual, psicóloga infantil); acta en la carpeta del proyecto `debate-atuendos/debate.md`.

- **No se pregunta chico o chica.** Un solo catálogo para todos, sin etiquetas. El fallo era la silueta, no la falta de rosa.
- **Desde el principio y gratis, todo lo que sirve para ser uno mismo:** 6 tonos de piel, 8 peinados (corto, melena que cae por detrás, coleta, dos coletas, trenzas, moño, rizos, de punta) más el pañuelo, 6 colores de pelo naturales (con plateado), 6 prendas (camiseta y pantalón, vestido, falda y leotardos, peto, sudadera, túnica) con un **color favorito** de 8 (rosa y morado para todos) y 6 detalles (nada, gafas, pecas, diadema, pinza de flor, audífono). **Lo de fantasía se sigue ganando** (capas, sombreros, coronas, lazo).
- El color se guarda en el atuendo (`hairColor`, `favColor`); sin color, cada pieza conserva el suyo, así que los guardados de antes se ven igual. Las piezas con `paint` usan `r`/`R` para el color favorito; el pelo, `h`/`H`; `behind` es la parte que va detrás del cuerpo.
- **Pañuelo / Mocador** como peinado, liso, del color favorito; no sale en los modelos ni en «¡Sorpréndeme!», y con él no se ponen diadema ni pinza.
- **Pantalla:** pestañas con miniaturas (Modelos · Piel · Pelo · Ropa · Detalle), 6 modelos ya hechos mezclados sin parejas fijas y «¡Sorpréndeme!» (solo piezas del principio). El personaje de partida es un modelo al azar, no siempre «el chico».
- **La primera vez el personaje sale «borrado»** (Uni: «con tanto gris casi no te veo») y cada pestaña que se elige le devuelve el color con chispitas. Nada es obligatorio: «¡Así soy yo!» pinta lo que falte y nunca se guarda gris. Al terminar, brazos arriba y Uni celebra la elección, no el aspecto. Textos sin género.
- Para más adelante: apodo de aventura, Tecla con gafas, pelos de colores de cuento que se ganan. Que vean el pañuelo familias que lo llevan.

## Postal de mi casa (#183, 2026-12-14)

Debate de tres (juegos, educación, privacidad): `/mnt/project-files/debate-postal/debate.md`. El apodo lo eligió Luis en una tarjeta («según de dónde sale»).

- **Qué sale:** la habitación tal como está, el personaje con su ropa y el compañero en su forma de crecimiento (brillante si lo es). Arriba «Mi casa»; abajo «{apodo} y {compañero}» o «Con {compañero}», y el mes y el año con letras. **Nada más:** ni sellos, cumbres, castillos, nivel, Cifras, gemas, corazones, región ni el nombre de la forma («Gigante» compite con «Cría»). Lo prueba `postcard.test.ts`.
- **El apodo, según de dónde sale** (`postcardNickname`): uno de la lista de apodos propuestos sale encendido y se puede quitar; uno escrito a mano de una palabra sale apagado y se puede poner; con dos palabras o más (puede ser un nombre real) no se ofrece; en un aparato de clase, nunca. La elección no se guarda.
- **Formato:** PNG de 1480 × 1050 (A6 apaisado a unos 254 ppp), dibujado en un lienzo aparte a escala entera ×7 sin suavizar, nunca una captura del juego. El archivo se llama `kalku-postal-AAAA-MM.png`, nunca con el apodo. «Imprimir» saca solo la postal a 148 × 105 mm (`@page postal`). **Sin menú de compartir del sistema** (`navigator.share`): «no se envía a ningún sitio» y, con él, la imagen llegaría a un grupo en dos toques sin que la vea un adulto. Si las familias con iPhone se quejan, se puede añadir detrás de la cuenta de adultos.
- **Brote (5–8):** el niño hace y mira la postal solo; «Descargar» e «Imprimir» van detrás de la cuenta de adultos con el texto «Llama a un adulto para guardarla» (una invitación a enseñarla, no un candado). En Aventura van directos. En las dos, una línea para la familia: «La postal no se envía a ningún sitio. Si la subís a redes, mejor sin apodo.»
- **Marcos:** cuatro, todos libres desde el principio (Madera, Flores, Estrellas, Olas), sin región ni premio: un marco ganado sería otra colección con huecos y enseñaría por dónde va el niño. No se guarda cuál se eligió.
- **De paso:** la casa dibuja al compañero en su forma (antes salía siempre como cría), igual que el mapa y la postal.

## Pareja de clase con dos tarjetas (#274, 2026-12-15)

Debate de tres (maestra, juegos, protección de datos): `/mnt/project-files/debate-pareja-clase/debate.md`.

- **Solo en un aparato de clase con un alumno dentro.** En «¿Quién juega contigo?» salen «🎫 Entra con tu tarjeta» e «Invitado (no se guarda)». En casa no cambia nada.
- **El segundo, con su sesión y solo en memoria.** Se usa un cliente de Supabase propio (`createSupabaseClient(…, 'pair')`, sin `localStorage`, `sessionStorage` ni IndexedDB). La Edge Function `class-session` con `pair: true` firma su sesión a **3 horas** (la normal dura un día) y devuelve también `student_id`. El primero guarda el suyo en `sessionStorage` (`kalku:class-student`), para no salir en la lista del segundo; al «Salir» se borra.
- **El mismo niño no puede ser los dos** (por `child_id` o por alumno de la lista). Una tarjeta de otra clase da el «Ese no es» de siempre.
- **Nivel:** su curso y su dominio se bajan a memoria. Si nunca ha jugado o no se pueden leer, elige curso.
- **Sus respuestas van siempre por su cliente** (`pairClass.ts`), nunca por la cola de la app. El envío no crea cuentas ni sube el progreso del aparato. Su cola vive en memoria (200 como mucho) y se reintenta con cada respuesta, al cambiar de turno y al volver la red. La XP se suma a la suya en el servidor al cerrar. No gana Cifras ni historia, igual que en #182.
- **Al acabar, en «Parar», al salir de la escena, tras 15 minutos sin tocar nada y antes del «Salir» del aparato,** se envía lo pendiente (3 s como mucho), se borra lo que no llegó y se cierra su sesión. Si algo no llegó, solo se dice «No había conexión y una parte no se ha guardado.», como ya pasa al «Salir» de #53. Mientras hay algo pendiente sale una nubecita ☁️.
- **El docente no ve nada nuevo:** ni «en pareja» ni con quién se jugó, porque sería un dato nuevo y una relación entre menores. La pista del compañero ya cuenta como pista.
## Sin emojis: iconos en pixel art (2026-12-15)

- **Regla de Luis (14 dic):** nada de emojis ni emoticonos en el juego; todo icono es pixel art dibujado por código. Estilo de los 39 iconos aprobado por Luis el 15 dic (`docs/maquetas/iconos.html`).
- **Qué cuenta como emoji:** todo carácter `\p{So}` o `\p{Extended_Pictographic}` (más U+FE0F y U+20E3), salvo ▢ y las líneas de caja U+2500–257F. Los signos de las cuentas (+ − × ÷ → ←) se quedan: son matemáticas, no adornos.
- **Dónde va cada cosa:** pantallas del niño, icono + texto (`withIcon`, `iconButton`, `{icon:x}` dentro de las frases de `i18n.ts`, que la voz lee como palabra con `plainText`); pantallas de adultos, solo texto o CSS; impresos del niño, `<img>` del icono.
- **Test:** `apps/game/test/noEmoji.test.ts`. Durante las entregas llevó la cuenta de lo que quedaba por fichero (solo podía bajar); desde la tercera es estricto.
- **Entrega 1 (combate y teclado):** botones Escudo/cartas/Cadena, corazones, Chispómetro, anuncios de la criatura, manías, Guardián, «Mis poderes», teclado numérico y altavoces. La tapa del Escudo de la entrada 17 ya está dibujada.
- **Entrega 2 (mundo, Colección, mochila, castillos, torre, Uni te cuida, login de clase):** los animales secretos se dibujan (`drawSecretAnimal`, `packages/art/src/animals.ts`; `SECRET_ANIMALS` ya no lleva emoji y el id `whale` sigue siendo el delfín), Uni tiene tres caras (`drawUniMood`: sonrisa, boca recta y boca hacia abajo, nunca llorando), el catalejo tiene dibujo, la casilla sin hacer es una casilla vacía (`check` con `off`), y las bambas, la bici y el carro de Bartola salen de sus propios dibujos. En los diálogos de la historia, que se escriben letra a letra, el símbolo se cambia por la palabra («el Chispómetro», «corazón»).
- **Entrega 3 (pizarra, docentes, familias, impresos, herramientas de desarrollo):** las estrellas de la pizarra y del diploma son iconos (`<img>`, salen al imprimir); la tarjeta de clase impresa lleva el dibujo del animal; en las pantallas de adultos el símbolo se quita y queda el texto (el tramo de dominio del panel docente es un círculo en CSS que se llena un cuarto, medio, tres cuartos o entero). `PENDING` desaparece: el test es estricto desde ahora, también en comentarios.

## Molino de los Trozos: fracciones con dibujo (2026-12-15)

Debate de tres (maestra, videojuegos, diseño visual): `/mnt/project-files/molino-trozos/debate/`. Sexto castillo del guion de 3.º (`docs/GUION-3.md`, castillo 6), en el Lago del Reparto, después del Palacio.

- **Tres habilidades nuevas** (`packages/exercises/src/fractions.ts`): `frac-read` (¿qué parte está pintada? barra de 2, 3, 4, 5, 6, 8 o 10 trozos iguales, sin 7 ni 9), `frac-of` (la mitad, un tercio, un cuarto… de una cantidad, con panecillos en grupos; dos tercios y tres cuartos solo a veces) y `frac-compare` (¿entre cuántos toca el trozo más grande?, equivalencias que se ven: 2→4, 3→6, 4→8, 5→10, y cuántos trozos hacen el entero). Siguen siendo cuentas de un número: el dibujo va en `exercise.figure` y la pregunta corta en `exercise.ask`. Barra y no tarta: se cuenta mejor y se imprime bien. El formato «toca uno de dos dibujos» se aplaza a Medida y Geometría.
- **El castillo:** portera Nácar, Guardián **Molán** (panadero que cree que «un octavo es más que un cuarto porque 8 es más que 4»), truco de Ahmes «Cuanta más gente se reparte el pan, más pequeño es cada trozo». Por dentro se sube piso a piso por **trampillas** (`opener: 'hatch'`), como una torre, y la cosa contable son **panes partidos en trozos iguales** (`motif: 'loaves'`). La pista dibujada del castillo no se añade: las fracciones ya llevan su dibujo.
- **Lo que da:** el Sello de los Trozos (muela partidora: parte las rocas grandes; secreto «Roca del camino viejo» en los Montes, con el Gorro de molinero), la sexta campana (la torre del reloj tiene un arco por castillo, `BELL_SLOTS` = `BELLS_TOTAL`) y la mejora **Medias casillas** en la Cadena: con ella, una carta acertada con pista llena media casilla del Chispómetro (el Escudo con pista sigue sin llenar). El Anillo de la Mitad sigue sin ganarse hasta que exista la Media Cadena.
- **Historia:** antes del castillo, una misión de Nácar (recuperar tres sacos de trigo que llevan las criaturas de la hierba). Capítulos del Lago: Palacio, la cala, el Molino, la gruta de Nácar y el Gran Remolino.
- **Camino de clase:** con dos castillos en una región, lo que queda entre ellos va con el de antes hasta llenar su hora (`ROUTE_LIMITS.min`); si no, el Palacio se quedaba en 47 minutos. Ahora Palacio 65 y Molino 63.
- **Pendiente:** que una maestra de 3.º real (Paula) vea el Molino; el catalán de las frases nuevas.

## Valle del Mercado y Castillo del Mercado: medida y cambio (2026-12-15)

Debate de cuatro (Carme, maestra; Álex, videojuegos; Lucía, diseño visual; Elena, psicóloga infantil): `/mnt/project-files/castillo-mercado/debate/conclusiones.md`. Séptimo castillo del guion de 3.º, en una región nueva, la quinta: el **Valle del Mercado**, al este del Lago.

- **Cuatro habilidades numéricas** (`packages/exercises/src/measures.ts`): `money-change-100` (el cambio de 10, 20, 50 o 100 €, sin céntimos), `measure-length` (regla desde el 0, metros a centímetros), `measure-mass` (kilos y gramos con balanza de pesas etiquetadas, sin aguja) y `measure-capacity` (jarra con raya cada 100 ml). Medios en el nivel alto; cuarto, solo de kilo. La unidad va escrita junto a la casilla («▢ g») en `exercise.unit` y el teclado deja 4 cifras. Sin formato de tocar opciones: los referentes («un paquete de arroz pesa 1 kg») van en numérico y en los diálogos, nunca en la prueba con nota.
- **La región:** Plaza de los Toldos (Mercè, la tendera), los Bancales, la Calle de los Telares (Teo, el tejedor) y la Fuente de los Cántaros (Ona, la aguadora). Gran hito: la balanza de la plaza. Historia: recuperar las etiquetas de Mercè, el castillo, pesar las cajas de tela de Teo con la balanza de bolsillo (abre la fuente), encender los farolillos de la fuente (los gigantes de la fiesta recuperan su altura) y la **Tortuga Báscula**, que se lo queda todo en el caparazón y lleva un escudo de pesas apiladas (dos balanzas para tirarlo). Después, Platillo, una tortuguita, se queda en la plaza. El niño AYUDA a la tendera: nunca compra, y los euros del ejercicio no son las Cifras.
- **El castillo:** portera Mercè, Guardiana **la Romana** («medio kilo pesa más que un kilo, porque 500 es más que 1»; agradece la corrección: «Medida justa, trato justo»). Forma de balanza: dos torres que suben del vestíbulo con **montacargas de contrapeso** (`opener: 'lift'`), unidas arriba por el brazo, y el trono en el fiel. La cosa contable son **pesas de latón** (`motif: 'weights'`). Sabia: Hipatia.
- **Lo que da:** el Sello de la Medida (la balanza de bolsillo, herramienta `scale` con el puzle de la balanza: las cajas, el escudo de la tortuga, el secreto «Puesto de las pesas» con el Pañuelo de tendera y el puente de contrapeso del Lago, que antes era de tablones porque el Lago era la última región), la séptima campana (`BELL_SLOTS` = 7) y la mejora **Carta de peso**: la carta de reto pega 4 más. Con todas las mejoras, la prueba del Guardián al 40 % sigue por debajo del 93 %.
- **Final de temporada:** ahora habla de «las cinco tierras» y de medir.
- **Pendiente:** que Paula vea las cuentas de medida; el catalán de las frases nuevas; el Brazalete del guion (artilugio pequeño) aún no se gana.

## Costa de los Espejos y Castillo de los Espejos: geometría (2026-12-15)

Debate de cuatro (Carme, maestra; Álex, videojuegos; Lucía, diseño visual; Elena, psicóloga infantil): `/mnt/project-files/castillo-espejos/debate/conclusiones.md`. Octavo castillo del guion de 3.º, en una región nueva y pequeña, la sexta: la **Costa de los Espejos**, al este del Valle del Mercado.

- **Cuatro habilidades numéricas con dibujo** (`packages/exercises/src/geometry.ts`): `geo-sides` (lados o vértices de figuras de 3 a 6 lados; giradas e irregulares solo con dominio, contra el efecto prototipo), `geo-perimeter` (palitos del borde en cuadrícula, rectángulos y, con dominio, formas en L), `geo-symmetry` (cuadritos que faltan para que sea simétrica, eje siempre vertical) y `geo-path` (casillas del faro a la barca, tramos de 1 a 5 con flechas dibujadas). Nunca «derecha» ni «izquierda» en el enunciado. Sin números en los lados ni puntos en los vértices; la mitad que falta, vacía. Caras de los cuerpos y ángulos rectos se dejan para 4.º. El formato «toca uno de tres» se aplaza a un PR propio, solo para la sombra de un cuerpo.
- **La región:** Puerto del Faro (Albert, el farero), Dunas de Baldosas, Las Charcas (Lía) y el Acantilado de los Prismas; Nerea, la pescadora, espera junto al castillo. Historia: los tres trozos del mapa del farero, el castillo, las dos losas rotas del camino a las charcas (abren la zona), las caracolas de las charcas y el **Cangrejo Ermitaño** con medio escudo de espejo. Después, Pinza, un cangrejito, se queda en el puerto.
- **El castillo:** portero Albert, Guardián **Prisma**, caballero de cristal que cuenta las baldosas de dentro como si fueran el borde (la confusión perímetro/área); el niño lo desmonta recorriendo el borde. Planta simétrica con la alfombra como eje, **espejos giratorios** que se ponen de canto (`opener: 'mirror'`) y **baldosas de mosaico** como cosa contable (`motif: 'mosaic'`). Sabia: Sophie Germain.
- **Lo que da:** el Sello de las Formas (las baldosas del espejo, herramienta `shapes` con el puzle de elegir piezas, `look: 'tiles'`: las losas rotas, el escudo del cangrejo, el secreto del espejo con la Gorra de los espejos y el puente de baldosas del Valle, que pasa a pedir esta herramienta), la octava campana (`BELL_SLOTS` = 8) y la mejora **Luz de faro**: parar un golpe fuerte deslumbra a la criatura y le devuelve 6. Es una decisión del turno, sin ventana de tiempo.
- **Final de temporada:** ahora habla de «las seis tierras» y de dibujar formas.
- **Pendiente:** que Paula vea las cuentas y el vocabulario catalán (costat, vèrtex, perímetre, eix de simetria); el artilugio Capa de los Espejos aún no se gana.

## Cumbres del Viento y Observatorio de las Nubes: datos (2026-12-15)

Debate de cuatro (Carme, maestra; Álex, videojuegos; Lucía, diseño visual; Elena, psicóloga infantil): `/mnt/project-files/observatorio-nubes/debate/conclusiones.md`. Noveno castillo del guion de 3.º, en una región nueva, la séptima: las **Cumbres del Viento**, al norte de la Costa de los Espejos (se sube por el acantilado).

- **Cuatro habilidades numéricas con dibujo** (`packages/exercises/src/data.ts`): `data-tally` (las ovejas de Bernat en palitos, grupos de cinco cruzados), `data-read` (leer una tabla, un pictograma con leyenda «= 1» o un gráfico de barras con cuadrícula numerada), `data-compare` (cuántos más, o el total, hasta 20) y `data-mode` (la cara del dado que más sale, o la noche en que más se contó; siempre una moda única). Las cosas que se cuentan son del cielo: nubecillas, estrellitas, cometas y lunitas. El gráfico se llama `chart` porque `bars` ya era de las fracciones.
- **El azar** (`data-chance`, «seguro · puede salir · imposible»): un formato nuevo de «una de tres» que se contesta tocando, sin teclado. Tres botones grandes con icono y palabra, siempre en el mismo orden; la respuesta guardada es la posición de la palabra (1, 2 o 3) y se enseña como palabra en el duelo, la pizarra y el papel (`answerText`). El tarro de Estela se ve abierto y entero, nunca se saca nada después de contestar, solo casos claros (todas, algunas o ninguna, igual de a menudo) y nunca negación ni «suerte». En papel: «Rodea: seguro · puede salir · imposible». No entra en la prueba del Guardián, así que no puede pesar más de 2 de 12. Criatura: Problemus Tarro. Icono nuevo «maybe» (media bola llena) para «puede salir».
- **La región:** Pastos Altos, el Refugio de Bolita, el Collado de las Cometas y la Cima del Observatorio. Estela, la astrónoma, espera en el refugio; Bernat, el pastor, junto al observatorio; Bolita, la de los Montes, en el collado. Historia: las tres nubes donde se posan las criaturas del cielo (la tabla de ceros se rellena), el observatorio, los dos bancos de niebla del collado (abren la zona), las tres cometas de Bolita y el **Nubarrón**, con escudo de niebla. Después, Nubecilla se queda en el refugio. Las tres nubes están juntas en el prado bajo el refugio: repartidas por el mapa, el primer tramo de Brote pasaba de 15 s.
- **El castillo:** portero Estela, Guardiana **Moda**, que confunde el dato con las veces («el 3 ha salido 5 veces, así que la moda es 5»). Planta de **gráfico de barras** visto de frente: tres torres de alturas distintas, la del trono en medio y la más alta. Telones de nube (`opener: 'cloud'`) y **banderines** como cosa contable (`motif: 'pennants'`). Sabia: Florence Nightingale.
- **Lo que da:** el Sello de los Datos (las ráfagas de viento, herramienta `wind`, puzle de elegir piezas con `look: 'gusts'`: los bancos de niebla, el escudo del Nubarrón, la veleta atascada con el Gorro de las nubes y el puente colgante de la Costa, que pasa a pedir esta herramienta), la novena campana (`BELL_SLOTS` = 9) y la mejora **Previsión de las cartas**: en el bocadillo de la criatura sale también lo que hará en el turno siguiente, solo cuando se sabe seguro (tras cargar, el golpe fuerte; el jefe y el Guardián, su patrón). Como el parte del tiempo, no se inventa nada; si la Cadena corta la carga, la previsión cambia porque lo ha hecho el niño (`forecastIntent`).
- **Final de temporada:** ahora habla de «las siete tierras» y de contar datos.
- **Pendiente:** que Paula vea las cuentas y el vocabulario catalán (recompte, pictograma, gràfic de barres, moda); el artilugio Catalejo de las Nubes aún no se gana; la sombra de un cuerpo (Geometría) puede usar el mismo formato de «una de tres».

## La hora y la Torre del Reloj: el final de 3.º (2026-12-16)

Debate de cuatro (Carme, maestra; Álex, videojuegos; Lucía, diseño visual; Elena, psicóloga infantil): `/mnt/project-files/torre-reloj/debate/conclusiones.md`. Décimo y último castillo del guion de 3.º.

- **Cinco habilidades de la hora** (`packages/exercises/src/time.ts`): `time-hour` (en punto y y media en reloj de agujas), `time-quarter` (y cuarto, menos cuarto: se toca la frase, como el azar), `time-minutes` (minutos de 5 en 5, con lo de delante escrito, «8:▢»), `time-duration` (cuántos minutos faltan, dos relojes con flecha) y `time-calendar` (días de la semana y meses en una tira). Reloj de 12 horas, sin arrastrar agujas y sin 24 h. Los números se dibujan encima de las agujas con un halo, para que nunca queden tapados. El formato de tocar una de tres (`packages/exercises/src/choice.ts`) sirve ya para el azar y para los cuartos: la respuesta es la posición de la frase.
- **Dónde está la Torre:** es el capítulo 5 de las Cumbres (`torre-reloj`), pero su puerta está en la torre del reloj de la Pradera (`CastleDefinition.site`): la flecha lleva por los caminos hasta allí y la tarjeta dice el objetivo en todas las regiones de por medio. No hay región nueva: el final vuelve a casa.
- **Por dentro:** tres pisos y un rellano del péndulo, ruedas dentadas que giran para abrir (`opener: 'gears'`) y campanitas como cosa contable (`motif: 'bells'`). Portera Tecla. Sabio: Huygens.
- **La revancha:** en el trono vuelve el Gran Borrón. Son **15 preguntas** (lo último de cada uno de los nueve castillos y seis de la hora, los cuartos dos veces), fijas y mezcladas, con el motor de prueba de siempre. En la pantalla del niño nunca se dice «prueba», «examen» ni «nota». El final no depende de la nota: el Borrón se encoge pase lo que pase.
- **El sello del Tiempo no da poder** (`CastleSeal.power` pasa a ser opcional) ni mejora del duelo: es el último. El Reloj de Bolsillo y la Campanada de la Cadena se aplazan (3 de 4).
- **El final** (`FinaleScene`): el Cero se presenta («del 1 al 12, y yo no estoy»), el niño teclea él mismo tres ceros (1▢25, 3:▢0, 12:0▢), sin nota y sin contar para el dominio; si no sale, «Enséñamelo tú, Uni» lo pone. El Cero pide perdón por parar el reloj, toca la décima campana y Tecla nombra al niño **Trotamundos de Kalku** (en catalán, **Rodamón**). Desde la torre se ve una tierra en blanco y se oye una campana lejana. Sustituye al cierre de temporada en esta última historia. Si se cierra el juego a medias, el final vuelve a salir (`trotamundos` en el progreso).
- **Aplazado:** la plaza con encargos de vecinos propia del final, el Cero asomando a las horas en punto, la hora real en la torre y renombrar la «Torre del día» (el debate lo pidió, 3 de 4, pero cambia el nombre de algo que Luis ya conoce: queda para él).

## Los 3 primeros minutos, revisados casi fotograma a fotograma (2026-12-17)

Luis pidió revisar la entrada entera (portada, curso, «¿Te leo yo?», viñetas, duelo del primer minuto o contar estrellas, Crea tu personaje, entrenamiento, mapa y primer combate) y dejarla perfecta. Se grabó en vídeo en móvil vertical, móvil girado y ordenador (1.º, 3.º y 5.º) con `npm run entrada -w @kalku/game -- --video 1`. Debate de cuatro (Carme, Álex, Lucía, Elena) a dos rondas: `/mnt/project-files/tres-minutos/debate/acta.md`.

- **Fallos arreglados sin debate:** los textos que saltan ya no se salen por el borde (`keepInside` en `ui/fx.ts`) y las frases duran algo más (1,2 s + 0,35 s por palabra, máx. 2,6 s); en Brote todas las estrellas para contar caben en pantalla y van por encima del Borrón; en la torre la cámara del móvil vertical se aleja lo justo para que se vean el niño y los vecinos (`focusSpan`); en el móvil girado, un acercamiento a medias dejaba el escenario pequeño con bandas oscuras tras el gran borrado (se reinician `panEffect` y `zoomEffect`); el globo del diálogo es más bajito en el móvil girado y el prólogo y el entrenamiento le dejan su hueco (`dialogReserve`, `DIALOG_RESERVE_PX`); la primera vez en el mapa solo sale el objetivo (la fiesta del mes y el cofre sorpresa, tras el primer rescate); se quita «Paso n de 3» del primer arranque.
- **Fallar no es rojo, en todo el juego:** «Todavía no.» en negrita y la pista debajo, en tinta, en una caja ámbar. «Prueba otra vez» solo donde no hay pista (`wrongRetry`). El rojo queda para el Borrón y los corazones.
- **Cada acierto del duelo acaba en lo salvado:** la cuenta resuelta se queda en el panel y, tras «¡Le has dado!», sale «¡Mía está a salvo!», «¡Bruno está a salvo!» o «¡El campanero se ha despertado!». El hueco muerto tras cada acierto baja a ~0,5 s.
- **En el duelo, solo cuentas con el resultado por averiguar** (`format: 'result'`): el hueco en medio es donde más se falla.
- **Menos globos en Aventura (de 22 a 19):** fuera «Mía ha salvado su naranja», la luciérnaga y la doble presentación de Tecla (se presenta en el elogio, que dice «gracias a ti»); «sigue dormido» en vez de «sordo»; «el temps tornarà a córrer». Textos del primer combate, una idea por globo. El narrador se queda en tres viñetas (cada línea es un dibujo).
- **La ola del gran borrado** es gris del Borrón con tramado y borde en zigzag, no un rectángulo beige.
- **Frases de personajes en píldora** (`say`, `say-borron`); las onomatopeyas, como antes.
- **«Leo yo» pasa a «Ya sé leer».**
- **Para más adelante:** un toque del niño durante la ola, el pijama en la ropa, quitar «×1,5» de las cartas, «Seguir» siempre en vez de «¡Vale!».

## Moverse con el dedo: tocar para ir y joystick que aparece donde se apoya (2026-12-20)

Luis: «yo pondría el típico joystick que aparece donde tú toques; lo de ir tocando no sé si es la mejor manera». Investigación (Prodigy hoy, controles táctiles para niños), auditoría jugando como niños de 6 y 9 años en móvil (47 hallazgos) y debate de cuatro (Carme, maestra; Álex, videojuegos; Lucía, diseño visual; Elena, psicóloga infantil), dos rondas, las nueve votaciones 4 a 0: `/mnt/project-files/pulir-prodigy/debate/acta.md`.

- **Un solo control, sin menú.** Tocar y soltar va a esa casilla o habla con quien se toca, como siempre; arrastrar saca un joystick donde se apoyó el dedo (`apps/game/src/input/`). No se quita «tocar para ir»: es lo que mejor entiende un niño de 5–6 años (control directo) y la alternativa sin arrastrar que pide la accesibilidad. Con ratón, el clic va al momento, como antes; con teclado, nada cambia. Mapa y castillos por dentro.
- **Números** (todos px CSS): pasa a joystick al arrastrar más de 24 px en Brote, 20 en Aventura y 32 si el dedo empieza encima de alguien con quien se habla (tomar un toque por un arrastre cuesta más que al revés). Anillo de 120 px, pomo de 54, recorrido de 48, zona muerta de 12; la base sigue al dedo más allá de 72 px y su centro queda a 64 px del borde. Cuatro direcciones con histéresis de 15 grados (no tiembla en la diagonal) y ayuda en las esquinas (si por delante hay pared y el dedo empuja también hacia un lado al menos un 30 %, va por ese lado). Al soltar, acaba la casilla y se para.
- **Solo manda el primer dedo** (en clase, dos niños por tableta). Un dedo quieto 2 s sin joystick deja de mandar y los toques pegados al borde (8 px) no cuentan: es el pulgar que sujeta el aparato.
- **Aspecto:** corro de tiza en pixel art (`packages/art/src/stick.ts`), anillo hueco con doble contorno oscuro para que se vea sobre el gris y la nieve, cuatro muescas y la de la dirección en dorado. Invisible en reposo, sale sin fundido y se va en 150 ms.
- **Marca de destino** al tocar (H14): cuatro esquinas en L doradas en la casilla; si allí no se puede ir, naranjas, tiemblan y se ponen donde parará. Con el joystick, solo al empujar contra algo que no se pisa. Nunca rojo.
- **Correr sin botón con el dedo:** el héroe corre solo cuando el joystick lleva 1 s hacia el mismo lado o el camino tocado pasa de 6 casillas; se ve en el polvo de los pies y en el anillo. En Brote la carrera entra en tres pasos. Corriendo nunca se pasa de `RUN_MAX` = 1,6 (`RUN_BOOST` pasa de 1,35 a 1,4): la bici más lenta (1,7) sigue siendo lo más rápido. Con teclado sigue Mayúsculas, y el aviso de Mayúsculas ya no sale en aparatos de dedo.
- **La mano que enseña** (sin palabras, solo en aparatos de dedo): al llegar al mapa toca el suelo camino del objetivo hasta que el niño se mueve; en las 3 primeras llegadas vuelve si pasa 8 s quieto; nunca con un globo, una historia o un combate. La que arrastra sale una sola vez, cuando el niño da 3 toques hacia el mismo lado en menos de 5 s. Lo que ya ha visto se guarda en `kalku:mano`, que se borra con la cuenta (`LOCAL_KEYS`).
- **La chispita se abre al ir a ella** (tocándola o con el teclado), no al pisarla de paso (H20). Un toque a menos de 12 px de un botón no mueve al héroe (H16). La Bici ya no sale si no se tiene (H17: `.has-icon` pisaba el atributo `hidden`).
- **Aplazado:** que en Brote se ande algo más rápido sin correr (cambia lo que valen las bambas), el ajuste de adulto «Solo tocar» y el tamaño grande del joystick (irán con los Ajustes de adulto).

## Combate, mapa y rescate más claros para un niño de 6 (2026-12-20)

Paquete 3 del mismo debate de 4 (Carme, Álex, Lucía, Elena; acta en `pulir-prodigy/debate/acta.md`, hallazgos H07–H40).

- **Cartas:** fuera «= ?», «? +» y «×1,5». En Brote las cartas no llevan números, solo de 1 a 3 marcas de golpe; la fuerte contra la criatura lleva «Fuerte» con borde dorado y un brillo que la recorre una vez, y al golpear sale «¡Fuerte!». La carta de la cuenta con hueco dice «resultado» o «falta un número».
- **Primer turno de los primeros combates:** las cartas piden siempre el resultado (H25), nunca el número que falta (`resultCards` en `@kalku/content`).
- **«Va a atacar»** se encoge a un estallido naranja quieto junto a la criatura mientras el niño resuelve: sin número ni rojo encima mientras piensa (H30).
- **Barra de arriba:** solo Cifras y gemas; el nivel, la XP y el dominio no los ve el niño (H24).
- **Ajustes** pasa a un engranaje de 48 px arriba a la derecha del combate, solo mientras se elige carta (H12); en la entrada se quita el botón, que no hacía nada. El candado de adulto (mantener 2 s) queda para Luis.
- **El Escudo** se dibuja de frente: una tapa redonda con su pomo (de lado parecía una campana). En el móvil girado la tapa va encima de la palabra, que ya no se sale de la carta (H40).
- **Mapa:** una sola flecha dorada, junto al personaje (fuera la del borde de la pantalla, H18). La flecha, la marca «!», la criatura del objetivo y la marca del dedo se pintan a todo color encima del gris y de la noche (`vividLayer.ts`). El gris nunca pasa del 40 % (35 % en Brote) y el velo de la noche baja de 0,4 a 0,28 (H19). La tarjeta del primer rescate lleva el dibujo del Sumus Brote (H07).
- **Rescate:** el título es la instrucción, «Junta 8: toca 2 piedras» (H27); la frase larga solo se oye.

## Menos texto y más claro, de la portada al puente de Bruno (2026-12-22)

Luis: una profesora le dijo que hay cosas que los niños no entienden, y pide «dejarlo más claro y menos texto». Se jugó la entrada entera (portada, curso, prólogo, personaje, Tecla, mapa, primer combate y puente de Bruno) apuntando cada texto que sale en pantalla, antes y después.

| Palabras en pantalla (móvil, castellano) | Antes | Ahora |
| --- | --- | --- |
| 1.º, en total / solo globos | 698 / 338 | 464 / 196 |
| 3.º, en total / solo globos | 811 / 375 | 573 / 233 |
| 5.º, en total / solo globos | 791 / 357 | 585 / 225 |

- **Una idea por globo y frases de hasta 12 palabras en Brote y 14 en Aventura**, como mucho dos globos seguidos (tres en el prólogo, uno por dibujo). Lo comprueba `storyMissions.test.ts` en los dos idiomas; las demás escenas siguen con su límite de antes.
- **La instrucción es la acción:** «¡Sigue la flecha!» en vez de contar dónde está cada uno; «¡Ya casi está! Toca «Rescatar».» y las piedras se explican al llegar («Junta 8: toca 2 piedras»).
- **Fuera palabras que un niño de 1.º no conoce:** Chispómetro (sigue para el lector de pantalla), chispa justa, testigo, interrogar, combinación. «Para el golpe» y «Si no paras: −1» se leían de dos maneras (parar / para): ahora «te protege» y «Sin Escudo: −1».
- **Cartas en Brote:** sin «resultado» ni «el que falta»; se ven la operación y las marcas de golpe.
- **Fin del primer combate:** una sola frase de resumen. «Seguir explorando» pasa a «Ir al mapa» en todo el juego (a mitad de un puzle parecía «seguir con el puzle»).
- **Puente de Bruno:** «Elige tablones que sumen 8.»; que valen varias formas se ve al resolverlo («También valía: 4 + 4»).
- **Curso y «¿Te leo yo?»:** sin la frase pequeña de debajo; los botones ya lo dicen.
- **No se toca:** las pistas de las cuentas, los nombres propios ni lo que dicen los personajes a partir del Castillo de las Sumas. Queda para otra pasada.

## Las tres primeras pruebas son de lógica, no de cuentas (2026-12-22)

Luis: «que al principio de todo las 3 primeras pruebas […] sean más de lógica que de matemáticas […] para atraer más al niño», y pone de ejemplo un laberinto y un tres en raya. **Cambia lo decidido antes sobre los laberintos** (estaban descartados desde el debate de los castillos): en la entrada del juego hay uno. Dentro de los castillos siguen descartados hasta que se diga otra cosa.

| Casa | Prueba | Qué se piensa | Cómo crece con el curso |
| --- | --- | --- | --- |
| Mía | **Laberinto:** llevar a Mía hasta Uni con el dedo | Mirar antes de ir, volver atrás | De 4 × 4 casillas (Infantil) a 8 × 8 (6.º) |
| Bruno | **Tres en raya** contra el Borrón | Prever y tapar | El Borrón tapa a veces (hasta 1.º), a menudo (2.º a 4.º) o siempre (5.º y 6.º) |
| La torre | **Campanas en orden:** poner las tres que faltan | Ver qué se repite | De rojo-azul a grupos de cuatro; en 5.º y 6.º, con un hueco en medio |

- **Dónde:** en el primer minuto, en el lugar de las tres rondas de contar estrellas (Brote) y de las cuatro cuentas (Aventura). Es lo primero que se juega, la historia ya pedía tres cosas (una por casa) y aquellas cuentas no servían para el nivel, así que **la entrada no tiene más pasos y la prueba de nivel de la abuela Tecla no cambia**: sus tres golpes son ahora las primeras cuentas del juego.
- **«Aprender es la única forma de avanzar» se mantiene:** se avanza pensando (orientarse, prever, ver un patrón), no por suerte ni gratis. No dan Cifras ni cuentan para el nivel ni para el dominio, igual que antes.
- **No se puede perder.** En el laberinto, un callejón solo hace volver. En el tres en raya empieza siempre el niño, y perder o empatar es «¡Otra partida!» con un Borrón más despistado; desde la tercera se marca la mejor casilla. En las campanas, un fallo enseña el trozo que se repite y el segundo, cuál toca. Sin reloj. A los 12 s sin tocar nada, «Pista» late, pero no salta sola.
- **Medido con partidas simuladas** (`logic.test.ts`): quien se fija gana al Borrón en una o dos partidas más del 70 % de las veces en todos los cursos, y en cuatro casi siempre; quien toca sin mirar también acaba ganando.
- **Casi sin texto:** una frase por prueba, y una mano que enseña a arrastrar. Las campanas llevan color, dibujo y nota: no hace falta distinguir los colores.
- **Partidas empezadas:** nada cambia ni retrocede; quien ya pasó el prólogo no lo vuelve a ver. El recuerdo de «aquella noche hiciste 7 + 5» al ganar al Borrón solo lo tienen quienes lo guardaron entonces.
- **Código:** la lógica en `packages/exercises/src/logic/`, los dibujos en `@kalku/art` (`maze.ts`, `towerBells.ts`) y la pantalla en `apps/game/src/ui/LogicPanel.ts`.

## Los primeros minutos, con menos texto: andar hasta Tecla y gritos que pasan solos (2026-12-22)

Paquete 2 del mismo debate de 4 (acta en `pulir-prodigy/debate/acta.md`, punto 9). Luis: «los primeros 3 minutos hay demasiado texto». Medido en main antes del cambio: 19 globos y unas 210 palabras antes de poder andar, en los dos inicios.

- **Dos clases de globo.** Los que cuentan algo llevan «Seguir»; los gritos de los personajes (`shout` en `DialogLine`) no lo llevan y pasan solos, de 1,5 a 4,5 s según lo largo que sean (con voz, al acabar de hablar). Antes de andar hay 4 globos con «Seguir» en cada inicio (tope del acta: 6 en Brote, 8 en Aventura) y nunca más de 2 seguidos sin que el niño haga algo. En total, 11 globos y 82 palabras en Brote y 14 globos y 129 palabras en Aventura. El test `packages/content/test/entrada.test.ts` lo vigila en castellano y en catalán: 12 palabras por globo en Brote y 20 en Aventura, 3 líneas en un móvil de 375 px, y solo hablan el narrador, Uni, el Borrón y Tecla (nadie que el niño aún no conozca).
- **Fuera de la entrada:** el globo de la tapa (`cold-open-lid`), los nombres de Mía, Bruno y el campanero, y la palabra «agente». Tecla se presenta en su elogio («Soy la abuela Tecla…») y el reloj y las campanas se cuentan después del primer rescate.
- **Se anda antes de entrenar.** Al crear el personaje se llega al mapa con el objetivo «Ve a ver a la abuela Tecla», que está a 5 pasos por el camino, sin hierba alta en medio. Al llegar junto a ella empieza el entrenamiento de 3 cuentas; antes empezaba solo, sin pisar el mapa. En 1.º, del primer toque al mapa: 50 s (antes 77 s, que incluían el entrenamiento).
- **Voz puesta en 1.º y 2.º** sin preguntar «¿Te leo yo?» (se puede quitar en Ajustes). En Brote, con voz, el globo pasa solo 1,5 s después de que acabe de hablar.
- **Catalán:** «fora de perill», «el rellotge tornarà a anar» y la región se llama «Prada de l’U».
- El script `npm run entrada` ya anda hasta Tecla y hace el entrenamiento; solo pulsa «Seguir» si se ve.

## La entrada, junta: lógica, menos texto y andar hasta Tecla (2026-12-22)

Une en una sola propuesta la #295 (altavoz), la #296 (menos texto), la #297 (andar hasta Tecla y gritos que pasan solos) y la #298 (tres pruebas de lógica), que chocaban en las mismas frases. Vale lo escrito en las tres entradas de arriba, con estos cambios:

| Hasta poder jugar la primera prueba | Antes | Ahora |
| --- | --- | --- |
| 1.º, segundos / palabras en globos | 44 / 83 | 16 / 28 |
| 3.º y 6.º, segundos / palabras en globos | 45 / 84 | 21 / 41 |

Medido desde que se toca «Empezar a jugar», con la web compilada y el mismo robot, que oye el globo entero (1.º) o lo lee a 2,5 palabras por segundo (3.º y 6.º).

- **Si dos propuestas cambiaban la misma frase,** queda la más corta que un niño de 1.º entiende sin ayuda. Excepción: «Te protege de los golpes» y no «Para los golpes», que se lee de dos maneras.
- **Sin nombres que el niño no conoce.** En la entrada ya no se dice Mía, Bruno ni campanero, tampoco en las pruebas: «Lleva a la vecina hasta Uni», «¡El vecino está a salvo!», «¡Despierta al búho!». Bruno se presenta cuando hace falta («Bruno, el carpintero, necesita ayuda»).
- **Los dos tests de topes se quedan y gana el más estricto:** 12 palabras por globo en Brote y 14 en Aventura (`entrada.test.ts` dejaba 20), dos globos por escena y tres en el prólogo.
- **Las campanas,** en una frase tras el primer rescate: «Sin campanas, el reloj no anda. ¡A buscarlas!».
- **Móvil girado:** el altavoz del globo quedaba encima de «¡Vale!»; el botón le deja su sitio.

## Móvil girado, tableta girada y el globo de Uni al fallar (2026-12-22)

Últimos pulidos de la auditoría del 20 dic (`pulir-prodigy/auditoria/hallazgos.md`), sin cambiar reglas.

- **Mapa en el móvil girado (H21):** la tarjeta del objetivo y los corazones van en la misma fila, y la tarjeta es más baja (letra del favor a 0,85 rem). Antes, con el favor debajo del objetivo, los corazones bajaban a otra fila y entre los dos tapaban casi medio mapa.
- **El globo de Uni en el combate no se queda el teclado (H28):** el globo de la escena (`inScene`) ya no se apropia de Intro ni del foco, así que se puede escribir la respuesta y comprobarla con el globo abierto, también con teclado. Si se acierta con el globo abierto, se cierra solo (`closeSceneDialog`). El globo de abajo, a pantalla entera, sigue igual.
- **El globo de Uni en el móvil girado (H41):** «Seguir» va a la derecha y de su tamaño, no a lo ancho, y el texto no reserva líneas vacías: el globo baja de casi toda la escena a menos de la mitad.
- **Tableta girada (H42):** en pantallas táctiles de al menos 900 × 700 px en horizontal, una carta por fila a lo ancho del panel (344 × 96 px en un iPad) y letra de 18 px como poco en las cartas y en el aviso del ataque. Antes eran tres cartas de 110 × 80 px con mucho panel vacío.
- `npm run pantallas` tiene dos vistas nuevas: `battle-fallo` y `battle-primer-fallo`.
- **Repaso de lo anterior:** con cinco cartas (de 8 a 12 años, con la Cadena y Rescatar a la vez) la tableta girada volvía a tres columnas y «Escudo» y «Rescatar» se salían de su carta; ahora también van una por fila. En el móvil girado, el favor va siempre debajo del objetivo: cuando cabía al lado, su raya de puntos quedaba suelta encima.

## Un toque acelera las escenas entre pruebas (2026-12-23)

En la entrada, unos 25 s son solo mirar lo que pasa entre una prueba y otra. Luis dijo que sí a que un toque las acelere, **sin saltárselas** (sigue sin haber botón «Saltar»).

- **Cómo va:** un toque en cualquier sitio (o Intro o espacio) y lo que queda de esa escena va 3 veces más deprisa (`scenes/hurry.ts`). Pasa todo y en el mismo orden. La escena siguiente vuelve a empezar a su paso. Quien no toca la ve igual que antes.
- **La voz y los globos no se aceleran.** La escena rápida acaba donde empieza el globo o la prueba, que es donde habla la voz: nunca se corta a medias. Los gritos que saltan («¡Mis ojos!», «¡Lo tengo!») salen de uno en uno: con prisa, el nuevo quita al anterior en vez de montarse encima. «¡La vecina está a salvo!» se queda escrito hasta la prueba siguiente.
- **Los toques no pasan a lo siguiente** (sigue la regla de `ui/tapGuard.ts`): si el niño venía tocando, el globo no cuenta los toques de sus primeros 0,8 s, y la prueba, los de 0,8 a 1,8 s. En el laberinto, un toque suelto de antes no mueve a la vecina, pero arrastrar sí. Al revés también: el segundo toque de un doble toque en «Seguir» no acelera la escena (0,45 s).
- **Con «menos movimiento»** solo se acortan las esperas; nada se mueve más deprisa.
- **Medido con un robot que toca sin parar** (simulación, no niños), en móvil, móvil girado y tableta: mirar escenas baja de 25 a 13 s en 3.º y de 21 a 12 s en 1.º. Sin tocar, 25 s, como antes. Lo que queda son los finales de cada prueba (la fila que suena, la raya de tres), que no se aceleran.
- **No entra aquí** el entrenamiento con Tecla: allí los toques son del teclado de la cuenta.

## La entrada, jugada por tres niños simulados (2026-12-23)

Se jugó la entrada entera con un robot que toca la pantalla como tres niños (1.º que casi no lee, 3.º impaciente que lo toca todo y 6.º), en móvil en vertical, móvil girado y tableta. Son simulaciones, no niños. No cambia el orden, los textos ni las pruebas; se arregla lo que atascaba:

- **Los toques de la pantalla anterior no pulsan la nueva** (`ui/tapGuard.ts`). Un doble toque en «Empezar a jugar» elegía 4.º o 5.º sin verlo; en «3.º» contestaba también a «¿Te leo yo?», y en «¡Vale!» se saltaba «Crea tu personaje». En el curso, «¿Te leo yo?» y el personaje no cuentan los toques de los primeros 0,8 s ni los de una ráfaga que sigue, con un tope de 1,8 s. El teclado y el lector de pantalla cuentan siempre.
- **«¡Así soy yo!» siempre a la vista.** En el móvil girado, al abrir «Pelo» o «Ropa» quedaba fuera de la pantalla. Ahora van seis dibujos y seis colores por fila y el botón se queda pegado abajo si aun así no cabe.
- **El cielo de «Crea tu personaje» llena su hueco,** sin las bandas oscuras de arriba y abajo.
- **Laberinto:** tocar a Uni o a la vecina no hacía nada; ahora la vecina da un saltito, que es a quien hay que arrastrar. En el móvil girado «Pista» se salía por la derecha: el panel de las pruebas es 28 px más ancho.
- **Entrenamiento con Tecla:** en el móvil girado quedaba una banda oscura debajo del suelo; ya no.
- **El cartel del mapa ya no para los toques:** al tocar los corazones salía un cartel encima de la abuela Tecla y durante 3,5 s no se podía ir hacia ella.
- **Combate en móviles pequeños:** el nombre y la debilidad de la criatura usan el hueco que dejan el rayo y los corazones, y ya no se montan. En el más pequeño girado (568 × 256), si se ve la debilidad no se ve el nombre.

## Las tres primeras cuentas de Tecla, siempre directas (2026-12-23)

Luis dijo que sí a que las tres primeras cuentas sean siempre del estilo «2 + 5 = ▢»: sin hueco en medio y sin problema escrito. **Cambia lo decidido el 22 de diciembre** («la prueba de nivel de la abuela Tecla no cambia»). Antes, 3.º empezaba con un problema escrito, 4.º comparando números y con euros, y 3 de cada 10 cuentas llevaban el hueco en medio.

- **Se sigue midiendo igual:** son las tres primeras de la escalera de nivel, que sigue en los primeros combates. Allí vuelven los huecos y los problemas.
- **Lo que no tiene cuenta directa se pasa de largo** en esas tres (problemas, contar, comparar, euros y división con resto): al acertar, a la siguiente por arriba; al fallar, a la siguiente por abajo.
- **Dónde empieza cada curso** (`GRADE_START`): 1.º, 2.º, 5.º y 6.º, donde siempre. 3.º, en restas como 13 − 5 (antes, problemas hasta 10). 4.º, en sumas como 38 + 27 (antes, comparar hasta 199).
- **4.º hace una cuenta más** (9 en vez de 8), escondida en un combate: empieza más abajo y con 8 el nivel salía algo peor.
- **La cuenta directa se busca probando semillas,** no forzando el formato: el servidor la repite solo con la semilla. El juego le dice cuántas eran directas (`direct`); una partida empezada antes no lo lleva y se repite con las reglas de antes.

Comprobado con niños simulados (20.000 por fila; no son niños de verdad). Nivel que sale, de 0 a 24, y cuánto se equivoca de media:

| Curso | Flojo: nivel · error | De su curso: nivel · error | Fuerte: nivel · error |
| --- | --- | --- | --- |
| 1.º | 0,3 → 0,3 · 0,30 → 0,35 | 1,7 → 1,7 · 0,83 → 0,80 | 3,9 → 4,0 · 1,26 → 1,25 |
| 2.º | 0,6 → 0,7 · 0,56 → 0,60 | 4,3 → 4,4 · 1,02 → 0,98 | 6,5 → 6,5 · 1,61 → 1,60 |
| 3.º | 3,5 → 3,6 · 1,07 → 1,02 | 8,4 → 8,4 · 1,02 → 1,00 | 11,0 → 11,0 · 1,22 → 1,25 |
| 4.º | 11,2 → 11,5 · 1,22 → 0,96 | 16,2 → 16,2 · 1,13 → 1,22 | 19,0 → 19,0 · 1,23 → 1,32 |
| 5.º | 13,9 → 13,9 · 1,61 → 1,58 | 19,4 → 19,4 · 0,99 → 0,98 | 21,9 → 21,9 · 1,26 → 1,27 |
| 6.º | 16,1 → 16,1 · 1,50 → 1,59 | 21,3 → 21,4 · 1,03 → 0,98 | 23,2 → 23,3 · 1,40 → 1,35 |

- **Quien lo acierta todo o lo falla todo** acaba donde antes (en 4.º, acertándolo todo, un escalón más).
- **Donde más cambia es 4.º:** los de su curso que salen a más de 3 escalones de lo suyo pasan del 3 al 7 %, casi siempre por abajo, y quien acierta una y falla otra baja del 15 al 11. A cambio, los flojos salen mejor medidos y aciertan el 62 % de las tres primeras (antes, el 22 %). Empezar bajo se corrige jugando; el dominio nunca baja.
- `placementDirect.test.ts` lo vigila: las ocho maneras de acertar o fallar en cada curso, y que el error no suba más de 0,1.

## Uni no habla de una carta que no está (2026-12-25)

- **En el primer combate, de 3.º a 6.º,** Uni decía siempre «La carta «Fuerte» le hace más efecto», hubiera o no una. Ahora la nombra solo si está en pantalla (`firstHitScene`); si no, «¡Le vuelve el color!» y a seguir. Si el niño acaba el turno con el globo abierto, el globo se cierra: vienen cartas nuevas.
- **Cada cuánto sobraba** (10.000 repartos simulados por curso, acertando 3 de cada 4 cuentas; no son niños de verdad), si el primer turno es parar con el Escudo: 40 % en 3.º, 56 % en 4.º, 83 % en 5.º y 84 % en 6.º.
- **Cambia algo del 13 de diciembre:** la debilidad se contaba siempre en ese globo. Si la «Fuerte» sale más tarde, Uni ya no la explica: quedan su etiqueta, el borde dorado y el «¡Fuerte!» al golpear.
- **En Brote** no cambia nada: Uni nunca la nombraba.
