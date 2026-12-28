import {
  challengeSkill,
  createRng,
  currentSkill,
  generateExercise,
  getSkill,
  masteredSkills,
  pickSkill,
  type Exercise,
  type ExerciseFormat,
  type MasteryProfile,
  type Operator,
  type Rng,
  type SkillId,
  type Slot,
} from '@kalku/exercises';
import type { CreatureFamily } from './creatures.js';
import type { Band, SceneId } from './story/scenes.js';
import { RESCUE_HP_RATIO } from './collection.js';
import { WEAKNESS_MULTIPLIER } from './weakness.js';

/**
 * Duelo de tres gestos (10 dic 2026, issues #210, #211, #212 y #214; diseño en
 * docs/GUION-3.md, «El combate y los artilugios», y en el debate del duelo del
 * 9 dic). Sustituye al duelo de operaciones con recarga y Rayo.
 *
 * En cada turno la criatura anuncia lo que hará y el niño elige **uno de tres
 * gestos**:
 *
 * - **Escudo:** una cuenta de lo que aprende, eligiendo entre 3 (si falla
 *   eligiendo, la escribe). Para el golpe anunciado de **este** turno. Solo se
 *   pierden corazones si la criatura ataca y no se ha parado.
 * - **Cartas:** el motor reparte dos. Una es siempre de lo que aprende; la
 *   otra sale de la mezcla 60/25/15 (si sale «lo que aprende», es la misma
 *   habilidad con el otro formato: el resultado o el número que falta). Lo que
 *   aprende pega 10, un repaso 8 y un reto 14; la debilidad, ×1,5. Pedir pista
 *   no quita daño.
 * - **Cadena:** el Chispómetro (3 casillas de 5 a 8 años, 4 de 8 a 12) sube
 *   1 con cada gesto acertado a la primera y sin pista, y nunca baja. Lleno,
 *   suelta 3 cuentas seguidas (lo que aprende, otra que usa ese resultado
 *   cuando se puede, y un reto) que pegan 6, 8 y 16, cortan la carga de la
 *   criatura y la aturden un turno.
 *
 * Cada castillo ganado mejora un botón (`duelUpgrades.ts`). Fallar nunca quita
 * nada (regla 2) y nada de esto toca Cifras, XP ni dominio.
 */

export type IntentId = 'attack' | 'charge' | 'smash' | 'rest' | 'guard' | 'stun' | 'mania';
/** Icono de una carta: la operación de su cuenta (si es de pensar, sin operación). */
export type CardIcon = 'add' | 'sub' | 'mult' | 'div' | 'think' | 'chalk' | 'lens' | 'drum';
/** Carta especial de un artilugio de la Mano (`duelGear.ts`): sale en el sitio de la segunda carta. */
export type SpecialCard = 'chalk' | 'lens' | 'drum';
/** El Escudo según los castillos ganados: azul de partida, rojo (Restas) y dorado (Reparto). */
export type ShieldKind = 'blue' | 'red' | 'gold';

/** Números del duelo: único sitio donde viven. Se afinarán en el piloto. */
export const DUEL = {
  /** Daño de una carta según de qué es, antes de la debilidad. Fijo: ni la rapidez ni la pista lo cambian (regla 3). */
  damage: { current: 10, review: 8, challenge: 14 } as Readonly<Record<Slot, number>>,
  /** Corazones que quita lo que anuncia, al final del turno, si no se ha parado. */
  hits: { attack: 1, guard: 1, smash: 2, charge: 0, rest: 0, stun: 0, mania: 1 } as Readonly<Record<IntentId, number>>,
  /** Lo que devuelve el Escudo rojo o dorado al parar a la primera: un golpe o un golpe fuerte. El azul no devuelve. */
  bounce: { attack: 4, smash: 10, light: 6 },
  /** Vida de cada una de las tres fases del jefe. */
  bossPhaseHp: 32,
  /** Probabilidad de que se proteja justo de la operación que le hace más daño. */
  guardWeakChance: 0.6,
  /** Golpes de los tres eslabones de la Cadena: de partida y con la Cadena en tabla (Fortaleza de las Tablas). */
  chain: { plain: [6, 8, 16], table: [6, 12, 18] } as const,
  /** Casillas del Chispómetro por edad. */
  meter: { young: 3, older: 4 } as Readonly<Record<Band, number>>,
  /** Aciertos que caben en el ábaco de reserva (Castillo de las Cifras). */
  reserve: { young: 1, older: 2 } as Readonly<Record<Band, number>>,
  /** Casillas que llena la carta estrella (Castillo de las Sumas): un reto acertado a la primera. */
  starGain: 2,
  /** Lo que llena una carta acertada con pista con las medias casillas (Molino de los Trozos). */
  halfGain: 0.5,
  /** Turnos seguidos que la criatura puede pasar sin actuar (descansar o aturdida). */
  maxIdle: 2,
  /** Opciones del Escudo cuando se elige. */
  shieldChoices: 3,
  /** Botones a la vez en pantalla: de 5 a 8 años, 3; de 8 a 12, 5. */
  maxButtons: { young: 3, older: 5 } as Readonly<Record<Band, number>>,
  /** Semillas que se prueban para encontrar un eslabón que use el resultado del anterior. */
  linkTries: 40,
  /**
   * Intentos gratis de cada cuenta (10 dic 2026, comodines): el primero y, tras
   * la pista, el segundo. Las pistas 1 y 2 también son gratis siempre.
   */
  freeTries: 2,
  /**
   * Comodines «Uni la hace contigo» (#220). Se rellenan en cada combate (y
   * en cada fase del jefe o del Guardián); nunca se compran ni se acumulan, ni
   * suben con el nivel o el dominio.
   * - `battle`: combate normal (también el primero), por edad.
   * - `perPhase`: jefe de región y Guardián, en cada fase.
   * - `classroom`: prueba de clase y rato de clase, para todos.
   * - Revancha de un Guardián que aún no se ha ganado: `rematchPerLoss` más por
   *   cada derrota en ese castillo, hasta `rematchMax`, para todo el combate.
   */
  wildcards: {
    battle: { young: 3, older: 2 } as Readonly<Record<Band, number>>,
    perPhase: 1,
    classroom: 3,
    rematchPerLoss: 1,
    rematchMax: 3,
  },
  /** Fallos con Uni antes de que enseñe cómo se hace: nadie se queda atascado. */
  uniMisses: 2,
  /**
   * Manías (#216, `manias.ts`): la criatura hace la suya en el turno `first`
   * (desde 0) y luego cada `every` turnos. La manía es su golpe anunciado de
   * ese turno (`hits.mania`): pillarla es pararlo, le pega `hit` (como una
   * carta de lo que aprende) y, a la primera, carga 1. Hay `tries` intentos
   * (cada fallo trae una pista). Si no se pilla, o se elige una carta, el
   * golpe llega como un ataque, igual que sin Escudo.
   */
  mania: { first: 1, every: 3, hit: 10, tries: 3 },
} as const;

