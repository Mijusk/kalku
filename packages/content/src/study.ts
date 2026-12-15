import type { Localized } from '@kalku/exercises';
import { CREATURES, getCreature, type CreatureDefinition, type CreatureId } from './creatures.js';
import type { DayTime, Weather } from './sky.js';
import { weakOperator } from './weakness.js';

/**
 * Ficha de estudio de cada criatura (#145): pequeñas tareas con cosas que el
 * juego ya tiene. Completarla da un dato curioso y una pegatina dorada, y los
 * puntos suben un rango de explorador que nunca baja.
 *
 * Reglas (con test):
 * - Solo se apunta al ganar o rescatar: perder no apunta ni borra nada.
 * - Nada depende de la suerte (brillantes) ni del tiempo de respuesta.
 * - Como mucho una tarea de tiempo o de hora por criatura, y nunca en las
 *   invitadas de los eventos (solo salen unos días).
 * - No da ninguna ventaja en el combate (regla 1): es solo para coleccionar.
 */
export type StudyTaskKind =
  /** Devolverle la chispa (ganarle o rescatarla) una vez. */
  | 'meet'
  /** Rescatarla. */
  | 'rescue'
  /** Devolverle la chispa `n` veces. */
  | 'wins'
  /** Acertar un reto (una carta de reto o el último eslabón de la Cadena) contra ella. */
  | 'strong'
  /** Acertar una cuenta de su debilidad (las familias de una sola operación). */
  | 'weak'
  /** Devolverle la chispa con lluvia o nieve. */
  | 'wet'
  /** Devolverle la chispa al atardecer o de noche. */
  | 'evening'
  /** Devolver la chispa a `n` criaturas con ella de compañera. */
  | 'companion';

export interface StudyTask {
  kind: StudyTaskKind;
  /** Cuántas veces, en `wins` y `companion`. */
  n?: number;
}

export interface StudyEntry {
  creature: CreatureId;
  tasks: readonly StudyTask[];
  /** Se descubre al completar la ficha. */
  fact: Localized;
}

const t = (es: string, ca: string): Localized => ({ es, ca });
const meet: StudyTask = { kind: 'meet' };
const rescue: StudyTask = { kind: 'rescue' };
const strong: StudyTask = { kind: 'strong' };
const weak: StudyTask = { kind: 'weak' };
const wet: StudyTask = { kind: 'wet' };
const evening: StudyTask = { kind: 'evening' };
const wins = (n: number): StudyTask => ({ kind: 'wins', n });
const companion = (n: number): StudyTask => ({ kind: 'companion', n });

