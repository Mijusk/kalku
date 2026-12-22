# Castillos por dentro

Cómo es un castillo cuando se anda por dentro y qué reglas tiene que cumplir su plano. Lo decidió un debate de tres (diseño de niveles, educación y una persona creativa) el 10 de diciembre de 2026, a partir de la idea de Luis: «un mapa dentro del castillo, ir consiguiendo llaves y que se abran puertas que desbloquean secciones». El acta está en la carpeta del proyecto (`debate-castillo-dentro/debate.md`) y el porqué, en [DECISIONS.md](DECISIONS.md).

## Qué ve el niño

- **Se entra andando.** El vestíbulo está despierto; el resto del castillo duerme bajo la **manta del Borrón**: una capa gris que respira un píxel, con «Zz» sobre lo que duerme.
- **Cada llave abre la sección siguiente.** La llave vuela a su cerradura, la cámara va a la puerta, la puerta se abre con el verbo de su castillo, la cerradura del trono se enciende y cuenta, y la manta se levanta. Es un solo momento: 1,5 s la primera llave de un castillo y 1 s las demás. Un toque lo salta.
- **Siempre se lee igual.** La primera llave está a la izquierda de la entrada y las demás siguen las agujas del reloj alrededor del trono. En la torre y las terrazas, cada llave está más arriba que la anterior y el trono arriba del todo. Una alfombra va de la entrada al trono y al Guardián.
- **Cada castillo tiene su forma y su verbo de abrir:**

  | Castillo | Forma | Se abre con | Cosa contable | Cerraduras del trono |
  | --- | --- | --- | --- | --- |
  | Sumas | anillo alrededor del trono | puertas | ramos de flores | 1, 2, 3, 4 |
  | Restas | torre que se estrecha al subir | rastrillos | escalones | 3, 2, 1, 0 |
  | Decenas | galería del trono con dos filas de diez columnas | puentes | cajas de diez bellotas | 10, 20, 30, 40 |
  | Tablas | terrazas en zigzag | escalas | bancales en filas | 3, 6, 9, 12 |
  | Reparto | islas con canales | compuertas | gotas en canales | 3, 6, 9, 12 |

- **Una cosa contable por sección.** Dormida no tiene número; al abrirse su sección recupera el número en una etiqueta de letra clara. Al tocarla salta y dice su número (dormida dice «Zz… El Borrón se comió sus números.»).
- **La pista la dibuja.** En un castillo, cuando la cuenta es del tipo de su cosa contable y se pide el resultado, la pista enseña el dibujo (dos ramos, escalones tachados, cajas de diez y sueltas, filas de un bancal, gotas y canales vacíos). En Brote sale desde la primera pista y en Aventura desde la segunda. El dibujo nunca enseña la respuesta.
- **Botón «Ir»** (64 px, abajo a la derecha, para todas las edades): el personaje anda solo hasta lo que toca y Uni vuela delante.
- **Volver otro día:** «Lo que llevas despertado» (menos de 2 s, se salta) y se aparece al principio de la sección que toca, a 20 casillas o menos de lo siguiente.
- **Cerraduras del trono como un dado** (2 × 2) en el HUD y en la puerta del trono. Al encenderse, cuentan; con la última, Uni dice la frase del castillo.
- **Público en el trono:** quienes dieron las llaves (menos la puerta que habla) miran al Guardián. Nunca reaccionan a un fallo; solo celebran cuando el niño gana.
- **Para clase:** el panel solo se abre con quien lleva el «!» o al tocar; la zona de toque es de 3 × 3 casillas; al chocar con alguien sale un globo pequeño; en el plano, las salas cerradas llevan el candado con su símbolo.
- **Una llave cabe en una sesión de clase:** como mucho `KEY_SESSION_MAX` cuentas (12), lo comprueba un test.

## El plano como texto

Cada castillo tiene su plano en `packages/content/src/castlePlans.ts`: una fila por string y una letra por casilla. La leyenda completa está en el comentario de ese fichero. Lo importante:

- `#`, `t`, `w`: muro, muro con antorcha, muro con ventana.
- `.`, `=`, `^`: suelo, alfombra y escalones (se pisan). `~`, `o`, `*`: agua, columna y maceta (no se pisan).
- `E` entrada (abajo), `P` portero, `S` cuadro de la sabia o el sabio, `T` puerta del trono, `G` Guardián, `n` nota de Nora.
- `1`–`4`: lo que abre cada llave, en el orden de las salas del castillo. `a`–`d`: quien da cada llave (la puerta que habla no lleva letra: es su propia puerta).
- `m`: la cosa contable de la sección. Varias `m` seguidas son una sola más ancha.

Además del dibujo, cada plano dice cómo se lee (`clockwise` o `up`), qué abre las secciones, cuál es su cosa contable, cuántas cosas hay en cada sección (`counts`, del vestíbulo al trono), lo que cuentan las cerraduras (`locks`) y la frase de la última cerradura (`locksLine`, en castellano y catalán).

Las secciones no se escriben: se calculan. La sección `k` es lo que se alcanza desde la entrada con las puertas `0` a `k-1` abiertas. El trono es la última.

## Reglas que comprueba el test

`validateCastleInside` (en `packages/content/src/castleInside.ts`) devuelve un error por cada regla que rompe un plano. El test `packages/content/test/castleInside.test.ts` la pasa a todos los castillos.

- El borde está cerrado salvo la entrada, y se puede entrar.
- A quien da cada llave se llega desde su sección; cada puerta abre una sección nueva; al Guardián se llega por la puerta del trono; el portero y el cuadro están en el vestíbulo.
- La lectura fija: la primera llave a la izquierda de la entrada; en `up`, cada llave más arriba; en `clockwise`, las llaves siguen las agujas del reloj sin dar más de una vuelta y la puerta del trono se ve desde la entrada.
- La alfombra une la entrada, la puerta del trono y el Guardián.
- Desde cada llave se ve lo que abre, y la última puerta da junto al trono, no junto a la entrada.
- Hay una cosa contable en cada sección, su número cabe en el dibujo y tiene tantas `m` como necesita.
- Hay tantos números de cerradura como llaves para el trono.
- Andar poco: 20 casillas como mucho por tramo y todo el castillo en menos de 20 s (150 ms por casilla). Al volver otro día, se aparece a 20 casillas o menos de lo que toca.
- Cada sección cabe entera en una pantalla (30 × 17 casillas).

## Añadir un castillo

1. Escribe su plano en `CASTLE_PLANS` con la forma que pida su bloque y un verbo de abrir propio.
2. Elige su cosa contable de las que dibuja `packages/art/src/castleInside.ts` (o añade una nueva allí con su test y su dibujo de pista en `castleMotifHint.ts` y `apps/game/src/ui/motifHint.ts`).
3. Pasa `npm test`: si algo no cumple, el mensaje dice qué y dónde.

## Para después y descartado

- **Para después:** el Tachón que huye (solo la cuarta puerta), las huellas de Nora, esquinas de toque en Aventura, la torre con pisos de verdad y castillos con dos alas.
- **Descartado:** bloques que se empujan, palancas, laberintos, oscuridad, carteles que hay que leer, monedas por el suelo y un «Ir» que dependa de la edad. (Los laberintos, solo dentro de los castillos: la entrada del juego sí tiene uno desde el 22 dic 2026, porque lo pidió Luis; ver `DECISIONS.md`.)
