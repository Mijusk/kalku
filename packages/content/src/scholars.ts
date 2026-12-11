import { SCHOLAR_IDS, type ScholarId } from '@kalku/art';
import type { Localized } from '@kalku/exercises';
import { CASTLES, getCastle } from './castles.js';
import type { Band } from './story/scenes.js';

/**
 * Sabias y sabios de los castillos (docs/SABIOS.md; lista y fuentes revisadas
 * con Paula, la profesora del piloto, en /mnt/project-files/matematicos-3/).
 *
 * Una persona real de la historia de las matemáticas por sitio del curso:
 * los nueve castillos, la Sala de los Autómatas y la Torre del Reloj. En el
 * castillo hay un retrato suyo que cobra vida: la primera vez se presenta, te
 * da su cromo para el álbum y, en el salón del trono, te recuerda un truco
 * para el Guardián. Escucharla no da ventaja en el combate ni suma dominio.
 *
 * Reglas (acta del 10 dic, /mnt/project-files/debate-matematicos/debate.md):
 * - Nada inventado. En primera persona (`self`), solo hechos de su vida que
 *   están en la fuente; sin gustos, opiniones ni sentimientos que no estén
 *   escritos. Lo que pasó después de su vida lo dice Uni (`uni`).
 * - El truco es del castillo, no suyo: se presenta como «un truco para el
 *   Guardián». Va al nivel de lo que pregunta hoy ese Guardián.
 * - Sin muertes ni violencia. Sin leyendas contadas como verdad.
 * - Nombre corto por apellido para todos (o el nombre por el que se la conoce
 *   cuando no hay apellido), nunca el nombre de pila solo para las mujeres.
 * - Los textos en catalán están pendientes de que los revise una maestra nativa.
 */

/** Ids de los combos del cuaderno de trucos (`gadgets.ts`, hilo de los artilugios). */
export type ScholarComboId = 'tiza-espejo' | 'ida-vuelta' | 'aguacero' | 'borron-cuenta-nueva' | 'cifra-a-cifra' | 'otra-mitad' | 'balanza-tiza' | 'doce-en-punto' | 'pizarra-llena';

export const SCHOLAR_COMBO_IDS: readonly ScholarComboId[] = ['tiza-espejo', 'ida-vuelta', 'aguacero', 'borron-cuenta-nueva', 'cifra-a-cifra', 'otra-mitad', 'balanza-tiza', 'doce-en-punto', 'pizarra-llena'];

export interface ScholarLine {
  /** `self`: la persona, en primera persona (solo lo que hizo en vida). `uni`: Uni, para lo que vino después. */
  who: 'self' | 'uni';
  text: Localized;
  /** Solo en Aventura (8–12 años). En Brote se presenta con lo esencial. */
  older?: boolean;
}

export interface ScholarSource {
  /** Nombre de la fuente, tal como se enseña en la ficha (sin enlace dentro del juego). */
  name: Localized;
  /** Enlace, solo para la guía de docentes. */
  url: string;
}

export interface ScholarDefinition {
  id: ScholarId;
  /** Dónde está: el id de un castillo de `CASTLES` o de un sitio aún por construir (`PLANNED_PLACES`). */
  place: string;
  name: Localized;
  /** Nombre corto para el cromo: el apellido, o el nombre por el que se la conoce. */
  short: Localized;
  woman: boolean;
  /** Su oficio de verdad (maestra, escriba, enfermera…). */
  job: Localized;
  /** De dónde era o dónde trabajó. */
  from: Localized;
  /** Cuándo vivió, como lo escribiría un libro de texto. */
  years: Localized;
  /** Por qué es importante, en una frase, para la ficha del álbum. */
  fact: Localized;
  /** Su presentación en el castillo, en globos cortos. */
  lines: readonly ScholarLine[];
  /** Un truco para el Guardián de su sitio, al nivel de lo que pregunta. */
  tip: Localized;
  sources: readonly ScholarSource[];
  /** `firm`: todo está en una fuente seria. `weak`: fuentes modernas de segunda mano (se dice en la guía). */
  certainty: 'firm' | 'weak';
  /** Pistas de combo que da en su sitio (cuaderno de trucos). */
  comboHints?: readonly { combo: ScholarComboId; text: Localized }[];
}

