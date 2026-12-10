# Sabias y sabios de los castillos

Guía para docentes y para quien toque el juego. 10 de diciembre de 2026.

En cada castillo de Kalku hay el retrato de una persona real de la historia de las matemáticas. Son once, una por sitio del curso de 3.º (los nueve castillos, la Sala de los Autómatas y la Torre del Reloj), y siete son mujeres. El Decret 175/2022 pide dar a conocer lo que han aportado las mujeres a las matemáticas; por eso son la mitad o más.

La lista la revisa Paula, la profesora del piloto. Las fuentes de cada dato y las dudas abiertas están en la carpeta del proyecto (`matematicos-3/matematicos.md`) y la reunión que decidió cómo salen en el juego, en `debate-matematicos/debate.md`.

## Cómo salen en el juego

1. **Al entrar por primera vez en el castillo**, su retrato cobra vida y se presenta en dos o tres globos cortos, con voz y con «Saltar». Al acabar, el niño gana su **cromo** para el álbum.
2. **En el plano del castillo** hay una tarjeta con su retrato para volver a escucharlo. Esa vez también dice **un truco para el Guardián**.
3. **En el salón del trono**, junto al punto débil del Guardián, sale su retrato pequeño con el truco. Es lo último que se lee antes del duelo.
4. **En el álbum**, la página «Sabias y sabios» tiene un cromo por cada castillo que ya existe. La ficha dice su oficio de verdad, de dónde era, cuándo vivió, por qué es importante, lo que le contó (marcado «Es verdad», con la fuente escrita) y el truco del castillo. Hay un botón para que lo lea en voz alta.

De 5 a 8 años se presenta con lo esencial (dos globos); de 8 a 12 añade uno o dos más. Conocerla no da ventaja en el combate ni suma dominio ni Cifras. Se guarda solo qué personas ha conocido el niño (una lista de ids dentro del progreso que ya se guardaba): ningún dato personal nuevo.

## Las reglas que se han seguido

- **Nada inventado.** En primera persona solo dicen hechos de su vida que están en una fuente seria. No se les ponen gustos, opiniones ni sentimientos que nadie escribió.
- **Lo que pasó después de su vida lo cuenta Uni**, el guía del niño: que el libro de Casamayor es el primero de ciencias de una mujer en España, que de al-Juarismi vienen las palabras «algoritmo» y «álgebra», que Lovelace escribió uno de los primeros programas.
- **El truco es del castillo, no suyo.** Se presenta como «un truco para el Guardián», al nivel de lo que pregunta hoy ese Guardián. Solo se une a su historia cuando es verdad (el ábaco de columnas de Gerberto).
- **Sin muertes ni violencia y sin leyendas contadas como verdad.**
- **Dibujos propios.** De casi ninguna se conoce la cara, así que no se copia ningún retrato. Todas tienen la misma cara que el resto de personajes de Kalku; se reconocen por el pelo, la ropa de su época, el tono de piel y un objeto suyo de verdad, sin rasgos exagerados.
- **Se nombra a todas por el apellido**, como a ellos (Lovelace, no «Ada»), o por el nombre por el que se las conoce cuando no hay apellido (Hipatia, Ahmes, Gerberto).

## Las once

| Sitio | Persona | Oficio y época | Su objeto en el cromo | En el juego |
| --- | --- | --- | --- | --- |
| Castillo de las Sumas | María Andresa Casamayor | Maestra, Zaragoza, 1720–1780 | Su libro de cuentas | Sí |
| Torre de las Restas | al-Juarismi | Matemático y astrónomo, Bagdad, hacia 780–850 | Su libro de «completar y equilibrar» | Sí |
| Castillo de las Decenas (las Cifras en el guion de 3.º) | Gerberto de Aurillac | Monje y profesor, Francia y Cataluña, hacia 946–1003 | Su ábaco de columnas | Sí |
| Fortaleza de las Tablas | Wang Zhenyi | Astrónoma y matemática, China, 1768–1797 | Un eclipse de luna | Sí |
| Palacio del Reparto | Maria Gaetana Agnesi | Matemática, Milán, 1718–1799 | Los dos tomos de su libro | Sí |
| Molino de los Trozos | Ahmes | Escriba, Egipto, hacia 1550 a. C. | El papiro Rhind | Cuando exista el castillo |
| Castillo de la Balanza | Hipatia | Matemática y astrónoma, Alejandría, hacia 355–415 | El tubo para pesar líquidos | Cuando exista el castillo |
| Castillo de los Espejos | Sophie Germain | Matemática, París, 1776–1831 | Una placa con figuras de arena | Cuando exista el castillo |
| Observatorio de las Nubes | Florence Nightingale | Enfermera y estadística, Inglaterra, 1820–1910 | Su gráfico de colores | Cuando exista el castillo |
| Sala de los Autómatas | Ada Lovelace | Matemática, Londres, 1815–1852 | Una tarjeta perforada | Cuando exista la sala |
| Torre del Reloj | Christiaan Huygens | Científico, Países Bajos, 1629–1695 | Su reloj de péndulo | Cuando exista la torre |

