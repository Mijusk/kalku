import { SKILL_IDS, type Localized, type SkillId } from '@kalku/exercises';
import { summaryDay } from './weeklySummary.js';

/**
 * Frase para casa (#267, idea de Elena en el debate de cuatro; debate de la
 * escuela del 11 dic, duda 3). Una sola frase de esfuerzo, al niño y en
 * segunda persona, para que el adulto se la lea: «Hoy has insistido con las restas».
 *
 * - Sale de lo que el servidor ya guarda por habilidad (dominio, intentos y la
 *   fecha de la última respuesta). Nada nuevo.
 * - Del último día jugado (hora de Madrid), la habilidad con menos dominio: es
 *   donde insistir tiene sentido. La frase no dice que cueste.
 * - El día, bien dicho: hoy, esta semana o «la última vez».
 * - Si nunca ha jugado, no hay frase (ni «aún no ha jugado»).
 * - Nunca compara ni lleva números (`COMPARES`, con test).
 */

/** Lo que se lee del servidor por habilidad (tabla `progress`). */
export interface PracticeRow {
  skill: SkillId;
  mastery: number;
  attempts: number;
  /** ISO de la última respuesta de esa habilidad. */
  updatedAt: string;
}

/** De qué se habla en la frase: el tema con su artículo («las restas», «les taules»). */
export const SKILL_TOPIC: Readonly<Record<SkillId, Localized>> = {
  'add-within-10': { es: 'las sumas', ca: 'les sumes' },
  'sub-within-10': { es: 'las restas', ca: 'les restes' },
  'add-within-20-no-carry': { es: 'las sumas', ca: 'les sumes' },
  'sub-within-20-no-borrow': { es: 'las restas', ca: 'les restes' },
  'add-within-20-carry': { es: 'las sumas llevando', ca: 'les sumes portant-ne' },
  'sub-within-20-borrow': { es: 'las restas llevando', ca: 'les restes portant-ne' },
  'word-problems-within-10': { es: 'los problemas', ca: 'els problemes' },
  'tens-units': { es: 'las decenas', ca: 'les desenes' },
  'add-within-100-no-carry': { es: 'las sumas', ca: 'les sumes' },
  'sub-within-100-no-borrow': { es: 'las restas', ca: 'les restes' },
  'add-within-100-carry': { es: 'las sumas llevando', ca: 'les sumes portant-ne' },
  'sub-within-100-borrow': { es: 'las restas llevando', ca: 'les restes portant-ne' },
  'word-problems-within-100': { es: 'los problemas', ca: 'els problemes' },
  'count-within-199': { es: 'los números hasta 199', ca: 'els nombres fins a 199' },
  'compare-within-199': { es: 'comparar números', ca: 'comparar nombres' },
  'money-within-50': { es: 'los euros', ca: 'els euros' },
  'mult-2-5-10': { es: 'las tablas', ca: 'les taules' },
  'mult-3-4': { es: 'las tablas', ca: 'les taules' },
  'mult-6-7': { es: 'las tablas', ca: 'les taules' },
  'mult-8-9': { es: 'las tablas', ca: 'les taules' },
  'word-problems-mult': { es: 'los problemas de multiplicar', ca: 'els problemes de multiplicar' },
  'div-share': { es: 'los repartos', ca: 'els repartiments' },
  'div-tables': { es: 'las divisiones', ca: 'les divisions' },
  'div-remainder': { es: 'las divisiones con resto', ca: 'les divisions amb residu' },
  'word-problems-div': { es: 'los problemas de repartir', ca: 'els problemes de repartir' },
  'frac-read': { es: 'las fracciones', ca: 'les fraccions' },
  'frac-of': { es: 'las partes de una cantidad', ca: 'les parts d’una quantitat' },
  'frac-compare': { es: 'los trozos más grandes y más pequeños', ca: 'els trossos més grans i més petits' },
  'money-change-100': { es: 'el cambio', ca: 'el canvi' },
  'measure-length': { es: 'los metros y los centímetros', ca: 'els metres i els centímetres' },
  'measure-mass': { es: 'los kilos y los gramos', ca: 'els quilos i els grams' },
  'measure-capacity': { es: 'los litros y los mililitros', ca: 'els litres i els mil·lilitres' },
  'geo-sides': { es: 'los lados y los vértices', ca: 'els costats i els vèrtexs' },
  'geo-perimeter': { es: 'el perímetro', ca: 'el perímetre' },
  'geo-symmetry': { es: 'la simetría', ca: 'la simetria' },
  'geo-path': { es: 'los recorridos', ca: 'els recorreguts' },
  'data-tally': { es: 'contar con palitos', ca: 'comptar amb bastonets' },
  'data-read': { es: 'leer tablas y gráficos', ca: 'llegir taules i gràfics' },
  'data-compare': { es: 'comparar datos', ca: 'comparar dades' },
  'data-mode': { es: 'la moda', ca: 'la moda' },
  'data-chance': { es: 'seguro, puede salir o imposible', ca: 'segur, pot sortir o impossible' },
  'time-hour': { es: 'las horas en punto y las medias', ca: 'les hores en punt i els dos quarts' },
  'time-quarter': { es: 'los cuartos del reloj', ca: 'els quarts del rellotge' },
  'time-minutes': { es: 'los minutos de 5 en 5', ca: 'els minuts de 5 en 5' },
  'time-duration': { es: 'cuánto falta y cuánto dura', ca: 'quant falta i quant dura' },
  'time-calendar': { es: 'los días, las semanas y los meses', ca: 'els dies, les setmanes i els mesos' },
};

