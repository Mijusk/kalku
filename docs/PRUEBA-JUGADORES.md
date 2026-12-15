# Prueba con jugadores simulados

Para ver qué falla, qué se entiende y qué se ve mal sin tener niños delante: unos «niños» simulados juegan a Kalku en un navegador de verdad (ordenador y móvil), pulsando lo que hay en pantalla. Claude mira sus capturas y escribe un informe.

No sustituye a jugar con niños de verdad: sirve para encontrar antes los fallos de pantalla, de navegación y los sitios donde uno se atasca.

## Cómo funciona

- `apps/game/scripts/jugador-simulado.mjs` es un niño. Se le dice su curso, su aparato (`ordenador`, `movil`, `movil-horizontal`), su nivel dentro del curso (`fuerte` o `justito`) y cuánto rato juega. Toca los botones, anda por el mapa tocando el suelo (o con las flechas en el ordenador), sigue la flecha del objetivo, elige hechizos en los duelos, contesta los ejercicios con el teclado de la pantalla y a veces abre la colección, el armario, la tienda, las misiones, el mapa o su casa.
- Acierta según su nivel: el fuerte, alrededor del 88 % a la primera; el justito, alrededor del 62 %, y a veces pide pista. Los errores son creíbles (se pasa por uno, se lía con las decenas…).
- Para saber la respuesta buena, cada pantalla con teclado la apunta en `window.kalkuRespuesta` (`apps/game/src/testHook.ts`). Eso solo existe con `npm run dev`: la web publicada no la apunta nunca.
- En cada pantalla nueva hace una captura y revisa: botones fuera de la pantalla, botones tapados, botones pequeños, letra pequeña, texto cortado, scroll de lado. Apunta también los atascos (mucho rato en la misma pantalla sin que cambie nada) y los errores de JavaScript.
- Todo se guarda en `prueba-jugadores/<curso>-<aparato>-<nivel>/` (capturas e `informe.json`). Esa carpeta no se sube a GitHub.
- `apps/game/scripts/prueba-jugadores.mjs` lanza los 24 niños de la fase 2 y junta los números en `prueba-jugadores/resumen.md`.

Comandos sueltos:

```bash
npm run dev                                                    # en una terminal
npm run jugador -w @kalku/game -- --curso 3 --aparato movil --nivel justito --minutos 6
npm run jugador -w @kalku/game -- --curso 3 --aparato ordenador --modo recorrido --minutos 8
npm run jugadores -w @kalku/game                               # los 24 de la fase 2
```

Para pasarse el juego **entero** deprisa: `--velocidad 4` (el juego va cuatro veces más rápido y el niño espera cuatro veces menos) y `--hasta-el-final 1` (juega hasta salvar la última región y apunta en `story` del informe cuándo llega a cada paso, con sus Cifras y su experiencia; cada 20 s deja `ahora.png` y una línea en la consola para seguirlo):

```bash
npm run jugador -w @kalku/game -- --curso 3 --aparato ordenador --velocidad 4 --hasta-el-final 1 --minutos 90
```

`--modo recorrido` pasa a propósito por todas las pantallas (fase 1); `--modo juego` juega libre (fase 2).

## El super prompt

Copia esto entero y pégalo en Claude Code, en el terminal, desde la carpeta de Kalku:

