import type { Localized } from '@kalku/exercises';
import { regionDone, regionOpen, type StoryState } from './story/story.js';
import type { Band, CharacterId } from './story/scenes.js';

/**
 * Cadena de favores entre vecinos (#148): cada vecino tiene un problema con
 * enunciado y, al resolverlo, da algo que necesita el siguiente. Va de Pradera
 * Uno al Bosque y a los Montes, y al final hay un adorno único para la casa,
 * que no se puede comprar.
 *
 * Reglas (con test):
 * - Empieza al terminar la historia de Pradera Uno. Un eslabón de otra región espera a que esa región esté abierta.
 * - Fallar no quita nada: una pista y otra vez. Sin tiempo.
 * - Los números son fijos (para Brote y para Aventura), así que no cuentan para el dominio.
 * - El guardado no puede saltarse eslabones: se corrige al eslabón al que se puede llegar.
 */
export type FavorOp = '+' | '-' | '×' | '÷';

export type FavorItem = 'huevos' | 'bizcocho' | 'cuerda' | 'bellotas' | 'gorro' | 'mapa';

export interface FavorLink {
  id: string;
  npc: CharacterId;
  /** Región donde vive (tiene que estar abierta). */
  region: string;
  /** Lo que se trae del eslabón anterior (nada en el primero). */
  wants?: FavorItem;
  /** Lo que da al resolverlo: lo necesita el siguiente. En el último, nada (el adorno). */
  gives?: FavorItem;
  /** Lo que pone la tarjeta. */
  objective: Localized;
  /** Lo que dice al llegar. */
  intro: Localized;
  /** El problema, con `{a}` y `{b}`. */
  problem: Localized;
  op: FavorOp;
  /** Los números `[a, b]` para Brote (5–8 años) y para Aventura (8–12). */
  young: readonly [number, number];
  older: readonly [number, number];
  /** Pista si falla, con `{a}` y `{b}`. */
  hint: Localized;
  /** Lo que dice al acertar. */
  thanks: Localized;
}

const t = (es: string, ca: string): Localized => ({ es, ca });

/** Nombres de lo que se lleva de un vecino a otro (para la tarjeta). */
export const FAVOR_ITEMS: Readonly<Record<FavorItem, Localized>> = {
  huevos: t('las cajas de huevos', 'les capses d’ous'),
  bizcocho: t('el bizcocho', 'el pastís'),
  cuerda: t('la cuerda', 'la corda'),
  bellotas: t('el saco de bellotas', 'el sac de glans'),
  gorro: t('el gorro de lana', 'el gorro de llana'),
  mapa: t('el mapa de las cimas', 'el mapa dels cims'),
};