export type EffortWhen = 'today' | 'week' | 'before';

export interface EffortLine {
  skill: SkillId;
  when: EffortWhen;
  text: Localized;
}

/**
 * Frases que comparan: no pueden salir en la frase para casa ni en la carta
 * (con otros niños, con la clase, con antes o con la rapidez).
 */
export const COMPARES: readonly RegExp[] = [
  /\bmás (que|rápid[oa]|deprisa)\b/i,
  /\b(mejor|peor)(es)? que\b/i,
  /\b(el|la) (primer[oa]|últim[oa]|mejor|peor) de\b/i,
  /\b(que|como) (tus|sus) compañer[oa]s\b/i,
  /\bque (la|tu) clase\b/i,
  /\bmenos que\b/i,
  /\branking\b/i,
  /\bmés (que|ràpid|de pressa)\b/i,
  /\b(millor|pitjor)(s)? que\b/i,
  /\b(el|la) (primer|primera|últim|última|millor|pitjor) de\b/i,
  /\bque (els teus|els seus) companys\b/i,
  /\bque (la|la teva) classe\b/i,
  /\bmenys que\b/i,
];

export function compares(text: string): boolean {
  return COMPARES.some((r) => r.test(text));
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** La frase, o `null` si nunca ha jugado. `now`: el momento en que se lee el informe. */
export function effortLine(rows: readonly PracticeRow[], now: Date): EffortLine | null {
  const played = rows.filter((r) => r.attempts > 0 && Number.isFinite(Date.parse(r.updatedAt)));
  if (played.length === 0) return null;
  const lastDay = played.map((r) => summaryDay(r.updatedAt)).sort().at(-1) as string;
  const order = (s: SkillId): number => SKILL_IDS.indexOf(s);
  const [pick] = played
    .filter((r) => summaryDay(r.updatedAt) === lastDay)
    .sort((a, b) => a.mastery - b.mastery || b.attempts - a.attempts || order(a.skill) - order(b.skill));
  if (!pick) return null;
  const today = summaryDay(now.toISOString());
  const daysAgo = Math.round((Date.parse(`${today}T12:00:00Z`) - Date.parse(`${lastDay}T12:00:00Z`)) / DAY_MS);
  const when: EffortWhen = daysAgo <= 0 ? 'today' : daysAgo < 7 ? 'week' : 'before';
  const topic = SKILL_TOPIC[pick.skill];
  const text: Localized =
    when === 'today'
      ? { es: `Hoy has insistido con ${topic.es}.`, ca: `Avui has insistit amb ${topic.ca}.` }
      : when === 'week'
        ? { es: `Esta semana has insistido con ${topic.es}.`, ca: `Aquesta setmana has insistit amb ${topic.ca}.` }
        : { es: `La última vez que jugaste insististe con ${topic.es}.`, ca: `L’última vegada que vas jugar vas insistir amb ${topic.ca}.` };
  return { skill: pick.skill, when, text };
}
