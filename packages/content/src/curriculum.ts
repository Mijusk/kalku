import { SKILL_IDS, type Localized, type SkillId } from '@kalku/exercises';

/**
 * Currículo oficial como datos (#135, docs/CURRICULO.md).
 *
 * Dos currículos: el de Cataluña (Decret 175/2022, annex 2 «Matemàtiques»),
 * leído entero, y el estatal (RD 157/2022, anexo II «Matemáticas»), del que se
 * ha leído el primer ciclo (competencias, criterios y sentido numérico). Aquí
 * no se cita nada sin verificar: del estatal aún faltan los otros ciclos.
 *
 * El currículo va por ciclos de dos cursos, no por curso: el reparto de 1.º y
 * 2.º lo decide cada centro (lo puede decir en su temario).
 *
 * Cataluña: el texto `ca` es el oficial (resumido cuando es largo); el `es`,
 * traducción nuestra. Estatal: el `es` es el oficial (resumido cuando es
 * largo); el `ca`, traducción nuestra. Los códigos («2.1») sí son los oficiales.
 */

export type CurriculumId = 'cat' | 'es';

/** Los currículos con su norma, para el informe del docente. */
export const CURRICULA: readonly { id: CurriculumId; law: string; name: Localized }[] = [
  { id: 'cat', law: 'Decret 175/2022', name: { es: 'Cataluña', ca: 'Catalunya' } },
  { id: 'es', law: 'RD 157/2022', name: { es: 'Estatal', ca: 'Estatal' } },
];
/** Ciclo inicial (1.º–2.º), medio (3.º–4.º) y superior (5.º–6.º). */
export type Cycle = 'inicial' | 'mitja' | 'superior';

export interface Criterion {
  /** `cat.ci.2.1`: currículo, ciclo y número oficial del criterio. */
  id: string;
  curriculum: CurriculumId;
  cycle: Cycle;
  /** Número oficial, tal como lo usa el docente («2.1»). */
  code: string;
  /** Competencia específica (1–8) a la que pertenece. */
  competence: number;
  text: Localized;
}

export interface Saber {
  /** `cat.ci.num.calcul-mental`: currículo, ciclo, sentido y nombre corto. */
  id: string;
  curriculum: CurriculumId;
  cycle: Cycle;
  /** Sentido del currículo: el numérico, el de la medida (Castillo del Mercado), el espacial (Castillo de los Espejos) y el estocástico (Observatorio de las Nubes). */
  sense: 'numeric' | 'measure' | 'spatial' | 'stochastic';
  text: Localized;
}

/**
 * Un bloque de Kalku: unas habilidades del juego y los saberes y criterios
 * oficiales que trabajan. El informe del docente va por bloques.
 */
export interface CurriculumBlock {
  id: string;
  name: Localized;
  skills: readonly SkillId[];
  sabers: readonly string[];
  criteria: readonly string[];
  /** Lo que Kalku trabaja de verdad cuando el saber pide más (p. ej. «hasta 100» frente a «hasta 199»). */
  scope?: Localized;
}

const ci = (code: string, competence: number, ca: string, es: string): Criterion => ({
  id: `cat.ci.${code}`,
  curriculum: 'cat',
  cycle: 'inicial',
  code,
  competence,
  text: { ca, es },
});

const CAT_CYCLES = { ci: 'inicial', cm: 'mitja', cs: 'superior' } as const;
const STATE_CYCLES = { c1: 'inicial', c2: 'mitja', c3: 'superior' } as const;

/** Criterio de Cataluña de los ciclos medio y superior: texto `ca` oficial (resumido) y `es` nuestro. */
const cc = (prefix: 'cm' | 'cs', code: string, competence: number, ca: string, es: string): Criterion => ({
  id: `cat.${prefix}.${code}`,
  curriculum: 'cat',
  cycle: CAT_CYCLES[prefix],
  code,
  competence,
  text: { ca, es },
});

/** Criterio estatal de los ciclos segundo y tercero: texto `es` oficial (resumido) y `ca` nuestro. */
const ecn = (prefix: 'c2' | 'c3', code: string, competence: number, es: string, ca: string): Criterion => ({
  id: `es.${prefix}.${code}`,
  curriculum: 'es',
  cycle: STATE_CYCLES[prefix],
  code,
  competence,
  text: { es, ca },
});