/** Las mejoras de los botones que tiene el niño (sale de los castillos ganados, ver `duelKit`). */
export interface DuelKit {
  shield: ShieldKind;
  /** Carta estrella: acertar un reto a la primera llena 2 casillas. */
  starCard: boolean;
  /** Reserva del ábaco: con el Chispómetro lleno, los aciertos se guardan para la siguiente Cadena. */
  reserve: boolean;
  /** Golpes de los tres eslabones de la Cadena. */
  chain: readonly [number, number, number];
  /** Golpe de la carta de reto: 14, y más con Saber (habilidades dominadas, ver `knowledge.ts`). */
  challenge: number;
  /** Bolas de más en el ábaco (la Bola de ábaco, `gadgets.ts`). */
  reserveBonus?: number;
  /** Medias casillas (Molino de los Trozos): acertar una carta con pista llena media casilla. */
  halfCells?: boolean;
  /** Luz de faro (Castillo de los Espejos): parar un golpe fuerte deslumbra y devuelve `DUEL.bounce.light`. */
  light?: boolean;
  /** Previsión de las cartas (Observatorio de las Nubes): se ve lo que hará en el turno siguiente, si se sabe seguro (`forecastIntent`). */
  forecast?: boolean;
}

/** El kit de partida: Escudo azul, dos cartas, Chispómetro, Cadena de 6, 8 y 16 y reto de 14. */
export const BASE_KIT: DuelKit = { shield: 'blue', starCard: false, reserve: false, chain: DUEL.chain.plain, challenge: DUEL.damage.challenge };

// ---------------------------------------------------------------- cartas

/** Una carta de operación: qué cuenta pide (habilidad y semilla) y de qué es. */
export interface Card {
  skill: SkillId;
  slot: Slot;
  /** Operación de su cuenta (para la debilidad y la guardia). Las de pensar no tienen. */
  operator: Operator | undefined;
  icon: CardIcon;
  /** Semilla del ejercicio: el servidor lo regenera con ella para corregirlo. */
  seed: number;
  /** Formato de su cuenta (resultado o número que falta). */
  format: ExerciseFormat;
  /** Carta de un artilugio (tiza, lupa o tambor). */
  special?: SpecialCard;
  /** Lo que pega, si no es lo de su `slot` (las cartas de artilugio pegan como un repaso). */
  power?: number;
}

const OPERATOR_ICON: Record<Operator, CardIcon> = { '+': 'add', '-': 'sub', '*': 'mult', '/': 'div' };

function operatorOf(skill: SkillId): Operator | undefined {
  const op = getSkill(skill).operator;
  return op === 'mixed' ? undefined : op;
}

/** Semilla nueva para un ejercicio (entero de 32 bits sin signo, como espera el servidor). */
export function exerciseSeed(rng: Rng): number {
  return rng.int(0, 0xffffffff);
}

/** La cuenta de una carta o de un eslabón: siempre la misma con la misma semilla. */
export function cardExercise(card: { skill: SkillId; seed: number }): Exercise {
  return generateExercise(card.skill, createRng(card.seed));
}