export const STUDY: readonly StudyEntry[] = [
  // Pradera Uno.
  { creature: 'sumus-brote', tasks: [meet, rescue, wins(3), weak, strong], fact: t('Un brote nuevo saca primero 2 hojas, luego 4… ¡siempre de dos en dos!', 'Un brot nou treu primer 2 fulles, després 4… sempre de dues en dues!') },
  { creature: 'restus-gota', tasks: [meet, rescue, wet, weak, strong], fact: t('Si junta 10 gotas, se hace un charco; si pierde una, se queda en 9.', 'Si ajunta 10 gotes, es fa un bassal; si en perd una, es queda en 9.') },
  { creature: 'sumus-trebol', tasks: [meet, rescue, wins(3), weak, companion(3)], fact: t('Busca tréboles de cuatro hojas: con cinco, ya tiene veinte hojas.', 'Busca trèvols de quatre fulles: amb cinc, ja té vint fulles.') },
  { creature: 'restus-bruma', tasks: [meet, rescue, evening, weak, strong], fact: t('Al amanecer es muy grande; cuando sale el sol, se hace pequeña número a número.', "A l'alba és molt gran; quan surt el sol, es fa petita nombre a nombre.") },
  { creature: 'sumus-roble', tasks: [meet, rescue, weak, strong, wins(5)], fact: t('Cuenta sus años por los anillos del tronco: ¡ya va por el 19!', 'Compta els seus anys pels anells del tronc: ja va pel 19!') },
  { creature: 'restus-sombra', tasks: [meet, rescue, evening, weak, companion(3)], fact: t('Por la tarde, su sombra mide el doble que ella.', 'A la tarda, la seva ombra fa el doble que ella.') },
  { creature: 'problemus-cuentin', tasks: [meet, rescue, wins(3), strong, companion(3)], fact: t('Se sabe 100 cuentos, y en todos hay un número escondido.', 'Se sap 100 contes, i a tots hi ha un nombre amagat.') },
  // Bosque de las Decenas.
  { creature: 'sumus-pina', tasks: [meet, rescue, weak, wins(3)], fact: t('Las escamas de una piña van en espiral, como una escalera que gira.', "Les escates d'una pinya van en espiral, com una escala que gira.") },
  { creature: 'sumus-helecho', tasks: [meet, rescue, wet, weak, strong], fact: t('Cada hoja de helecho está hecha de hojitas iguales, pero más pequeñas.', 'Cada fulla de falguera està feta de fulletes iguals, però més petites.') },
  { creature: 'restus-musgo', tasks: [meet, rescue, wet, weak, companion(3)], fact: t('Suele crecer en el lado del árbol donde menos da el sol.', "Sol créixer al costat de l'arbre on menys hi toca el sol.") },
  { creature: 'sumus-bellota', tasks: [meet, rescue, weak, strong, wins(3), companion(3)], fact: t('De una sola bellota sale una encina que da miles de bellotas.', "D'un sol gla en surt una alzina que fa milers de glans.") },
  { creature: 'restus-seta', tasks: [meet, rescue, evening, weak, strong], fact: t('Sale después de la lluvia: hoy hay 3, mañana 6… y pasado mañana, ¡12!', "Surt després de la pluja: avui n'hi ha 3, demà 6… i demà passat, 12!") },
  { creature: 'problemus-corteza', tasks: [meet, rescue, strong, wins(3)], fact: t('Las rayas de su corteza son problemas que nadie ha resuelto todavía.', 'Les ratlles de la seva escorça són problemes que encara ningú no ha resolt.') },
  { creature: 'problemus-hormiga', tasks: [meet, rescue, strong, wins(3)], fact: t('Las hormigas van en fila: si cuentas 10 filas de 10, ya tienes 100.', "Les formigues van en fila: si comptes 10 files de 10, ja en tens 100.") },
  { creature: 'problemus-ardilla', tasks: [meet, rescue, strong, companion(3)], fact: t('Esconde piñones en muchos sitios y siempre recuerda dónde hay más.', 'Amaga pinyons a molts llocs i sempre recorda on n’hi ha més.') },
  { creature: 'problemus-hucha', tasks: [meet, rescue, strong, wins(3)], fact: t('Con 5 monedas de 2 euros llena 10 euros justos.', 'Amb 5 monedes de 2 euros omple 10 euros justos.') },
  // Montes de las Tablas.
  { creature: 'multiplus-roca', tasks: [meet, rescue, strong, wins(3)], fact: t('Sube la montaña de 10 en 10: con 5 saltos llega a 50.', 'Puja la muntanya de 10 en 10: amb 5 salts arriba a 50.') },
  { creature: 'multiplus-nieve', tasks: [meet, rescue, wet, strong], fact: t('Hace muñecos de nieve de 3 bolas: con 4 muñecos, 12 bolas.', 'Fa ninots de neu de 3 boles: amb 4 ninots, 12 boles.') },
  { creature: 'multiplus-carambano', tasks: [meet, rescue, evening, wins(3), companion(3)], fact: t('Una fila de 7 carámbanos en 6 tejados son 42 carámbanos.', 'Una filera de 7 caramells a 6 teulades són 42 caramells.') },
  { creature: 'multiplus-cumbre', tasks: [meet, rescue, strong, wins(5)], fact: t('Desde la cumbre se ven 9 valles, con 8 pueblos en cada uno: 72 pueblos.', 'Des del cim es veuen 9 valls, amb 8 pobles a cada una: 72 pobles.') },
  { creature: 'problemus-mochila', tasks: [meet, rescue, strong, companion(3)], fact: t('Tiene 4 bolsillos con 3 cosas en cada uno, y nunca pierde ninguna.', 'Té 4 butxaques amb 3 coses a cada una, i mai no en perd cap.') },
  // Lago del Reparto (son débiles a multiplicar, que ya se sabe de los Montes).
  { creature: 'repartus-concha', tasks: [meet, rescue, weak, wins(3)], fact: t('Guarda 12 perlas: a 3 amigos les tocan 4 a cada uno; a 4 amigos, 3.', "Guarda 12 perles: a 3 amics els en toquen 4 a cadascun; a 4 amics, 3.") },
  { creature: 'repartus-nenufar', tasks: [meet, rescue, wet, weak, strong], fact: t('Si 24 ranas se reparten en 6 hojas, en cada hoja caben 4.', 'Si 24 granotes es reparteixen en 6 fulles, a cada fulla n’hi caben 4.') },
  { creature: 'repartus-ola', tasks: [meet, rescue, evening, weak, companion(3)], fact: t('Las olas llegan de 5 en 5: con 23 conchas, deja 4 grupos y sobran 3 en la arena.', "Les onades arriben de 5 en 5: amb 23 petxines, deixa 4 grups i en sobren 3 a la sorra.") },
  { creature: 'problemus-barca', tasks: [meet, rescue, strong, wins(3)], fact: t('En cada viaje lleva 8 cajas: para 40 cajas hace 5 viajes.', 'A cada viatge porta 8 caixes: per a 40 caixes fa 5 viatges.') },
  // Molino de los Trozos (15 dic).
  { creature: 'repartus-harina', tasks: [meet, rescue, strong, wins(3)], fact: t('Un pan partido en 4 trozos iguales: cada trozo es un cuarto.', 'Un pa partit en 4 trossos iguals: cada tros és un quart.') },
  { creature: 'repartus-espiga', tasks: [meet, rescue, wet, wins(3)], fact: t('Su espiga tiene 20 granos: la mitad son 10 y un cuarto son 5.', 'La seva espiga té 20 grans: la meitat són 10 i un quart són 5.') },
  { creature: 'repartus-aspa', tasks: [meet, rescue, evening, companion(3)], fact: t('Un tercio de pan es más grande que un cuarto: entre menos gente, más trozo.', 'Un terç de pa és més gran que un quart: entre menys gent, més tros.') },
  // Castillo del Mercado (15 dic).
  { creature: 'problemus-moneda', tasks: [meet, rescue, strong, wins(3)], fact: t('Si algo cuesta 37 € y pagan con 50 €, el cambio son 13 €: de 37 a 40, 3; de 40 a 50, 10.', 'Si una cosa costa 37 € i paguen amb 50 €, el canvi són 13 €: de 37 a 40, 3; de 40 a 50, 10.') },
  { creature: 'problemus-cinta', tasks: [meet, rescue, wet, wins(3)], fact: t('1 metro son 100 centímetros: 3 metros son 300.', '1 metre són 100 centímetres: 3 metres són 300.') },
  { creature: 'problemus-pesa', tasks: [meet, rescue, strong, wins(3)], fact: t('1 kilo son 1.000 gramos, no 100: medio kilo son 500 gramos.', '1 quilo són 1.000 grams, no 100: mig quilo són 500 grams.') },
  { creature: 'problemus-cantaro', tasks: [meet, rescue, evening, companion(3)], fact: t('1 litro son 1.000 mililitros: si hay 700, faltan 300.', '1 litre són 1.000 mil·lilitres: si n’hi ha 700, en falten 300.') },
  // Castillo de los Espejos (15 dic).
  { creature: 'problemus-vertice', tasks: [meet, rescue, strong, wins(3)], fact: t('Un triángulo tiene 3 lados y 3 vértices: tantos como lados.', 'Un triangle té 3 costats i 3 vèrtexs: tants com costats.') },
  { creature: 'problemus-baldosa', tasks: [meet, rescue, wet, wins(3)], fact: t('El perímetro es el borde: se cuentan los palitos de fuera, no los cuadritos de dentro.', 'El perímetre és la vora: es compten els bastonets de fora, no els quadrets de dins.') },
  { creature: 'problemus-gemelo', tasks: [meet, rescue, strong, wins(3)], fact: t('Si doblas un papel por el eje, las dos mitades de una figura simétrica coinciden.', 'Si dobles un paper per l’eix, les dues meitats d’una figura simètrica coincideixen.') },
  { creature: 'problemus-brujula', tasks: [meet, rescue, evening, companion(3)], fact: t('En un recorrido, la casilla de salida no se cuenta: se cuentan los pasos.', 'En un recorregut, la casella de sortida no es compta: es compten els passos.') },
  // Observatorio de las Nubes (15 dic).
  { creature: 'problemus-palito', tasks: [meet, rescue, strong, wins(3)], fact: t('Con palitos se cuenta de cinco en cinco: cuatro de pie y el quinto los cruza.', 'Amb bastonets es compta de cinc en cinc: quatre drets i el cinquè els travessa.') },
  { creature: 'problemus-tabla', tasks: [meet, rescue, wet, wins(3)], fact: t('Una barra empieza en el 0: su número es el de la raya donde acaba.', 'Una barra comença al 0: el seu número és el de la ratlla on s’acaba.') },
  { creature: 'problemus-barra', tasks: [meet, rescue, strong, wins(3)], fact: t('«Cuántas más» es lo que le sobra a la barra grande, no las dos juntas.', '«Quantes més» és el que li sobra a la barra gran, no les dues juntes.') },
  { creature: 'problemus-tarro', tasks: [meet, rescue, evening, companion(3)], fact: t('Si todas son iguales, es seguro; si hay algunas, puede salir; si no hay ninguna, es imposible.', 'Si totes són iguals, és segur; si n’hi ha algunes, pot sortir; si no n’hi ha cap, és impossible.') },
  { creature: 'problemus-campanita', tasks: [meet, rescue, evening, companion(3)], fact: t('Cuando la aguja larga está arriba del todo, en el 12, es la hora en punto.', 'Quan l’agulla llarga és a dalt de tot, al 12, és l’hora en punt.') },
  { creature: 'problemus-cuarto', tasks: [meet, rescue, evening, companion(3)], fact: t('Una hora tiene cuatro cuartos, y cada cuarto son 15 minutos.', 'Una hora té quatre quarts, i cada quart són 15 minuts.') },
  { creature: 'problemus-minutero', tasks: [meet, rescue, evening, companion(3)], fact: t('Entre dos números del reloj hay 5 minutos: una vuelta entera son 60.', 'Entre dos números del rellotge hi ha 5 minuts: una volta sencera són 60.') },
  { creature: 'problemus-reloj-arena', tasks: [meet, rescue, evening, companion(3)], fact: t('Los relojes de arena se usaban en los barcos para medir el tiempo sin sol.', 'Els rellotges de sorra es feien servir als vaixells per mesurar el temps sense sol.') },
  { creature: 'problemus-almanaque', tasks: [meet, rescue, evening, companion(3)], fact: t('Un año tiene 12 meses y una semana, 7 días.', 'Un any té 12 mesos i una setmana, 7 dies.') },
  { creature: 'problemus-veleta', tasks: [meet, rescue, evening, companion(3)], fact: t('La moda es lo que más se repite: se dice qué es, no cuántas veces sale.', 'La moda és el que més es repeteix: es diu què és, no quantes vegades surt.') },
  // Invitadas de los eventos: solo tareas que no dependen del tiempo ni de la hora.
  { creature: 'problemus-castana', tasks: [meet, rescue, strong, wins(2)], fact: t('Las castañas viven en erizos: en cada erizo caben hasta 3.', "Les castanyes viuen en eriçons: a cada eriçó n'hi caben fins a 3.") },
  { creature: 'problemus-copito', tasks: [meet, rescue, strong, wins(2)], fact: t('Ningún copo de nieve es igual a otro, pero todos tienen 6 puntas.', 'Cap floc de neu no és igual a un altre, però tots tenen 6 puntes.') },
  { creature: 'problemus-roseta', tasks: [meet, rescue, strong, wins(2)], fact: t('Una rosa silvestre tiene 5 pétalos: en 2 rosas cuentas 10.', 'Una rosa silvestre té 5 pètals: en 2 roses en comptes 10.') },
  { creature: 'problemus-solete', tasks: [meet, rescue, strong, wins(2)], fact: t('El verano dura unos 90 días: ¡muchos para jugar!', "L'estiu dura uns 90 dies: molts per jugar!") },
];