/** Sitios del curso de 3.º que aún no están en el juego: sus sabios salen solos cuando se construyan. */
export const PLANNED_PLACES: Readonly<Record<string, Localized>> = {
  'molino-trozos': { es: 'Molino de los Trozos', ca: 'Molí dels Trossos' },
  'castillo-mercado': { es: 'Castillo del Mercado', ca: 'Castell del Mercat' },
  'castillo-espejos': { es: 'Castillo de los Espejos', ca: 'Castell dels Miralls' },
  'observatorio-nubes': { es: 'Observatorio de las Nubes', ca: 'Observatori dels Núvols' },
  'sala-automatas': { es: 'Sala de los Autómatas', ca: 'Sala dels Autòmats' },
  'torre-reloj': { es: 'Torre del Reloj', ca: 'Torre del Rellotge' },
};

const L = (es: string, ca: string): Localized => ({ es, ca });
const self = (es: string, ca: string, older = false): ScholarLine => ({ who: 'self', text: L(es, ca), ...(older ? { older: true } : {}) });
const uni = (es: string, ca: string, older = false): ScholarLine => ({ who: 'uni', text: L(es, ca), ...(older ? { older: true } : {}) });

const MACTUTOR = (slug: string): ScholarSource => ({ name: L('MacTutor, Universidad de St Andrews', 'MacTutor, Universitat de St Andrews'), url: `https://mathshistory.st-andrews.ac.uk/Biographies/${slug}/` });