/** Una carta de esa habilidad con esa semilla (la usan también las reglas de la torre, `tower.ts`). */
export function makeCard(skill: SkillId, slot: Slot, seed: number): Card {
  const operator = operatorOf(skill);
  return { skill, slot, operator, icon: operator ? OPERATOR_ICON[operator] : 'think', seed, format: cardExercise({ skill, seed }).format };
}

/** Una carta de esa habilidad con el formato pedido, si se encuentra en unas pocas semillas. */
function cardWithFormat(skill: SkillId, slot: Slot, format: ExerciseFormat, rng: Rng): Card | undefined {
  for (let i = 0; i < DUEL.linkTries; i += 1) {
    const card = makeCard(skill, slot, exerciseSeed(rng));
    if (card.format === format) return card;
  }
  return undefined;
}

/**
 * Las mismas cartas, pero pidiendo siempre el resultado (debate del 20 dic
 * 2026, H25): el primer turno de los primeros combates libres no empieza con
 * el número que falta. Si una habilidad no tiene ese formato, su carta queda igual.
 */
export function resultCards(cards: readonly Card[], rng: Rng): Card[] {
  return cards.map((card) => (card.format === 'missing' && card.special === undefined ? (cardWithFormat(card.skill, card.slot, 'result', rng) ?? card) : card));
}

/**
 * Las cartas del turno, repartidas por el motor (sin recarga):
 * - Con habilidad obligada (prueba del jefe, del Guardián o de clase, rato de
 *   clase), una sola carta de esa habilidad: la nota no cambia.
 * - Si no, dos: la primera siempre de lo que aprende y la segunda de la mezcla
 *   60/25/15. Si la mezcla dice «lo que aprende», la segunda es la misma
 *   habilidad con el otro formato (resultado o número que falta), así el niño
 *   sigue eligiendo algo. Así la mezcla la protege el reparto, no una regla.
 */
export function dealCards(profile: MasteryProfile, rng: Rng, options: { forced?: SkillId; focus?: SkillId } = {}): Card[] {
  if (options.forced) return [makeCard(options.forced, 'current', exerciseSeed(rng))];
  // «Lo de esta semana» (ya a su nivel) va en el sitio de lo que aprende.
  const current = options.focus ?? currentSkill(profile);
  const first = makeCard(current, 'current', exerciseSeed(rng));
  const pick = pickSkill(profile, rng, options.focus);
  if (pick.slot !== 'current') return [first, makeCard(pick.skill, pick.slot, exerciseSeed(rng))];
  const other: ExerciseFormat = first.format === 'result' ? 'missing' : 'result';
  const twin = cardWithFormat(current, 'current', other, rng);
  if (twin) return [first, twin];
  // Sin otro formato (los problemas): nunca dos cartas iguales (revisión del 13 dic, «Pensar 10 / Pensar 10»).
  // Mejor un repaso o un reto; si no hay ninguno, una sola carta.
  const review = masteredSkills(profile).filter((s) => s !== current);
  if (review.length > 0) return [first, makeCard(rng.pick(review), 'review', exerciseSeed(rng))];
  const challenge = challengeSkill(profile);
  return challenge ? [first, makeCard(challenge, 'challenge', exerciseSeed(rng))] : [first];
}

/** Lo que hace una carta si se acierta. */
export interface CardEffect {
  damage: number;
  /** La criatura se protegía de esa operación: no le hace nada. */
  guarded: boolean;
  /** Es su debilidad: ×1,5. */
  weak: boolean;
}

export interface EffectContext {
  /** La operación a la que es débil la criatura (ninguna para el jefe y los Problemus). */
  weakTo: Operator | undefined;
  intent: IntentId;
  /** La operación de la que se protege, si `intent` es `guard`. */
  guard: Operator | undefined;
}

/** Golpe de una carta antes de la debilidad: el de `DUEL.damage`, salvo el reto, que sube con Saber. */
export function cardDamage(slot: Slot, kit: Pick<DuelKit, 'challenge'> = BASE_KIT): number {
  return slot === 'challenge' ? kit.challenge : DUEL.damage[slot];
}

/** Daño de una carta contra lo que anuncia la criatura. Con o sin pista, el mismo. `kit`: el reto con Saber. */
export function cardEffect(card: Pick<Card, 'slot' | 'operator' | 'power'>, ctx: EffectContext, kit: Pick<DuelKit, 'challenge'> = BASE_KIT): CardEffect {
  const guarded = ctx.intent === 'guard' && card.operator !== undefined && card.operator === ctx.guard;
  const weak = !guarded && card.operator !== undefined && card.operator === ctx.weakTo;
  const damage = guarded ? 0 : Math.round((card.power ?? cardDamage(card.slot, kit)) * (weak ? WEAKNESS_MULTIPLIER : 1));
  return { damage, guarded, weak };
}

/**
 * Lo que dice Uni tras el primer golpe del primer combate: solo nombra la carta
 * «Fuerte» si el niño tiene una delante (`cards`, las que se ven ahora). Usa la
 * misma cuenta que pone la etiqueta, `cardEffect`.
 */
export function firstHitScene(cards: readonly Pick<Card, 'slot' | 'operator' | 'power'>[], ctx: EffectContext): SceneId {
  return cards.some((card) => cardEffect(card, ctx).weak) ? 'first-battle-hit-strong' : 'first-battle-hit';
}