/** Puntos de más por completar una ficha. */
export const STUDY_COMPLETE_BONUS = 2;

/** Rangos de explorador (nombres neutros: lupas), con los puntos que hacen falta. */
export const EXPLORER_RANKS: readonly { id: string; points: number; name: Localized }[] = [
  { id: 'madera', points: 0, name: t('Lupa de madera', 'Lupa de fusta') },
  { id: 'bronce', points: 6, name: t('Lupa de bronce', 'Lupa de bronze') },
  { id: 'plata', points: 18, name: t('Lupa de plata', 'Lupa de plata') },
  { id: 'oro', points: 40, name: t('Lupa de oro', "Lupa d'or") },
  { id: 'cristal', points: 70, name: t('Lupa de cristal', 'Lupa de cristall') },
];

/** Lo que se lleva hecho de una criatura: marcas de las tareas de una vez y contadores. */
export interface StudyMarks {
  /** Tareas de una vez hechas (ids de `StudyTaskKind`). */
  done: StudyTaskKind[];
  /** Veces que se le ha devuelto la chispa. */
  wins: number;
  /** Chispas devueltas con ella de compañera. */
  buddy: number;
}

export interface StudyState {
  marks: Partial<Record<CreatureId, StudyMarks>>;
  /** El mejor rango alcanzado (índice de `EXPLORER_RANKS`): nunca baja. */
  best: number;
}