/** Criterios de evaluación de los ciclos medio y superior (Decret 175/2022, annex 2). */
const CAT_LATER_CRITERIA: readonly Criterion[] = [
  cc('cm', '1.1', 1, 'Interpretar la informació d\'un problema o d\'una situació de la vida quotidiana, responent a les preguntes plantejades o formulant-ne de noves.', 'Interpretar la información de un problema o de una situación de la vida cotidiana, respondiendo a las preguntas planteadas o formulando otras nuevas.'),
  cc('cm', '1.2', 1, 'Proposar representacions matemàtiques, amb recursos manipulatius, gràfics i digitals, que ajudin a resoldre problemes i situacions de la vida quotidiana.', 'Proponer representaciones matemáticas, con recursos manipulativos, gráficos y digitales, que ayuden a resolver problemas y situaciones de la vida cotidiana.'),
  cc('cm', '2.1', 2, 'Emprar estratègies i formes de raonament diverses per resoldre un problema i explicar-ne el procés.', 'Emplear estrategias y formas de razonar diversas para resolver un problema y explicar el proceso.'),
  cc('cm', '2.2', 2, 'Explorar, compartir i resoldre un mateix problema a partir de diferents propostes, parlant-ne sense biaix de gènere.', 'Explorar, compartir y resolver un mismo problema a partir de distintas propuestas, hablando de ello sin sesgo de género.'),
  cc('cm', '2.3', 2, 'Demostrar la correcció matemàtica de les solucions d\'un problema i la seva coherència amb el context plantejat.', 'Demostrar la corrección matemática de las soluciones de un problema y su coherencia con el contexto planteado.'),
  cc('cm', '3.1', 3, 'Formular conjectures matemàtiques senzilles investigant patrons, propietats i relacions, fent deduccions i comprovant-les.', 'Formular conjeturas matemáticas sencillas investigando patrones, propiedades y relaciones, haciendo deducciones y comprobándolas.'),
  cc('cm', '3.2', 3, 'Proposar exemples de problemes i situacions i explicar com es poden resoldre, raonant i argumentant.', 'Proponer ejemplos de problemas y situaciones y explicar cómo se pueden resolver, razonando y argumentando.'),
  cc('cm', '3.3', 3, 'Incorporar la visualització i el raonament geomètric per entendre i gestionar la informació sobre l\'espai.', 'Incorporar la visualización y el razonamiento geométrico para entender y gestionar la información sobre el espacio.'),
  cc('cm', '4.1', 4, 'Descriure rutines i activitats senzilles que es facin pas a pas, a l\'aula i en la vida quotidiana.', 'Describir rutinas y actividades sencillas que se hagan paso a paso, en el aula y en la vida cotidiana.'),
  cc('cm', '4.2', 4, 'Descompondre un problema o situació de la vida quotidiana en tasques concretes, abordant-les una a una per trobar la solució global.', 'Descomponer un problema o situación de la vida cotidiana en tareas concretas, abordándolas una a una para encontrar la solución global.'),
  cc('cm', '4.3', 4, 'Reconèixer patrons, semblances i tendències en els problemes o situacions que es volen resoldre.', 'Reconocer patrones, semejanzas y tendencias en los problemas o situaciones que se quieren resolver.'),
  cc('cm', '4.4', 4, 'Definir instruccions pas a pas per resoldre un problema i d\'altres de similars, provant-les amb dispositius digitals i sense.', 'Definir instrucciones paso a paso para resolver un problema y otros parecidos, probándolas con dispositivos digitales y sin ellos.'),
  cc('cm', '5.1', 5, 'Realitzar connexions entre els diferents elements matemàtics, valorant-ne la utilitat per raonar i fixar coneixements.', 'Hacer conexiones entre los distintos elementos matemáticos, valorando su utilidad para razonar y fijar conocimientos.'),
  cc('cm', '5.2', 5, 'Interpretar situacions de contextos diversos reconeixent les connexions entre les matemàtiques i la vida quotidiana.', 'Interpretar situaciones de contextos diversos reconociendo las conexiones entre las matemáticas y la vida cotidiana.'),
  cc('cm', '6.1', 6, 'Reconèixer i usar el llenguatge matemàtic present en l\'entorn, donant-li significat.', 'Reconocer y usar el lenguaje matemático presente en el entorno, dándole significado.'),
  cc('cm', '6.2', 6, 'Explicar idees i processos matemàtics usats en la resolució d\'un problema, o justificar-ne la solució, de forma verbal, amb gestos o amb representació gràfica i digital.', 'Explicar ideas y procesos matemáticos usados al resolver un problema, o justificar la solución, de palabra, con gestos o con representación gráfica y digital.'),
  cc('cm', '7.1', 7, 'Identificar les pròpies emocions en abordar nous reptes matemàtics, sent proactiu en la cerca de solucions i demanant ajuda, si cal, amb una pregunta ben formulada.', 'Identificar las propias emociones ante nuevos retos matemáticos, buscando soluciones y pidiendo ayuda, si hace falta, con una pregunta bien formulada.'),
  cc('cm', '7.2', 7, 'Mostrar actituds positives davant de nous reptes matemàtics, com l\'esforç i la flexibilitat, i entendre l\'error com una oportunitat d\'aprenentatge.', 'Mostrar actitudes positivas ante nuevos retos matemáticos, como el esfuerzo y la flexibilidad, y entender el error como una oportunidad de aprendizaje.'),
  cc('cm', '8.1', 8, 'Col·laborar en el treball en equip, presencial i virtual, assumint-ne responsabilitats per construir coneixement matemàtic.', 'Colaborar en el trabajo en equipo, presencial y virtual, asumiendo responsabilidades para construir conocimiento matemático.'),
  cc('cm', '8.2', 8, 'Implicar-se amb el grup, amb empatia i respecte, compartint opinions i estratègies i reconeixent les aportacions dels altres.', 'Implicarse con el grupo, con empatía y respeto, compartiendo opiniones y estrategias y reconociendo las aportaciones de los demás.'),
  cc('cs', '1.1', 1, 'Interpretar i reformular de forma verbal i gràfica problemes i situacions de la vida quotidiana, responent a les preguntes o formulant-ne de noves.', 'Interpretar y reformular de forma verbal y gráfica problemas y situaciones de la vida cotidiana, respondiendo a las preguntas o formulando otras nuevas.'),
  cc('cs', '1.2', 1, 'Elaborar representacions matemàtiques eficaces, amb recursos manipulatius, gràfics i digitals, que portin a resoldre problemes i situacions de la vida quotidiana.', 'Elaborar representaciones matemáticas eficaces, con recursos manipulativos, gráficos y digitales, que lleven a resolver problemas y situaciones de la vida cotidiana.'),
  cc('cs', '2.1', 2, 'Seleccionar entre diferents estratègies per resoldre un problema, i compartir i justificar l\'estratègia escollida.', 'Seleccionar entre distintas estrategias para resolver un problema, y compartir y justificar la elegida.'),
  cc('cs', '2.2', 2, 'Compartir i obtenir possibles solucions d\'un problema triant entre diverses opcions i justificant l\'escollida, sense biaix de gènere.', 'Compartir y obtener posibles soluciones de un problema eligiendo entre varias opciones y justificando la elegida, sin sesgo de género.'),
  cc('cs', '2.3', 2, 'Argumentar la correcció matemàtica de les solucions d\'un problema i la seva coherència amb el context, generant si escau noves preguntes i reptes.', 'Argumentar la corrección matemática de las soluciones de un problema y su coherencia con el contexto, generando si procede nuevas preguntas y retos.'),
  cc('cs', '3.1', 3, 'Analitzar conjectures matemàtiques senzilles investigant patrons, propietats i relacions, fent deduccions i comprovant-les.', 'Analizar conjeturas matemáticas sencillas investigando patrones, propiedades y relaciones, haciendo deducciones y comprobándolas.'),
  cc('cs', '3.2', 3, 'Crear exemples de problemes i situacions, justificant que es poden resoldre amb raonaments i arguments propis.', 'Crear ejemplos de problemas y situaciones, justificando que se pueden resolver con razonamientos y argumentos propios.'),
  cc('cs', '3.3', 3, 'Incorporar la visualització i el raonament geomètric per entendre i gestionar la informació sobre l\'espai.', 'Incorporar la visualización y el razonamiento geométrico para entender y gestionar la información sobre el espacio.'),
  cc('cs', '4.1', 4, 'Descompondre un problema o situació de la vida quotidiana en tasques, abordant-les una a una per trobar la solució global, també amb dispositius digitals.', 'Descomponer un problema o situación de la vida cotidiana en tareas, abordándolas una a una para encontrar la solución global, también con dispositivos digitales.'),
  cc('cs', '4.2', 4, 'Reconèixer patrons, semblances i tendències en els problemes o situacions que es volen resoldre.', 'Reconocer patrones, semejanzas y tendencias en los problemas o situaciones que se quieren resolver.'),
  cc('cs', '4.3', 4, 'Trobar els principis que generen els patrons d\'un problema, descartant les dades irrellevants i identificant-ne les parts més importants.', 'Encontrar los principios que generan los patrones de un problema, descartando los datos irrelevantes e identificando las partes más importantes.'),
  cc('cs', '4.4', 4, 'Definir instruccions pas a pas per resoldre un problema i d\'altres de similars, provant i duent a terme possibles solucions amb dispositius digitals.', 'Definir instrucciones paso a paso para resolver un problema y otros parecidos, probando y llevando a cabo posibles soluciones con dispositivos digitales.'),
  cc('cs', '5.1', 5, 'Connectar diferents elements de les matemàtiques, valorant-ne la utilitat per relacionar i ampliar coneixements.', 'Conectar distintos elementos de las matemáticas, valorando su utilidad para relacionar y ampliar conocimientos.'),
  cc('cs', '5.2', 5, 'Utilitzar les connexions entre les matemàtiques, altres àrees i situacions de contextos no matemàtics, desenvolupant la capacitat crítica, creativa i innovadora.', 'Usar las conexiones entre las matemáticas, otras áreas y situaciones de contextos no matemáticos, desarrollando la capacidad crítica, creativa e innovadora.'),
  cc('cs', '6.1', 6, 'Interpretar i usar el llenguatge matemàtic adequat, donant-li significat.', 'Interpretar y usar el lenguaje matemático adecuado, dándole significado.'),
  cc('cs', '6.2', 6, 'Representar conceptes, procediments i resultats matemàtics amb diferents eines i formes de representació, també la digital.', 'Representar conceptos, procedimientos y resultados matemáticos con distintas herramientas y formas de representación, también la digital.'),
  cc('cs', '6.3', 6, 'Explicar idees i processos d\'un problema, o argumentar la solució obtinguda, de forma verbal, amb gestos o amb representació gràfica i digital.', 'Explicar ideas y procesos de un problema, o argumentar la solución obtenida, de palabra, con gestos o con representación gráfica y digital.'),
  cc('cs', '7.1', 7, 'Regular les pròpies emocions i desenvolupar l\'autoconfiança per abordar nous reptes matemàtics, identificant fortaleses i superant debilitats.', 'Regular las propias emociones y desarrollar la autoconfianza ante nuevos retos matemáticos, identificando fortalezas y superando debilidades.'),
  cc('cs', '7.2', 7, 'Mantenir actituds positives davant de nous reptes matemàtics, com la perseverança i la flexibilitat, i entendre l\'error com una oportunitat d\'aprenentatge.', 'Mantener actitudes positivas ante nuevos retos matemáticos, como la perseverancia y la flexibilidad, y entender el error como una oportunidad de aprendizaje.'),
  cc('cs', '8.1', 8, 'Col·laborar i aportar estratègies i raonaments matemàtics en el treball en equip, presencial i virtual, construint coneixement de manera conjunta.', 'Colaborar y aportar estrategias y razonamientos matemáticos en el trabajo en equipo, presencial y virtual, construyendo conocimiento de forma conjunta.'),
  cc('cs', '8.2', 8, 'Equilibrar les necessitats personals amb les del grup, des de l\'empatia i el respecte, reconeixent el valor de les aportacions dels altres.', 'Equilibrar las necesidades personales con las del grupo, desde la empatía y el respeto, reconociendo el valor de las aportaciones de los demás.'),
];

