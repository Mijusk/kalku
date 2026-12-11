# Las misiones de Kalku 3.º

Diciembre de 2026. Es la historia del curso de 3.º misión a misión: quién pide cada cosa, por qué, qué cambia en el mapa y qué te llevas. Completa el guion del curso ([GUION-3.md](GUION-3.md)), que dice qué se aprende en cada castillo, y la biblia de Pradera Uno ([HISTORIA.md](HISTORIA.md)), que explica personajes y tono.

Las decisiones salen del debate del 10 dic con dos profesionales simulados, una guionista de animación infantil y un maestro de 3.º (`/mnt/project-files/debate-misiones/debate.md`). Los nombres nuevos son provisionales hasta que los vea Luis.

**Estado:** Pradera Uno, el Bosque, los Montes y el Lago están en el juego con estas historias (los textos, en `packages/content/src/story/`). Del castillo 6 al final está escrito aquí y se programa con cada región. Los matemáticos de los castillos y los artilugios los llevan otros dos hilos: aquí solo se nombran.

## Las reglas

### Las cuatro preguntas

Toda misión contesta, antes de programarla:

1. **¿Quién lo necesita?** Alguien con nombre. Lo dice en los dos primeros globos.
2. **¿Por qué está así?** Un culpable que se ve.
3. **¿Qué cambia en el mapa al acabar?** Algo que se queda.
4. **¿Qué te llevas que sirve después?** Un camino, un compañero, un poder, un sello.

En los datos, cada misión de ayudar a alguien (puzles, objetos, luces y saltos) lleva **para quién es** (`helps`) y **la escena que lo explica** (`why`). La tarjeta de misión enseña «🙋 Eco · ¿por qué?» («🙋 Eco · per què?» en catalán) y, al tocarlo, repite esa escena. Así no hace falta «para» ni el artículo catalán delante del nombre. Un test falla si falta.

### Cómo se escribe

- **Globos cortos:** como mucho 20 palabras en Brote y 22 en Aventura, en los dos idiomas. Lo que no cabe se parte en dos.
- **Escenas cortas:** como mucho 4 globos antes de una misión; ninguna escena pasa de 5.
- **Una frase a mitad** de una misión (al primer y al segundo objeto) y la escena larga al final, que dice qué ha cambiado.
- **Brote (5–8 años):** tierno, con humor de onomatopeya («¡boing!», «¡plof!»). Los números que hay que usar, en cifras.
- **Aventura (8–12 años, el tono de 3.º):** la Liga de Calculistas. Frases secas, humor y misterio. Como mucho una pista del Cero por región, y nunca hace falta para seguir.
- **El catalán no es una traducción:** se escribe como lo diría un niño de aquí («anem a buscar», no «a per»).
- **Cada personaje suena a sí mismo**, también cuando da el truco del escudo: Pedrolo gruñe, Cuco ulula, Cima habla de montaña, Remo de barcas.
- **Personas reales, solo por su nombre.** Los matemáticos no tienen frases en la historia. Lo suyo (quién es, su anécdota, sus frases) vive en `scholars.ts` con sus reglas ([SABIOS.md](SABIOS.md)). Ids de los castillos que faltan, para que cada uno tenga su sabio: `molino-trozos`, `castillo-mercado`, `castillo-espejos`, `observatorio-nubes`, `sala-automatas` y `torre-reloj`.

## El hilo de todo el curso

### Las campanas y el reloj

El Gran Borrón se llevó las campanas de la Torre del Reloj y **el reloj se paró en las doce**. Uni lo dice desde el principio: «Cuando suenen todas, el tiempo volverá a andar». Cada castillo devuelve una campana. La décima no la tiene el Borrón: se la dio a quien le pidió que se comiera los números.

### El Cero

Quien «firma con un cero» es **el Cero**, un número. Mira el reloj de la torre: tiene del 1 al 12, y no hay ningún cero. Es el único número que no está en el reloj. Por eso lo paró: se llevó la última campana para que el reloj se quedara quieto, y le dijo a todo el mundo que lo dejara todo a cero. Si todo vale cero, por fin le verán.