export const SCHOLARS: readonly ScholarDefinition[] = [
  {
    id: 'casamayor',
    place: 'castillo-sumas',
    name: L('María Andresa Casamayor', 'Maria Andresa Casamayor'),
    short: L('Casamayor', 'Casamayor'),
    woman: true,
    job: L('Maestra', 'Mestra'),
    from: L('Zaragoza (España)', 'Saragossa (Espanya)'),
    years: L('1720–1780', '1720–1780'),
    fact: L('Escribió el primer libro de ciencias publicado por una mujer en España.', 'Va escriure el primer llibre de ciències publicat per una dona a Espanya.'),
    lines: [
      self('¡Hola! Soy María Andresa Casamayor. Hace casi 300 años fui maestra de niñas en Zaragoza.', 'Hola! Soc Maria Andresa Casamayor. Fa gairebé 300 anys vaig ser mestra de nenes a Saragossa.'),
      self(
        'Con 17 años publiqué un libro para aprender a sumar, restar, multiplicar y dividir. Lo firmé con un nombre de chico, hecho con las letras del mío cambiadas de sitio.',
        'Amb 17 anys vaig publicar un llibre per aprendre a sumar, restar, multiplicar i dividir. El vaig signar amb un nom de noi, fet amb les lletres del meu canviades de lloc.',
      ),
      uni('¡Es el primer libro de ciencias que publicó una mujer en España! Solo se conserva un ejemplar, en la Biblioteca Nacional.', 'És el primer llibre de ciències que va publicar una dona a Espanya! Només se’n conserva un exemplar, a la Biblioteca Nacional.', true),
    ],
    tip: L('Si te pasas de 10, completa primero la decena: 8 + 5 es 8 + 2 + 3, que son 13.', 'Si et passes de 10, completa primer la desena: 8 + 5 és 8 + 2 + 3, que fan 13.'),
    sources: [
      { name: L('«Soñando con números: María Andresa Casamayor (1720-1780)», arXiv', '«Soñando con números: María Andresa Casamayor (1720-1780)», arXiv'), url: 'https://arxiv.org/pdf/1901.07389' },
      { name: L('Biblioteca Nacional de España (el libro escaneado)', 'Biblioteca Nacional d’Espanya (el llibre escanejat)'), url: 'https://bne.es/sites/default/files/repositorio-archivos/Andresa_Casamayor_Tyrocinio.pdf' },
    ],
    certainty: 'firm',
  },
  {
    id: 'al-juarismi',
    place: 'torre-restas',
    name: L('al-Juarismi', 'al-Khwarazmí'),
    short: L('al-Juarismi', 'al-Khwarazmí'),
    woman: false,
    job: L('Matemático y astrónomo', 'Matemàtic i astrònom'),
    from: L('Bagdad (hoy Irak)', "Bagdad (avui l'Iraq)"),
    years: L('hacia 780–850', 'cap al 780–850'),
    fact: L('Sus libros dieron nombre al álgebra y a los algoritmos.', "Els seus llibres van donar nom a l'àlgebra i als algorismes."),
    lines: [
      self('¡Hola! Soy al-Juarismi. Hace unos 1.200 años trabajaba en la Casa de la Sabiduría de Bagdad, donde se traducían libros de muchos países.', 'Hola! Soc al-Khwarazmí. Fa uns 1.200 anys treballava a la Casa de la Saviesa de Bagdad, on es traduïen llibres de molts països.'),
      self('Escribí un libro sobre cómo completar y equilibrar cuentas en las que falta un número.', 'Vaig escriure un llibre sobre com completar i equilibrar comptes on falta un número.'),
      uni('De su nombre, escrito en latín «Algoritmi», viene la palabra «algoritmo». Y del título de ese libro, que empieza por «al-jabr», viene «álgebra».', 'Del seu nom, escrit en llatí «Algoritmi», ve la paraula «algorisme». I del títol d’aquell llibre, que comença per «al-jabr», ve «àlgebra».', true),
    ],
    tip: L('Para 15 − 7, piensa cuánto le falta a 7 para llegar a 15: 3 hasta el 10 y 5 más, 8. Comprueba sumando: 7 + 8 = 15.', 'Per fer 15 − 7, pensa quant li falta al 7 per arribar a 15: 3 fins al 10 i 5 més, 8. Comprova-ho sumant: 7 + 8 = 15.'),
    sources: [MACTUTOR('Al-Khwarizmi')],
    certainty: 'firm',
  },
  {
    id: 'gerberto',
    place: 'castillo-decenas',
    name: L('Gerberto de Aurillac', "Gerbert d'Orlhac"),
    short: L('Gerberto', 'Gerbert'),
    woman: false,
    job: L('Monje y profesor', 'Monjo i professor'),
    from: L('Francia y Cataluña', 'França i Catalunya'),
    years: L('hacia 946–1003', 'cap al 946–1003'),
    fact: L('Enseñaba a calcular con un ábaco de columnas: cada columna, un valor.', 'Ensenyava a calcular amb un àbac de columnes: cada columna, un valor.'),
    lines: [
      self('¡Hola! Soy Gerberto. Hace más de 1.000 años, de joven, vine de Francia a estudiar a Cataluña, a Vic.', 'Hola! Soc Gerbert. Fa més de 1.000 anys, de jove, vaig venir de França a estudiar a Catalunya, a Vic.'),
      self(
        'Después me hice fabricar un ábaco con columnas y muchas fichas de cuerno, cada una con una cifra del 1 al 9, para enseñar a calcular a mis alumnos.',
        "Després em vaig fer fabricar un àbac amb columnes i moltes fitxes de banya, cadascuna amb una xifra de l'1 al 9, per ensenyar a calcular als meus alumnes.",
      ),
      uni('En su ábaco, una columna vacía quería decir «aquí no hay nada». ¡Hoy ahí escribimos un 0!', 'Al seu àbac, una columna buida volia dir «aquí no hi ha res». Avui hi escrivim un 0!', true),
    ],
    tip: L('Cada cifra vale según su columna: en 47, el 4 vale 4 decenas, 40. Suma decenas con decenas y unidades con unidades.', 'Cada xifra val segons la seva columna: a 47, el 4 val 4 desenes, 40. Suma desenes amb desenes i unitats amb unitats.'),
    sources: [MACTUTOR('Gerbert'), { name: L('MAA, «Gerbert d’Aurillac and the March of Spain»', 'MAA, «Gerbert d’Aurillac and the March of Spain»'), url: 'https://www.maa.org/book/export/html/116479' }],
    certainty: 'firm',
  },
  {
    id: 'wang-zhenyi',
    place: 'fortaleza-tablas',
    name: L('Wang Zhenyi', 'Wang Zhenyi'),
    short: L('Wang Zhenyi', 'Wang Zhenyi'),
    woman: true,
    job: L('Astrónoma y matemática', 'Astrònoma i matemàtica'),
    from: L('China', 'Xina'),
    years: L('1768–1797', '1768–1797'),
    fact: L('Explicó con palabras sencillas cómo multiplicar y dividir, y escribió sobre los eclipses.', 'Va explicar amb paraules senzilles com multiplicar i dividir, i va escriure sobre els eclipsis.'),
    lines: [
      self('¡Hola! Soy Wang Zhenyi. Hace más de 200 años, en China, aprendí leyendo los libros de la biblioteca de mi abuelo.', "Hola! Soc Wang Zhenyi. Fa més de 200 anys, a la Xina, vaig aprendre llegint els llibres de la biblioteca del meu avi."),
      self('Escribí libros para que quien empieza aprenda a multiplicar y dividir de forma más fácil.', 'Vaig escriure llibres perquè qui comença aprengui a multiplicar i dividir d’una manera més fàcil.'),
      self('También escribí sobre los eclipses de luna, para explicar por qué pasan.', 'També vaig escriure sobre els eclipsis de lluna, per explicar per què passen.', true),
    ],
    tip: L('Si no te sabes una tabla, pártela en dos que sí sabes: 7 × 6 es 5 × 6 más 2 × 6, 30 + 12 = 42.', 'Si no saps una taula, parteix-la en dues que sí que saps: 7 × 6 és 5 × 6 més 2 × 6, 30 + 12 = 42.'),
    sources: [
      { name: L('Wikipedia en inglés, que cita a B. B. Peterson, «Notable Women of China» (2000)', 'Viquipèdia en anglès, que cita B. B. Peterson, «Notable Women of China» (2000)'), url: 'https://en.wikipedia.org/wiki/Wang_Zhenyi_(astronomer)' },
      { name: L('Escuela de Matemáticas de la Universidad de Edimburgo (blog)', 'Escola de Matemàtiques de la Universitat d’Edimburg (blog)'), url: 'https://blogs.ed.ac.uk/mathematics/2025/02/04/astronomy-week-2025-honouring-the-life-and-legacy-of-wang-zhenyi/' },
    ],
    certainty: 'weak',
  },
  {
    id: 'agnesi',
    place: 'palacio-reparto',
    name: L('María Gaetana Agnesi', 'Maria Gaetana Agnesi'),
    short: L('Agnesi', 'Agnesi'),
    woman: true,
    job: L('Matemática', 'Matemàtica'),
    from: L('Milán (Italia)', 'Milà (Itàlia)'),
    years: L('1718–1799', '1718–1799'),
    fact: L('Escribió un libro de matemáticas muy claro y repartió lo que tenía entre quien lo necesitaba.', 'Va escriure un llibre de matemàtiques molt clar i va repartir el que tenia entre qui ho necessitava.'),
    lines: [
      self('¡Hola! Soy María Gaetana Agnesi. Hace unos 300 años crecí en Milán, la mayor de 21 hermanos.', 'Hola! Soc Maria Gaetana Agnesi. Fa uns 300 anys vaig créixer a Milà, la gran de 21 germans.'),
      self('Con 30 años publiqué un libro de matemáticas tan claro que se tradujo a otros idiomas y sirvió para enseñar en muchos países.', 'Amb 30 anys vaig publicar un llibre de matemàtiques tan clar que es va traduir a altres idiomes i va servir per ensenyar a molts països.'),
      self('Después me dediqué a cuidar a los demás: repartí todo lo que tenía entre personas pobres y enfermas.', 'Després em vaig dedicar a cuidar els altres: vaig repartir tot el que tenia entre persones pobres i malaltes.', true),
    ],
    tip: L('Dividir es la tabla al revés: 12 entre 3 es 4, porque 3 × 4 = 12. Si sobra algo, es el resto, y siempre es menor que las partes.', 'Dividir és la taula al revés: 12 entre 3 és 4, perquè 3 × 4 = 12. Si en sobra, és el residu, i sempre és més petit que les parts.'),
    sources: [MACTUTOR('Agnesi')],
    certainty: 'firm',
  },
  {
    id: 'ahmes',
    place: 'molino-trozos',
    name: L('Ahmes', 'Ahmes'),
    short: L('Ahmes', 'Ahmes'),
    woman: false,
    job: L('Escriba', 'Escriba'),
    from: L('Egipto', 'Egipte'),
    years: L('hacia 1550 a. C.', 'cap al 1550 aC'),
    fact: L('Copió el papiro Rhind, uno de los libros de matemáticas más antiguos que se conservan.', 'Va copiar el papir Rhind, un dels llibres de matemàtiques més antics que es conserven.'),
    lines: [
      self('¡Hola! Soy Ahmes, un escriba de Egipto. Hace unos 3.500 años copié un rollo de papiro con 84 problemas de matemáticas.', "Hola! Soc Ahmes, un escriba d'Egipte. Fa uns 3.500 anys vaig copiar un rotlle de papir amb 84 problemes de matemàtiques."),
      self('Los primeros problemas enseñan a repartir panes entre 10 personas, partiéndolos en trozos.', 'Els primers problemes ensenyen a repartir pans entre 10 persones, partint-los a trossos.'),
      self('Al principio escribí que lo copiaba de un libro todavía más antiguo.', 'Al principi vaig escriure que el copiava d’un llibre encara més antic.', true),
    ],
    tip: L('Un tercio de 12 panes es uno de 3 montones iguales: 4 panes. Cuantos más trozos haces, más pequeño es cada uno: un tercio es más que un cuarto.', 'Un terç de 12 pans és un de 3 munts iguals: 4 pans. Com més trossos fas, més petit és cada un: un terç és més que un quart.'),
    sources: [
      { name: L('Museo Británico, papiro EA10057', 'Museu Britànic, papir EA10057'), url: 'https://www.britishmuseum.org/explore/highlights/highlight_objects/aes/r/rhind_mathematical_papyrus.aspx' },
      { name: L('Wikipedia en inglés, que cita las ediciones de Chace y Clagett', 'Viquipèdia en anglès, que cita les edicions de Chace i Clagett'), url: 'https://en.wikipedia.org/wiki/Rhind_Mathematical_Papyrus' },
    ],
    certainty: 'firm',
    comboHints: [
      { combo: 'ida-vuelta', text: L('En mi papiro multiplicábamos doblando. Y lo que doblas y luego partes por la mitad vuelve a ser lo que era.', 'Al meu papir multiplicàvem doblant. I el que dobles i després parteixes per la meitat torna a ser el que era.') },
      { combo: 'otra-mitad', text: L('…su otra mitad, como cada pan partido.', '…la seva altra meitat, com cada pa partit.') },
    ],
  },
  {
    id: 'hipatia',
    place: 'castillo-mercado',
    name: L('Hipatia', 'Hipàtia'),
    short: L('Hipatia', 'Hipàtia'),
    woman: true,
    job: L('Matemática y astrónoma', 'Matemàtica i astrònoma'),
    from: L('Alejandría (Egipto)', 'Alexandria (Egipte)'),
    years: L('hacia 355–415', 'cap al 355–415'),
    fact: L('Dirigía una escuela de matemáticas y astronomía en Alejandría.', 'Dirigia una escola de matemàtiques i astronomia a Alexandria.'),
    lines: [
      self('¡Hola! Soy Hipatia. Hace unos 1.600 años enseñaba matemáticas y astronomía en Alejandría, y venían alumnos de lejos.', 'Hola! Soc Hipàtia. Fa uns 1.600 anys ensenyava matemàtiques i astronomia a Alexandria, i hi venien alumnes de lluny.'),
      self('Mis alumnos me seguían escribiendo. Uno, Sinesio, me pidió que le hiciera fabricar un tubo de bronce con rayitas para saber cuánto pesa un líquido.', 'Els meus alumnes em continuaven escrivint. Un, Sinesi, em va demanar que li fes fabricar un tub de bronze amb ratlletes per saber quant pesa un líquid.'),
    ],
    tip: L('Antes de medir, piensa qué unidad toca: las cosas grandes en kilos, metros o litros, y las pequeñas en gramos, centímetros o mililitros. 1 kilo son 1.000 gramos.', 'Abans de mesurar, pensa quina unitat toca: les coses grans en quilos, metres o litres, i les petites en grams, centímetres o mil·lilitres. 1 quilo són 1.000 grams.'),
    sources: [{ name: L('Carta 15 de Sinesio a Hipatia (año 402), en Livius', 'Carta 15 de Sinesi a Hipàtia (any 402), a Livius'), url: 'https://www.livius.org/sources/content/synesius/synesius-letter-015/' }],
    certainty: 'firm',
  },
  {
    id: 'germain',
    place: 'castillo-espejos',
    name: L('Sophie Germain', 'Sophie Germain'),
    short: L('Germain', 'Germain'),
    woman: true,
    job: L('Matemática', 'Matemàtica'),
    from: L('París (Francia)', 'París (França)'),
    years: L('1776–1831', '1776–1831'),
    fact: L('Fue la primera mujer que ganó el gran premio de matemáticas de la Academia de Ciencias de París.', 'Va ser la primera dona que va guanyar el gran premi de matemàtiques de l’Acadèmia de Ciències de París.'),
    lines: [
      self('¡Hola! Soy Sophie Germain. Hace más de 200 años, en París, a las chicas no nos dejaban estudiar en la escuela de ingenieros, así que aprendí por mi cuenta.', "Hola! Soc Sophie Germain. Fa més de 200 anys, a París, a les noies no ens deixaven estudiar a l'escola d'enginyers, així que vaig aprendre pel meu compte."),
      self('Enviaba mis trabajos firmando con nombre de chico, «Monsieur Le Blanc». Cuando el matemático Gauss supo que era una mujer, me escribió que estaba admirado.', 'Enviava els meus treballs signant amb nom de noi, «Monsieur Le Blanc». Quan el matemàtic Gauss va saber que era una dona, em va escriure que estava admirat.'),
      self('En 1816 gané el gran premio de la Academia de Ciencias de París por explicar las figuras que dibuja la arena sobre una placa que vibra.', "El 1816 vaig guanyar el gran premi de l'Acadèmia de Ciències de París per explicar les figures que dibuixa la sorra sobre una placa que vibra.", true),
    ],
    tip: L('En una figura simétrica, cada punto tiene su pareja al otro lado de la raya y a la misma distancia: si está a 2 cuadritos a la izquierda, su pareja está a 2 a la derecha.', "En una figura simètrica, cada punt té la seva parella a l'altre costat de la ratlla i a la mateixa distància: si és a 2 quadrets a l'esquerra, la parella és a 2 a la dreta."),
    sources: [
      MACTUTOR('Germain'),
      { name: L('Live Science, sobre el premio de 1816', 'Live Science, sobre el premi de 1816'), url: 'https://www.livescience.com/physics-mathematics/mathematics/science-history-sophie-germain-first-woman-to-win-frances-prestigious-grand-mathematics-prize-is-snubbed-when-tickets-to-award-ceremony-are-lost-in-the-mail-jan-9-1816' },
    ],
    certainty: 'firm',
    comboHints: [
      // Las figuras de arena eran de Chladni; ella explicó por qué salen. Por eso «las figuras», no «mis figuras».
      { combo: 'tiza-espejo', text: L('Mira las figuras de arena: lo que se escribe delante de un espejo, se escribe dos veces.', "Mira les figures de sorra: el que s'escriu davant d'un mirall, s'escriu dues vegades.") },
      { combo: 'otra-mitad', text: L('A cada figura le falta…', 'A cada figura li falta…') },
    ],
  },
  {
    id: 'nightingale',
    place: 'observatorio-nubes',
    name: L('Florence Nightingale', 'Florence Nightingale'),
    short: L('Nightingale', 'Nightingale'),
    woman: true,
    job: L('Enfermera y estadística', 'Infermera i estadística'),
    from: L('Inglaterra', 'Anglaterra'),
    years: L('1820–1910', '1820–1910'),
    fact: L('Usó números y gráficos de colores para mejorar los hospitales.', 'Va fer servir números i gràfics de colors per millorar els hospitals.'),
    lines: [
      self('¡Hola! Soy Florence Nightingale. Me llamo Florence porque nací en Florencia, en Italia, hace unos 200 años.', 'Hola! Soc Florence Nightingale. Em dic Florence perquè vaig néixer a Florència, a Itàlia, fa uns 200 anys.'),
      self('Fui enfermera y dibujé gráficos de colores para convencer a la gente de que, con hospitales limpios, se curaban muchos más enfermos.', 'Vaig ser infermera i vaig dibuixar gràfics de colors per convèncer la gent que, amb hospitals nets, es curaven molts més malalts.'),
      self('En 1858 fui la primera mujer elegida miembro de la Real Sociedad de Estadística de Londres.', "El 1858 vaig ser la primera dona escollida membre de la Reial Societat d'Estadística de Londres.", true),
    ],
    tip: L('Antes de contar, mira el título del gráfico y cuánto vale cada dibujito: si cada nube vale 2, tres nubes son 6, no 3.', 'Abans de comptar, mira el títol del gràfic i quant val cada dibuixet: si cada núvol val 2, tres núvols són 6, no 3.'),
    sources: [MACTUTOR('Nightingale')],
    certainty: 'firm',
  },
  {
    id: 'lovelace',
    place: 'sala-automatas',
    name: L('Ada Lovelace', 'Ada Lovelace'),
    short: L('Lovelace', 'Lovelace'),
    woman: true,
    job: L('Matemática', 'Matemàtica'),
    from: L('Londres (Inglaterra)', 'Londres (Anglaterra)'),
    years: L('1815–1852', '1815–1852'),
    fact: L('Escribió uno de los primeros programas de la historia, en 1843.', 'Va escriure un dels primers programes de la història, el 1843.'),
    lines: [
      self('¡Hola! Soy Ada Lovelace. Hace casi 200 años, con 12 años, quise volar: estudié a los pájaros, pensé de qué hacer las alas y escribí un librito que llamé «Flyology».', 'Hola! Soc Ada Lovelace. Fa gairebé 200 anys, amb 12 anys, vaig voler volar: vaig estudiar els ocells, vaig pensar de què fer les ales i vaig escriure un llibret que vaig anomenar «Flyology».'),
      self('De mayor escribí, paso a paso, lo que tenía que hacer una máquina de calcular para sacar una lista de números.', 'De gran vaig escriure, pas a pas, el que havia de fer una màquina de calcular per treure una llista de números.'),
      uni('¡Es uno de los primeros programas de la historia!', 'És un dels primers programes de la història!'),
      self('Y escribí que una máquina así podría llegar a componer música.', 'I vaig escriure que una màquina així podria arribar a compondre música.', true),
    ],
    tip: L('Piensa los pasos en orden antes de darle a empezar. Si un trozo del camino se repite, no lo pongas muchas veces: usa el bloque «repetir».', 'Pensa els passos en ordre abans de començar. Si un tros del camí es repeteix, no el posis moltes vegades: fes servir el bloc «repetir».'),
    sources: [
      { name: L('National Geographic', 'National Geographic'), url: 'https://www.nationalgeographic.com/history/history-magazine/article/this-countess-of-computing-wrote-the-first-computer-program' },
      MACTUTOR('Lovelace'),
    ],
    certainty: 'firm',
  },
  {
    id: 'huygens',
    place: 'torre-reloj',
    name: L('Christiaan Huygens', 'Christiaan Huygens'),
    short: L('Huygens', 'Huygens'),
    woman: false,
    job: L('Científico', 'Científic'),
    from: L('Países Bajos', 'Països Baixos'),
    years: L('1629–1695', '1629–1695'),
    fact: L('Inventó el reloj de péndulo, el primero que marcaba la hora casi sin equivocarse.', "Va inventar el rellotge de pèndol, el primer que marcava l'hora gairebé sense equivocar-se."),
    lines: [
      self('¡Hola! Soy Christiaan Huygens. Hace unos 370 años terminé el primer reloj de péndulo.', 'Hola! Soc Christiaan Huygens. Fa uns 370 anys vaig acabar el primer rellotge de pèndol.'),
      self('Solo se desviaba unos 15 segundos al día. Los relojes de antes fallaban unos 15 minutos.', 'Només es desviava uns 15 segons al dia. Els rellotges d’abans fallaven uns 15 minuts.'),
      self('Un día, enfermo en la cama, vi que dos relojes de péndulo colgados juntos acababan moviéndose a la vez. Lo llamé «una extraña simpatía».', 'Un dia, malalt al llit, vaig veure que dos rellotges de pèndol penjats junts acabaven movent-se alhora. Ho vaig anomenar «una estranya simpatia».', true),
    ],
    tip: L('La aguja corta dice la hora y la larga los minutos. Cada número que pasa la larga son 5 minutos: en el 3 son y cuarto, y en el 6, y media.', "L'agulla curta diu l'hora i la llarga els minuts. Cada número que passa la llarga són 5 minuts: al 3 és un quart de l'hora que ve, i al 6, dos quarts."),
    sources: [
      { name: L('APS News (Sociedad Americana de Física)', 'APS News (Societat Americana de Física)'), url: 'https://www.aps.org/apsnews/2017/06/huygens-patents-first-pendulum-clock' },
      { name: L('Su carta de 1665, en sus obras completas (DBNL)', 'La seva carta de 1665, a les seves obres completes (DBNL)'), url: 'https://dbnl.org/tekst/huyg003oeuv05_01/huyg003oeuv05_01_0138.php' },
    ],
    certainty: 'firm',
    comboHints: [{ combo: 'doce-en-punto', text: L('Mi péndulo marca el compás: quien sabe qué hora será, sabe cuándo parar el reloj.', "El meu pèndol marca el compàs: qui sap quina hora serà, sap quan aturar el rellotge.") }],
  },
];