```text
Vamos a probar Kalku con jugadores simulados. Sigue docs/PRUEBA-JUGADORES.md.
Léete antes CLAUDE.md. Escríbeme en castellano sencillo.

Preparación
1. Instala si hace falta (npm install) y arranca el juego con `npm run dev` en
   segundo plano. Espera a que responda http://localhost:5173/.
2. Borra la carpeta prueba-jugadores/ de pruebas anteriores.

FASE 1: repaso a fondo con un solo niño de 3.º
3. Lanza el mismo niño (3.º, nivel fuerte, modo recorrido, 8 minutos) en los
   tres aparatos a la vez:
     npm run jugador -w @kalku/game -- --curso 3 --aparato ordenador --modo recorrido --minutos 8
     npm run jugador -w @kalku/game -- --curso 3 --aparato movil --modo recorrido --minutos 8
     npm run jugador -w @kalku/game -- --curso 3 --aparato movil-horizontal --modo recorrido --minutos 8
4. Mira TODAS las capturas de las tres carpetas, una a una, como si fueras un
   niño de 8 años y luego como si fueras su maestra. En cada pantalla pregúntate:
   - ¿Se ve entero? ¿Hay algo cortado, tapado, encima de otra cosa o fuera de la pantalla?
   - ¿Se lee bien? ¿Letra grande y redonda en números y botones? ¿Textos cortos?
   - ¿Se entiende qué hay que hacer y qué botón pulsar? ¿Se puede volver atrás?
   - ¿El móvil en vertical y en horizontal se ve tan bien como el ordenador?
   Cruza lo que ves con informe.json (layout, stuck, errors, notes). Los avisos
   automáticos pueden ser falsos: compruébalos en la captura antes de darlos por buenos.
5. Comprueba que el recorrido pasó por: inicio, curso, prólogo, crear
   personaje, prueba de nivel, mapa, duelo (hechizos y ejercicio), rescate,
   colección/álbum, misiones, armario, mapa grande, tienda, casa del corazón,
   mi casa y zona de adultos. Si alguna no salió, llega a ella a mano con un
   script de Playwright (window.kalkuGame existe en dev) y haz sus capturas en
   los tres aparatos.
6. Escribe prueba-jugadores/fase-1.md: lista de fallos ordenada por gravedad
   (🔴 impide jugar o se atasca, 🟠 se ve mal o confunde, 🟡 detalle), cada uno
   con la captura, el aparato y qué harías para arreglarlo. Al final, lo que
   está bien.
7. Arregla los fallos claros (los que no cambian el diseño ni las reglas de
   CLAUDE.md) en una rama y un PR, con `npm run check` en verde. Lo que sea una
   decisión de diseño, pregúntamelo en vez de cambiarlo.

FASE 2: 24 niños (empieza cuando acabe la fase 1, salvo que te diga que no)
8. Lanza los 24: 4 por curso de 1.º a 6.º; 2 con ordenador y 2 con móvil; en
   cada pareja, uno fuerte y otro justito para su curso:
     npm run jugadores -w @kalku/game -- --minutos 6 --a-la-vez 3
   Si tu ordenador va justo, baja --a-la-vez a 2.
9. Para cada niño, mira sus capturas y su informe.json y escribe un párrafo:
   cuánto ha avanzado (historia, rescates, duelos, inventario), si ha sabido
   moverse y navegar, dónde se ha atascado o liado, si el nivel de los
   ejercicios le iba bien (el objetivo es acertar entre el 70 % y el 85 %), y qué
   se le ha visto mal en su aparato.
10. Escribe prueba-jugadores/fase-2.md con:
    - una tabla de los 24 (curso, aparato, nivel, ejercicios, % a la primera,
      rescates, dónde acabó, atascos),
    - el párrafo de cada niño,
    - un resumen general: lo que falla a todos, lo que falla solo en móvil, lo
      que falla solo en los cursos pequeños o en los mayores, si el juego se
      adapta bien al fuerte y al justito, y qué falta en el juego,
    - una lista de mejoras ordenada por importancia.
11. Arregla los fallos claros en PRs (uno por tema) y propón como issues con
    /planificar lo que sea más grande.

Al terminar, dime en cinco líneas lo más importante y dónde están los informes.
```

## Qué mirar en los resultados

- **Atascos** (`stuck`): son lo más grave. Un niño que no sabe salir de una pantalla se va del juego.
- **% a la primera**: si el fuerte acierta mucho más del 85 % o el justito mucho menos del 70 %, el juego no se está adaptando bien (regla 4 de CLAUDE.md).
- **Problemas de pantalla** (`layout`): los que salen en muchos niños a la vez son los primeros que hay que arreglar.
- **Notas** (`notes`): cosas que el niño ha «pensado», como no encontrar un botón o no llegar andando a la tienda.

## Límites

- El niño simulado sabe dónde está el objetivo de la historia (lo mismo que señala la flecha), pero no lee los textos como un niño de verdad: si un texto confunde, lo tiene que ver Claude en las capturas.
- Algunos puzles de piezas los resuelve probando; un niño de verdad pensaría más.
- La partida empieza siempre desde cero (sin cuenta ni clase).

## Revisión con 18 niños y perfiles (13 dic 2026)

`apps/game/scripts/revision-ninos.mjs` lanza 3 niños por curso de 1.º a 6.º, cada uno con su forma de jugar (`--perfil`): **explorador** (abre menús, se sale del camino, personaliza mucho), **metódico** (sigue la flecha y lee los textos a la velocidad de su curso) y **despistado** (acierta menos, se distrae, toca al azar, se salta la historia y a veces contesta «Mal» a Uni). Los aparatos rotan (también `tablet` e `iphone`) y 6 juegan en catalán (`--idioma ca`). Cada `informe.json` guarda además las cuentas que le salieron (`exercises`), los textos que tuvo que leer (`dialogs`) y los corazones (`hearts`).

```bash
npm run dev
npm run revision -w @kalku/game -- --minutos 15 --a-la-vez 4
npm run revision -w @kalku/game -- --solo 3-arnau-metodico   # uno suelto
```

Las capturas quedan en `prueba-jugadores/revision/`. El informe de la primera revisión, con el debate de cuatro perfiles, está en la carpeta del proyecto `revision-ninos-simulados/`.