/** Criterios de evaluación de los ciclos segundo y tercero (RD 157/2022, anexo II). */
const STATE_LATER_CRITERIA: readonly Criterion[] = [
  ecn('c2', '1.1', 1, 'Interpretar, de forma verbal o gráfica, problemas de la vida cotidiana, comprendiendo las preguntas planteadas a través de diferentes estrategias o herramientas, incluidas las tecnológicas.', 'Interpretar, de manera verbal o gràfica, problemes de la vida quotidiana, comprenent les preguntes plantejades amb diferents estratègies o eines, també tecnològiques.'),
  ecn('c2', '1.2', 1, 'Producir representaciones matemáticas a través de esquemas o diagramas que ayuden en la resolución de una situación problematizada.', 'Produir representacions matemàtiques amb esquemes o diagrames que ajudin a resoldre una situació problematitzada.'),
  ecn('c2', '2.1', 2, 'Comparar entre diferentes estrategias para resolver un problema de forma pautada.', 'Comparar diferents estratègies per resoldre un problema de manera pautada.'),
  ecn('c2', '2.2', 2, 'Obtener posibles soluciones de un problema siguiendo alguna estrategia conocida.', 'Obtenir possibles solucions d\'un problema seguint alguna estratègia coneguda.'),
  ecn('c2', '2.3', 2, 'Demostrar la corrección matemática de las soluciones de un problema y su coherencia en el contexto planteado.', 'Demostrar la correcció matemàtica de les solucions d\'un problema i la seva coherència en el context plantejat.'),
  ecn('c2', '3.1', 3, 'Analizar conjeturas matemáticas sencillas investigando patrones, propiedades y relaciones de forma pautada.', 'Analitzar conjectures matemàtiques senzilles investigant patrons, propietats i relacions de manera pautada.'),
  ecn('c2', '3.2', 3, 'Dar ejemplos de problemas sobre situaciones cotidianas que se resuelven matemáticamente.', 'Donar exemples de problemes sobre situacions quotidianes que es resolen matemàticament.'),
  ecn('c2', '4.1', 4, 'Automatizar situaciones sencillas de la vida cotidiana que se realicen paso a paso o sigan una rutina, con principios básicos del pensamiento computacional de forma pautada.', 'Automatitzar situacions senzilles de la vida quotidiana que es facin pas a pas o segueixin una rutina, amb principis bàsics del pensament computacional de manera pautada.'),
  ecn('c2', '4.2', 4, 'Emplear herramientas tecnológicas adecuadas en el proceso de resolución de problemas.', 'Emprar eines tecnològiques adequades en el procés de resolució de problemes.'),
  ecn('c2', '5.1', 5, 'Realizar conexiones entre los diferentes elementos matemáticos, aplicando conocimientos y experiencias propios.', 'Fer connexions entre els diferents elements matemàtics, aplicant coneixements i experiències pròpies.'),
  ecn('c2', '5.2', 5, 'Interpretar situaciones en contextos diversos, reconociendo las conexiones entre las matemáticas y la vida cotidiana.', 'Interpretar situacions en contextos diversos, reconeixent les connexions entre les matemàtiques i la vida quotidiana.'),
  ecn('c2', '6.1', 6, 'Reconocer el lenguaje matemático sencillo presente en la vida cotidiana en diferentes formatos, con vocabulario específico básico y comprendiendo el mensaje.', 'Reconèixer el llenguatge matemàtic senzill present en la vida quotidiana en diferents formats, amb vocabulari específic bàsic i comprenent el missatge.'),
  ecn('c2', '6.2', 6, 'Explicar los procesos e ideas matemáticas, los pasos seguidos en la resolución de un problema o los resultados, con lenguaje matemático sencillo en diferentes formatos.', 'Explicar els processos i les idees matemàtiques, els passos seguits en la resolució d\'un problema o els resultats, amb llenguatge matemàtic senzill en diferents formats.'),
  ecn('c2', '7.1', 7, 'Identificar las emociones propias al abordar retos matemáticos, pidiendo ayuda solo cuando sea necesario y desarrollando la autoconfianza.', 'Identificar les emocions pròpies davant reptes matemàtics, demanant ajuda només quan calgui i desenvolupant l\'autoconfiança.'),
  ecn('c2', '7.2', 7, 'Mostrar actitudes positivas ante retos matemáticos tales como el esfuerzo y la flexibilidad, valorando el error como una oportunidad de aprendizaje.', 'Mostrar actituds positives davant reptes matemàtics com l\'esforç i la flexibilitat, valorant l\'error com una oportunitat d\'aprenentatge.'),
  ecn('c2', '8.1', 8, 'Trabajar en equipo activa y respetuosamente, comunicándose adecuadamente, respetando la diversidad del grupo y con relaciones saludables basadas en la igualdad y la resolución pacífica de conflictos.', 'Treballar en equip de manera activa i respectuosa, comunicant-se bé, respectant la diversitat del grup i amb relacions saludables basades en la igualtat i la resolució pacífica de conflictes.'),
  ecn('c2', '8.2', 8, 'Participar en el reparto de tareas, asumiendo y respetando las responsabilidades individuales asignadas, con estrategias sencillas de trabajo en equipo para objetivos compartidos.', 'Participar en el repartiment de tasques, assumint i respectant les responsabilitats individuals assignades, amb estratègies senzilles de treball en equip per a objectius compartits.'),
  ecn('c3', '1.1', 1, 'Comprender problemas de la vida cotidiana a través de la reformulación de la pregunta, de forma verbal y gráfica.', 'Comprendre problemes de la vida quotidiana reformulant la pregunta, de manera verbal i gràfica.'),
  ecn('c3', '1.2', 1, 'Elaborar representaciones matemáticas que ayuden en la búsqueda y elección de estrategias y herramientas, incluidas las tecnológicas, para resolver una situación problematizada.', 'Elaborar representacions matemàtiques que ajudin a buscar i triar estratègies i eines, també tecnològiques, per resoldre una situació problematitzada.'),
  ecn('c3', '2.1', 2, 'Seleccionar entre diferentes estrategias para resolver un problema, justificando la elección.', 'Seleccionar entre diferents estratègies per resoldre un problema, justificant-ne l\'elecció.'),
  ecn('c3', '2.2', 2, 'Obtener posibles soluciones de un problema, seleccionando entre varias estrategias conocidas de forma autónoma.', 'Obtenir possibles solucions d\'un problema, triant entre diverses estratègies conegudes de manera autònoma.'),
  ecn('c3', '2.3', 2, 'Comprobar la corrección matemática de las soluciones de un problema y su coherencia en el contexto planteado.', 'Comprovar la correcció matemàtica de les solucions d\'un problema i la seva coherència en el context plantejat.'),
  ecn('c3', '3.1', 3, 'Formular conjeturas matemáticas sencillas investigando patrones, propiedades y relaciones de forma guiada.', 'Formular conjectures matemàtiques senzilles investigant patrons, propietats i relacions de manera guiada.'),
  ecn('c3', '3.2', 3, 'Plantear nuevos problemas sobre situaciones cotidianas que se resuelvan matemáticamente.', 'Plantejar problemes nous sobre situacions quotidianes que es resolguin matemàticament.'),
  ecn('c3', '4.1', 4, 'Modelizar situaciones de la vida cotidiana utilizando, de forma pautada, principios básicos del pensamiento computacional.', 'Modelitzar situacions de la vida quotidiana utilitzant, de manera pautada, principis bàsics del pensament computacional.'),
  ecn('c3', '4.2', 4, 'Emplear herramientas tecnológicas adecuadas en la investigación y resolución de problemas.', 'Emprar eines tecnològiques adequades en la investigació i resolució de problemes.'),
  ecn('c3', '5.1', 5, 'Utilizar conexiones entre diferentes elementos matemáticos movilizando conocimientos y experiencias propios.', 'Utilitzar connexions entre diferents elements matemàtics mobilitzant coneixements i experiències pròpies.'),
  ecn('c3', '5.2', 5, 'Utilizar las conexiones entre las matemáticas, otras áreas y la vida cotidiana para resolver problemas en contextos no matemáticos.', 'Utilitzar les connexions entre les matemàtiques, altres àrees i la vida quotidiana per resoldre problemes en contextos no matemàtics.'),
  ecn('c3', '6.1', 6, 'Interpretar el lenguaje matemático sencillo presente en la vida cotidiana en diferentes formatos, con vocabulario apropiado y comprendiendo el mensaje.', 'Interpretar el llenguatge matemàtic senzill present en la vida quotidiana en diferents formats, amb vocabulari apropiat i comprenent el missatge.'),
  ecn('c3', '6.2', 6, 'Comunicar en diferentes formatos las conjeturas y procesos matemáticos, utilizando lenguaje matemático adecuado.', 'Comunicar en diferents formats les conjectures i els processos matemàtics, utilitzant llenguatge matemàtic adequat.'),
  ecn('c3', '7.1', 7, 'Autorregular las emociones propias y reconocer algunas fortalezas y debilidades, desarrollando la autoconfianza ante retos matemáticos.', 'Autoregular les emocions pròpies i reconèixer algunes fortaleses i debilitats, desenvolupant l\'autoconfiança davant reptes matemàtics.'),
  ecn('c3', '7.2', 7, 'Elegir actitudes positivas ante retos matemáticos, tales como la perseverancia y la responsabilidad, valorando el error como una oportunidad de aprendizaje.', 'Triar actituds positives davant reptes matemàtics, com la perseverança i la responsabilitat, valorant l\'error com una oportunitat d\'aprenentatge.'),
  ecn('c3', '8.1', 8, 'Trabajar en equipo activa, respetuosa y responsablemente, mostrando iniciativa, comunicándose de forma efectiva, valorando la diversidad y con relaciones saludables.', 'Treballar en equip de manera activa, respectuosa i responsable, mostrant iniciativa, comunicant-se bé, valorant la diversitat i amb relacions saludables.'),
  ecn('c3', '8.2', 8, 'Colaborar en el reparto de tareas, asumiendo y respetando las responsabilidades individuales asignadas, con estrategias sencillas de trabajo en equipo para objetivos compartidos.', 'Col·laborar en el repartiment de tasques, assumint i respectant les responsabilitats individuals assignades, amb estratègies senzilles de treball en equip per a objectius compartits.'),
];