No es otro malo que «solo estaba solo», porque eso ya es el Borroncito. El Cero quiere **un sitio**. Al final el niño no le gana a golpes: le enseña dónde está. Cuando la aguja larga está en el 12, la hora es «en punto»: cero minutos. En el reloj digital, 12:00, hay dos ceros. Y en 1.025, sin el cero, todo se viene abajo. El Cero siempre ha estado arriba del todo y no lo sabía. Entonces toca él mismo la décima campana.

Es lo que más cuesta en 3.º: **el cero guarda el sitio**. El Castillo de las Cifras lo enseña y el final lo celebra.

**En Brote** no hay pistas: el Cero aparece al final. **En Aventura** hay una pista por región:

| Región | La pista |
| --- | --- |
| Pradera Uno | El Tachón deja una nota: «Por orden del jefe. Firmado: 0». El Borroncito: «Una voz me dijo que comiera números. Firmaba con un cero». |
| Bosque | Con los farolillos encendidos se ven huellas redondas hacia el Árbol Hueco. Ovillo: «Firmaba con un cero». |
| Montes | Eco oyó una voz redonda: «Multiplícalo todo por cero». Bolita: lo mismo. |
| Lago | Nácar oyó: «Que todo gire hasta el cero». Rizo: lo mismo. |
| Molino | En el aspa rota hay un cero dibujado con mucho cuidado, «como si quisiera que lo vieran». |
| Valle del Mercado | En el plato vacío de la balanza grande hay un cero pintado. «Pesa nada y lo ha parado todo». |
| Costa | En el mapa en blanco del farero solo queda un círculo perfecto. «No es una isla». |
| Cumbres | Por el telescopio de Estela se ve un círculo en lo alto de la Torre del Reloj. «No es la luna». |
| Torre del Reloj | Sale el Cero. |

### El Borrón

Al acabar Pradera Uno se encoge y se queda en el pueblo como **Borroncito**. En la Torre del Reloj, el Cero le ofrece los números del reloj, «que nunca se acaban». El Borroncito se los come, vuelve a ser el Gran Borrón y llega la **revancha** del guion, con todo el curso mezclado y nota para el docente. Al ganarle se encoge, pide perdón y dice quién se lo pidió.

### Nora (solo en Aventura)

Otra aprendiz de la Liga, un castillo por delante. Tiene **prisa**.

| Dónde | Qué pasa |
| --- | --- |
| Castillo de las Sumas | Deja una nota en el patio: «Te espero en la torre». |
| Torre de las Restas | Sale cuando llegas: Quito no le ha dado la campana, «dice que me falta paciencia». |
| Bosque | Cuco: «Entró ayer y todavía no ha salido». |
| Montes | Cima: «Si la ves, dile que me devuelva el mapa». |
| Lago | Remo: «Salió de ahí empapada. No preguntes». |
| Castillo del Mercado | Se ha atascado: llena la balanza a toda prisa y nunca se equilibra. **El niño la ayuda.** Desde aquí, es amiga. |
| Torre del Reloj | Te guarda la puerta, «esta vez sin prisas», y te devuelve el mapa de Cima para que se lo des. |
| Después del final | Te reta a una carrera por los castillos. |

Encaja con una regla del juego: ir despacio no resta. La rival rápida aprende que la balanza no se engaña con prisas.

### Quién tiene la culpa que se ve

- **Pradera Uno:** los Tachones, la banda del Borrón. Al final se van con el Borroncito.
- **Bosque, Montes y Lago:** el jefe de cada región (el Gran Enredo, el Gran Alud, el Gran Remolino), que hace lo que le dijo la voz del cero.
- **Acto 2 (castillos 6 a 9):** **las marcas del Cero**. Donde pasa, las cosas se quedan a cero: el molino corta mal, la balanza marca cero, el mapa se queda en blanco, la tabla se llena de ceros. Se ve una marca redonda y gris.

## Prólogo y Pradera Uno (castillos 1 y 2)

Lo cuenta [HISTORIA.md](HISTORIA.md). Para 3.º se añade:

