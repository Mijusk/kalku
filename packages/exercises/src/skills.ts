import type { Localized, SkillId, SkillOperator } from './types.js';

export interface SkillDefinition {
  id: SkillId;
  operator: SkillOperator;
  /** Nombre para paneles de familias y docentes. */
  name: Localized;
  /** Curso orientativo (LOMLOE). */
  grade: string;
  /** Habilidades que conviene dominar antes. */
  prerequisites: SkillId[];
}

/**
 * Currículo, en orden. El índice + 1 es la dificultad base.
 * Para añadir una habilidad: añadirla a `SkillId` (types.ts), aquí, y su
 * generador en generators.ts. Los tests comprueban que todas tienen uno.
 */
export const SKILLS: readonly SkillDefinition[] = [
  {
    id: 'add-within-10',
    operator: '+',
    name: { es: 'Sumas hasta 10', ca: 'Sumes fins a 10' },
    grade: '1.º',
    prerequisites: [],
  },
  {
    id: 'sub-within-10',
    operator: '-',
    name: { es: 'Restas hasta 10', ca: 'Restes fins a 10' },
    grade: '1.º',
    prerequisites: ['add-within-10'],
  },
  {
    id: 'add-within-20-no-carry',
    operator: '+',
    name: { es: 'Sumas hasta 20 sin llevar', ca: 'Sumes fins a 20 sense portar' },
    grade: '1.º',
    prerequisites: ['add-within-10'],
  },
  {
    id: 'sub-within-20-no-borrow',
    operator: '-',
    name: { es: 'Restas hasta 20 sin llevar', ca: 'Restes fins a 20 sense portar' },
    grade: '1.º',
    prerequisites: ['sub-within-10', 'add-within-20-no-carry'],
  },
  {
    id: 'add-within-20-carry',
    operator: '+',
    name: { es: 'Sumas hasta 20 llevando', ca: 'Sumes fins a 20 portant' },
    grade: '1.º–2.º',
    prerequisites: ['add-within-20-no-carry'],
  },
  {
    id: 'sub-within-20-borrow',
    operator: '-',
    name: { es: 'Restas hasta 20 llevando', ca: 'Restes fins a 20 portant' },
    grade: '1.º–2.º',
    prerequisites: ['sub-within-20-no-borrow', 'add-within-20-carry'],
  },
  // Al final para no mover la dificultad de las demás: la prueba de nivel la trata como la más difícil.
  {
    id: 'word-problems-within-10',
    operator: 'mixed',
    name: { es: 'Problemas hasta 10', ca: 'Problemes fins a 10' },
    grade: '1.º',
    prerequisites: ['add-within-10', 'sub-within-10'],
  },
  // Bosque de las Decenas (2.º): números hasta 100.
  {
    id: 'tens-units',
    operator: '+',
    name: { es: 'Decenas y unidades', ca: 'Desenes i unitats' },
    grade: '1.º–2.º',
    prerequisites: ['add-within-20-no-carry'],
  },
  {
    id: 'add-within-100-no-carry',
    operator: '+',
    name: { es: 'Sumas hasta 100 sin llevar', ca: 'Sumes fins a 100 sense portar' },
    grade: '2.º',
    prerequisites: ['tens-units'],
  },
  {
    id: 'sub-within-100-no-borrow',
    operator: '-',
    name: { es: 'Restas hasta 100 sin llevar', ca: 'Restes fins a 100 sense portar' },
    grade: '2.º',
    prerequisites: ['tens-units', 'sub-within-20-no-borrow'],
  },
  {
    id: 'add-within-100-carry',
    operator: '+',
    name: { es: 'Sumas hasta 100 llevando', ca: 'Sumes fins a 100 portant' },
    grade: '2.º',
    prerequisites: ['add-within-100-no-carry', 'add-within-20-carry'],
  },
  {
    id: 'sub-within-100-borrow',
    operator: '-',
    name: { es: 'Restas hasta 100 llevando', ca: 'Restes fins a 100 portant' },
    grade: '2.º',
    prerequisites: ['sub-within-100-no-borrow', 'sub-within-20-borrow'],
  },
  {
    id: 'word-problems-within-100',
    operator: 'mixed',
    name: { es: 'Problemas hasta 100', ca: 'Problemes fins a 100' },
    grade: '2.º',
    prerequisites: ['word-problems-within-10', 'add-within-100-no-carry', 'sub-within-100-no-borrow'],
  },
  // Lo que pide el currículo del ciclo inicial y aún faltaba (docs/CURRICULO.md): contar y comparar
  // hasta 199 y el dinero (euros). Son preguntas con enunciado (operador `mixed`, criaturas problemus).
  {
    id: 'count-within-199',
    operator: 'mixed',
    name: { es: 'Contar hasta 199', ca: 'Comptar fins a 199' },
    grade: '2.º',
    prerequisites: ['tens-units'],
  },
  {
    id: 'compare-within-199',
    operator: 'mixed',
    name: { es: 'Comparar números hasta 199', ca: 'Comparar nombres fins a 199' },
    grade: '2.º',
    prerequisites: ['count-within-199'],
  },
  {
    id: 'money-within-50',
    operator: 'mixed',
    name: { es: 'Euros: monedas y billetes', ca: 'Euros: monedes i bitllets' },
    grade: '2.º',
    prerequisites: ['add-within-100-no-carry', 'sub-within-100-no-borrow'],
  },
  // Montes de las Tablas (2.º–3.º): multiplicar. Primero las tablas fáciles (2, 5 y 10: dobles y contar
  // de 5 en 5 y de 10 en 10) y luego las que se apoyan en ellas.
  {
    id: 'mult-2-5-10',
    operator: '*',
    name: { es: 'Tablas del 2, del 5 y del 10', ca: 'Taules del 2, del 5 i del 10' },
    grade: '2.º–3.º',
    prerequisites: ['add-within-100-no-carry'],
  },
  {
    id: 'mult-3-4',
    operator: '*',
    name: { es: 'Tablas del 3 y del 4', ca: 'Taules del 3 i del 4' },
    grade: '3.º',
    prerequisites: ['mult-2-5-10'],
  },
  {
    id: 'mult-6-7',
    operator: '*',
    name: { es: 'Tablas del 6 y del 7', ca: 'Taules del 6 i del 7' },
    grade: '3.º',
    prerequisites: ['mult-3-4'],
  },
  {
    id: 'mult-8-9',
    operator: '*',
    name: { es: 'Tablas del 8 y del 9', ca: 'Taules del 8 i del 9' },
    grade: '3.º',
    prerequisites: ['mult-6-7'],
  },
  {
    id: 'word-problems-mult',
    operator: 'mixed',
    name: { es: 'Problemas de multiplicar', ca: 'Problemes de multiplicar' },
    grade: '3.º',
    prerequisites: ['mult-3-4', 'word-problems-within-100'],
  },
  // Lago del Reparto (3.º–4.º): dividir. Primero repartir por igual con números pequeños, luego la
  // división como lo contrario de las tablas, con resto (4.º) y los problemas de repartir y agrupar.
  {
    id: 'div-share',
    operator: '/',
    name: { es: 'Repartir por igual', ca: 'Repartir a parts iguals' },
    grade: '3.º',
    prerequisites: ['mult-2-5-10', 'mult-3-4'],
  },
  {
    id: 'div-tables',
    operator: '/',
    name: { es: 'Dividir con las tablas', ca: 'Dividir amb les taules' },
    grade: '3.º',
    prerequisites: ['div-share', 'mult-6-7', 'mult-8-9'],
  },
  {
    id: 'div-remainder',
    operator: '/',
    name: { es: 'Dividir con resto', ca: 'Dividir amb residu' },
    grade: '4.º',
    prerequisites: ['div-tables'],
  },
  {
    id: 'word-problems-div',
    operator: 'mixed',
    name: { es: 'Problemas de dividir', ca: 'Problemes de dividir' },
    grade: '3.º–4.º',
    prerequisites: ['div-tables', 'word-problems-mult'],
  },
  // Molino de los Trozos (3.º, nivel de inicio): fracciones con dibujo. Leer la parte pintada, parte de una
  // colección y qué trozo es más grande (debate del 15 dic, docs/DECISIONS.md).
  {
    id: 'frac-read',
    operator: '/',
    name: { es: 'Leer fracciones', ca: 'Llegir fraccions' },
    grade: '3.º',
    prerequisites: ['div-share'],
  },
  {
    id: 'frac-of',
    operator: '/',
    name: { es: 'Fracción de una cantidad', ca: 'Fracció d’una quantitat' },
    grade: '3.º',
    prerequisites: ['frac-read', 'div-tables'],
  },
  {
    id: 'frac-compare',
    operator: '/',
    name: { es: 'Comparar fracciones', ca: 'Comparar fraccions' },
    grade: '3.º',
    prerequisites: ['frac-read'],
  },
  // Castillo del Mercado (3.º, nivel de inicio): el cambio hasta 100 € y la medida (metros y centímetros,
  // kilos y gramos, litros y mililitros), solo equivalencias redondas (debate del 15 dic, docs/DECISIONS.md).
  {
    id: 'money-change-100',
    operator: 'mixed',
    name: { es: 'El cambio hasta 100 €', ca: 'El canvi fins a 100 €' },
    grade: '3.º',
    prerequisites: ['money-within-50', 'sub-within-100-borrow'],
  },
  {
    id: 'measure-length',
    operator: 'mixed',
    name: { es: 'Metros y centímetros', ca: 'Metres i centímetres' },
    grade: '3.º',
    prerequisites: ['mult-2-5-10'],
  },
  {
    id: 'measure-mass',
    operator: 'mixed',
    name: { es: 'Kilos y gramos', ca: 'Quilos i grams' },
    grade: '3.º',
    prerequisites: ['measure-length'],
  },
  {
    id: 'measure-capacity',
    operator: 'mixed',
    name: { es: 'Litros y mililitros', ca: 'Litres i mil·lilitres' },
    grade: '3.º',
    prerequisites: ['measure-mass'],
  },
  // Castillo de los Espejos (3.º, nivel de inicio): figuras, perímetro en cuadrícula, simetría y
  // recorridos, todo contado en un dibujo (debate del 15 dic, docs/DECISIONS.md).
  {
    id: 'geo-sides',
    operator: 'mixed',
    name: { es: 'Lados y vértices', ca: 'Costats i vèrtexs' },
    grade: '3.º',
    prerequisites: ['measure-length'],
  },
  {
    id: 'geo-perimeter',
    operator: 'mixed',
    name: { es: 'El perímetro en cuadrícula', ca: 'El perímetre en quadrícula' },
    grade: '3.º',
    prerequisites: ['geo-sides', 'add-within-20-carry'],
  },
  {
    id: 'geo-symmetry',
    operator: 'mixed',
    name: { es: 'Completar la simetría', ca: 'Completar la simetria' },
    grade: '3.º',
    prerequisites: ['geo-sides'],
  },
  {
    id: 'geo-path',
    operator: 'mixed',
    name: { es: 'Recorridos en cuadrícula', ca: 'Recorreguts en quadrícula' },
    grade: '3.º',
    prerequisites: ['geo-symmetry'],
  },
  // Observatorio de las Nubes (3.º, nivel de inicio): palitos, tablas, pictogramas y barras de 1 en 1,
  // y la moda como valor (debate del 15 dic, docs/DECISIONS.md).
  {
    id: 'data-tally',
    operator: 'mixed',
    name: { es: 'Contar con palitos', ca: 'Comptar amb bastonets' },
    grade: '3.º',
    prerequisites: ['geo-sides'],
  },
  {
    id: 'data-read',
    operator: 'mixed',
    name: { es: 'Leer tablas y gráficos', ca: 'Llegir taules i gràfics' },
    grade: '3.º',
    prerequisites: ['data-tally'],
  },
  {
    id: 'data-compare',
    operator: 'mixed',
    name: { es: 'Comparar en un gráfico', ca: 'Comparar en un gràfic' },
    grade: '3.º',
    prerequisites: ['data-read', 'sub-within-20-borrow'],
  },
  {
    id: 'data-mode',
    operator: 'mixed',
    name: { es: 'La moda', ca: 'La moda' },
    grade: '3.º',
    prerequisites: ['data-read'],
  },
  {
    // El azar con tres palabras (debate del Observatorio, 15 dic): se contesta tocando, no con números.
    id: 'data-chance',
    operator: 'mixed',
    name: { es: 'Seguro, puede salir o imposible', ca: 'Segur, pot sortir o impossible' },
    grade: '3.º',
    prerequisites: ['data-read'],
  },
  // Torre del Reloj (el final de 3.º, debate del 15 dic): reloj de 12 horas sin mover agujas,
  // de en punto y media a los cuartos, de 5 en 5, cuánto falta y el calendario.
  {
    id: 'time-hour',
    operator: 'mixed',
    name: { es: 'En punto y y media', ca: 'En punt i dos quarts' },
    grade: '3.º',
    prerequisites: ['data-read'],
  },
  {
    // Se contesta tocando una de tres frases (`clockPhrase`): en catalán, con quarts.
    id: 'time-quarter',
    operator: 'mixed',
    name: { es: 'Y cuarto y menos cuarto', ca: 'Els quarts' },
    grade: '3.º',
    prerequisites: ['time-hour'],
  },
  {
    id: 'time-minutes',
    operator: 'mixed',
    name: { es: 'Minutos de 5 en 5', ca: 'Minuts de 5 en 5' },
    grade: '3.º',
    prerequisites: ['time-hour', 'mult-2-5-10'],
  },
  {
    id: 'time-duration',
    operator: 'mixed',
    name: { es: 'Cuánto falta y cuánto dura', ca: 'Quant falta i quant dura' },
    grade: '3.º',
    prerequisites: ['time-minutes'],
  },
  {
    id: 'time-calendar',
    operator: 'mixed',
    name: { es: 'Días, semanas y meses', ca: 'Dies, setmanes i mesos' },
    grade: '3.º',
    prerequisites: ['time-hour'],
  },
];

/**
 * Las tablas de cada habilidad de multiplicar: uno de los dos factores es
 * siempre de aquí (el otro, de 2 a 10).
 */
export const MULT_TABLES: Readonly<Partial<Record<SkillId, readonly number[]>>> = {
  'mult-2-5-10': [2, 5, 10],
  'mult-3-4': [3, 4],
  'mult-6-7': [6, 7],
  'mult-8-9': [8, 9],
};

export const SKILL_IDS: readonly SkillId[] = SKILLS.map((s) => s.id);

export function getSkill(id: SkillId): SkillDefinition {
  const skill = SKILLS.find((s) => s.id === id);
  if (!skill) throw new Error(`Habilidad desconocida: ${id}`);
  return skill;
}

/** Dificultad base (desde 1) según la posición en el currículo. */
export function skillDifficulty(id: SkillId): number {
  return SKILL_IDS.indexOf(id) + 1;
}
