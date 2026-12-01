import { SKILL_IDS, type Localized, type SkillId } from '@kalku/exercises';

/**
 * Currículo oficial como datos (#135, docs/CURRICULO.md).
 *
 * De momento solo el de Cataluña (Decret 175/2022, annex 2 «Matemàtiques»),
 * que se ha leído entero. El estatal (RD 157/2022) se añadirá cuando se lea su
 * anexo de Matemáticas: aquí no se cita nada sin verificar.
 *
 * El currículo va por ciclos de dos cursos, no por curso: el reparto de 1.º y
 * 2.º lo decide cada centro (lo puede decir en su temario).
 *
 * El texto `ca` es el oficial (resumido cuando es largo); el `es` es una
 * traducción nuestra, no un texto oficial.
 */

export type CurriculumId = 'cat';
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
export const CRITERIA: readonly Criterion[] = [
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

/** Saberes del sentido numérico (Decret 175/2022, annex 2). */
export const SABERS: readonly Saber[] = [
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

/**
 * Bloques de Kalku. Cada habilidad está en un único bloque (lo comprueba un test).
 * Una habilidad nueva = añadirla a un bloque o crear uno con sus saberes.
 */
export const CURRICULUM_BLOCKS: readonly CurriculumBlock[] = [
  {
    id: 'calc-20',
    name: { es: 'Cálculo mental hasta 20', ca: 'Càlcul mental fins a 20' },
    skills: ['add-within-10', 'sub-within-10', 'add-within-20-no-carry', 'sub-within-20-no-borrow', 'add-within-20-carry', 'sub-within-20-borrow'],
    sabers: ['cat.ci.num.calcul-mental', 'cat.ci.num.relacio-suma-resta'],
    criteria: ['cat.ci.2.1', 'cat.ci.5.1'],
  },
  {
    id: 'base-ten',
    name: { es: 'Decenas y unidades', ca: 'Desenes i unitats' },
    skills: ['tens-units'],
    sabers: ['cat.ci.num.lectura', 'cat.ci.num.base-deu', 'cat.ci.num.representacio'],
    criteria: ['cat.ci.1.2', 'cat.ci.5.1'],
    scope: { es: 'Hasta 99.', ca: 'Fins al 99.' },
  },
  {
    id: 'add-sub-100',
    name: { es: 'Sumas y restas hasta 100', ca: 'Sumes i restes fins a 100' },
    skills: ['add-within-100-no-carry', 'sub-within-100-no-borrow', 'add-within-100-carry', 'sub-within-100-borrow'],
    sabers: ['cat.ci.num.suma-resta', 'cat.ci.num.base-deu'],
    criteria: ['cat.ci.2.1', 'cat.ci.5.1'],
    scope: { es: 'Hasta 100 (el currículo llega a 199).', ca: 'Fins a 100 (el currículum arriba al 199).' },
  },
  {
    id: 'problems',
    name: { es: 'Problemas', ca: 'Problemes' },
    skills: ['word-problems-within-10', 'word-problems-within-100', 'word-problems-mult'],
    sabers: ['cat.ci.num.suma-resta', 'cat.ci.num.estimacio', 'cat.cm.num.operacions'],
    criteria: ['cat.ci.1.1', 'cat.ci.2.1', 'cat.ci.2.3'],
  },
  {
    // Ciclo medio (3.º–4.º). Sus criterios se añadirán cuando se lean en el Decret: aquí no se cita nada sin verificar.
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

/** Saberes del sentido numérico del ciclo inicial que Kalku aún no trabaja. */
export function uncoveredSabers(cycle: Cycle = 'inicial'): Saber[] {
  const covered = new Set(CURRICULUM_BLOCKS.flatMap((b) => b.sabers));
  return SABERS.filter((s) => s.cycle === cycle && !covered.has(s.id));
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
  }
  const ids = [...CRITERIA.map((c) => c.id), ...SABERS.map((s) => s.id), ...CURRICULUM_BLOCKS.map((b) => b.id)];
  for (const id of new Set(ids)) if (ids.filter((x) => x === id).length > 1) errors.push(`Id repetido: ${id}.`);
  return errors;
}
