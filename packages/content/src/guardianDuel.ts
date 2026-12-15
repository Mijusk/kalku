import type { Band } from './story/scenes.js';

/**
 * El Guardián ataca con su prueba (#217; debate del duelo del 9 dic, tema 6).
 *
 * Las preguntas con nota **son su ataque**: el Guardián lanza la pregunta
 * (la campana) y en el panel solo están la cuenta y el teclado, sin cartas ni carga.
 * Entre preguntas hay **turnos libres**, sin nota, con las cartas, el
 * Chispómetro y los artilugios de siempre (y ahí el Guardián sí anuncia y da
 * sus golpes, que se paran con el Escudo).
 *
 * - **Acertar la pregunta a la primera** es una parada perfecta: suena la
 *   campana y le rebotan `perfectBounce`. Con ayuda se para, sin campana.
 * - **Fallar una pregunta con nota nunca quita corazones** (Luis, 9 dic): no
 *   suena la campana y ya está. La nota no cambia: cuenta el primer intento
 *   sin pista.
 * - **Fases atadas a las preguntas, no a la vida:** con 12 preguntas, la fase 1
 *   son la 1 a la 6 y la fase 2, la 7 a la 12. Si se le rompe la defensa (su
 *   vida de la fase llega a 0) antes de acabarlas, queda aturdido y las que
 *   faltan son **preguntas de remate**, sin turnos libres. Si se acaban las
 *   preguntas de la fase y aún aguanta, siguen los turnos libres hasta
 *   romperle la defensa. Así todos contestan la prueba entera.
 * - **Turnos libres:** uno cada dos preguntas, a todas las edades (el debate
 *   proponía uno tras cada pregunta de 8 a 12; con 12 turnos libres o más el
 *   descuidado del 75 % perdía más de la mitad: debate del remate, 11 dic).
 * - **En la pregunta no sale Uni:** fallarla no cuesta nada y lo hecho con Uni
 *   no cuenta para la nota, así que gastar un comodín ahí sería una trampa.
 *   Tras dos fallos, «Ver cómo se hace» enseña los pasos, sin gastar nada.
 *
 * Son funciones puras: las usan la escena y el jugador simulado.
 */
export const GUARDIAN_DUEL = {
  /** Preguntas entre turno libre y turno libre, por edad. */
  questionsPerFree: { young: 2, older: 2 } as Readonly<Record<Band, number>>,
  /** Lo que le rebota una pregunta acertada a la primera (parada perfecta). El debate decía 4; con fases de 48, 6. */
  perfectBounce: 6,
} as const;

/** Lo que toca ahora en el duelo con el Guardián. */
export type GuardianStep = 'question' | 'finisher' | 'free' | 'phaseDone';

/** Por dónde va el duelo: fase, preguntas ya lanzadas y preguntas desde el último turno libre. */
export interface GuardianRound {
  phase: number;
  asked: number;
  sinceFree: number;
}

export const GUARDIAN_ROUND_START: GuardianRound = { phase: 0, asked: 0, sinceFree: 0 };

/** Hasta qué pregunta (sin incluirla) llega cada fase: 12 en 2 fases, 6 y 12. */
export function phaseEnd(phase: number, questions: number, phases: number): number {
  const per = Math.ceil(questions / Math.max(1, phases));
  return Math.min(questions, per * (phase + 1));
}

/**
 * Lo siguiente: una pregunta, una pregunta de remate (aturdido), un turno libre
 * o el final de la fase (con la defensa rota y sus preguntas hechas).
 */
export function guardianStep(round: GuardianRound, o: { band: Band; hp: number; questions: number; phases: number }): GuardianStep {
  const end = phaseEnd(round.phase, o.questions, o.phases);
  if (round.asked < end) {
    if (o.hp <= 0) return 'finisher';
    return round.sinceFree >= GUARDIAN_DUEL.questionsPerFree[o.band] ? 'free' : 'question';
  }
  return o.hp <= 0 ? 'phaseDone' : 'free';
}

/** Tras una pregunta (o de remate): una más lanzada. */
export function afterQuestion(round: GuardianRound): GuardianRound {
  return { ...round, asked: round.asked + 1, sinceFree: round.sinceFree + 1 };
}

/** Tras un turno libre: se vuelve a contar desde 0. */
export function afterFree(round: GuardianRound): GuardianRound {
  return { ...round, sinceFree: 0 };
}

/** Fase nueva: la siguiente, por la primera pregunta que queda. */
export function nextGuardianPhase(round: GuardianRound): GuardianRound {
  return { phase: round.phase + 1, asked: round.asked, sinceFree: 0 };
}

/**
 * Lo que hace una pregunta contestada: la para si sale (con o sin ayuda); a
 * la primera suena la campana y rebota. Nunca quita corazones.
 */
export function questionParry(o: { solved: boolean; firstTry: boolean }): { blocked: boolean; bell: boolean; bounce: number; hearts: 0 } {
  const bell = o.solved && o.firstTry;
  return { blocked: o.solved, bell, bounce: bell ? GUARDIAN_DUEL.perfectBounce : 0, hearts: 0 };
}