/**
 * Operaciones de las que se puede proteger la criatura: las que el niño ya
 * domina, nunca la de lo que aprende (que siempre le hace daño). Con habilidad
 * obligada, ninguna: la prueba no cambia.
 */
export function guardableOperators(profile: MasteryProfile, forced?: SkillId): Operator[] {
  if (forced) return [];
  const own = operatorOf(currentSkill(profile));
  const ops = new Set<Operator>();
  for (const skill of masteredSkills(profile)) {
    const op = operatorOf(skill);
    if (op && op !== own) ops.add(op);
  }
  return [...ops];
}

// ---------------------------------------------------------------- escudo

/**
 * Las opciones del Escudo: la respuesta y dos que se parecen (uno más o menos,
 * una decena más o menos), nunca negativas ni repetidas, en orden con semilla.
 */
export function shieldChoices(answer: number, rng: Rng, count: number = DUEL.shieldChoices): number[] {
  const near = [answer + 1, answer - 1, answer + 10, answer - 10, answer + 2, answer - 2, answer + 3, answer + 4, answer + 5];
  const pool = near.filter((n, i) => n >= 0 && n !== answer && near.indexOf(n) === i);
  const out = [answer];
  while (out.length < count && pool.length > 0) {
    const [next] = pool.splice(rng.int(0, Math.min(3, pool.length - 1)), 1);
    if (next !== undefined) out.push(next);
  }
  // Mezcla con semilla (Fisher–Yates).
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = rng.int(0, i);
    [out[i], out[j]] = [out[j] as number, out[i] as number];
  }
  return out;
}

/** Cómo se paró el golpe: con qué escudo y si fue a la primera (eligiendo bien, sin pista). */
export interface Parry {
  kind: ShieldKind;
  firstTry: boolean;
  /** Devuelve como a la primera aunque no lo haya sido (la Hebilla de Cima). Solo el rebote, nunca la cura. */
  bounce?: boolean;
  /** Luz de faro (Castillo de los Espejos): parar un golpe fuerte deslumbra a la criatura y le devuelve `DUEL.bounce.light`. */
  light?: boolean;
}

/** Lo que pasa al final del turno, cuando la criatura hace lo que anunció. */
export interface CreatureAction {
  /** Corazones que pierde el niño. */
  hearts: number;
  /** El escudo ha parado el golpe. */
  blocked: boolean;
  /** Daño que devuelve el escudo rojo o dorado (solo si se paró a la primera). */
  bounce: number;
  /** Corazones que cura el escudo dorado (antes del tope por combate). */
  heal: number;
}

const NOTHING: CreatureAction = { hearts: 0, blocked: false, bounce: 0, heal: 0 };

/**
 * La criatura hace lo que anunció. Solo quita corazones si ataca y no se ha
 * parado (fallar una cuenta nunca los quita). `cut`: la Cadena le ha cortado
 * la carga (cargar o el golpe fuerte se quedan en nada). `smashPower`: lo que
 * quita el golpe fuerte en este combate (el del Guardián, `guardianSmash`;
 * sin dato, `DUEL.hits.smash`). El Escudo lo para entero, sea cual sea.
 */
export function creatureAction(intent: IntentId, parry: Parry | undefined, cut = false, smashPower: number = DUEL.hits.smash): CreatureAction {
  if (cut && chainCuts(intent)) return NOTHING;
  // La manía se para pillándola: no rebota ni cura (su daño ya lo hizo la manía).
  if (intent === 'mania') return parry ? { ...NOTHING, blocked: true } : { ...NOTHING, hearts: DUEL.hits.mania };
  const power = intent !== 'smash' ? DUEL.hits[intent] : Number.isFinite(smashPower) ? Math.max(1, Math.floor(smashPower)) : DUEL.hits.smash;
  if (power === 0) return NOTHING;
  if (!parry) return { ...NOTHING, hearts: power };
  const smash = intent === 'smash';
  const bounce = parry.kind !== 'blue' && (parry.firstTry || parry.bounce === true) ? (smash ? DUEL.bounce.smash : DUEL.bounce.attack) : 0;
  const heal = parry.kind === 'gold' && parry.firstTry && smash ? 1 : 0;
  // La luz de faro no pide tiempo ni acertar a la primera: basta con haber elegido el Escudo ante el golpe fuerte.
  const light = smash && parry.light === true ? DUEL.bounce.light : 0;
  return { hearts: 0, blocked: true, bounce: bounce + light, heal };
}

/*
 * Corazones: solo se pierden por no parar el golpe anunciado (Luis, 10 dic
 * por la noche, tras el debate de cuatro). No resolver una cuenta, ni con Uni,
 * nunca quita corazones: Uni enseña cómo se hace y el turno sigue.
 */

// ---------------------------------------------------------------- Chispómetro y Cadena

/** El Chispómetro: casillas llenas y aciertos guardados en el ábaco (con la reserva). */
export interface MeterState {
  sparks: number;
  reserve: number;
}

export const EMPTY_METER: MeterState = { sparks: 0, reserve: 0 };

export function meterSize(band: Band): number {
  return DUEL.meter[band];
}