/** Criterios de evaluación del ciclo inicial (Decret 175/2022, annex 2). */
const CAT_CRITERIA: readonly Criterion[] = [
  ci('1.1', 1, "Iniciar-se en la interpretació de la informació d'un problema i d'una situació de la vida quotidiana, responent a les preguntes plantejades o fent-ne de noves.", 'Iniciarse en la interpretación de la información de un problema y de una situación de la vida cotidiana, respondiendo a las preguntas planteadas o haciendo otras nuevas.'),
  ci('1.2', 1, 'Proposar representacions matemàtiques, amb recursos manipulatius, gràfics i digitals, orientades a resoldre problemes i situacions de la vida quotidiana.', 'Proponer representaciones matemáticas, con recursos manipulativos, gráficos y digitales, para resolver problemas y situaciones de la vida cotidiana.'),
  ci('2.1', 2, 'Emprar estratègies i formes pròpies de raonar per resoldre un problema i explicar el procés.', 'Emplear estrategias y formas propias de razonar para resolver un problema y explicar el proceso.'),
  ci('2.2', 2, 'Explorar, compartir i resoldre un mateix problema a partir de diferents propostes, parlant-ne sense biaix de gènere.', 'Explorar, compartir y resolver un mismo problema a partir de distintas propuestas, hablando de ello sin sesgo de género.'),
  ci('2.3', 2, 'Comprovar que les solucions obtingudes es corresponen amb la pregunta formulada.', 'Comprobar que las soluciones obtenidas corresponden a la pregunta formulada.'),
  ci('3.1', 3, 'Iniciar-se en la realització de conjectures matemàtiques investigant patrons i propietats, i comprovar-les.', 'Iniciarse en hacer conjeturas matemáticas investigando patrones y propiedades, y comprobarlas.'),
  ci('3.2', 3, 'Proposar exemples de problemes i situacions i explicar com es poden resoldre matemàticament.', 'Proponer ejemplos de problemas y situaciones y explicar cómo se pueden resolver matemáticamente.'),
  ci('3.3', 3, "Incorporar la visualització i el raonament geomètric com a forma de raonament per entendre i gestionar la informació sobre l'espai.", 'Incorporar la visualización y el razonamiento geométrico para entender y gestionar la información sobre el espacio.'),
  ci('4.1', 4, "Descriure rutines i activitats senzilles que es realitzin pas a pas, en situacions de l'aula i de la vida quotidiana.", 'Describir rutinas y actividades sencillas que se hagan paso a paso, en el aula y en la vida cotidiana.'),
  ci('4.2', 4, 'Descompondre un problema o situació de la vida quotidiana en tasques concretes, abordant-les una a una per trobar la solució global.', 'Descomponer un problema o situación de la vida cotidiana en tareas concretas, abordándolas una a una para encontrar la solución global.'),
  ci('4.3', 4, 'Reconèixer patrons, similituds i tendències en els problemes o situacions que es volen solucionar.', 'Reconocer patrones, similitudes y tendencias en los problemas o situaciones que se quieren resolver.'),
  ci('4.4', 4, 'Explicar instruccions pas a pas per resoldre un problema i d\'altres de similars, provant possibles solucions amb dispositius digitals i sense.', 'Explicar instrucciones paso a paso para resolver un problema y otros parecidos, probando posibles soluciones con dispositivos digitales y sin ellos.'),
  ci('5.1', 5, 'Reconèixer connexions entre els diferents elements matemàtics, relacionant i ampliant coneixements.', 'Reconocer conexiones entre los distintos elementos matemáticos, relacionando y ampliando conocimientos.'),
  ci('5.2', 5, "Reconèixer les matemàtiques presents en la vida quotidiana i en altres àrees en situacions en què se'n pugui fer ús.", 'Reconocer las matemáticas presentes en la vida cotidiana y en otras áreas en situaciones en que se puedan usar.'),
  ci('6.1', 6, 'Seleccionar el llenguatge matemàtic bàsic present en la vida quotidiana donant-li significat.', 'Seleccionar el lenguaje matemático básico presente en la vida cotidiana dándole significado.'),
  ci('6.2', 6, 'Explicar idees i processos matemàtics utilitzats en la resolució d\'un problema, o justificar la solució verbalment, amb gestos o amb representació gràfica.', 'Explicar ideas y procesos matemáticos usados al resolver un problema, o justificar la solución de palabra, con gestos o con una representación gráfica.'),
  ci('7.1', 7, 'Reconèixer les pròpies emocions en abordar nous reptes matemàtics, sent proactiu en la cerca de solucions i demanant ajuda després d\'un primer intent.', 'Reconocer las propias emociones ante nuevos retos matemáticos, buscando soluciones y pidiendo ayuda después de un primer intento.'),
  ci('7.2', 7, "Expressar actituds positives davant de nous reptes matemàtics, com ara la predisposició i la receptivitat, i veure l'error com una oportunitat d'aprenentatge.", 'Expresar actitudes positivas ante nuevos retos matemáticos, como la predisposición y la receptividad, y ver el error como una oportunidad de aprendizaje.'),
  ci('8.1', 8, 'Participar en el treball en equip, presencial o virtual, escoltant les altres persones i reconeixent-ne les aportacions.', 'Participar en el trabajo en equipo, presencial o virtual, escuchando a los demás y reconociendo sus aportaciones.'),
  ci('8.2', 8, 'Implicar-se amb el grup, amb empatia i respecte, compartint opinions, estratègies i idees i valorant les aportacions alienes.', 'Implicarse con el grupo, con empatía y respeto, compartiendo opiniones, estrategias e ideas y valorando las aportaciones de los demás.'),
];

const sn = (cycle: Cycle, prefix: string, name: string, ca: string, es: string): Saber => ({
  id: `cat.${prefix}.num.${name}`,
  curriculum: 'cat',
  cycle,
  sense: 'numeric',
  text: { ca, es },
});

const ec = (code: string, competence: number, es: string, ca: string): Criterion => ({
  id: `es.c1.${code}`,
  curriculum: 'es',
  cycle: 'inicial',
  code,
  competence,
  text: { es, ca },
});