- **El Escudo azul.** Al acabar el entrenamiento, la abuela Tecla te da su tapa de olla pintada de azul: es tu Escudo.
- **El reloj parado.** Tras el primer rescate, Tecla te cuenta que desde que el Borrón se llevó las campanas el reloj de la plaza está parado en las doce. Uni: «Cuando suenen todas, el tiempo volverá a andar».
- **La bici de Bruno.** Al salir de la Torre de las Restas, Bruno te regala una bici hecha con los tablones que sobraron del puente (escena `bruno-bike`; el objeto lo da el hilo de artilugios).
- **Cada Guardián nombra su artilugio** al darte el sello: Aina, la Varita de Tiza; Quito, la Goma de Quito.
- **La última campana.** El Borroncito confiesa que no tiene todas las campanas: escondió unas en los castillos y la más grande se la dio a quien le pidió que comiera números. En Aventura, «firmaba con un cero».

El prólogo y los primeros diálogos no se tocan aquí: los cambia el PR 193 del primer minuto, que sigue abierto.

## 3 · El Bosque: Castillo de las Cifras

**Hoy en el juego:** sacos de Olma → farolillos → Cuco → Castillo de las Decenas → Gran Enredo.

### Los sacos de Olma (hoy)

| Pregunta | Respuesta |
| --- | --- |
| ¿Quién? | Olma, la guardabosques: cada familia del bosque necesita su saco de bellotas para el invierno. |
| ¿Por qué? | El Gran Enredo ha liado las decenas con las unidades y nadie sabe cuántas tiene. |
| ¿Qué cambia? | Los sacos, llenos, en cada madriguera. Olma abre el camino al claro. |
| ¿Te llevas? | El camino al claro de los farolillos. |

### Los carteles de Olma (cuando haya números hasta 9.999)

Es la llegada del guion de 3.º. Se programa con los números hasta 9.999 (punto 1 de lo que falta en el guion) y sustituye a los sacos; quien ya los tenga hechos no pierde nada.

| Pregunta | Respuesta |
| --- | --- |
| ¿Quién? | Olma: los árboles del bosque tienen un cartel con su número, y así se sabe cuál cuidar cada día. |
| ¿Por qué? | El Gran Enredo ha mezclado las cifras de los carteles: nadie sabe qué árbol es el 1.250 y cuál el 1.520. |
| ¿Qué cambia? | Cada cartel arreglado se queda bien en su árbol. Con los tres, el sendero numerado lleva al claro. |
| ¿Te llevas? | El camino al claro y, de Uni, la frase del curso: «el cero guarda el sitio». |

- **Qué hay que hacer:** tres carteles. Cada uno se rehace con bloques de millares, centenas, decenas y unidades: vale cualquier forma que dé el número (1.250 = 1 millar, 2 centenas y 5 decenas, o 12 centenas y 5 decenas). El tercero, con giro: un número con cero en medio (1.205) y solo los bloques justos.
- **Escena de llegada:**
  - Brote. Olma: «¡Ay, {apodo}! Mis árboles tienen un número para saber cuál cuidar.» / «Ai, {apodo}! Els meus arbres tenen un número per saber quin cuidar.» Olma: «El Gran Enredo me ha mezclado las cifras. ¿Me ayudas a arreglar los carteles?» / «El Gran Embolic m’ha barrejat les xifres. M’ajudes a arreglar els cartells?»
  - Aventura. Olma: «Mil doscientos cincuenta y mil quinientos veinte. Mismas cifras, árboles distintos.» / «Mil dos-cents cinquanta i mil cinc-cents vint. Mateixes xifres, arbres diferents.» Olma: «Esta noche alguien los ha cambiado de sitio. Y el sitio lo es todo.» / «Aquesta nit algú els ha canviat de lloc. I el lloc ho és tot.»
- **Giro, Uni:** «¿Y si no hay decenas? Pues un cero en su sitio. El cero guarda el sitio.» / «I si no hi ha desenes? Doncs un zero al seu lloc. El zero guarda el lloc.»

### Los farolillos

| Pregunta | Respuesta |
| --- | --- |
| ¿Quién? | Las crías del bosque: anochece y no encuentran su madriguera. Lo pide Olma. |
| ¿Por qué? | El Gran Enredo ha liado lianas encima de los farolillos, y unas criaturas enredadas no dejan acercarse. |
| ¿Qué cambia? | Cada farolillo encendido, una cría vuelve a casa. El tercero deja ver el camino al Árbol Hueco. |
| ¿Te llevas? | El camino al Árbol Hueco, donde Cuco, el portero, abre el castillo. |