export const NEW_STUDY: StudyState = { marks: {}, best: 0 };

/** Lo que ha pasado en un combate ganado (o un rescate), para apuntarlo. */
export interface StudyEvent {
  creature: CreatureId;
  rescued: boolean;
  /** Acertó al menos un reto. */
  strong: boolean;
  /** Acertó al menos una cuenta de la debilidad de la criatura. */
  weak: boolean;
  weather: Weather;
  dayTime: DayTime;
  /** La compañera que llevaba, si llevaba. */
  companion?: CreatureId;
}

/** Hasta aquí se cuentan las veces (más no hace falta para ninguna tarea). */
const MAX_COUNT = 99;
const ONCE_KINDS: readonly StudyTaskKind[] = ['meet', 'rescue', 'strong', 'weak', 'wet', 'evening'];

export function studyEntry(id: CreatureId): StudyEntry | undefined {
  return STUDY.find((e) => e.creature === id);
}

function emptyMarks(): StudyMarks {
  return { done: [], wins: 0, buddy: 0 };
}

export function isTaskDone(task: StudyTask, marks: StudyMarks | undefined): boolean {
  if (!marks) return false;
  if (task.kind === 'wins') return marks.wins >= (task.n ?? 1);
  if (task.kind === 'companion') return marks.buddy >= (task.n ?? 1);
  return marks.done.includes(task.kind);
}