export const FAVOR_LINKS: readonly FavorLink[] = [
  {
    id: 'bruno-huevos',
    npc: 'bruno',
    region: 'pradera-uno',
    gives: 'huevos',
    objective: t('Ayuda a Bruno con los huevos', 'Ajuda en Bruno amb els ous'),
    intro: t('¡Hola! La abuela Tecla quiere hacer un bizcocho para todo el pueblo y yo tengo los huevos.', "Hola! L'àvia Tecla vol fer un pastís per a tot el poble i jo tinc els ous."),
    problem: t('Necesita {a} huevos y yo los guardo en cajas de {b}. ¿Cuántas cajas le llevamos?', "Li calen {a} ous i jo els guardo en capses de {b}. Quantes capses li portem?"),
    op: '÷',
    young: [6, 2],
    older: [12, 4],
    hint: t('Cuenta de {b} en {b} hasta llegar a {a}: cada salto es una caja.', 'Compta de {b} en {b} fins a arribar a {a}: cada salt és una capsa.'),
    thanks: t('¡Justo! Toma las cajas y llévaselas a la abuela Tecla.', "Just! Té les capses i porta-les a l'àvia Tecla."),
  },
  {
    id: 'tecla-bizcocho',
    npc: 'tecla',
    region: 'pradera-uno',
    wants: 'huevos',
    gives: 'bizcocho',
    objective: t('Lleva los huevos a la abuela Tecla', "Porta els ous a l'àvia Tecla"),
    intro: t('¡Los huevos! Ya está el bizcocho. Lina se va de expedición y quiere llevarse un trozo.', "Els ous! Ja tinc el pastís. La Lina se'n va d'expedició i se'n vol endur un tros."),
    problem: t('Lo he partido en {a} trozos y ya nos hemos comido {b}. ¿Cuántos trozos quedan?', "L'he partit en {a} trossos i ja ens n'hem menjat {b}. Quants trossos queden?"),
    op: '-',
    young: [9, 3],
    older: [24, 7],
    hint: t('Quita {b} a {a}. También puedes contar desde {b} hasta {a}.', 'Treu {b} a {a}. També pots comptar des de {b} fins a {a}.'),
    thanks: t('¡Eso es! Llévale este trozo a Lina, que tiene hambre de aventura.', "Això mateix! Porta aquest tros a la Lina, que té gana d'aventura."),
  },
  {
    id: 'lina-cuerda',
    npc: 'lina',
    region: 'pradera-uno',
    wants: 'bizcocho',
    gives: 'cuerda',
    objective: t('Lleva el bizcocho a Lina', 'Porta el pastís a la Lina'),
    intro: t('¡Qué rico! Olma, la del Bosque, me pidió una cuerda larga para un columpio.', "Que bo! L'Olma, la del Bosc, em va demanar una corda llarga per a un gronxador."),
    problem: t('Tengo un trozo de cuerda de {a} palmos y otro de {b}. Si los ato, ¿cuántos palmos mide?', 'Tinc un tros de corda de {a} pams i un altre de {b}. Si els lligo, quants pams fa?'),
    op: '+',
    young: [7, 5],
    older: [36, 27],
    hint: t('Junta los dos trozos: {a} y {b} más.', 'Ajunta els dos trossos: {a} i {b} més.'),
    thanks: t('¡Perfecto! Llévale la cuerda a Olma, en el Bosque de las Decenas.', "Perfecte! Porta la corda a l'Olma, al Bosc de les Desenes."),
  },
  {
    id: 'olma-bellotas',
    npc: 'olma',
    region: 'bosque-decenas',
    wants: 'cuerda',
    gives: 'bellotas',
    objective: t('Lleva la cuerda a Olma', "Porta la corda a l'Olma"),
    intro: t('¡La cuerda de Lina! Ya tengo columpio. Para el asiento hacen falta tablillas.', 'La corda de la Lina! Ja tinc gronxador. Per al seient calen llistons.'),
    problem: t('Necesito {a} tablillas y ya tengo {b}. ¿Cuántas me faltan?', 'Necessito {a} llistons i ja en tinc {b}. Quants me’n falten?'),
    op: '-',
    young: [10, 6],
    older: [50, 28],
    hint: t('Cuenta desde {b} hasta {a}: lo que cuentes es lo que falta.', 'Compta des de {b} fins a {a}: el que comptis és el que falta.'),
    thanks: t('¡Gracias! Toma este saco de bellotas: Ovillo quiere botones nuevos.', 'Gràcies! Té aquest sac de glans: el Cabdell vol botons nous.'),
  },
  {
    id: 'ovillo-gorro',
    npc: 'ovillo',
    region: 'bosque-decenas',
    wants: 'bellotas',
    gives: 'gorro',
    objective: t('Lleva las bellotas a Ovillo', 'Porta els glans al Cabdell'),
    intro: t('¡Bellotas! Son los mejores botones. Voy a tejer jerséis para mis amigos.', 'Glans! Són els millors botons. Teixiré jerseis per als meus amics.'),
    problem: t('Quiero hacer {a} jerséis y cada uno lleva {b} botones. ¿Cuántos botones necesito?', 'Vull fer {a} jerseis i cadascun porta {b} botons. Quants botons necessito?'),
    op: '×',
    young: [3, 2],
    older: [6, 4],
    hint: t('Son {a} grupos de {b}: cuenta de {b} en {b}, {a} veces.', 'Són {a} grups de {b}: compta de {b} en {b}, {a} vegades.'),
    thanks: t('¡Gracias! Con la lana que sobra he hecho un gorro. En los Montes, Cima pasa mucho frío.', 'Gràcies! Amb la llana que sobra he fet un gorro. A les Muntanyes, la Cima passa molt de fred.'),
  },
  {
    id: 'cima-mapa',
    npc: 'cima',
    region: 'montes-tablas',
    wants: 'gorro',
    gives: 'mapa',
    objective: t('Lleva el gorro de lana a Cima', 'Porta el gorro de llana a la Cima'),
    intro: t('¡Un gorro! Ahora ya puedo subir sin frío. En el refugio dormimos muchos.', 'Un gorro! Ara ja puc pujar sense fred. Al refugi hi dormim molts.'),
    problem: t('En el refugio hay {a} literas y en cada una caben {b}. ¿Cuántos caben en total?', 'Al refugi hi ha {a} lliteres i a cadascuna hi caben {b}. Quants hi caben en total?'),
    op: '×',
    young: [4, 2],
    older: [7, 3],
    hint: t('Son {a} literas de {b}: suma {b} tantas veces como literas.', 'Són {a} lliteres de {b}: suma {b} tantes vegades com lliteres.'),
    thanks: t('¡Muy bien! Toma este mapa de las cimas. Eco siempre se pierde… pierde… pierde.', 'Molt bé! Té aquest mapa dels cims. L’Eco sempre es perd… perd… perd.'),
  },
  {
    id: 'eco-arbol',
    npc: 'eco',
    region: 'montes-tablas',
    wants: 'mapa',
    objective: t('Lleva el mapa a Eco', "Porta el mapa a l'Eco"),
    intro: t('¡Un mapa! ¡Mapa! ¡Mapa! Ahora ya sé volver. Tengo piedras que cantan para repartir.', 'Un mapa! Mapa! Mapa! Ara ja sé tornar. Tinc pedres que canten per repartir.'),
    problem: t('Tengo {a} piedras y las reparto entre {b} amigos, las mismas a cada uno. ¿Cuántas le tocan a cada uno?', 'Tinc {a} pedres i les reparteixo entre {b} amics, les mateixes a cadascun. Quantes li toquen a cadascun?'),
    op: '÷',
    young: [10, 2],
    older: [32, 4],
    hint: t('Reparte de una en una: {b} amigos, hasta que no quede ninguna. O piensa: {b} × ? = {a}.', 'Reparteix d’una en una: {b} amics, fins que no en quedi cap. O pensa: {b} × ? = {a}.'),
    thanks: t('¡Exacto! Todos los vecinos te mandan un regalo: el árbol de los favores, para tu casa.', 'Exacte! Tots els veïns t’envien un regal: l’arbre dels favors, per a casa teva.'),
  },
];