Ya no hay que volver a contárselo a Olma: los farolillos enseñan el camino.

### El castillo y el Gran Enredo

- **Portero:** Cuco, el búho, ulula su truco del escudo.
- **Guardián:** Decimón. Al ganar: Sello de las Decenas (cuerda de nudos), la tercera campana y la **Lupa de las Cifras**.
- **Pista del Cero (Aventura):** huellas redondas hacia el Árbol Hueco; Cuco: «Un cero en su sitio lo cambia todo. 15 y 105 no se parecen nada» (antes decía que los ceros «no ocupan sitio», que choca con lo que enseña el castillo).
- **Nora (Aventura):** Cuco: «Entró ayer. Todavía no ha salido».
- **Gran Enredo:** se le gana y se convierte en Ovillo, que se queda en el campamento.

### Encargos de la región

- **Ovillo** ha deshecho un ovillo de 100 hilos en paquetes de 10 y ha perdido algunos: ¿cuántos faltan?
- **Cuco** cuenta las plumas que se le caen cada noche para saber si está bien: lleva la cuenta con él una semana.

## 4 · Los Montes: Fortaleza de las Tablas

**Hoy en el juego:** Cima → muelles → Fortaleza → botas → cristales de hielo → Eco → Gran Alud.

### Los muelles de la puerta

| Pregunta | Respuesta |
| --- | --- |
| ¿Quién? | Cima, la del refugio: la puerta de la Fortaleza es una puerta de muelles, y sin ellos no se abre. |
| ¿Por qué? | El Gran Alud la cerró de un portazo y los muelles salieron volando monte abajo. Las criaturas los han encontrado y saltan con ellos: ¡boing! |
| ¿Qué cambia? | Cada criatura que ayudas te da su muelle y se va saltando de dos en dos o de cinco en cinco. Con los tres, la puerta se abre. |
| ¿Te llevas? | La entrada a la Fortaleza. |

### Los cristales de hielo

| Pregunta | Respuesta |
| --- | --- |
| ¿Quién? | Eco, la marmota, y su familia. |
| ¿Por qué? | Las marmotas se despiertan cuando brillan los cristales del paso: así saben que ha llegado la primavera. El Alud los tapó de nieve y siguen dormidas. |
| ¿Qué cambia? | Cada cristal encendido, una marmota bosteza y sale. Con el tercero, Eco se despierta. |
| ¿Te llevas? | Eco te abre su cueva, que sube a la cima. |

### El castillo y el Gran Alud

- **Portera:** Cima, con su truco del escudo de montaña.
- **Guardiana:** Multina. Al ganar: Sello de las Tablas (botas de saltos), la cuarta campana y el **Tambor de las Tablas**.
- **Pista del Cero (Aventura):** Eco oyó una voz redonda: «Multiplícalo todo por cero».
- **Nora (Aventura):** Cima: «Si ves a Nora, dile que me devuelva el mapa».
- **Gran Alud:** con escudo de rocas que se rompe subiendo con las botas; se convierte en Bolita.

### Encargos de la región

- **Bolita** quiere hacer muñecos de nieve de 3 bolas para toda su familia: ¿cuántas bolas para 6 muñecos?
- **Cima** prepara mochilas para los excursionistas: 4 cosas en cada mochila.

## 5 · El Lago: Palacio del Reparto

**Hoy en el juego:** Remo → mimbres → Palacio → cesta → farolillos de la cala → Nácar → Gran Remolino.

### Los mimbres de Remo

| Pregunta | Respuesta |
| --- | --- |
| ¿Quién? | Remo, el barquero: reparte peces a todas las orillas, a cada una lo mismo, y sin cesta no puede. |
| ¿Por qué? | El Gran Remolino le rompió la cesta y se llevó los mimbres. Las criaturas los han usado para hacerse nidos en las islas. |
| ¿Qué cambia? | Cada criatura que ayudas te devuelve un mimbre y reparte lo que tiene con su hermano. Con los tres, Remo abre el Palacio. |
| ¿Te llevas? | La entrada al Palacio del Reparto. |