/** Cuánto lleva de una tarea con contador (para «2/3»). */
export function taskCount(task: StudyTask, marks: StudyMarks | undefined): number {
  if (task.kind === 'wins') return Math.min(task.n ?? 1, marks?.wins ?? 0);
  if (task.kind === 'companion') return Math.min(task.n ?? 1, marks?.buddy ?? 0);
  return isTaskDone(task, marks) ? 1 : 0;
}

export interface StudyCard {
  entry: StudyEntry;
  creature: CreatureDefinition;
  tasks: { task: StudyTask; done: boolean; count: number }[];
  done: number;
  complete: boolean;
}

export function studyCard(state: StudyState, id: CreatureId): StudyCard | undefined {
  const entry = studyEntry(id);
  if (!entry) return undefined;
  const marks = state.marks[id];
  const tasks = entry.tasks.map((task) => ({ task, done: isTaskDone(task, marks), count: taskCount(task, marks) }));
  const done = tasks.filter((x) => x.done).length;
  return { entry, creature: getCreature(id), tasks, done, complete: done === tasks.length };
}

export function studyPoints(state: StudyState): number {
  let points = 0;
  for (const entry of STUDY) {
    const card = studyCard(state, entry.creature);
    if (!card) continue;
    points += card.done + (card.complete ? STUDY_COMPLETE_BONUS : 0);
  }
  return points;
}

function rankFor(points: number): number {
  let rank = 0;
  EXPLORER_RANKS.forEach((r, i) => {
    if (points >= r.points) rank = i;
  });
  return rank;
}