/** El adorno del final: un tesoro (se guarda con los tesoros) que solo da la cadena. */
export const FAVORS_TREASURE = { id: 'arbol-favores', name: t('Árbol de los favores', 'Arbre dels favors') } as const;
export const FAVORS_SOURCE = { id: 'cadena-favores', name: t('Cadena de favores', 'Cadena de favors') } as const;

/** Por qué eslabón va (0 = el primero; `FAVOR_LINKS.length` = terminada). */
export interface FavorsState {
  step: number;
}

export const NEW_FAVORS: FavorsState = { step: 0 };

/** Los números del problema según la edad. */
export function favorNumbers(link: FavorLink, band: Band): readonly [number, number] {
  return band === 'older' ? link.older : link.young;
}

/** La respuesta del problema. */
export function favorAnswer(link: FavorLink, band: Band): number {
  const [a, b] = favorNumbers(link, band);
  switch (link.op) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '×':
      return a * b;
    case '÷':
      return a / b;
  }
}

/** Un texto con `{a}` y `{b}` cambiados. */
export function favorText(text: Localized, link: FavorLink, band: Band, locale: 'es' | 'ca'): string {
  const [a, b] = favorNumbers(link, band);
  return text[locale].split('{a}').join(String(a)).split('{b}').join(String(b));
}

/** Si la cadena ya ha empezado (al terminar la historia de Pradera Uno). */
export function favorsOpen(story: StoryState): boolean {
  return regionDone(story, 'pradera-uno');
}

/** Hasta qué eslabón se puede llegar: los de regiones aún cerradas esperan. */
export function favorsReachable(story: StoryState): number {
  if (!favorsOpen(story)) return 0;
  const i = FAVOR_LINKS.findIndex((l) => !regionOpen(story, l.region));
  return i < 0 ? FAVOR_LINKS.length : i;
}

