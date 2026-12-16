/** Idiomas del juego. Castellano y catalán desde el día 1. */
export type Locale = 'es' | 'ca';

/** Texto en todos los idiomas del juego. */
export type Localized = Record<Locale, string>;

/**
 * Habilidades del currículo: Pradera Uno (sumas y restas hasta 20), el
 * Bosque de las Decenas (decenas y unidades, sumas y restas hasta 100; contar
 * y comparar hasta 199 y euros, que pide el currículo del ciclo inicial) y los
 * Montes de las Tablas (multiplicar) y el Lago del Reparto (dividir). El orden de `SKILLS` en skills.ts es el
 * orden del currículo.
 */
export type SkillId =
  | 'add-within-10'
  | 'sub-within-10'
  | 'add-within-20-no-carry'
  | 'sub-within-20-no-borrow'
  | 'add-within-20-carry'
  | 'sub-within-20-borrow'
  | 'word-problems-within-10'
  | 'tens-units'
  | 'add-within-100-no-carry'
  | 'sub-within-100-no-borrow'
  | 'add-within-100-carry'
  | 'sub-within-100-borrow'
  | 'word-problems-within-100'
  | 'count-within-199'
  | 'compare-within-199'
  | 'money-within-50'
  | 'mult-2-5-10'
  | 'mult-3-4'
  | 'mult-6-7'
  | 'mult-8-9'
  | 'word-problems-mult'
  | 'div-share'
  | 'div-tables'
  | 'div-remainder'
  | 'word-problems-div'
  | 'frac-read'
  | 'frac-of'
  | 'frac-compare'
  | 'money-change-100'
  | 'measure-length'
  | 'measure-mass'
  | 'measure-capacity'
  | 'geo-sides'
  | 'geo-perimeter'
  | 'geo-symmetry'
  | 'geo-path'
  | 'data-tally'
  | 'data-read'
  | 'data-compare'
  | 'data-mode'
  | 'data-chance'
  | 'time-hour'
  | 'time-quarter'
  | 'time-minutes'
  | 'time-duration'
  | 'time-calendar';

/** Operación: suma, resta, multiplicación (`*`, que se escribe «×») o división (`/`, que se escribe «÷»; ver `operatorSign`). */
export type Operator = '+' | '-' | '*' | '/';

/** Operador de una habilidad: `mixed` si mezcla operaciones (problemas con enunciado). */
export type SkillOperator = Operator | 'mixed';

/**
 * Formato del ejercicio.
 * - `result`: 7 + 5 = _
 * - `missing`: 7 + _ = 12 (completar el hueco)
 */
export type ExerciseFormat = 'result' | 'missing';

/**
 * El dibujo de un ejercicio de fracciones (Molino de los Trozos). Nunca lleva números dentro:
 * contar los trozos es el ejercicio.
 * - `bar`: una barra de `parts` trozos iguales; `shaded` son los pintados (índices desde la izquierda).
 * - `groups`: `groups` grupos iguales de `each` panecillos; los `taken` primeros, marcados.
 * - `bars`: dos barras del mismo largo, una encima de otra, partidas en `parts[0]` y `parts[1]` trozos.
 */
export type FractionFigure =
  | { kind: 'bar'; parts: number; shaded: readonly number[] }
  | { kind: 'groups'; groups: number; each: number; taken: number }
  | { kind: 'bars'; parts: readonly [number, number] };

/**
 * El dibujo de un ejercicio de medida (Castillo del Mercado). Aquí sí van números: las rayas de la
 * regla y la jarra y las etiquetas de las pesas y los billetes, siempre en letra clara.
 * - `ruler`: regla de `max` cm con un objeto desde el 0 hasta `length`.
 * - `scale`: balanza en equilibrio con la fruta en un plato y las pesas `weights` (gramos) en el otro.
 * - `jug`: jarra de `max` ml con rayas cada 100 ml y el agua hasta `ml`.
 * - `change`: la etiqueta del precio y los billetes `paid` con los que pagan.
 */
export type MeasureFigure =
  | { kind: 'ruler'; length: number; max: number }
  | { kind: 'scale'; weights: readonly number[] }
  | { kind: 'jug'; ml: number; max: number }
  | { kind: 'change'; price: number; paid: readonly number[] };

/** Un punto o un paso en la cuadrícula: [x, y], con y hacia abajo. */
export type GridPoint = readonly [number, number];

/**
 * El dibujo de un ejercicio de geometría (Castillo de los Espejos). Sin números dentro: contar es el
 * ejercicio (debate del 15 dic). Formas planas en CSS/SVG nítido, nunca en perspectiva.
 * - `shape`: una figura plana cerrada; `points` son sus vértices en una caja de 0 a 100.
 * - `grid`: una cuadrícula de `cols` × `rows` con los cuadritos `cells` pintados. Con `axis`, el eje de
 *   simetría vertical va en la raya de esa columna (la mitad que falta se queda vacía, nunca en fantasma).
 * - `path`: el recorrido desde el faro (`from`) por tramos rectos `legs` ([dx, dy]) hasta la barca.
 */
export type GeoFigure =
  | { kind: 'shape'; points: readonly GridPoint[] }
  | { kind: 'grid'; cols: number; rows: number; cells: readonly GridPoint[]; axis?: number }
  | { kind: 'path'; cols: number; rows: number; from: GridPoint; legs: readonly GridPoint[] };