/** El rango que se ve: el mejor entre el de los puntos y el guardado. Nunca baja. */
export function explorerRank(state: StudyState): number {
  return Math.max(state.best, rankFor(studyPoints(state)));
}

/** Puntos que faltan para el rango siguiente (undefined en el último). */
export function pointsToNextRank(state: StudyState): number | undefined {
  const next = EXPLORER_RANKS[explorerRank(state) + 1];
  return next ? Math.max(0, next.points - studyPoints(state)) : undefined;
}

export interface StudyOutcome {
  state: StudyState;
  /** Tareas hechas ahora, con su criatura. */
  newTasks: { creature: CreatureId; task: StudyTask }[];
  /** Fichas completadas ahora. */
  completed: CreatureId[];
  /** Rango nuevo, si ha subido. */
  rankUp?: number;
}

function withMarks(state: StudyState, id: CreatureId, change: (m: StudyMarks) => StudyMarks): StudyState {
  if (!studyEntry(id)) return state;
  const before = state.marks[id] ?? emptyMarks();
  return { ...state, marks: { ...state.marks, [id]: change({ ...before, done: [...before.done] }) } };
}

/** Las tareas de una vez que salen en la ficha de una criatura. */
function cardKinds(id: CreatureId): Set<StudyTaskKind> {
  return new Set((studyEntry(id)?.tasks ?? []).map((task) => task.kind).filter((kind) => ONCE_KINDS.includes(kind)));
}

/** Apunta un combate ganado (o un rescate). No muta. */
export function recordStudy(state: StudyState, event: StudyEvent): StudyOutcome {
  const creature = getCreature(event.creature);
  const rankBefore = explorerRank(state);
  const cardsBefore = new Map(STUDY.map((e) => [e.creature, studyCard(state, e.creature)]));
  // Solo se apuntan las tareas que salen en su ficha: el guardado del servidor es pequeño.
  const kinds = cardKinds(event.creature);
  let next = withMarks(state, event.creature, (m) => {
    const add = (kind: StudyTaskKind, when: boolean): void => {
      if (when && kinds.has(kind) && !m.done.includes(kind)) m.done.push(kind);
    };
    add('meet', true);
    add('rescue', event.rescued);
    add('strong', event.strong);
    add('weak', event.weak && weakOperator(creature) !== undefined);
    add('wet', event.weather === 'rain' || event.weather === 'snow');
    add('evening', event.dayTime === 'dusk' || event.dayTime === 'night');
    return { ...m, wins: Math.min(MAX_COUNT, m.wins + 1) };
  });
  if (event.companion) next = withMarks(next, event.companion, (m) => ({ ...m, buddy: Math.min(MAX_COUNT, m.buddy + 1) }));

  const newTasks: StudyOutcome['newTasks'] = [];
  const completed: CreatureId[] = [];
  for (const id of new Set([event.creature, ...(event.companion ? [event.companion] : [])])) {
    const before = cardsBefore.get(id);
    const after = studyCard(next, id);
    if (!before || !after) continue;
    after.tasks.forEach((x, i) => {
      if (x.done && !before.tasks[i]?.done) newTasks.push({ creature: id, task: x.task });
    });
    if (after.complete && !before.complete) completed.push(id);
  }
  const rank = explorerRank(next);
  next = { ...next, best: rank };
  return { state: next, newTasks, completed, ...(rank > rankBefore ? { rankUp: rank } : {}) };
}

/** Texto de una tarea para la ficha. */
export function studyTaskText(task: StudyTask, creature: CreatureDefinition): Localized {
  const n = String(task.n ?? 1);
  switch (task.kind) {
    case 'meet':
      return t('Devuélvele la chispa', "Torna-li l'espurna");
    case 'rescue':
      return t('Rescátala', 'Rescata-la');
    case 'wins':
      return t(`Devuélvele la chispa ${n} veces`, `Torna-li l'espurna ${n} vegades`);
    case 'strong':
      return t('Acierta un reto contra ella', 'Encerta un repte contra ella');
    case 'weak':
      switch (weakOperator(creature)) {
        case '+':
          return t('Acierta una suma contra ella (es su debilidad)', 'Encerta una suma contra ella (és la seva debilitat)');
        case '*':
          return t('Acierta una multiplicación contra ella (es su debilidad)', 'Encerta una multiplicació contra ella (és la seva debilitat)');
        case '/':
          return t('Acierta una división contra ella (es su debilidad)', 'Encerta una divisió contra ella (és la seva debilitat)');
        default:
          return t('Acierta una resta contra ella (es su debilidad)', 'Encerta una resta contra ella (és la seva debilitat)');
      }
    case 'wet':
      return t('Devuélvele la chispa con lluvia o nieve', "Torna-li l'espurna amb pluja o neu");
    case 'evening':
      return t('Devuélvele la chispa al atardecer o de noche', "Torna-li l'espurna al vespre o de nit");
    case 'companion':
      return t(`Devuelve la chispa a ${n} criaturas con ella de compañera`, `Torna l'espurna a ${n} criatures amb ella de companya`);
  }
}