export function meterFull(meter: MeterState, band: Band): boolean {
  return meter.sparks >= meterSize(band);
}

export type Gesture = 'shield' | 'card' | 'chain' | 'rescue' | 'mania';

/**
 * Cuántas casillas da un gesto: 1 si se acierta a la primera y sin pista (2
 * con la carta estrella en un reto); pillar una manía a la primera, 1. Con
 * las medias casillas, una carta acertada con pista llena media. La Cadena y
 * el rescate no cargan.
 */
export function gestureGain(o: { gesture: Gesture; slot: Slot; firstTry: boolean }, kit: DuelKit): number {
  if (o.gesture === 'chain' || o.gesture === 'rescue') return 0;
  if (!o.firstTry) return o.gesture === 'card' && kit.halfCells ? DUEL.halfGain : 0;
  if (o.gesture === 'mania') return 1;
  return o.gesture === 'card' && o.slot === 'challenge' && kit.starCard ? DUEL.starGain : 1;
}

/**
 * Suma casillas (de media en media como mucho). Nunca baja ni pasa del
 * máximo; lo que sobra con el Chispómetro lleno va al ábaco si se tiene la
 * reserva (1 o 2 bolas enteras como mucho).
 */
export function chargeMeter(meter: MeterState, band: Band, gain: number, kit: DuelKit): MeterState {
  const size = meterSize(band);
  const add = Math.max(0, Math.floor(gain * 2) / 2);
  const sparks = Math.min(size, meter.sparks + add);
  const extra = Math.floor(meter.sparks + add - sparks);
  const reserve = kit.reserve ? Math.min(reserveSize(band, kit), meter.reserve + extra) : meter.reserve;
  return { sparks, reserve };
}

/** Bolas que caben en el ábaco: 1 de 5 a 8, 2 de 8 a 12, y una más con la Bola de ábaco. */
export function reserveSize(band: Band, kit: Pick<DuelKit, 'reserveBonus'> = {}): number {
  return DUEL.reserve[band] + Math.max(0, Math.floor(kit.reserveBonus ?? 0));
}

/** Al soltar la Cadena el Chispómetro se gasta entero; el ábaco rellena casillas, hasta la mitad como mucho. */
export function spendMeter(meter: MeterState, band: Band): MeterState {
  const refill = Math.min(meter.reserve, Math.floor(meterSize(band) / 2));
  return { sparks: refill, reserve: meter.reserve - refill };
}

/** Lee el Chispómetro guardado sin fiarse (se guarda entre combates). Con la Bola de ábaco cabe una bola más. */
export function parseMeter(raw: unknown, band: Band, reserveBonus = 0): MeterState {
  const r = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const int = (v: unknown, max: number): number => (typeof v === 'number' && Number.isInteger(v) && v > 0 ? Math.min(v, max) : 0);
  // Las casillas pueden ir de media en media (medias casillas del Molino).
  const halves = (v: unknown, max: number): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.min(Math.floor(v * 2) / 2, max) : 0);
  return { sparks: halves(r.sparks, meterSize(band)), reserve: int(r.reserve, reserveSize(band, { reserveBonus })) };
}

/** Un eslabón de la Cadena: su cuenta y cuánto pega. */
export interface ChainLink {
  skill: SkillId;
  slot: Slot;
  seed: number;
  damage: number;
}

/**
 * Los tres eslabones: lo que aprende, otra cuenta que use su resultado (cuando
 * se puede: lo que aprende o un repaso con ese número delante) y un reto.
 */
export function chainLinks(profile: MasteryProfile, rng: Rng, kit: DuelKit): ChainLink[] {
  const current = currentSkill(profile);
  const first = { skill: current, slot: 'current' as const, seed: exerciseSeed(rng), damage: kit.chain[0] };
  const result = cardExercise(first).answer;
  const reviews = masteredSkills(profile).filter((s) => s !== current).reverse();
  let second: ChainLink | undefined;
  for (const skill of [current, ...reviews]) {
    for (let i = 0; i < DUEL.linkTries && !second; i += 1) {
      const seed = exerciseSeed(rng);
      const ex = cardExercise({ skill, seed });
      if (ex.a === result && ex.hidden !== 'a' && ex.story === undefined) second = { skill, slot: skill === current ? 'current' : 'review', seed, damage: kit.chain[1] };
    }
    if (second) break;
  }
  const next = challengeSkill(profile);
  return [
    first,
    second ?? { skill: current, slot: 'current', seed: exerciseSeed(rng), damage: kit.chain[1] },
    { skill: next ?? current, slot: next ? 'challenge' : 'current', seed: exerciseSeed(rng), damage: kit.chain[2] },
  ];
}

/** Golpe de un eslabón: entero a la primera, la mitad con ayuda y nada si no sale (la Cadena sigue igual). */
export function linkDamage(link: ChainLink, o: { solved: boolean; helped: boolean }): number {
  if (!o.solved) return 0;
  return o.helped ? Math.ceil(link.damage / 2) : link.damage;
}