### Los farolillos de la cala

| Pregunta | Respuesta |
| --- | --- |
| ¿Quién? | Nácar, la nutria. |
| ¿Por qué? | Salió a buscar conchas y el Remolino le apagó las luces de la cala: se ha perdido en su propio lago. |
| ¿Qué cambia? | Cada farolillo encendido, Nácar se acerca a la orilla. Con el tercero llega a su gruta. |
| ¿Te llevas? | Nácar te abre la gruta, que sale junto al remolino. |

### El castillo y el Gran Remolino

- **Portero:** Remo, con su truco del escudo de barquero.
- **Guardiana:** Mitad. Al ganar: Sello del Reparto (cesta), la quinta campana y el **Paraguas de Gotas**.
- **Pista del Cero (Aventura):** Nácar oyó: «Que todo gire hasta el cero».
- **Nora (Aventura):** Remo: «Salió de ahí empapada».
- **Gran Remolino:** encerrado entre dos compuertas que se abren repartiendo; se convierte en Rizo.

### Encargos de la región

- **Rizo** reparte ondas: 18 piedras planas para 3 amigos que las tiran al agua.
- **Remo** lleva 25 peces a 4 orillas: ¿cuántos a cada una y cuántos sobran para Nácar?

## 6 · Molino de los Trozos (Lago del Reparto)

Se abre después del Palacio del Reparto. Fracciones.

| Pregunta | Respuesta |
| --- | --- |
| ¿Quién? | Nácar: lleva el pan del molino a las orillas, y hoy cada orilla recibe un trozo distinto. Nadie está contento. |
| ¿Por qué? | En las aspas hay una marca redonda y gris, la marca del Cero. Desde que está, el molino corta trozos desiguales. |
| ¿Qué cambia? | Cada aspa arreglada vuelve a girar con su color. Con las cuatro, el molino gira entero y en las orillas hay pan partido a partes iguales. |
| ¿Te llevas? | El Sello de los Trozos (partir: abre en dos las rocas grandes), las medias casillas de la Cadena, el **Anillo de la Mitad** y la sexta campana. |

- **Qué hay que hacer:** cuatro aspas. Cada una pide un corte en partes iguales («esta aspa corta en cuartos: ¿cuál de estos cortes vale?») y una parte de una colección («la mitad de 12 panecillos»). La cuarta, con giro: «¿qué es más, un tercio o un cuarto?».
- **Portera:** Nácar. **Guardiana:** Porción (Porció), una panadera seria que corta con regla.
- **Escena de llegada:**
  - Brote. Nácar: «¡{apodo}! El molino corta el pan muy raro.» / «{apodo}! El molí talla el pa molt estrany.» Nácar: «A un pato le ha tocado un trocito y a otro, uno enorme. ¡Qué disgusto!» / «A un ànec li ha tocat un trosset i a un altre, un tros enorme. Quin disgust!»
  - Aventura. Nácar: «Cuatro orillas, cuatro trozos. Y ninguno igual.» / «Quatre vores, quatre trossos. I cap d’igual.» Nácar: «Mira el aspa: una marca redonda. Alguien la ha dibujado con mucho cuidado.» / «Mira l’aspa: una marca rodona. Algú l’ha dibuixada amb molta cura.»
- **Pista del Cero (Aventura):** Uni: «Un cero dibujado con cuidado. Como si quisiera que lo vieran.» / «Un zero dibuixat amb cura. Com si volgués que el veiessin.»
- **Encargos:** los patos de la orilla quieren medio panecillo cada uno; Rizo reparte una tarta en tercios para tres amigos.

## 7 · Castillo del Mercado (Valle del Mercado)

Región nueva. Medida, dinero y la balanza como igualdad. Aquí cambia la historia de Nora.