export type FavorStatus =
  | { kind: 'closed' }
  | { kind: 'done' }
  /** El eslabón de ahora espera a que se abra su región. */
  | { kind: 'waiting'; link: FavorLink }
  | { kind: 'active'; link: FavorLink; index: number };

/** Cómo va la cadena. */
export function favorStatus(state: FavorsState, story: StoryState): FavorStatus {
  if (!favorsOpen(story)) return { kind: 'closed' };
  const link = FAVOR_LINKS[state.step];
  if (!link) return { kind: 'done' };
  if (!regionOpen(story, link.region)) return { kind: 'waiting', link };
  return { kind: 'active', link, index: state.step };
}

/**
 * Responder al vecino del eslabón de ahora. Si no es, no cambia nada (no se
 * pierde nada). `done` = la cadena se ha terminado ahora.
 */
export function answerFavor(state: FavorsState, story: StoryState, band: Band, answer: number): { state: FavorsState; right: boolean; done: boolean } {
  const status = favorStatus(state, story);
  if (status.kind !== 'active' || answer !== favorAnswer(status.link, band)) return { state, right: false, done: false };
  const step = state.step + 1;
  return { state: { step }, right: true, done: step === FAVOR_LINKS.length };
}

/** Lee el guardado: nunca más allá del eslabón al que se puede llegar con la historia que hay. */
export function parseFavors(raw: unknown, story: StoryState): FavorsState {
  const r = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const step = typeof r.step === 'number' && Number.isInteger(r.step) ? r.step : 0;
  return { step: Math.min(Math.max(0, step), favorsReachable(story)) };
}

/** Si el adorno se puede tener: solo con la cadena terminada. */
export function favorsComplete(state: FavorsState): boolean {
  return state.step >= FAVOR_LINKS.length;
}

/** Comprueba la cadena: errores en castellano, vacío si todo está bien. */
export function validateFavors(regions: readonly { id: string; npcs: Partial<Record<CharacterId, unknown>> }[], links: readonly FavorLink[] = FAVOR_LINKS): string[] {
  const errors: string[] = [];
  if (links.length < 6 || links.length > 8) errors.push('la cadena tiene que tener de 6 a 8 eslabones');
  const ids = new Set<string>();
  links.forEach((link, i) => {
    if (ids.has(link.id)) errors.push(`${link.id}: repetido`);
    ids.add(link.id);
    const region = regions.find((r) => r.id === link.region);
    if (!region) errors.push(`${link.id}: la región ${link.region} no existe`);
    else if (region.npcs[link.npc] === undefined) errors.push(`${link.id}: ${link.npc} no vive en ${link.region}`);
    // Cada eslabón empieza donde acabó el anterior.
    const before = links[i - 1];
    if (i === 0 && link.wants !== undefined) errors.push(`${link.id}: el primero no pide nada`);
    if (before && link.wants !== before.gives) errors.push(`${link.id}: pide ${link.wants ?? 'nada'} pero el anterior da ${before.gives ?? 'nada'}`);
    if (i === links.length - 1 && link.gives !== undefined) errors.push(`${link.id}: el último da el adorno, no un objeto`);
    if (i < links.length - 1 && link.gives === undefined) errors.push(`${link.id}: tiene que dar algo al siguiente`);
    if (before && regions.findIndex((r) => r.id === link.region) < regions.findIndex((r) => r.id === before.region)) errors.push(`${link.id}: vuelve a una región de antes`);
    for (const text of [link.objective, link.intro, link.problem, link.hint, link.thanks]) if (!text.es.trim() || !text.ca.trim()) errors.push(`${link.id}: falta texto es o ca`);
    for (const text of [link.problem]) for (const l of ['es', 'ca'] as const) if (!text[l].includes('{a}') || !text[l].includes('{b}')) errors.push(`${link.id}: el problema no lleva sus números (${l})`);
    for (const band of ['young', 'older'] as const) {
      const n = favorAnswer(link, band);
      if (!Number.isInteger(n) || n <= 0) errors.push(`${link.id}: la respuesta para ${band} no es un número entero positivo (${n})`);
      if (band === 'young' && n > 20) errors.push(`${link.id}: para Brote, hasta 20`);
      if (band === 'older' && n > 100) errors.push(`${link.id}: para Aventura, hasta 100`);
    }
  });
  return errors;
}