/** La Cadena corta la carga: cargar y el golpe fuerte se quedan en nada ese turno. */
export function chainCuts(intent: IntentId): boolean {
  return intent === 'charge' || intent === 'smash';
}

/** ¿Toca la manía en este turno de la criatura (desde 0)? En el `first` y luego cada `every`. */
export function isManiaTurn(turn: number): boolean {
  const { first, every } = DUEL.mania;
  return turn >= first && (turn - first) % every === 0;
}

/** Lo que pega pillar la manía: `DUEL.mania.hit` si sale (con o sin ayuda), nada si no. */
export function maniaHit(o: { solved: boolean }): number {
  return o.solved ? DUEL.mania.hit : 0;
}

/** ¿Puede quedarse un turno más sin actuar? Nunca más de `DUEL.maxIdle` seguidos. */
export function canIdle(idle: number): boolean {
  return idle < DUEL.maxIdle;
}

/**
 * Turnos seguidos sin actuar tras este: descansar o estar aturdida. Cargar
 * cuenta como actuar aunque la Cadena le corte la carga (lo ha intentado).
 */
export function idleAfter(idle: number, intent: IntentId): number {
  return intent === 'rest' || intent === 'stun' ? idle + 1 : 0;
}

// ---------------------------------------------------------------- ayudas y comodines

/**
 * Qué combate es, para contar los comodines: normal (criaturas, llaves,
 * cristales y el primero), jefe (de región o Guardián, por fases) o de clase
 * (prueba o rato de clase).
 */
export type WildcardBattle = 'normal' | 'boss' | 'classroom';

/** Comodines que quedan: los de esta fase (o del combate) y los de más de la revancha, para todo el combate. */
export interface Wildcards {
  left: number;
  extra: number;
}

/** Comodines de más en la revancha de un Guardián: 1 por derrota en ese castillo, hasta 3. */
export function rematchExtra(losses: number): number {
  const n = Number.isFinite(losses) ? Math.max(0, Math.floor(losses)) : 0;
  return Math.min(DUEL.wildcards.rematchMax, n * DUEL.wildcards.rematchPerLoss);
}

/** Cuántos comodines tocan en cada fase (o en todo el combate, si no tiene fases). */
export function wildcardsPerPhase(band: Band, battle: WildcardBattle): number {
  if (battle === 'boss') return DUEL.wildcards.perPhase;
  if (battle === 'classroom') return DUEL.wildcards.classroom;
  return DUEL.wildcards.battle[band];
}

/**
 * Los comodines al empezar un combate. `losses`: derrotas con un Guardián que
 * aún no se ha ganado (lo dice `guardianLosses`); en cualquier otro combate, 0.
 */
export function startWildcards(o: { band: Band; battle: WildcardBattle; losses?: number }): Wildcards {
  return { left: wildcardsPerPhase(o.band, o.battle), extra: o.battle === 'boss' ? rematchExtra(o.losses ?? 0) : 0 };
}

/** Fase nueva del jefe o del Guardián: se rellenan los de la fase; los de la revancha siguen como estaban. */
export function nextPhaseWildcards(w: Wildcards, band: Band, battle: WildcardBattle): Wildcards {
  return { left: wildcardsPerPhase(band, battle), extra: w.extra };
}

/** Los que quedan ahora, contando los de la revancha. */
export function wildcardsLeft(w: Wildcards): number {
  return w.left + w.extra;
}

/**
 * Gasta uno (solo al pulsar el botón de Uni: fallar nunca gasta nada). Primero
 * los de la fase y luego los de la revancha. Sin comodines no cambia nada.
 */
export function spendWildcard(w: Wildcards): Wildcards {
  if (w.left > 0) return { ...w, left: w.left - 1 };
  if (w.extra > 0) return { ...w, extra: w.extra - 1 };
  return w;
}

/** Qué ayuda hay en una cuenta según los fallos y los comodines. */
export interface HelpState {
  /** Pista que se puede pedir (1 o 2), o undefined si ya se han dado las dos. */
  hint: 1 | 2 | undefined;
  /** Se puede llamar a Uni: desde el primer fallo, con comodines y si no está ya. */
  uni: boolean;
  /** Se han gastado los intentos gratis: Uni o «Ver cómo se hace» (sin comodines, se abre solo). */
  stuck: boolean;
}

/**
 * Lo que hay en el panel de la cuenta. Antes de fallar, pista y comprobar.
 * Tras el primer fallo, también Uni. Tras el segundo (`DUEL.freeTries`), solo
 * Uni o «Ver cómo se hace». Con Uni en marcha ya no hay más pistas.
 */
export function helpState(o: { tries: number; hintLevel: number; wildcards: number; uni: boolean }): HelpState {
  const stuck = !o.uni && o.tries >= DUEL.freeTries;
  const hint = o.uni || stuck || o.hintLevel >= 2 ? undefined : ((o.hintLevel + 1) as 1 | 2);
  return { hint, uni: !o.uni && o.tries >= 1 && o.wildcards > 0, stuck };
}

/**
 * Cómo cuenta una cuenta resuelta con Uni (debate del 10 dic): con ayuda
 * (dominio +5, XP y Cifras de «con ayuda»), nunca a la primera (no carga el
 * Chispómetro, el Escudo para sin rebote ni cura y no cuenta para la nota),
 * la carta pega entero (`cardEffect` no mira la ayuda) y el eslabón, la mitad.
 */
