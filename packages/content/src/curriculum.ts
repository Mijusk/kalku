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
  /** Sentido del currículo. De momento solo el numérico. */
  sense: 'numeric';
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

/** Saberes básicos del primer ciclo, A. Sentido numérico (RD 157/2022, anexo II). */
const STATE_SABERS: readonly Saber[] = [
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
  sn('mitja', 'cm', 'operacions', 'Les quatre operacions amb nombres naturals, taules de multiplicar i càlcul aproximat.', 'Las cuatro operaciones con naturales, tablas de multiplicar y cálculo aproximado.'),
];

/** Todos los criterios y saberes, de los dos currículos (cada uno con su prefijo: `cat.`, `es.`). */
export const CRITERIA: readonly Criterion[] = [...CAT_CRITERIA, ...STATE_CRITERIA];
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
    name: { es: 'Decenas y unidades', ca: 'Desenes i unitats' },
    skills: ['tens-units'],
    sabers: ['cat.ci.num.lectura', 'cat.ci.num.base-deu', 'cat.ci.num.representacio', 'es.c1.num.lectura', 'es.c1.num.base-diez', 'es.c1.num.representacion'],
    criteria: ['cat.ci.1.2', 'cat.ci.5.1', 'es.c1.1.2', 'es.c1.5.1'],
    scope: { es: 'Hasta 99.', ca: 'Fins al 99.' },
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
    id: 'problems',
    name: { es: 'Problemas', ca: 'Problemes' },
    skills: ['word-problems-within-10', 'word-problems-within-100', 'word-problems-mult'],
    sabers: ['cat.ci.num.suma-resta', 'cat.ci.num.estimacio', 'cat.cm.num.operacions', 'es.c1.num.suma-resta', 'es.c1.num.estimacion'],
    criteria: ['cat.ci.1.1', 'cat.ci.2.1', 'cat.ci.2.3', 'es.c1.1.1', 'es.c1.2.1', 'es.c1.2.2'],
  },
  {
    // Ciclo medio (3.º–4.º). Sus criterios se añadirán cuando se lean en el Decret y en el RD: aquí no se cita nada sin verificar.
    id: 'mult',
    name: { es: 'Tablas de multiplicar', ca: 'Taules de multiplicar' },
    skills: ['mult-2-5-10', 'mult-3-4', 'mult-6-7', 'mult-8-9'],
    sabers: ['cat.cm.num.operacions'],
    criteria: [],
    scope: { es: 'Tablas del 2 al 10 (ciclo medio); dividir, todavía no.', ca: 'Taules del 2 al 10 (cicle mitjà); dividir, encara no.' },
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