| Pregunta | Respuesta |
| --- | --- |
| ¿Quién? | **Mel**, la tendera del mercado del valle: mañana es día de mercado y no puede vender nada. |
| ¿Por qué? | Sus pesas y sus etiquetas marcan cero. En el plato vacío de la balanza grande de la plaza hay una marca del Cero. |
| ¿Qué cambia? | Cada puesto que ayudas vuelve a abrir: la fruta, las telas y la leche. Con los tres, el mercado abre con música. |
| ¿Te llevas? | El Sello de la Medida (metro mágico: mide los saltos y salta los que caben), las dos cartas a la vez, los **Brazaletes del Equilibrio** y la séptima campana. |

- **Qué hay que hacer:** tres puestos. Pesar fruta (kilos y gramos), medir tela (metros y centímetros) y dar el cambio (hasta 100 €, con céntimos). El giro: elegir la unidad («¿una piscina se mide en litros o en mililitros?»). Un encargo de ahorro: Mel quiere comprarse una bici y ahorra cada semana.
- **Nora (Aventura):** en la puerta del castillo, la balanza de la entrada no se equilibra. Nora pone pesas a toda prisa, se pasa, quita, se pasa otra vez. El niño la ayuda pesa a pesa. Nora: «Vale. Despacio. Ya lo pillo.» / «D’acord. A poc a poc. Ja ho entenc.» Desde aquí, es amiga.
- **Portera:** Mel. **Guardián:** Justo (Just), un comerciante que solo acepta medidas justas. La Sala de la Balanza de este castillo es la más importante del juego.
- **Escena de llegada:**
  - Brote. Mel: «¡Hola! Soy Mel. Mañana hay mercado… y mis pesas no pesan nada.» / «Hola! Soc la Mel. Demà hi ha mercat… i les meves peses no pesen res.» Mel: «Todas marcan cero. ¿Me ayudas a abrir los puestos?» / «Totes marquen zero. M’ajudes a obrir les parades?»
  - Aventura. Mel: «Agente, tengo un problema de peso. Literalmente.» / «Agent, tinc un problema de pes. Literalment.» Mel: «Mis pesas marcan cero. Y en la balanza grande alguien ha pintado esto: un círculo.» / «Les meves peses marquen zero. I a la balança gran algú hi ha pintat això: un cercle.»
- **Pista del Cero (Aventura):** Uni: «Un cero en el plato vacío. Pesa nada… y lo ha parado todo.» / «Un zero al plat buit. No pesa res… i ho ha aturat tot.»
- **Encargos:** el panadero necesita 2 kilos de harina en paquetes de 500 gramos; un vecino mide su huerto con pasos y con metros.

## 8 · Castillo de los Espejos (Costa de los Espejos)

Región nueva. Geometría: figuras, simetría, cuadrícula, giros y planos.

| Pregunta | Respuesta |
| --- | --- |
| ¿Quién? | **Telmo**, el farero: los barcos de la costa no encuentran el puerto. |
| ¿Por qué? | Su mapa de la costa se ha quedado en blanco. Solo queda una marca del Cero en una esquina. |
| ¿Qué cambia? | Rehaces el mapa moviéndote por una cuadrícula («3 a la derecha, 2 arriba»). Cada trozo rehecho aparece en el mapa del juego: una boya, una roca, la bocana. Con los tres, el faro se enciende y los barcos entran. |
| ¿Te llevas? | El Sello de las Formas (construye una figura para cruzar: un puente en triángulo, una rampa), la luz de faro del Escudo, la **Capa de los Espejos** y la octava campana. |

- **Qué hay que hacer:** tres trozos del mapa: seguir un itinerario, dibujar la mitad que falta de la costa (simetría) y encontrar el puerto por su perímetro. La Sala de los Autómatas de este castillo programa un barquito con bloques.
- **Portero:** Telmo. **Guardián:** Reflejo (Reflex), un caballero con armadura de espejo que lo hace todo al revés.
- **Escena de llegada:**
  - Brote. Telmo: «¡Ay, mi mapa! Se ha quedado blanco, blanco.» / «Ai, el meu mapa! S’ha quedat blanc, blanc.» Telmo: «Sin mapa, los barcos no encuentran el puerto. ¿Lo dibujamos juntos?» / «Sense mapa, els vaixells no troben el port. El dibuixem junts?»
  - Aventura. Telmo: «Treinta años de mapa, borrados en una noche. Solo ha quedado esto.» / «Trenta anys de mapa, esborrats en una nit. Només ha quedat això.» Uni: «Un círculo perfecto. Y no, no es una isla.» / «Un cercle perfecte. I no, no és una illa.»