export const UNI_ANSWER = { solved: true, helped: true, firstTry: false } as const;

// ---------------------------------------------------------------- botones

export type DuelButton = 'shield' | 'card0' | 'card1' | 'chain' | 'rescue' | 'mania';

/**
 * Los botones del turno, sin pasar de 3 (5–8 años) ni de 5 (8–12). Siempre el
 * Escudo y la carta de lo que aprende; luego, por orden, rescatar, la Cadena y
 * la segunda carta. Se devuelven en el orden en que se pintan. En el turno de
 * su manía, la manía ocupa el sitio del Escudo: pillarla es parar su golpe.
 */
export function duelButtons(o: { band: Band; cards: number; chainReady: boolean; rescue: boolean; shield?: boolean; mania?: boolean }): DuelButton[] {
  const max = DUEL.maxButtons[o.band];
  const chosen = new Set<DuelButton>();
  if (o.mania === true) chosen.add('mania');
  else if (o.shield !== false) chosen.add('shield');
  if (o.cards > 0) chosen.add('card0');
  const extras: DuelButton[] = [...(o.rescue ? ['rescue' as const] : []), ...(o.chainReady ? ['chain' as const] : []), ...(o.cards > 1 ? ['card1' as const] : [])];
  for (const b of extras) if (chosen.size < max) chosen.add(b);
  const order: DuelButton[] = ['mania', 'shield', 'card0', 'card1', 'chain', 'rescue'];
  return order.filter((b) => chosen.has(b));
}

// ---------------------------------------------------------------- lo que anuncia la criatura

/**
 * Cómo se comporta cada familia (pesos de lo que anuncia). Los Sumus cargan,
 * los Restus y los Repartus se protegen, los Multiplus cargan golpes fuertes y
 * los Problemus cambian de plan. Una familia nueva sin entrada usa `default`.
 * Los de 5–8 años no ven protegerse: solo atacar, cargar y descansar.
 */
const BEHAVIOUR: Record<Band, Partial<Record<CreatureFamily, Partial<Record<IntentId, number>>>> & { default: Partial<Record<IntentId, number>> }> = {
  young: {
    sumus: { attack: 6, charge: 3, rest: 1 },
    default: { attack: 7, charge: 2, rest: 1 },
  },
  older: {
    sumus: { attack: 45, charge: 25, rest: 10, guard: 20 },
    restus: { attack: 45, guard: 30, charge: 15, rest: 10 },
    multiplus: { attack: 40, charge: 30, rest: 10, guard: 20 },
    repartus: { attack: 40, guard: 30, rest: 15, charge: 15 },
    problemus: { attack: 35, charge: 20, rest: 15, guard: 30 },
    default: { attack: 50, charge: 20, rest: 10, guard: 20 },
  },
};

/**
 * Jefes: un patrón fijo por fase, que se repite y se puede aprender.
 * El golpe fuerte va siempre detrás de cargar.
 */
const BOSS_PATTERNS: Record<Band, readonly (readonly IntentId[])[]> = {
  // 10 dic 2026 (debate de comodines y stats): de 5 a 8 años el jefe atacaba
  // una vez cada cuatro turnos y un niño que acierta el 40 % le ganaba el 89 %
  // de las veces. Ahora son dos ataques cada cinco turnos, como de 8 a 12.
  young: [
    ['attack', 'attack', 'charge', 'smash', 'rest'],
    ['charge', 'smash', 'attack', 'attack', 'rest'],
    ['attack', 'charge', 'smash', 'attack', 'rest'],
  ],
  older: [
    ['attack', 'charge', 'smash', 'rest'],
    ['guard', 'attack', 'charge', 'smash', 'rest'],
    ['charge', 'smash', 'guard', 'attack', 'rest'],
  ],
};

export interface IntentContext {
  band: Band;
  /** Familia de la criatura, `boss` para el jefe de región (o el Guardián de antes) y `guardian` para el Guardián que pregunta. */
  who: CreatureFamily | 'boss' | 'guardian';
  /** Lo que hizo en el turno anterior (sin nada, es su primer turno). Con la carga cortada, `stun`. */
  previous: IntentId | undefined;
  /** Turno dentro de la fase del jefe (desde 0). */
  turn: number;
  /** Fase del jefe (desde 0). */
  phase: number;
  /** Primer combate (tutorial): ataca y descansa por turnos, sin sorpresas. */
  tutorial: boolean;
  /** Operaciones de las que se puede proteger (ver `guardableOperators`). */
  guardable: readonly Operator[];
  /** Su debilidad: se protege de ella más a menudo. */
  weakTo: Operator | undefined;
  /** Turnos seguidos que lleva sin actuar (ver `idleAfter`). */
  idle?: number;
  /** La Cadena la ha aturdido: este turno no hace nada (si no lleva ya `DUEL.maxIdle` sin actuar). */
  stunned?: boolean;
  /** Tiene manía y puede hacerla (criatura normal, sin prueba ni primer combate). */
  mania?: boolean;
}