/** Una persona por su id. */
export function getScholar(id: string | undefined): ScholarDefinition | undefined {
  return SCHOLARS.find((s) => s.id === id);
}

/** La persona de un castillo (si el castillo la tiene). */
export function scholarOfCastle(castleId: string): ScholarDefinition | undefined {
  return SCHOLARS.find((s) => s.place === castleId);
}

/** Las que ya salen en el juego (su castillo existe), en el orden de los castillos. Son los huecos del álbum. */
export function scholarsInGame(): ScholarDefinition[] {
  return CASTLES.map((c) => scholarOfCastle(c.id)).filter((s): s is ScholarDefinition => s !== undefined);
}

/** El nombre del sitio donde está (castillo del juego o sitio por construir). */
export function scholarPlace(scholar: ScholarDefinition): Localized {
  return getCastle(scholar.place)?.name ?? PLANNED_PLACES[scholar.place] ?? { es: '', ca: '' };
}

/** Lo que cuenta según el tramo: en Brote solo lo esencial; en Aventura, también lo marcado `older`. */
export function scholarLines(scholar: ScholarDefinition, band: Band): ScholarLine[] {
  return scholar.lines.filter((line) => band === 'older' || !line.older);
}

/** Apunta que ya la ha conocido (sin mutar). Conocerla otra vez no cambia nada. */
export function meetScholar(met: readonly string[], id: string): string[] {
  if (!getScholar(id) || met.includes(id)) return [...met];
  return [...met, id];
}