/** Lo que se cuenta en los datos del Observatorio: cuatro criaturas del cielo y las tres noches de Estela. */
export type DataItem = 'cloud' | 'star' | 'kite' | 'moon' | 'night-1' | 'night-2' | 'night-3';

/** Una fila de una tabla o una barra de un gráfico: qué se cuenta y cuántas veces. */
export interface DataRow {
  item: DataItem;
  value: number;
}

/**
 * El dibujo de un ejercicio de datos (Observatorio de las Nubes, debate del 15 dic). Sin el número
 * encima de la barra: leerlo es el ejercicio. Escala de 1 en 1, siempre desde el 0.
 * - `tally`: un recuento con palitos en grupos de cinco (el quinto cruza los otros cuatro).
 * - `table`: una tabla de dos columnas (qué y cuántas); `pictogram`: un dibujo por cada una, en cuadrícula.
 * - `chart`: un gráfico de barras vertical con rejilla y números en el eje.
 * - `dice`: las caras de un dado, una por tirada (la moda: qué número sale más veces).
 * - `jar`: el tarro abierto de Estela con lo que hay dentro (el azar: seguro, puede salir o imposible).
 * `mark` señala las filas por las que se pregunta (la pista las resalta).
 */
export type DataFigure =
  | { kind: 'tally'; count: number }
  | { kind: 'table' | 'pictogram' | 'chart'; rows: readonly DataRow[]; mark?: readonly DataItem[] }
  | { kind: 'dice'; rolls: readonly number[] }
  | { kind: 'jar'; jar: readonly DataRow[]; ask: DataItem };

/** Una hora del reloj: [hora de 1 a 12, minutos de 5 en 5]. */
export type ClockTime = readonly [number, number];

/**
 * El dibujo de un ejercicio de la hora (Torre del Reloj, debate del 15 dic). Reloj de 12 horas con
 * los doce números rectos, rayitas de minuto y la aguja corta que avanza de verdad; nunca se mueven
 * las agujas con el dedo.
 * - `clock`: un reloj de agujas (o digital, con `digital`). Con `choices`, las tres horas cuyas frases
 *   se tocan (cuartos), en el orden de los botones.
 * - `clocks`: dos relojes, la salida y la llegada (cuánto falta o cuánto dura).
 * - `week`: la tira de los siete días con hoy (`today`, 0 = lunes) rodeado y el día `mark` señalado;
 *   con `weeks`, esas semanas enteras sin hoy (`today` = −1).
 * - `months`: la tira de los doce meses con este mes rodeado y el mes `mark` señalado.
 */
export type TimeFigure =
  | { kind: 'clock'; hour: number; minute: number; digital?: boolean; choices?: readonly ClockTime[] }
  | { kind: 'clocks'; from: ClockTime; to: ClockTime }
  | { kind: 'week'; today: number; mark?: number; weeks?: number }
  | { kind: 'months'; today: number; mark: number };

/** Cualquier dibujo de un ejercicio. */
export type ExerciseFigure = FractionFigure | MeasureFigure | GeoFigure | DataFigure | TimeFigure;

export interface Exercise {
  /** Identificador estable, útil para registrar respuestas. */
  id: string;
  skill: SkillId;
  format: ExerciseFormat;
  /** La operación real de este ejercicio (nunca `mixed`). */
  operator: Operator;
  /** Operandos tal como se muestran: a (op) b = c. */
  a: number;
  b: number;
  c: number;
  /** Lo que sobra al dividir con resto: a ÷ b = c y sobran r (a = b × c + r). Solo en esas divisiones. */
  r?: number;
  /**
   * Qué posición está oculta: 'c' en `result`, 'a' o 'b' en `missing`. Al
   * dividir con resto, `missing` esconde lo que sobra ('r').
   */
  hidden: 'a' | 'b' | 'c' | 'r';
  /** La respuesta correcta (el valor de la posición oculta). */
  answer: number;
  /** Enunciado ya redactado (problemas con texto). Si existe, sustituye a la operación al mostrarlo. */
  story?: Localized;
  /** Dibujo (fracciones y medida). Si existe, el juego lo enseña encima del enunciado. */
  figure?: ExerciseFigure;
  /** Pregunta corta para cuando se ve el dibujo (en papel y pizarra va `story`, que se entiende sin él). */
  ask?: Localized;
  /** La unidad que va junto a la casilla («▢ cm», «▢ €»): ejercicios de medida. */
  unit?: string;
  /** Lo que va delante de la casilla («8:▢»): los minutos de la hora. */
  lead?: string;
  /** Pista propia (preguntas del temario de un centro); si existe, se enseña en vez de las pistas generadas. */
  hint?: Localized;
  /** Pregunta escrita por un docente: no pertenece a una habilidad del currículo y no cuenta para el dominio. */
  custom?: boolean;
  /**
   * Dificultad para el premio (Cifras y experiencia): 1, +0,5 si es de completar el hueco y +0,5 si es un
   * problema con enunciado. No depende del curso (partida entera del 15 dic, docs/DECISIONS.md): antes era la
   * posición de la habilidad en el currículo y un niño de 3.º ganaba diez veces más que uno de 1.º.
   */
  difficulty: number;
}

export interface CheckResult {
  /** `invalid` = no es un número entero; no cuenta como fallo. */
  status: 'correct' | 'wrong' | 'invalid';
  /** El número que se ha entendido, si se pudo leer. */
  value?: number;
}

export interface Hint {
  /** 1 = estrategia general, 2 = descomposición, 3 = casi la solución. */
  level: 1 | 2 | 3;
  text: string;
}