Los textos de cada una (es y ca) están en `packages/content/src/scholars.ts`, y los dibujos en `packages/art/src/scholars.ts`. Las seis que aún no tienen sitio ya están escritas y dibujadas: salen solas cuando se construya su castillo.

### Los trucos de los castillos de hoy

Los castillos del juego son todavía los del hito 11, de números más pequeños que el guion de 3.º. Por eso el truco va a su nivel; cuando el castillo suba a 3.º, se cambia por el de la lista de Paula.

| Castillo | Truco que da |
| --- | --- |
| Sumas (hasta 20) | Si te pasas de 10, completa primero la decena: 8 + 5 es 8 + 2 + 3, que son 13. |
| Restas (hasta 20) | Para 15 − 7, piensa cuánto le falta a 7 para llegar a 15 (3 hasta el 10 y 5 más, 8) y comprueba sumando. |
| Decenas (hasta 100) | Cada cifra vale según su columna: en 47, el 4 vale 4 decenas. Suma decenas con decenas y unidades con unidades. |
| Tablas | Si no te sabes una tabla, pártela en dos que sí: 7 × 6 es 5 × 6 más 2 × 6, 42. |
| Reparto | Dividir es la tabla al revés; lo que sobra es el resto y siempre es menor que las partes. |

## Fuentes