/** Criterios de evaluación del primer ciclo (RD 157/2022, anexo II, Matemáticas). */
const STATE_CRITERIA: readonly Criterion[] = [
  ec('1.1', 1, 'Comprender las preguntas planteadas a través de diferentes estrategias o herramientas, reconociendo la información de problemas de la vida cotidiana.', 'Comprendre les preguntes plantejades amb diferents estratègies o eines, reconeixent la informació de problemes de la vida quotidiana.'),
  ec('1.2', 1, 'Proporcionar ejemplos de representaciones de situaciones problematizadas sencillas, con recursos manipulativos y gráficos que ayuden a resolver un problema de la vida cotidiana.', 'Proporcionar exemples de representacions de situacions problematitzades senzilles, amb recursos manipulatius i gràfics que ajudin a resoldre un problema de la vida quotidiana.'),
  ec('2.1', 2, 'Emplear algunas estrategias adecuadas en la resolución de problemas.', 'Emprar algunes estratègies adequades en la resolució de problemes.'),
  ec('2.2', 2, 'Obtener posibles soluciones a problemas, de forma guiada, aplicando estrategias básicas de resolución.', 'Obtenir possibles solucions a problemes, de manera guiada, aplicant estratègies bàsiques de resolució.'),
  ec('2.3', 2, 'Describir verbalmente la idoneidad de las soluciones de un problema a partir de las preguntas previamente planteadas.', "Descriure verbalment la idoneïtat de les solucions d'un problema a partir de les preguntes plantejades abans."),
  ec('3.1', 3, 'Realizar conjeturas matemáticas sencillas, investigando patrones, propiedades y relaciones de forma guiada.', 'Fer conjectures matemàtiques senzilles, investigant patrons, propietats i relacions de manera guiada.'),
  ec('3.2', 3, 'Dar ejemplos de problemas a partir de situaciones cotidianas que se resuelven matemáticamente.', 'Donar exemples de problemes a partir de situacions quotidianes que es resolen matemàticament.'),
  ec('4.1', 4, 'Describir rutinas y actividades sencillas de la vida cotidiana que se realicen paso a paso, con principios básicos del pensamiento computacional, de forma guiada.', 'Descriure rutines i activitats senzilles de la vida quotidiana que es facin pas a pas, amb principis bàsics del pensament computacional, de manera guiada.'),
  ec('4.2', 4, 'Emplear herramientas tecnológicas adecuadas, de forma guiada, en el proceso de resolución de problemas.', 'Emprar eines tecnològiques adequades, de manera guiada, en el procés de resolució de problemes.'),
  ec('5.1', 5, 'Reconocer conexiones entre los diferentes elementos matemáticos, aplicando conocimientos y experiencias propios.', 'Reconèixer connexions entre els diferents elements matemàtics, aplicant coneixements i experiències pròpies.'),
  ec('5.2', 5, 'Reconocer las matemáticas presentes en la vida cotidiana y en otras áreas, estableciendo conexiones sencillas entre ellas.', 'Reconèixer les matemàtiques presents en la vida quotidiana i en altres àrees, establint-hi connexions senzilles.'),
  ec('6.1', 6, 'Reconocer lenguaje matemático sencillo presente en la vida cotidiana, adquiriendo vocabulario específico básico.', 'Reconèixer llenguatge matemàtic senzill present en la vida quotidiana, adquirint vocabulari específic bàsic.'),
  ec('6.2', 6, 'Explicar ideas y procesos matemáticos sencillos, los pasos seguidos en la resolución de un problema o los resultados, de forma verbal o gráfica.', "Explicar idees i processos matemàtics senzills, els passos seguits en la resolució d'un problema o els resultats, de manera verbal o gràfica."),
  ec('7.1', 7, 'Reconocer las emociones básicas propias al abordar retos matemáticos, pidiendo ayuda solo cuando sea necesario.', 'Reconèixer les emocions bàsiques pròpies davant reptes matemàtics, demanant ajuda només quan calgui.'),
  ec('7.2', 7, 'Expresar actitudes positivas ante retos matemáticos, valorando el error como una oportunidad de aprendizaje.', "Expressar actituds positives davant reptes matemàtics, valorant l'error com una oportunitat d'aprenentatge."),
  ec('8.1', 8, 'Participar respetuosamente en el trabajo en equipo, estableciendo relaciones saludables basadas en el respeto, la igualdad y la resolución pacífica de conflictos.', 'Participar respectuosament en el treball en equip, establint relacions saludables basades en el respecte, la igualtat i la resolució pacífica de conflictes.'),
  ec('8.2', 8, 'Aceptar la tarea y rol asignado en el trabajo en equipo, cumpliendo con las responsabilidades individuales y contribuyendo a los objetivos del grupo.', 'Acceptar la tasca i el rol assignat en el treball en equip, complint les responsabilitats individuals i contribuint als objectius del grup.'),
];

const es1 = (name: string, es: string, ca: string): Saber => ({ id: `es.c1.num.${name}`, curriculum: 'es', cycle: 'inicial', sense: 'numeric', text: { es, ca } });

const es2 = (name: string, es: string, ca: string): Saber => ({ id: `es.c2.num.${name}`, curriculum: 'es', cycle: 'mitja', sense: 'numeric', text: { es, ca } });

/** Saberes básicos del primer y segundo ciclo, A. Sentido numérico (RD 157/2022, anexo II). */
const STATE_SABERS: readonly Saber[] = [
  es2('conteo', 'Estrategias variadas de conteo, recuento sistemático y adaptación del conteo al tamaño de los números, hasta 9999.', 'Estratègies variades de comptatge, recompte sistemàtic i adaptació al tamany dels nombres, fins al 9999.'),
  es2('lectura', 'Lectura, representación (recta numérica y material manipulativo), composición y descomposición de naturales hasta 9999.', 'Lectura, representació (recta numèrica i material manipulatiu), composició i descomposició de naturals fins al 9999.'),
  es2('fracciones', 'Fracciones propias con denominador hasta 12 en contextos de la vida cotidiana.', 'Fraccions pròpies amb denominador fins al 12 en contextos de la vida quotidiana.'),
  es2('calculo-mental', 'Estrategias de cálculo mental con números naturales y fracciones.', 'Estratègies de càlcul mental amb nombres naturals i fraccions.'),
  es2('operaciones', 'Qué operaciones (suma, resta, multiplicación, división como reparto y partición) sirven en cada situación.', 'Quines operacions (suma, resta, multiplicació, divisió com a repartiment i partició) serveixen en cada situació.'),
  es2('tablas', 'Construcción de las tablas de multiplicar apoyándose en número de veces, suma repetida o disposición en cuadrículas.', 'Construcció de les taules de multiplicar a partir del nombre de vegades, la suma repetida o la disposició en quadrícules.'),
  es2('cuatro-operaciones', 'Suma, resta, multiplicación y división de naturales con flexibilidad y sentido: estrategias, herramientas y propiedades.', 'Suma, resta, multiplicació i divisió de naturals amb flexibilitat i sentit: estratègies, eines i propietats.'),
  es2('comparacion', 'Números naturales y fracciones en la vida cotidiana: comparación y ordenación.', 'Nombres naturals i fraccions en la vida quotidiana: comparació i ordenació.'),
  es2('relaciones', 'Relaciones entre la suma y la resta, y entre la multiplicación y la división, en contextos cotidianos.', 'Relacions entre la suma i la resta, i entre la multiplicació i la divisió, en contextos quotidians.'),
  // B. Sentido de la medida (Castillo del Mercado, 15 dic).
  { id: 'es.c2.med.magnitudes', curriculum: 'es', cycle: 'mitja', sense: 'measure', text: { es: 'Magnitudes de longitud, masa y capacidad: unidades del sistema métrico decimal y relaciones entre ellas.', ca: 'Magnituds de longitud, massa i capacitat: unitats del sistema mètric decimal i relacions entre elles.' } },
  { id: 'es.c2.med.tiempo', curriculum: 'es', cycle: 'mitja', sense: 'measure', text: { es: 'Medida del tiempo: lectura de la hora en relojes analógicos y digitales, duraciones y calendario (días, semanas, meses).', ca: 'Mesura del temps: lectura de l’hora en rellotges analògics i digitals, durades i calendari (dies, setmanes, mesos).' } },
  { id: 'es.c2.med.medicion', curriculum: 'es', cycle: 'mitja', sense: 'measure', text: { es: 'Medición con instrumentos y elección de la unidad adecuada según la situación.', ca: 'Mesurament amb instruments i tria de la unitat adequada segons la situació.' } },
  // C. Sentido espacial (Castillo de los Espejos, 15 dic).
  { id: 'es.c2.esp.figuras', curriculum: 'es', cycle: 'mitja', sense: 'spatial', text: { es: 'Figuras geométricas de dos dimensiones en objetos de la vida cotidiana: identificación, clasificación y descripción de sus elementos (lados, vértices) y del perímetro.', ca: 'Figures geomètriques de dues dimensions en objectes de la vida quotidiana: identificació, classificació i descripció dels seus elements (costats, vèrtexs) i del perímetre.' } },
  { id: 'es.c2.esp.localizacion', curriculum: 'es', cycle: 'mitja', sense: 'spatial', text: { es: 'Localización y desplazamientos en el plano (cuadrículas, itinerarios) y simetría respecto a un eje.', ca: 'Localització i desplaçaments en el pla (quadrícules, itineraris) i simetria respecte d’un eix.' } },
  // D. Sentido estocástico (Observatorio de las Nubes, 15 dic).
  { id: 'es.c2.est.datos', curriculum: 'es', cycle: 'mitja', sense: 'stochastic', text: { es: 'Organización y análisis de datos: recuento, tablas de frecuencias, pictogramas y gráficos de barras sencillos; la moda.', ca: 'Organització i anàlisi de dades: recompte, taules de freqüències, pictogrames i gràfics de barres senzills; la moda.' } },
  { id: 'es.c2.est.azar', curriculum: 'es', cycle: 'mitja', sense: 'stochastic', text: { es: 'Incertidumbre: sucesos seguros, posibles e imposibles en situaciones de la vida cotidiana.', ca: 'Incertesa: esdeveniments segurs, possibles i impossibles en situacions de la vida quotidiana.' } },
  es2('monetario', 'Cálculo y estimación de cantidades y cambios (euros y céntimos de euro) en problemas de la vida cotidiana.', "Càlcul i estimació de quantitats i canvis (euros i cèntims d'euro) en problemes de la vida quotidiana."),
  es1('conteo', 'Estrategias variadas de conteo y recuento sistemático en situaciones de la vida cotidiana en cantidades hasta el 999.', 'Estratègies variades de comptatge i recompte sistemàtic en situacions de la vida quotidiana en quantitats fins al 999.'),
  es1('estimacion', 'Estimaciones razonadas de cantidades en contextos de resolución de problemas.', 'Estimacions raonades de quantitats en contextos de resolució de problemes.'),
  es1('lectura', 'Lectura, representación (recta numérica y materiales manipulativos), composición, descomposición y recomposición de números naturales hasta 999.', 'Lectura, representació (recta numèrica i materials manipulatius), composició, descomposició i recomposició de nombres naturals fins al 999.'),
  es1('representacion', 'Representación de una misma cantidad de distintas formas (manipulativa, gráfica o numérica) y elección de la adecuada a cada situación.', "Representació d'una mateixa quantitat de diverses maneres (manipulativa, gràfica o numèrica) i elecció de l'adequada a cada situació."),
  es1('calculo-mental', 'Estrategias de cálculo mental con números naturales hasta 999.', 'Estratègies de càlcul mental amb nombres naturals fins al 999.'),
  es1('suma-resta', 'Suma y resta de números naturales resueltas con flexibilidad y sentido: utilidad en situaciones contextualizadas, estrategias, herramientas y propiedades.', 'Suma i resta de nombres naturals resoltes amb flexibilitat i sentit: utilitat en situacions contextualitzades, estratègies, eines i propietats.'),
  es1('base-diez', 'Sistema de numeración de base diez (hasta el 999): aplicación de las relaciones que genera en las operaciones.', 'Sistema de numeració de base deu (fins al 999): aplicació de les relacions que genera en les operacions.'),
  es1('comparacion', 'Números naturales en contextos de la vida cotidiana: comparación y ordenación.', 'Nombres naturals en contextos de la vida quotidiana: comparació i ordenació.'),
  es1('relacion-suma-resta', 'Relaciones entre la suma y la resta: aplicación en contextos cotidianos.', 'Relacions entre la suma i la resta: aplicació en contextos quotidians.'),
  es1('monetario', 'Sistema monetario europeo: monedas (1, 2 euros) y billetes de euro (5, 10, 20, 50 y 100), valor y equivalencia.', "Sistema monetari europeu: monedes (1, 2 euros) i bitllets d'euro (5, 10, 20, 50 i 100), valor i equivalència."),
];

