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
| **Abuela Tecla** | La última Calculista del pueblo. Lleva un ábaco de collar. | Mentora: te enseña la chispa y te da cada misión importante. |
| **Bruno** | Carpintero del pueblo, grandullón y despistado. | Misión del puente roto. |
| **Lina** | Exploradora valiente con un casco con linterna (apagada). | Misión de la cueva sin luz. |
| **Pedrolo** | Guardián de piedra de la Puerta. Habla con acertijos. | Misión de la Puerta de Piedra. |
| **El Gran Borrón** | Nube gris de goma de borrar, con ojos enormes. | Jefe final de Pradera Uno. |
| **Criaturas (kalkus)** | Sumus, Restus y Problemus. | Encuentros, rescates y colección. |

## Cómo encaja con el aprendizaje

- **Cada chispa es un ejercicio.** «Chispa» (ataque rápido) usa un ejercicio de tu nivel; «Rayo» (ataque fuerte) usa el ejercicio de reto. El motor adaptativo sigue eligiendo qué toca (60/25/15).
- **Las misiones se cumplen acertando**, nunca pagando: devolver la chispa a criaturas, encender cristales con ejercicios, resolver acertijos.
- **El jefe es la evaluación del tema sin que lo parezca**: mezcla todo lo de Pradera Uno.
- **Los problemus usan problemas con texto**, y ahí entran también las preguntas propias de un centro (ver [TEMARIO.md](TEMARIO.md)).

## Capítulos

Cada capítulo dura de 5 a 15 minutos para un niño de 1.º. Juntos dan unas 2 o 3 sesiones de juego.

### Prólogo · La noche del Borrón (primer minuto)

Se juega en vez de leerse (`PrologueScene`, textos en `scenes.ts` y `scenesOlder.ts`):

1. Dos viñetas: Kalku funciona con números… y esta noche ha llegado el Gran Borrón.
2. **Duelo imposible.** De noche, el niño (aún a oscuras, sin personaje) y Uni delante del Borrón, que se come los números del pueblo. Uni pide una chispa: el niño resuelve una cuenta fácil de su curso, la chispa le da (−12 de 999)… y el Borrón se la come, se cura y crece. Un Rayo con otra cuenta: lo mismo.
3. El Borrón lo borra todo con una ola de goma y la pantalla se queda en blanco.
4. La abuela Tecla llega con la luz de su ábaco, el Borrón huye («¡Volveré!») y Tecla le dice al niño que **ha acertado las dos**, pero que contra el Borrón hace falta un Calculista: le enseñará.
5. A la mañana siguiente, el pueblo está gris. Uni: «¡Por fin te despiertas! ¿Cómo eres?» → crear personaje.

Es una derrota de guion: las cuentas no cuentan para el dominio, fallar solo da pista y la chispa sale siempre. Se puede saltar con «Saltar» (y no vuelve a salir). En «Aventura» (8–12) es la misma escena con el tono de la Liga de Calculistas.

### Capítulo 1 · La chispa (minutos 1 a 5)

- **Crear personaje**: piel, pelo, ropa y un accesorio. Uni aparece y pregunta tu apodo si no lo tienes.
- **Entrenamiento con la abuela Tecla**: la prueba de nivel se presenta como «lanza chispas a las dianas». Sin tiempo y sin fallar de verdad: las dianas que no aciertas no pasan nada.
- **Primer rescate guiado**: un Sumus Brote asustado en la hierba, al lado del pueblo. Uni explica cada botón (una vez). Al ganar, el Brote se une a ti.
- **Recompensa**: el pueblo recupera un poco de color y la abuela te da la primera misión.

### Capítulo 2 · El puente roto

- Bruno no puede arreglar el puente: las criaturas traviesas se han llevado sus **3 tablones**.
- Misión: devuelve la chispa a 3 criaturas de la pradera (cada una suelta un tablón).
- Al volver con los tablones, el puente se arregla con una animación y se abre la zona. Dentro, un cofre con el **Farol del puente**.

### Capítulo 3 · La cueva sin luz