- **Encargos:** un niño de la costa quiere una cometa simétrica; Telmo necesita una valla alrededor de su huerto (perímetro).

## 9 · Observatorio de las Nubes (Cumbres del Viento)

Región nueva. Datos y azar.

| Pregunta | Respuesta |
| --- | --- |
| ¿Quién? | **Estela**, la astrónoma: cada noche cuenta las criaturas del cielo para saber si están bien. |
| ¿Por qué? | Su tabla está llena de ceros: alguien ha borrado los números y ha puesto 0 en todas las casillas. |
| ¿Qué cambia? | Al rehacer la tabla y el gráfico de barras, las criaturas del cielo vuelven a bajar a las cumbres. |
| ¿Te llevas? | El Sello de los Datos (el viento: ves desde arriba dónde están las criaturas raras), la previsión de las cartas, el **Catalejo de las Nubes** y la novena campana. |

- **Qué hay que hacer:** contar uno mismo las criaturas del cielo tres noches (en el mapa), pasarlo a una tabla, hacer el gráfico de barras y responder a Estela («¿cuál se ve más?», la moda). La sala de la suerte: «¿saldrá seguro, puede salir o es imposible?». Sin apuestas: solo se razona.
- **Portera:** Estela. **Guardiana:** Moda, a la que siempre le gusta lo que más se repite.
- **Escena de llegada:**
  - Brote. Estela: «¡Hola! Soy Estela. Cada noche cuento las criaturas del cielo.» / «Hola! Soc l’Estela. Cada nit compto les criatures del cel.» Estela: «Pero en mi tabla solo hay ceros. ¿Me ayudas a contar otra vez?» / «Però a la meva taula només hi ha zeros. M’ajudes a comptar una altra vegada?»
  - Aventura. Estela: «Mi tabla dice que esta semana no ha volado nadie. Cero. Cero. Cero.» / «La meva taula diu que aquesta setmana no ha volat ningú. Zero. Zero. Zero.» Estela: «Y por el telescopio he visto algo en la Torre del Reloj. Un círculo. Y no es la luna.» / «I pel telescopi he vist una cosa a la Torre del Rellotge. Un cercle. I no és la lluna.»
- **Encargos:** un pastor cuenta sus ovejas con palitos; Bolita quiere saber qué sabor de helado gusta más en el refugio.

## Final · La Torre del Reloj (el pueblo)

Se abre con las nueve campanas. La hora, cuánto dura algo, el calendario y repaso de todo.

| Pregunta | Respuesta |
| --- | --- |
| ¿Quién? | Todo el pueblo: con nueve campanas el reloj anda, pero va mal. El panadero abre tarde y la escuela, antes de hora. |
| ¿Por qué? | Falta la décima campana, y la torre está cerrada desde dentro. El Borroncito ha desaparecido del pueblo: hay huellas redondas hacia la torre. |
| ¿Qué cambia? | Cada piso que subes pone el reloj un poco más en hora. Arriba, la décima campana. Al final, el pueblo entero en color y el tiempo vuelve a andar. |
| ¿Te llevas? | La décima campana, la Campanada de la Cadena, el **Reloj de Bolsillo** y el título de **Trotamundos de Kalku** (en catalán, *rodamón*). |

### Los pasos

1. **La plaza.** Tecla: el reloj va mal. Los vecinos te piden la hora: el panadero abre a las 8:30, la escuela empieza a las 9, ¿cuánto falta para la merienda? Encargos cortos con reloj de agujas y digital.
   - **La hora en catalán, con *quarts*** (corrección 10 del debate de cuatro): el panadero abre a «dos quarts de nou», nunca «les vuit i mitja». Los textos salen de `clockPhrase` (`@kalku/exercises`), que ya lo hace bien en es y ca.
