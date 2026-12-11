# Kalku y el currículo oficial

Qué parte del currículo oficial de Matemáticas trabaja Kalku, para poder presentarlo a un colegio con honestidad. Los datos están en [`packages/content/src/curriculum.ts`](../packages/content/src/curriculum.ts); este fichero lo resume. Investigación completa: [doc del currículo](https://claude.ai/artifact/CvwUNLHaGL4Jb5mie8jr2o).

## Cómo funciona el currículo

- El **Estado** fija un mínimo ([Real Decreto 157/2022](https://www.boe.es/boe/dias/2022/03/02/pdfs/BOE-A-2022-3296.pdf)) y cada **comunidad** escribe el suyo encima. En Cataluña es el [Decret 175/2022](https://www.sindicat.net/wp-content/uploads/2023/05/decret175_annex_2_Matematiques.pdf) (annex 2, Matemàtiques).
- Va por **ciclos de dos cursos** (inicial 1.º–2.º, medio 3.º–4.º, superior 5.º–6.º), no por curso. Qué va en 1.º y qué en 2.º lo decide cada centro (lo puede decir en su [temario](TEMARIO.md)).
- Hay **saberes** (lo que se aprende), **criterios de evaluación** numerados por competencia (1.1, 2.1…) y ocho **competencias específicas**.
- Están los dos, con los **criterios de los tres ciclos** y los **saberes del sentido numérico** de los ciclos inicial y medio (el superior no lo trabaja Kalku). Cataluña: annex 2 leído entero. Estatal: anexo II del RD 157/2022 leído de una copia completa de esa parte.
- En el informe, los criterios de un ciclo que no es el inicial llevan delante su ciclo: «CM 4.3» (cicle mitjà) o «C2 3.1» (segundo ciclo).
- Los códigos de los criterios son los oficiales. Los textos largos están resumidos; el oficial está en la norma.

## Bloques de Kalku → currículo de Cataluña (ciclo inicial)

| Bloque de Kalku | Habilidades | Saberes (sentido numérico) | Criterios |
| --- | --- | --- | --- |
| Cálculo mental hasta 20 | sumas y restas hasta 10 y hasta 20, sin y con llevada | Càlcul mental fins al 199 (rang 1–20); relacions entre suma i resta | 2.1, 5.1 |
| Números hasta 199 | `tens-units` (hasta 99); contar hasta 199 (después, antes, de 10 en 10); comparar hasta 199 | Lectura, composició i descomposició; base deu; representació (el 10); comptatge fins al 199; comparació i ordenació | 1.2, 5.1 |
| Euros | juntar monedas y billetes y pagar (hasta 50 €) | Sistema monetari europeu (monedes i bitllets fins a 50 €) | 1.1, 5.2 |
| Sumas y restas hasta 100 | sumas y restas hasta 100, sin y con llevada | Suma i resta en situacions contextualitzades; base deu | 2.1, 5.1 |
| Problemas | problemas hasta 10 y hasta 100, y de multiplicar | Suma i resta en context; estimacions raonades; les quatre operacions (cicle mitjà) | 1.1, 2.1, 2.3 |
| Tablas de multiplicar (ciclo medio) | tablas del 2, 5 y 10; del 3 y 4; del 6 y 7; del 8 y 9 | Construcció de les taules de multiplicar; càlcul mental; relacions entre operacions (cicle mitjà) | CM 4.3, CM 5.1 |

Con contar, comparar y euros (1 dic 2026), Kalku cita **todos los saberes del sentido numérico del ciclo inicial**. **Aún no** trabaja medida, geometría, álgebra ni estadística, y el informe lo dice. Las reglas del juego (fallar no quita nada, sin reloj) encajan con el criterio 7.2: «veure l'error com una oportunitat d'aprenentatge».

## Bloques de Kalku → currículo estatal (primer ciclo)

| Bloque de Kalku | Saberes (A. Sentido numérico) | Criterios |
| --- | --- | --- |
| Cálculo mental hasta 20 | Estrategias de cálculo mental hasta 999; relaciones entre la suma y la resta | 2.1, 5.1 |
| Números hasta 199 | Lectura, composición y descomposición; base diez; representación de una cantidad; conteo; comparación y ordenación | 1.2, 5.1 |
| Euros | Sistema monetario europeo | 1.1, 5.2 |
| Sumas y restas hasta 100 | Suma y resta con flexibilidad y sentido; base diez | 2.1, 5.1 |
| Problemas | Suma y resta en contexto; estimaciones razonadas | 1.1, 2.1, 2.2 |
| Tablas de multiplicar | Construcción de las tablas; cálculo mental; relaciones entre multiplicación y división (segundo ciclo) | C2 3.1, C2 5.1 |

**Alcance** según el estatal: pide números hasta 999 y billetes hasta 100 € en el primer ciclo; Kalku cuenta y compara hasta 199 y paga hasta 50 € (lo que pide Cataluña). El bloque lo dice en su alcance.

En el panel del docente, «Currículo oficial» enseña el informe con los criterios de Cataluña y un botón lo cambia al estatal (y al revés).

**La frase para presentar:** «Kalku trabaja el sentido numérico del ciclo inicial del Decret 175/2022 y del RD 157/2022, y cada ejercicio está ligado a sus criterios de evaluación». No decir que cubre todas las matemáticas.

## El jefe como prueba de bloque

Cada jefe de región empieza con una **prueba de 12 preguntas** que mezcla todas las habilidades de la región (`content/bossExam.ts`). En los Montes, el escudo de rocas del Gran Alud va antes y aparte: no cuenta para la prueba.

- Solo cuenta acertar **al primer intento y sin pista**. El tiempo nunca cuenta.
- Nota para el adulto: 90 % o más **excelente**, 75–89 % **notable**, 50–74 % **satisfactorio**, menos **«todavía no»**. Es evidencia orientativa: la nota la pone el docente.
- Lo que ve el niño: de 1 a 3 estrellas (3 desde el 75 %, 2 desde el 50 %) y un ánimo («¡Lo que mejor te sale: sumas y restas hasta 100!»). Sin números, sin comparar con nadie.
- Repetir nunca baja nada: se guarda la mejor marca de cada región.
- Cada respuesta de la prueba llega al servidor con su marca (`exam_id`, `exam_region`, `exam_index` en `answers`), validada como las demás.

## Informe por criterio para el docente

En el panel de la clase, «Currículo oficial» enseña una tabla alumnos × bloques, con los criterios de cada bloque en la cabecera. Cada casilla dice el nivel (excelente, notable, satisfactorio, todavía no), el porcentaje y cuántas acertó a la primera, de la **última prueba** de cada región. Si no hay prueba, «aún no practicado». Debajo, lo que Kalku aún no trabaja. Se puede imprimir.

Desde el 11 dic (#267) el docente ve las palabras oficiales de Esfer@: AE · Assoliment excel·lent, AN · Assoliment notable, AS · Assoliment satisfactori y NA · No assoliment (en castellano, Logro excelente / notable / satisfactorio / No logro, con los mismos códigos). Sin prueba es «—», nunca NA. Debajo, la tabla «Para Esfer@» con solo los códigos, para copiarla. La familia sigue viendo la escala amable («Todavía no») y una frase de esfuerzo. Las mismas 12 preguntas de cada Guardián se pueden imprimir con su plantilla en `/papel` (Guardián en papel, #266).

Lo lee `class_exams(p_class)` en el servidor: solo números agregados por alumno, prueba y habilidad, y solo su docente o la dirección del centro.

## Prueba de clase que lanza el docente

En la misma vista «Currículum», el docente pulsa «Lanzar prueba» de una región. Durante 20 minutos (es un rato de clase, `start_class_exam`), el **siguiente combate normal** de cada alumno empieza con la prueba de esa región: las mismas 12 preguntas que la del jefe, con las mismas reglas de nota. Al acabar, el niño ve sus estrellas de «Prueba de clase» y el docente lo ve en la tabla (sale como cualquier prueba de esa región).

- Se hace **una vez por rato** en cada aparato. Si el docente lanza otra, se puede volver a hacer; el informe se queda con la última.
- Mientras dura la prueba la criatura no se escapa ni se rinde: el niño nunca baja de un corazón, la criatura aguanta con 1 de vida y no se ofrece rescatarla hasta la pregunta 12. Así todos llegan al final. Luego el combate sigue como siempre.
- La prueba es la misma para toda la clase porque el docente la elige a sabiendas (decisión de Luis: «aún no practicado» es para lo que no ha hecho; aquí sí lo hace).
- Al terminar, el rato sigue con la primera habilidad de la región, a su nivel (`classSessionSkill`).

## Informe para la familia

En «Familia», cada hijo tiene un botón «Currículo»: la misma tabla del docente, solo de su hijo, en una lista por bloque, con el cambio entre Cataluña y estatal y para imprimir. Lo lee `family_exams(p_child)`, que solo responde al adulto de su familia y solo da números por prueba y habilidad. Es parte del plan Familia (4,99 €/mes o 39,99 €/año); en el piloto está abierto porque aún no hay pagos.

## Añadir algo

- **Una habilidad nueva:** ponla en un bloque de `CURRICULUM_BLOCKS` (o crea uno con sus saberes y criterios). Un test falla si alguna habilidad no tiene bloque.
- **Una región nueva:** añade sus habilidades a `BOSS_EXAM_SKILLS`. Un test falla si una región no tiene prueba.
- **Otro currículo (estatal u otra comunidad):** nuevos criterios y saberes con su prefijo (`es.`…), y los bloques citan los dos.