- Lina quiere explorar la cueva, pero el Borrón apagó los **3 cristales**.
- Misión: dentro de la cueva, cada cristal está custodiado por un Restus. Devuélvele la chispa y el cristal se enciende.
- Con los 3 encendidos, la cueva brilla y aparece el cofre con el **Cristal de la cueva**.

### Capítulo 4 · La Puerta de Piedra

- Pedrolo, el guardián, no deja pasar a nadie que no resuelva sus **3 acertijos** (problemas con texto).
- Se resuelven como un combate tranquilo, sin vida que perder: cada acertijo acertado enciende una runa de la puerta.
- Al abrirse, el camino lleva a la guarida del Borrón. Cofre: la **Corona de piedra**.

### Capítulo 5 · El Gran Borrón

- Combate final en el claro del jefe, en tres fases: el Borrón se hace más pequeño con cada fase.
- Las criaturas rescatadas te ayudan: cada una, una vez por combate, lanza su propia chispa.
- Al ganar, el Borrón se encoge hasta ser un **Borroncito** que confiesa que solo tenía hambre. La abuela le da algo mejor que comer: ¡tachones de los cuadernos viejos!
- **Final**: el pueblo recupera todo el color, fuegos artificiales, fiesta en la plaza y un cartel: «Próximamente: el Bosque de las Decenas».

Después del final se sigue jugando: criaturas que rescatar, gemas que ganar y cofres que abrir.

## Segunda región: el Bosque de las Decenas (números hasta 100)

Se abre al terminar Pradera Uno: aparece un cartel en la plaza del pueblo y, al pararse en él, se viaja al bosque. Desde el bosque se puede volver a la pradera por el cartel de la entrada. Los diálogos están en los dos tonos (Brote y Aventura); en Aventura sigue el misterio de la voz que «firma con un cero».

| Cap. | Título | Qué pasa |
|---|---|---|
| 1 | Las bellotas | Olma, la guardabosques, pide 3 bellotas: se consiguen devolviendo la chispa a criaturas del bosque. Con ellas abre el claro. |
| 2 | Los farolillos | Encender los 3 farolillos del claro con combates. Con luz se ve el camino al Árbol Hueco. |
| 3 | El Árbol Hueco | Cuco, el búho, pone 3 acertijos y abre el Árbol Hueco. |
| 4 | El Gran Enredo | Una maraña de lianas que lía las decenas con las unidades. Al vencerle se desenreda: era Ovillo, que se queda en el campamento. |

Las habilidades nuevas (decenas y unidades, sumas y restas hasta 100 sin y con llevada, problemas hasta 100) van detrás de las de Pradera Uno en el currículo. Cada niño sigue con las cuentas de su nivel en cualquier región. Después del final, Olma, Cuco y Ovillo dan encargos.

## Tercera región: los Montes de las Tablas (multiplicar)

Se abre al terminar el Bosque: aparece un cartel junto al campamento de Olma y, al pararse en él, se viaja a los Montes. El mapa es más alto que ancho: se entra por abajo y se sube hasta la cima entre rocas grandes que no se pisan. Desde los Montes se vuelve al bosque por el cartel de la entrada. En Aventura, la voz que «firma con un cero» le dijo al Gran Alud que lo multiplicara todo por cero (y Uni le contesta que él no es un cero). Los nombres son provisionales hasta que Luis los vea.