/** Saberes del sentido numérico (Decret 175/2022, annex 2). */
const CAT_SABERS: readonly Saber[] = [
  sn('inicial', 'ci', 'comptatge', 'Estratègies variades de comptatge i recompte sistemàtic fins al 199.', 'Estrategias variadas de conteo y recuento sistemático hasta 199.'),
  sn('inicial', 'ci', 'estimacio', 'Estimacions raonades de quantitats en la resolució de problemes.', 'Estimaciones razonadas de cantidades al resolver problemas.'),
  sn('inicial', 'ci', 'lectura', 'Lectura, representació (recta numèrica), composició i descomposició de nombres naturals fins al 199.', 'Lectura, representación (recta numérica), composición y descomposición de números naturales hasta 199.'),
  sn('inicial', 'ci', 'representacio', 'Representació d\'una mateixa quantitat de diverses maneres, especialment el 10.', 'Representación de una misma cantidad de varias formas, sobre todo el 10.'),
  sn('inicial', 'ci', 'calcul-mental', 'Càlcul mental amb nombres naturals fins al 199, sobretot en el rang 1–20: el 10, dobles i quasi dobles.', 'Cálculo mental con naturales hasta 199, sobre todo de 1 a 20: el 10, dobles y casi dobles.'),
  sn('inicial', 'ci', 'suma-resta', 'Suma i resta de nombres naturals amb flexibilitat i sentit en situacions contextualitzades.', 'Suma y resta de naturales con flexibilidad y sentido en situaciones con contexto.'),
  sn('inicial', 'ci', 'base-deu', 'Relacions de les operacions amb el sistema de numeració de base deu fins al 199.', 'Relaciones de las operaciones con el sistema de numeración en base diez hasta 199.'),
  sn('inicial', 'ci', 'comparacio', 'Comparació i ordenació de nombres naturals en situacions de la vida quotidiana.', 'Comparación y ordenación de naturales en la vida cotidiana.'),
  sn('inicial', 'ci', 'relacio-suma-resta', 'Relacions entre la suma i la resta.', 'Relaciones entre la suma y la resta.'),
  sn('inicial', 'ci', 'monetari', 'Sistema monetari europeu: monedes i bitllets d\'1, 2, 5, 10, 20 i 50 euros; valor i equivalència.', 'Sistema monetario europeo: monedas y billetes de 1, 2, 5, 10, 20 y 50 euros; valor y equivalencia.'),
  sn('mitja', 'cm', 'operacions', 'Ús estratègic de la suma, la resta, la multiplicació i la divisió en situacions contextualitzades.', 'Uso estratégico de la suma, la resta, la multiplicación y la división en situaciones con contexto.'),
  sn('mitja', 'cm', 'comptatge', 'Estratègies variades de comptatge i recompte sistemàtic fins al 9.999.', 'Estrategias variadas de conteo y recuento sistemático hasta 9.999.'),
  sn('mitja', 'cm', 'lectura', 'Lectura, representació (recta numèrica), composició i descomposició de nombres naturals fins al 9.999.', 'Lectura, representación (recta numérica), composición y descomposición de naturales hasta 9.999.'),
  sn('mitja', 'cm', 'fraccions', 'Fraccions pròpies de denominador fins al 10 en contextos de la vida quotidiana.', 'Fracciones propias de denominador hasta 10 en la vida cotidiana.'),
  sn('mitja', 'cm', 'calcul-mental', 'Càlcul mental amb nombres naturals i amb fraccions senzilles com a part d\'una col·lecció.', 'Cálculo mental con naturales y con fracciones sencillas como parte de una colección.'),
  sn('mitja', 'cm', 'taules', 'Construcció de les taules de multiplicar (suma repetida, nombre de vegades, quadrícules) i automatització dels resultats més freqüents.', 'Construcción de las tablas de multiplicar (suma repetida, número de veces, cuadrículas) y automatización de los resultados más frecuentes.'),
  sn('mitja', 'cm', 'quatre-operacions', 'Suma, resta, multiplicació i divisió de nombres naturals amb flexibilitat, mentalment, per escrit o amb calculadora, i càlcul aproximat.', 'Suma, resta, multiplicación y división de naturales con flexibilidad, de cabeza, por escrito o con calculadora, y cálculo aproximado.'),
  sn('mitja', 'cm', 'comparacio', 'Comparació i ordenació de nombres naturals en la vida quotidiana, observant el patró del sistema decimal.', 'Comparación y ordenación de naturales en la vida cotidiana, observando el patrón del sistema decimal.'),
  sn('mitja', 'cm', 'relacions', 'Ús de les relacions entre les operacions per entendre-les i agilitzar el càlcul.', 'Uso de las relaciones entre las operaciones para entenderlas y agilizar el cálculo.'),
  // Sentit de la mesura (Castillo del Mercado, 15 dic): magnituds, unitats convencionals i estimació.
  { id: 'cat.cm.mes.magnituds', curriculum: 'cat', cycle: 'mitja', sense: 'measure', text: { ca: 'Magnituds de longitud, massa i capacitat: unitats convencionals (m, cm; kg, g; l, ml) i relacions entre elles.', es: 'Magnitudes de longitud, masa y capacidad: unidades convencionales (m, cm; kg, g; l, ml) y relaciones entre ellas.' } },
  { id: 'cat.cm.mes.temps', curriculum: 'cat', cycle: 'mitja', sense: 'measure', text: { ca: 'El temps: lectura de l’hora en rellotges analògics i digitals (en punt, quarts, minuts de 5 en 5), durades i calendari.', es: 'El tiempo: lectura de la hora en relojes analógicos y digitales (en punto, cuartos, minutos de 5 en 5), duraciones y calendario.' } },
  { id: 'cat.cm.mes.mesurament', curriculum: 'cat', cycle: 'mitja', sense: 'measure', text: { ca: 'Mesurament amb instruments (regle, balança, recipients graduats) i tria de la unitat adequada.', es: 'Medición con instrumentos (regla, balanza, recipientes graduados) y elección de la unidad adecuada.' } },
  // Sentit espacial (Castillo de los Espejos, 15 dic).
  { id: 'cat.cm.esp.figures', curriculum: 'cat', cycle: 'mitja', sense: 'spatial', text: { ca: 'Figures planes: elements (costats, vèrtexs), classificació i perímetre en quadrícula, amb materials manipulatius i eines digitals.', es: 'Figuras planas: elementos (lados, vértices), clasificación y perímetro en cuadrícula, con materiales manipulativos y herramientas digitales.' } },
  { id: 'cat.cm.esp.posicio', curriculum: 'cat', cycle: 'mitja', sense: 'spatial', text: { ca: 'Posició i moviment en el pla: itineraris en quadrícules i simetria respecte d’un eix.', es: 'Posición y movimiento en el plano: itinerarios en cuadrículas y simetría respecto a un eje.' } },
  // Sentit estocàstic (Observatorio de las Nubes, 15 dic).
  { id: 'cat.cm.est.dades', curriculum: 'cat', cycle: 'mitja', sense: 'stochastic', text: { ca: 'Recollida i organització de dades: recompte, taules, pictogrames i gràfics de barres; lectura, comparació i la moda.', es: 'Recogida y organización de datos: recuento, tablas, pictogramas y gráficos de barras; lectura, comparación y la moda.' } },
  { id: 'cat.cm.est.atzar', curriculum: 'cat', cycle: 'mitja', sense: 'stochastic', text: { ca: 'Incertesa: segur, possible i impossible en situacions properes.', es: 'Incertidumbre: seguro, posible e imposible en situaciones cercanas.' } },
  sn('mitja', 'cm', 'monetari', 'Càlcul i estimació de quantitats i canvis (euros i cèntims) en la vida quotidiana.', 'Cálculo y estimación de cantidades y cambios (euros y céntimos) en la vida cotidiana.'),
];