/** Lee el guardado sin fiarse: criaturas que no existen, marcas raras y números fuera de rango se descartan. */
export function parseStudy(raw: unknown): StudyState {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return NEW_STUDY;
  const r = raw as Record<string, unknown>;
  const marks: StudyState['marks'] = {};
  const known = new Set<string>(STUDY.map((e) => e.creature));
  const count = (v: unknown): number => (typeof v === 'number' && Number.isInteger(v) && v > 0 ? Math.min(MAX_COUNT, v) : 0);
  if (typeof r.marks === 'object' && r.marks !== null && !Array.isArray(r.marks)) {
    for (const [id, value] of Object.entries(r.marks as Record<string, unknown>)) {
      if (!known.has(id) || typeof value !== 'object' || value === null) continue;
      const v = value as Record<string, unknown>;
      const kinds = cardKinds(id as CreatureId);
      const done = Array.isArray(v.done) ? [...new Set(v.done.filter((k): k is StudyTaskKind => (ONCE_KINDS as readonly unknown[]).includes(k) && kinds.has(k as StudyTaskKind)))] : [];
      marks[id as CreatureId] = { done, wins: count(v.wins), buddy: count(v.buddy) };
    }
  }
  const best = typeof r.best === 'number' && Number.isInteger(r.best) ? Math.min(Math.max(0, r.best), EXPLORER_RANKS.length - 1) : 0;
  const state = { marks, best };
  return { ...state, best: explorerRank(state) };
}

/** Comprueba los datos: errores en castellano, vacío si todo está bien. */
export function validateStudy(entries: readonly StudyEntry[] = STUDY): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const e of entries) {
    if (seen.has(e.creature)) errors.push(`${e.creature}: ficha repetida`);
    seen.add(e.creature);
    const creature = CREATURES.find((c) => c.id === e.creature);
    if (!creature) {
      errors.push(`${e.creature}: la criatura no existe`);
      continue;
    }
    if (e.tasks.length < 4 || e.tasks.length > 6) errors.push(`${e.creature}: tiene que tener de 4 a 6 tareas`);
    const kinds = e.tasks.map((x) => x.kind);
    if (new Set(kinds).size !== kinds.length) errors.push(`${e.creature}: tareas repetidas`);
    if (kinds.includes('weak') && weakOperator(creature) === undefined) errors.push(`${e.creature}: no tiene debilidad`);
    const timed = kinds.filter((k) => k === 'wet' || k === 'evening').length;
    if (timed > 1) errors.push(`${e.creature}: como mucho una tarea de tiempo o de hora`);
    if (timed > 0 && creature.guest !== undefined) errors.push(`${e.creature}: las invitadas no tienen tareas de tiempo ni de hora`);
    for (const x of e.tasks) {
      if ((x.kind === 'wins' || x.kind === 'companion') !== (x.n !== undefined)) errors.push(`${e.creature}: ${x.kind} lleva «n» solo si cuenta veces`);
      if (x.n !== undefined && !(Number.isInteger(x.n) && x.n >= 2 && x.n <= 9)) errors.push(`${e.creature}: ${x.kind} con un número raro`);
    }
    if (!e.fact.es.trim() || !e.fact.ca.trim()) errors.push(`${e.creature}: falta el dato curioso en es o ca`);
  }
  for (const c of CREATURES) if (c.boss !== true && c.visitor !== true && !seen.has(c.id)) errors.push(`${c.id}: no tiene ficha`);
  return errors;
}