2. **El Borroncito no está.** Bruno lo buscó por todas partes. Hay huellas redondas hacia la torre.
3. **La puerta (Aventura):** Nora te guarda la puerta. «Esta vez sin prisas. Y toma: el mapa de Cima. Dáselo tú, que a mí me da vergüenza.»
4. **Los pisos.** Uno por castillo, cada uno con una sala que mezcla lo de ese castillo con lo anterior. En uno está el retrato de Huygens (lo lleva el hilo de matemáticos).
5. **Arriba: el Gran Borrón.** El Cero le ha dado los números del reloj y vuelve a ser enorme. Revancha con todo el curso mezclado: la prueba final con nota.
6. **El Borrón se encoge** y lo cuenta.
7. **El Cero.** No se le gana a golpes. El último puzle es ponerle en su sitio: en un número de cuatro cifras (1.025), en la hora en punto y en el reloj digital (12:00).
8. **La décima campana.** La toca el Cero. El reloj anda y suenan las diez.
9. **Trotamundos.** Tecla te nombra Trotamundos de Kalku, te da una mochila y el mapa del mundo.

### Escenas clave

**El Borrón se encoge**

- Brote. Borroncito: «Snif… Me dijo que los números del reloj nunca se acaban.» / «Snif… Em va dir que els números del rellotge no s’acaben mai.» Borroncito: «Era el Cero. Está ahí arriba, con la campana grande.» / «Era el Zero. És allà dalt, amb la campana gran.»
- Aventura. Borroncito: «Lo siento, agente. Me prometió que nunca más tendría hambre.» / «Ho sento, agent. Em va prometre que mai més no tindria gana.» Borroncito: «El que firma con un cero. Está arriba. Con la décima campana.» / «El que signa amb un zero. És a dalt. Amb la desena campana.»

**El Cero**

- Brote.
  - Cero: «Hola… Soy el Cero. Mira el reloj: del 1 al 12. Y yo no estoy.» / «Hola… Soc el Zero. Mira el rellotge: de l’1 al 12. I jo no hi soc.»
  - Cero: «Por eso lo paré. Para que alguien me viera.» / «Per això el vaig aturar. Perquè algú em veiés.»
  - Uni: «¡Pero si estás! Cuando la aguja larga está arriba, son las en punto: cero minutos.» / «Però si hi ets! Quan l’agulla llarga és a dalt, són les en punt: zero minuts.»
  - Tecla: «Y sin ti, el 10 sería un 1. Tú guardas el sitio, pequeño.» / «I sense tu, el 10 seria un 1. Tu guardes el lloc, petit.»
- Aventura.
  - Cero: «Agente {apodo}. Por fin. Llevo todo el curso dejándote pistas.» / «Agent {apodo}. Per fi. Porto tot el curs deixant-te pistes.»
  - Cero: «Del 1 al 12. Diez campanas. Y ni un sitio para el cero. ¿Sabes lo que es eso?» / «De l’1 al 12. Deu campanes. I ni un lloc per al zero. Saps què és això?»
  - Uni: «Mira la aguja larga. Arriba del todo. ¿Qué minuto es ese?» / «Mira l’agulla llarga. A dalt de tot. Quin minut és aquest?»
  - Cero: «…Cero. En punto. Siempre he estado arriba del todo.» / «…Zero. En punt. Sempre he estat a dalt de tot.»
- **El puzle de su sitio:** tres preguntas. Escribe con cifras «mil veinticinco»; ¿qué hora marca el reloj digital cuando la aguja larga está en el 12 y la corta en el 3?; ¿qué número es 10 si le quitas el cero? Fallar da una pista, como siempre.
- **La campana.** Cero: «¿Puedo tocarla yo?» / «Puc tocar-la jo?» Uni: «Es tuya. Siempre lo ha sido.» / «És teva. Sempre ho ha estat.»

## Epílogo · Trotamundos de Kalku

Lo cuenta el guion ([GUION-3.md](GUION-3.md), «Final abierto»). Lo que añade la historia:

- El Cero se queda en la torre: es el que marca las en punto. Cada hora en punto se le ve asomar.
- El Borroncito vuelve al pueblo, con sus tachones de cuadernos viejos.
- Nora te reta a una carrera por los castillos (solo en Aventura).
- Desde lo alto se ve la tierra en blanco de 4.º y suena a lo lejos una campana que no es de este reloj.