| Cap. | Título | Qué pasa |
|---|---|---|
| 1 | Las botas de saltos | Cima, la del refugio, pide 3 muelles para hacer botas de saltos: se consiguen devolviendo la chispa a criaturas de los Montes. Con las botas, Cima manda a probarlas en dos saltos de piedra del camino: se sube de piedra en piedra contando de n en n (#140). Al subirlos se abre el paso de los cristales. |
| 2 | Los cristales de hielo | Encender los 3 cristales de hielo del paso con combates. Con luz se ve el sendero a la cueva de Eco. |
| 3 | La cueva del Eco | Eco, la marmota que lo repite todo («repetir es como multiplicar»), pone 3 acertijos y abre su cueva, que sale a la cima. |
| 4 | El Gran Alud | Una bola de nieve enorme que baja rodando sin poder parar. Antes del combate se protege con un escudo de rocas: hay que subir dos veces por las piedras para romperlo, y lo roto se guarda (#141). Al calmarla se hace pequeña: era Bolita, que se queda en el refugio. |

Las habilidades nuevas (tablas del 2, 5 y 10; del 3 y 4; del 6 y 7; del 8 y 9; problemas de multiplicar) van detrás de las del Bosque en el currículo. Las criaturas son los multiplus (signo «×») y un problemus. Después del final, Cima, Eco y Bolita dan encargos. El gran hito es la Piedra de las Tablas: una losa con un «×» y 3 filas de 4 puntos grabados.

Las botas sirven también hacia atrás: en Pradera Uno (un saliente encima del lago) y en el Bosque (la copa de un árbol) hay piedras que solo se suben con ellas. Arriba hay un secreto con un tesoro para vestirse (una corona de margaritas y una de hojas). Sin botas, las piedras dicen que suben muy alto.

## Cuarta región: el Lago del Reparto (dividir)

Se abre al terminar los Montes: aparece un cartel junto al refugio de Cima y, al pararse en él, se baja al lago. El mapa tiene mucha agua: se cruza por pasarelas de madera entre islas y orillas, y el muelle de Remo entra en el lago. Desde el lago se vuelve a los Montes por el cartel de la entrada. En Aventura, la voz redonda que «firma con un cero» le dijo al Gran Remolino que girara sin parar para quedárselo todo, y Uni nota que cada vez está más cerca. Los nombres son provisionales hasta que Luis los vea.

| Cap. | Título | Qué pasa |
|---|---|---|
| 1 | La cesta del reparto | Remo, el barquero, pide 3 mimbres para tejer la cesta del reparto: se consiguen devolviendo la chispa a criaturas del lago. Con la cesta, Remo manda a abrir dos compuertas del muelle repartiendo peces en cestas a partes iguales (#167). Al abrirlas se llega a la cala. |
| 2 | Los farolillos de la cala | Encender los 3 farolillos de la cala con combates. Con luz se ve el camino a la gruta de Nácar. |
| 3 | La gruta de Nácar | Nácar, que colecciona conchas brillantes («repartir es dividir»), pone 3 acertijos y abre su gruta, que sale junto al remolino. |
| 4 | El Gran Remolino | Un remolino que da vueltas en mitad del lago y lo revuelve todo. Antes del combate se encierra entre dos compuertas: hay que abrirlas con dos repartos justos, y lo abierto se guarda aunque se salga (#168). Al calmarlo se hace pequeño: era Rizo, que se queda en el muelle. |

Las habilidades nuevas (repartir hasta 30, tablas al revés, dividir con resto, problemas de dividir) van detrás de las de los Montes en el currículo. Las criaturas son los repartus (signo «÷») y un problemus. Después del final, Remo, Nácar y Rizo dan encargos. El gran hito es el faro de la orilla.

La cesta sirve también hacia atrás: en el Bosque (un arroyo junto al campamento) y en los Montes (un ibón bajo el refugio) hay compuertas que solo se abren repartiendo. Detrás hay un secreto con un tesoro para vestirse (un pez de la suerte y un gorro de pescador). Sin cesta, la compuerta dice que hace falta la de Remo.

## Lo que ve el niño en todo momento

- **La misión actual** en una tarjeta arriba a la izquierda («Encuentra los 3 tablones · 1/3»).
- **Una flecha** que apunta hacia donde tiene que ir.
- **El pueblo en gris** que va recuperando el color capítulo a capítulo: el progreso se ve en el propio mundo.

## Reglas que la historia no puede romper

- Ninguna misión se puede saltar pagando ni viendo anuncios.
- Perder un combate no quita nada: ni tablones, ni cristales, ni monedas.
- Todo texto existe en castellano y catalán.
- Personajes y criaturas son propios; nada copiado de otros juegos.