/** Todos los criterios y saberes, de los dos currículos (cada uno con su prefijo: `cat.`, `es.`). */
export const CRITERIA: readonly Criterion[] = [...CAT_CRITERIA, ...CAT_LATER_CRITERIA, ...STATE_CRITERIA, ...STATE_LATER_CRITERIA];
export const SABERS: readonly Saber[] = [...CAT_SABERS, ...STATE_SABERS];

/**
 * Bloques de Kalku. Cada habilidad está en un único bloque (lo comprueba un test).
 * Una habilidad nueva = añadirla a un bloque o crear uno con sus saberes.
 */
export const CURRICULUM_BLOCKS: readonly CurriculumBlock[] = [
  {
    id: 'calc-20',
    name: { es: 'Cálculo mental hasta 20', ca: 'Càlcul mental fins a 20' },
    skills: ['add-within-10', 'sub-within-10', 'add-within-20-no-carry', 'sub-within-20-no-borrow', 'add-within-20-carry', 'sub-within-20-borrow'],
    sabers: ['cat.ci.num.calcul-mental', 'cat.ci.num.relacio-suma-resta', 'es.c1.num.calculo-mental', 'es.c1.num.relacion-suma-resta'],
    criteria: ['cat.ci.2.1', 'cat.ci.5.1', 'es.c1.2.1', 'es.c1.5.1'],
  },
  {
    id: 'base-ten',
    name: { es: 'Números hasta 199', ca: 'Nombres fins al 199' },
    skills: ['tens-units', 'count-within-199', 'compare-within-199'],
    sabers: [
      'cat.ci.num.lectura',
      'cat.ci.num.base-deu',
      'cat.ci.num.representacio',
      'cat.ci.num.comptatge',
      'cat.ci.num.comparacio',
      'es.c1.num.lectura',
      'es.c1.num.base-diez',
      'es.c1.num.representacion',
      'es.c1.num.conteo',
      'es.c1.num.comparacion',
    ],
    criteria: ['cat.ci.1.2', 'cat.ci.5.1', 'es.c1.1.2', 'es.c1.5.1'],
    scope: { es: 'Decenas y unidades hasta 99; contar y comparar hasta 199 (el estatal llega a 999).', ca: "Desenes i unitats fins al 99; comptar i comparar fins al 199 (l'estatal arriba al 999)." },
  },
  {
    id: 'add-sub-100',
    name: { es: 'Sumas y restas hasta 100', ca: 'Sumes i restes fins a 100' },
    skills: ['add-within-100-no-carry', 'sub-within-100-no-borrow', 'add-within-100-carry', 'sub-within-100-borrow'],
    sabers: ['cat.ci.num.suma-resta', 'cat.ci.num.base-deu', 'es.c1.num.suma-resta', 'es.c1.num.base-diez'],
    criteria: ['cat.ci.2.1', 'cat.ci.5.1', 'es.c1.2.1', 'es.c1.5.1'],
    scope: { es: 'Hasta 100 (el currículo llega a 199 en Cataluña y a 999 en el estatal).', ca: "Fins a 100 (el currículum arriba al 199 a Catalunya i al 999 a l'estatal)." },
  },
  {
    id: 'money',
    name: { es: 'Euros', ca: 'Euros' },
    skills: ['money-within-50'],
    sabers: ['cat.ci.num.monetari', 'es.c1.num.monetario'],
    criteria: ['cat.ci.1.1', 'cat.ci.5.2', 'es.c1.1.1', 'es.c1.5.2'],
    scope: { es: 'Monedas de 1 y 2 € y billetes de 5 a 50 €: juntar y pagar (el estatal llega a billetes de 100 €).', ca: "Monedes d'1 i 2 € i bitllets de 5 a 50 €: ajuntar i pagar (l'estatal arriba a bitllets de 100 €)." },
  },
  {
    id: 'problems',
    name: { es: 'Problemas', ca: 'Problemes' },
    skills: ['word-problems-within-10', 'word-problems-within-100', 'word-problems-mult', 'word-problems-div'],
    sabers: ['cat.ci.num.suma-resta', 'cat.ci.num.estimacio', 'cat.cm.num.operacions', 'es.c1.num.suma-resta', 'es.c1.num.estimacion', 'es.c2.num.operaciones'],
    criteria: ['cat.ci.1.1', 'cat.ci.2.1', 'cat.ci.2.3', 'es.c1.1.1', 'es.c1.2.1', 'es.c1.2.2'],
  },
  {
    // Ciclo medio (3.º–4.º): sus criterios son los de ese ciclo (en el informe salen con «CM» o «C2»).
    id: 'mult',
    name: { es: 'Tablas de multiplicar', ca: 'Taules de multiplicar' },
    skills: ['mult-2-5-10', 'mult-3-4', 'mult-6-7', 'mult-8-9'],
    sabers: ['cat.cm.num.taules', 'cat.cm.num.calcul-mental', 'cat.cm.num.relacions', 'es.c2.num.tablas', 'es.c2.num.calculo-mental', 'es.c2.num.relaciones'],
    criteria: ['cat.cm.4.3', 'cat.cm.5.1', 'es.c2.3.1', 'es.c2.5.1'],
    scope: { es: 'Tablas del 2 al 10 (ciclo medio).', ca: 'Taules del 2 al 10 (cicle mitjà).' },
  },
  {
    // Lago del Reparto (#165): dividir como repartir y como la tabla al revés; con resto, en 4.º.
    id: 'div',
    name: { es: 'Dividir', ca: 'Dividir' },
    skills: ['div-share', 'div-tables', 'div-remainder'],
    sabers: ['cat.cm.num.quatre-operacions', 'cat.cm.num.relacions', 'cat.cm.num.operacions', 'es.c2.num.cuatro-operaciones', 'es.c2.num.relaciones', 'es.c2.num.operaciones'],
    criteria: ['cat.cm.2.1', 'cat.cm.5.1', 'es.c2.2.1', 'es.c2.5.1'],
    scope: {
      es: 'Dividir hasta 100 entre números de una cifra (y entre 10), exacta y con resto (ciclo medio); de cabeza, sin la división por escrito.',
      ca: 'Dividir fins a 100 entre nombres d’una xifra (i entre 10), exacta i amb residu (cicle mitjà); de cap, sense la divisió per escrit.',
    },
  },
  {
    // Molino de los Trozos (15 dic): fracciones a nivel de inicio, con dibujo (3.º; 4.º profundiza).
    id: 'frac',
    name: { es: 'Fracciones', ca: 'Fraccions' },
    skills: ['frac-read', 'frac-of', 'frac-compare'],
    sabers: ['cat.cm.num.fraccions', 'cat.cm.num.calcul-mental', 'es.c2.num.fracciones', 'es.c2.num.comparacion'],
    criteria: ['cat.cm.2.1', 'cat.cm.6.1', 'es.c2.2.1', 'es.c2.6.1'],
    scope: {
      es: 'Fracciones de uso habitual (mitad, tercio, cuarto… décimo) con dibujo: leer la parte pintada, parte de una colección y comparar trozos del mismo entero (nivel de inicio).',
      ca: 'Fraccions d’ús habitual (meitat, terç, quart… desè) amb dibuix: llegir la part pintada, part d’una col·lecció i comparar trossos del mateix sencer (nivell d’inici).',
    },
  },
  {
    // Castillo del Mercado (15 dic): el cambio hasta 100 € y medir con equivalencias redondas (nivel de inicio).
    id: 'measure',
    name: { es: 'Medida y cambio', ca: 'Mesura i canvi' },
    skills: ['money-change-100', 'measure-length', 'measure-mass', 'measure-capacity'],
    sabers: ['cat.cm.num.monetari', 'cat.cm.mes.magnituds', 'cat.cm.mes.mesurament', 'es.c2.num.monetario', 'es.c2.med.magnitudes', 'es.c2.med.medicion'],
    criteria: ['cat.cm.2.1', 'cat.cm.6.1', 'es.c2.2.1', 'es.c2.6.1'],
    scope: {
      es: 'El cambio con euros enteros hasta 100; metros y centímetros, kilos y gramos, litros y mililitros con equivalencias redondas y medios; medir con regla desde el 0 (nivel de inicio, sin decimales).',
      ca: 'El canvi amb euros sencers fins a 100; metres i centímetres, quilos i grams, litres i mil·lilitres amb equivalències rodones i meitats; mesurar amb regle des del 0 (nivell d’inici, sense decimals).',
    },
  },
  {
    // Castillo de los Espejos (15 dic): figuras planas, perímetro en cuadrícula, simetría y recorridos (nivel de inicio).
    id: 'spatial',
    name: { es: 'Formas y espacio', ca: 'Formes i espai' },
    skills: ['geo-sides', 'geo-perimeter', 'geo-symmetry', 'geo-path'],
    sabers: ['cat.cm.esp.figures', 'cat.cm.esp.posicio', 'es.c2.esp.figuras', 'es.c2.esp.localizacion'],
    criteria: ['cat.cm.1.2', 'cat.cm.3.3', 'es.c2.1.2', 'es.c2.3.1'],
    scope: {
      es: 'Lados y vértices de figuras de 3 a 6 lados (también giradas), perímetro contando lados de cuadrito (hasta 18), completar una figura simétrica con eje vertical y contar las casillas de un recorrido (nivel de inicio; caras de los cuerpos y ángulo recto, en 4.º).',
      ca: 'Costats i vèrtexs de figures de 3 a 6 costats (també girades), perímetre comptant costats de quadret (fins a 18), completar una figura simètrica amb eix vertical i comptar les caselles d’un recorregut (nivell d’inici; cares dels cossos i angle recte, a 4t).',
    },
  },
  {
    // Observatorio de las Nubes (15 dic): recuento con palitos, tablas, pictogramas, barras, la moda y el azar (nivel de inicio).
    id: 'data',
    name: { es: 'Datos', ca: 'Dades' },
    skills: ['data-tally', 'data-read', 'data-compare', 'data-mode', 'data-chance'],
    sabers: ['cat.cm.est.dades', 'cat.cm.est.atzar', 'es.c2.est.datos', 'es.c2.est.azar'],
    criteria: ['cat.cm.1.1', 'cat.cm.5.2', 'es.c2.1.1', 'es.c2.5.2'],
    scope: {
      es: 'Leer un recuento con palitos (hasta 20), cuántas de una cosa en una tabla, un pictograma o un gráfico de barras de 1 en 1 (hasta 10), cuántas más o cuántas en total (hasta 20), la moda como valor y si algo es seguro, puede salir o imposible mirando un tarro (nivel de inicio; escala de 2 en 2 y probabilidad con números, en 4.º y después).',
      ca: 'Llegir un recompte amb bastonets (fins a 20), quantes d’una cosa en una taula, un pictograma o un gràfic de barres d’1 en 1 (fins a 10), quantes més o quantes en total (fins a 20), la moda com a valor i si una cosa és segura, pot sortir o és impossible mirant un pot (nivell d’inici; escala de 2 en 2 i probabilitat amb nombres, a 4t i després).',
    },
  },
  {
    // Torre del Reloj (el final de 3.º, 15 dic): la hora en reloj de 12 horas y el calendario (nivel de inicio).
    id: 'time',
    name: { es: 'La hora y el calendario', ca: 'L’hora i el calendari' },
    skills: ['time-hour', 'time-quarter', 'time-minutes', 'time-duration', 'time-calendar'],
    sabers: ['cat.cm.mes.temps', 'es.c2.med.tiempo'],
    criteria: ['cat.cm.2.1', 'cat.cm.6.1', 'es.c2.2.1', 'es.c2.6.1'],
    scope: {
      es: 'Leer la hora en un reloj de agujas de 12 horas (en punto, y media, los cuartos y los minutos de 5 en 5) y en uno digital, cuánto falta o cuánto dura algo (hasta 60 minutos) y los días que faltan en una semana o los meses en un año (nivel de inicio; reloj de 24 horas, a 4.º).',
      ca: 'Llegir l’hora en un rellotge d’agulles de 12 hores (en punt, els quarts i els minuts de 5 en 5) i en un de digital, quant falta o quant dura una cosa (fins a 60 minuts) i els dies que falten en una setmana o els mesos en un any (nivell d’inici; rellotge de 24 hores, a 4t).',
    },
  },
];