| Persona | Fuentes | Qué tan segura |
| --- | --- | --- |
| Casamayor | [arXiv, «Soñando con números»](https://arxiv.org/pdf/1901.07389) · [el libro en la BNE](https://bne.es/sites/default/files/repositorio-archivos/Andresa_Casamayor_Tyrocinio.pdf) | Segura |
| al-Juarismi | [MacTutor](https://mathshistory.st-andrews.ac.uk/Biographies/Al-Khwarizmi/) | Segura |
| Gerberto | [MacTutor](https://mathshistory.st-andrews.ac.uk/Biographies/Gerbert/) · [MAA](https://www.maa.org/book/export/html/116479) | Segura (Vic); Ripoll, solo probable |
| Wang Zhenyi | [Wikipedia, que cita a Peterson (2000)](https://en.wikipedia.org/wiki/Wang_Zhenyi_(astronomer)) · [Universidad de Edimburgo](https://blogs.ed.ac.uk/mathematics/2025/02/04/astronomy-week-2025-honouring-the-life-and-legacy-of-wang-zhenyi/) | La menos comprobada: solo se cuenta lo seguro |
| Agnesi | [MacTutor](https://mathshistory.st-andrews.ac.uk/Biographies/Agnesi/) | Segura |
| Ahmes | [Museo Británico](https://www.britishmuseum.org/explore/highlights/highlight_objects/aes/r/rhind_mathematical_papyrus.aspx) · [Wikipedia (Chace, Clagett)](https://en.wikipedia.org/wiki/Rhind_Mathematical_Papyrus) | Segura |
| Hipatia | [Carta 15 de Sinesio (Livius)](https://www.livius.org/sources/content/synesius/synesius-letter-015/) | Segura |
| Germain | [MacTutor](https://mathshistory.st-andrews.ac.uk/Biographies/Germain/) · [Live Science](https://www.livescience.com/physics-mathematics/mathematics/science-history-sophie-germain-first-woman-to-win-frances-prestigious-grand-mathematics-prize-is-snubbed-when-tickets-to-award-ceremony-are-lost-in-the-mail-jan-9-1816) | Segura |
| Nightingale | [MacTutor](https://mathshistory.st-andrews.ac.uk/Biographies/Nightingale/) | Segura |
| Lovelace | [National Geographic](https://www.nationalgeographic.com/history/history-magazine/article/this-countess-of-computing-wrote-the-first-computer-program) · [MacTutor](https://mathshistory.st-andrews.ac.uk/Biographies/Lovelace/) | Segura |
| Huygens | [APS News](https://www.aps.org/apsnews/2017/06/huygens-patents-first-pendulum-clock) · [su carta de 1665 (DBNL)](https://dbnl.org/tekst/huyg003oeuv05_01/huyg003oeuv05_01_0138.php) | Segura |

Dentro del juego la fuente sale escrita, sin enlace: no se manda a los niños a internet desde el álbum.

## Lo que se ha dejado fuera a propósito

- **Hipatia:** su muerte violenta, que es lo más conocido de ella. Se cuenta su escuela y la carta de su alumno Sinesio.
- **Sophie Germain:** la historia de que se enamoró de las matemáticas leyendo cómo murió Arquímedes (violenta) y la de que sus padres le quitaban la luz y la ropa (sin fuente).
- **Florence Nightingale:** que sus gráficos contaban los soldados muertos en la guerra de Crimea. Se dice que servían para que los hospitales curaran más.
- **Gerberto:** que llegó a papa (Paula decide si se cuenta) y las leyendas de mago, que son de siglos después. De Ripoll solo se dice «seguramente».
- **Wang Zhenyi:** el eclipse montado en casa con una lámpara, una mesa y un espejo, porque solo lo cuentan biografías modernas sin la fuente original.
- **Agnesi:** la «bruja de Agnesi» (un error de traducción que confunde) y el discurso en latín que no escribió ella.
- **al-Juarismi:** que «inventó el cero» o fue «el primero en todo».
- **Ada Lovelace:** «la primera programadora», que se discute; se dice «uno de los primeros programas». Tampoco quién era su padre.

## Ideas para la clase

- **Después de cada castillo:** «¿Quién vivía en el retrato? ¿Qué hizo?». El álbum tiene su ficha y la lee en voz alta.
- **Línea del tiempo:** de Ahmes (hace unos 3.500 años) a Nightingale y Lovelace (siglo XIX). Los cromos se pueden ordenar por épocas.
- **Mapa:** Egipto, Bagdad, Vic y Zaragoza, Milán, París, Londres, China… Las matemáticas las ha hecho gente de todas partes.
- **Coeducación:** siete de once son mujeres, y varias tuvieron que firmar con nombre de hombre (Casamayor, Germain). Es un buen tema para hablar en clase.

## Suplentes

Si Paula quiere cambiar a alguien, estos tres tienen anécdota comprobada (detalles en la lista de Paula): **Brahmagupta** para las Tablas (en lugar de Wang Zhenyi), **Mary Somerville** para el Observatorio (en lugar de Nightingale) y **Sofía Kovalévskaya** para la Torre del Reloj (en lugar de Huygens). Cambiar a una persona es cambiar su ficha en `scholars.ts` y su dibujo en `packages/art/src/scholars.ts`; los tests comprueban que siguen siendo la mitad o más mujeres y que cada castillo tiene a alguien.

## Para quien añada un castillo

Un castillo nuevo en `castles.ts` necesita su sabia o sabio: el test `validateScholars` falla si falta. Si el castillo es uno de los del guion, su persona ya está escrita con un sitio provisional (`PLANNED_PLACES` en `scholars.ts`): basta con poner en su `place` el id del castillo nuevo y quitar el sitio provisional.

## Pendiente

- **Paula** tiene que dar el visto bueno a la lista (11 dudas en su documento, más las del juego).
- **El catalán** de todos los textos lo tiene que revisar una maestra nativa, sobre todo «al-Khwarazmí», «Gerbert d'Orlhac», «Hipàtia» y «Sinesi».