/** Lee lo guardado sin fiarse: solo ids que existen, sin repetir. */
export function parseScholarsMet(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((id): id is string => typeof id === 'string' && getScholar(id) !== undefined))];
}

/** Largo máximo de un globo o de un truco: se leen en voz alta y en un móvil. */
export const SCHOLAR_LINE_MAX = 200;

/**
 * Comprueba los datos: una persona por id de dibujo, cada castillo con la suya
 * y cada sitio que existe, la mitad o más mujeres, textos en es y ca sin
 * pasarse de largo, al menos dos globos en Brote (presentarse y contar algo) y
 * que el primero sea suyo, fuentes con enlace seguro y pistas de combo que existen.
 */
export function validateScholars(scholars: readonly ScholarDefinition[] = SCHOLARS): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const places = new Set<string>();
  for (const s of scholars) {
    const where = (msg: string): string => `${s.id}: ${msg}`;
    if (ids.has(s.id)) errors.push(where('repetida'));
    ids.add(s.id);
    if (places.has(s.place)) errors.push(where(`el sitio ${s.place} ya tiene a otra persona`));
    places.add(s.place);
    if (!getCastle(s.place) && !PLANNED_PLACES[s.place]) errors.push(where(`el sitio ${s.place} no existe`));
    const texts = [s.name, s.short, s.job, s.from, s.years, s.fact, s.tip, ...s.lines.map((l) => l.text), ...(s.comboHints ?? []).map((h) => h.text), ...s.sources.map((source) => source.name)];
    for (const text of texts) {
      if (!text.es.trim() || !text.ca.trim()) errors.push(where('falta un texto en es o ca'));
      if (text.es.length > SCHOLAR_LINE_MAX || text.ca.length > SCHOLAR_LINE_MAX) errors.push(where(`texto demasiado largo: «${text.es.slice(0, 40)}…»`));
    }
    const young = scholarLines(s, 'young');
    if (young.length < 2) errors.push(where('en Brote necesita al menos dos globos'));
    if (s.lines[0]?.who !== 'self') errors.push(where('el primer globo es suyo: se presenta ella'));
    if (s.sources.length === 0) errors.push(where('sin fuente'));
    for (const source of s.sources) if (!source.url.startsWith('https://')) errors.push(where(`fuente sin enlace seguro: ${source.url}`));
    for (const hint of s.comboHints ?? []) if (!SCHOLAR_COMBO_IDS.includes(hint.combo)) errors.push(where(`el combo ${hint.combo} no existe`));
  }
  for (const id of SCHOLAR_IDS) if (!ids.has(id)) errors.push(`${id}: tiene dibujo pero no ficha`);
  for (const castle of CASTLES) if (!places.has(castle.id)) errors.push(`${castle.id}: el castillo no tiene sabia o sabio (añádelo en scholars.ts; lista en docs/SABIOS.md)`);
  const women = scholars.filter((s) => s.woman).length;
  if (women * 2 < scholars.length) errors.push(`solo ${women} de ${scholars.length} son mujeres: tienen que ser la mitad o más`);
  return errors;
}