export interface Intent {
  id: IntentId;
  /** De qué operación se protege (solo con `guard`). */
  guard?: Operator;
}

/** Solo de 8 a 12 años, y solo si tiene de qué protegerse (lo de ahora siempre le hace daño). */
function canGuard(ctx: IntentContext): boolean {
  return ctx.band === 'older' && ctx.guardable.length >= 1;
}

function guardIntent(ctx: IntentContext, rng: Rng): Intent {
  const weak = ctx.weakTo;
  const guard = weak !== undefined && ctx.guardable.includes(weak) && rng.next() < DUEL.guardWeakChance ? weak : rng.pick(ctx.guardable);
  return { id: 'guard', guard };
}

/**
 * Previsión de las cartas (Observatorio de las Nubes, debate del 15 dic): lo
 * que hará la criatura en el turno siguiente, solo cuando se sabe seguro, como
 * el parte del tiempo, que no se inventa nada. Tras cargar llega el golpe
 * fuerte; el jefe y el Guardián siguen su patrón. Si la Cadena corta la carga,
 * la previsión cambia: eso lo ha hecho el niño. `ctx` es el contexto con el que
 * se eligió `current`.
 */
export function forecastIntent(ctx: IntentContext, current: IntentId): IntentId | undefined {
  if (ctx.tutorial) return undefined;
  if (current === 'charge') return 'smash';
  if (ctx.who !== 'boss' && ctx.who !== 'guardian') return undefined;
  const patterns = BOSS_PATTERNS[ctx.band];
  const pattern = patterns[Math.min(ctx.phase, patterns.length - 1)] ?? ['attack'];
  const planned = pattern[(ctx.turn + 1) % pattern.length] ?? 'attack';
  if (planned === 'smash') return 'attack';
  if (planned === 'guard') return canGuard(ctx) ? 'guard' : 'attack';
  if (planned === 'rest') return canIdle(idleAfter(ctx.idle ?? 0, current)) ? 'rest' : 'attack';
  return planned;
}

/** Lo que anunciará la criatura en este turno. Con la misma semilla, siempre lo mismo. */
export function nextIntent(ctx: IntentContext, rng: Rng): Intent {
  const restOk = canIdle(ctx.idle ?? 0);
  if (ctx.stunned && restOk) return { id: 'stun' };
  if (ctx.tutorial) return { id: ctx.previous === 'attack' && restOk ? 'rest' : 'attack' };
  // Tras cargar llega siempre el golpe fuerte.
  if (ctx.previous === 'charge') return { id: 'smash' };
  if (ctx.mania === true && ctx.who !== 'boss' && ctx.who !== 'guardian' && isManiaTurn(ctx.turn)) return { id: 'mania' };
  if (ctx.who === 'boss' || ctx.who === 'guardian') {
    const patterns = BOSS_PATTERNS[ctx.band];
    const pattern = patterns[Math.min(ctx.phase, patterns.length - 1)] ?? ['attack'];
    const planned = pattern[ctx.turn % pattern.length] ?? 'attack';
    // Un golpe fuerte sin carga (al cambiar de fase o con la carga cortada) se queda en un ataque.
    if (planned === 'smash') return { id: 'attack' };
    if (planned === 'guard') return canGuard(ctx) ? guardIntent(ctx, rng) : { id: 'attack' };
    if (planned === 'rest' && !restOk) return { id: 'attack' };
    return { id: planned };
  }
  // Empieza siempre atacando, para que el primer turno sea fácil de leer.
  if (ctx.previous === undefined) return { id: 'attack' };
  const table = BEHAVIOUR[ctx.band];
  const weights = table[ctx.who] ?? table.default;
  const options = (Object.entries(weights) as [IntentId, number][]).filter(([id]) => {
    if (id === 'guard') return canGuard(ctx) && ctx.previous !== 'guard';
    // No descansa dos veces seguidas ni carga justo después de un golpe fuerte; y nunca más de dos turnos sin actuar.
    if (id === 'rest') return ctx.previous !== 'rest' && restOk;
    if (id === 'charge') return ctx.previous !== 'smash';
    return true;
  });
  const total = options.reduce((n, [, w]) => n + w, 0);
  let roll = rng.next() * total;
  let chosen: IntentId = options[options.length - 1]?.[0] ?? 'attack';
  for (const [id, weight] of options) {
    roll -= weight;
    if (roll < 0) {
      chosen = id;
      break;
    }
  }
  return chosen === 'guard' ? guardIntent(ctx, rng) : { id: chosen };
}

/**
 * Daño de verdad contra una criatura que se puede rescatar: un golpe que la
 * dejaría a 0 sin haber pasado por «casi sin chispa» la deja con 1 de vida,
 * para que el niño siempre tenga la ocasión de rescatarla (o de rematar).
 */
export function rescuableDamage(hp: number, maxHp: number, damage: number): number {
  if (maxHp <= 0 || hp <= 0) return 0;
  const alreadyWeak = hp / maxHp <= RESCUE_HP_RATIO;
  return !alreadyWeak && damage >= hp ? hp - 1 : Math.min(damage, hp);
}