export function criterion(id: string): Criterion | undefined {
  return CRITERIA.find((c) => c.id === id);
}

export function saber(id: string): Saber | undefined {
  return SABERS.find((s) => s.id === id);
}

/** El bloque de una habilidad. Todas tienen uno (test). */
export function blockOfSkill(skill: SkillId): CurriculumBlock {
  const block = CURRICULUM_BLOCKS.find((b) => b.skills.includes(skill));
  if (!block) throw new Error(`La habilidad ${skill} no tiene bloque del currículo`);
  return block;
}

/** Saberes del sentido numérico de un ciclo que Kalku aún no trabaja, en un currículo. */
export function uncoveredSabers(cycle: Cycle = 'inicial', curriculum: CurriculumId = 'cat'): Saber[] {
  const covered = new Set(CURRICULUM_BLOCKS.flatMap((b) => b.sabers));
  return SABERS.filter((s) => s.cycle === cycle && s.curriculum === curriculum && !covered.has(s.id));
}

/** Comprueba los datos: errores en castellano, vacío si todo está bien. */
export function validateCurriculum(): string[] {
  const errors: string[] = [];
  for (const skill of SKILL_IDS) {
    const n = CURRICULUM_BLOCKS.filter((b) => b.skills.includes(skill)).length;
    if (n !== 1) errors.push(`La habilidad ${skill} está en ${n} bloques (debe estar en uno).`);
  }
  for (const b of CURRICULUM_BLOCKS) {
    for (const s of b.sabers) if (!saber(s)) errors.push(`El bloque ${b.id} cita un saber que no existe: ${s}.`);
    for (const c of b.criteria) if (!criterion(c)) errors.push(`El bloque ${b.id} cita un criterio que no existe: ${c}.`);
    if (b.sabers.length === 0) errors.push(`El bloque ${b.id} no tiene saberes.`);
    for (const id of [...b.sabers, ...b.criteria]) {
      const item = saber(id) ?? criterion(id);
      if (item && !id.startsWith(`${item.curriculum}.`)) errors.push(`El id ${id} no empieza por su currículo.`);
    }
  }
  const ids = [...CRITERIA.map((c) => c.id), ...SABERS.map((s) => s.id), ...CURRICULUM_BLOCKS.map((b) => b.id)];
  for (const id of new Set(ids)) if (ids.filter((x) => x === id).length > 1) errors.push(`Id repetido: ${id}.`);
  return errors;
}
