import type { MapSpriteId } from '@kalku/art';
import type { Localized, Rng } from '@kalku/exercises';
import type { Band, CharacterId } from './story/scenes.js';

/**
 * Encargos repetibles de los personajes (docs/JUEGO-SIN-FIN.md §3): cuando
 * se acaba la historia de una región, sus personajes siguen pidiendo
 * favores, generados por reglas con semilla. Nunca se acaban.
 *
 * Reglas (con test): fallar no resta nada y ninguno pide rapidez. El
 * premio son Cifras (cosmética), nunca XP: la XP solo sale de acertar.
 * Contar no cuenta para el dominio (no es ninguna habilidad del currículo).
 * Cada personaje tiene al menos dos tipos y el siguiente intenta no repetir
 * tipo (#147).
 */
export type QuestKind =
  /** Ganar combates en la hierba alta (cada uno trae un objeto). */
  | 'collect'
  /** Rescatar criaturas. */
  | 'rescue'
  /** Resolver acertijos con el guardián. */
  | 'riddles'
  /** Ganar combates, sin más. */
  | 'battles'
  /** Llevar algo a otro personaje de la misma región: se cumple al llegar a él (#147). */
  | 'deliver'
  /** Contar cosas del mapa alrededor de quien lo pide y decirle cuántas son (#147). */
  | 'count'
  /** Buscar algo perdido con una pista de pasos: se encuentra al pisarlo (#147). */
  | 'find';

/** Qué se cuenta en un encargo de contar. */
export interface CountSpec {
  /** El dibujo del mapa. */
  sprite: MapSpriteId;
  /** Cuántas, según la edad: menos para Brote; más, en filas de 5, para Aventura. */
  young: readonly [number, number];
  older: readonly [number, number];
  /** La pregunta del teclado («¿Cuántas setas rojas hay alrededor de Olma?»). */
  question: Localized;
}

export interface QuestTemplate {
  id: string;
  npc: CharacterId;
  kind: QuestKind;
  min: number;
  max: number;
  /** Lo que pide, con `{n}` (cuántos). */
  ask: Localized;
  /** Lo que pone la tarjeta, con `{n}`. */
  objective: Localized;
  /** Lo que dice al terminarlo (en uno de llevar, lo dice quien lo recibe). `{n}`, la cantidad. */
  thanks: Localized;
  /** Llevar: a quién. */
  to?: CharacterId;
  /** Contar: qué y cuántas. */
  count?: CountSpec;
  /** Buscar: desde quién se cuentan los pasos (si no, desde quien lo pide). `{pista}` en `ask` y `objective`. */
  from?: CharacterId;
}

export interface Quest {
  template: string;
  npc: CharacterId;
  kind: QuestKind;
  need: number;
  have: number;
  /** Ya se ha hablado con quien lo pide. Hasta entonces, el objetivo es ir a verle. */
  accepted: boolean;
  /** Cifras al terminarlo. */
  reward: number;
  /** Contar y buscar: semilla de dónde están las cosas (con la misma, salen igual). */
  seed?: number;
}

export type QuestEvent =
  | { type: 'battleWon'; rescued: boolean }
  | { type: 'riddleSolved' }
  | { type: 'talked'; npc: CharacterId }
  /** Contar: el número que ha escrito. Si no es, no pasa nada: se vuelve a contar. */
  | { type: 'counted'; answer: number }
  /** Buscar: ha pisado la casilla de lo perdido. */
  | { type: 'found' };

const t = (es: string, ca: string): Localized => ({ es, ca });

export const QUEST_TEMPLATES: readonly QuestTemplate[] = [
  {
    id: 'bruno-planks',
    npc: 'bruno',
    kind: 'collect',
    min: 2,
    max: 4,
    ask: t('Quiero hacer una caseta para las criaturas. ¿Me traes {n} tablones de la hierba alta?', 'Vull fer una caseta per a les criatures. Em portes {n} taulons de l’herba alta?'),
    objective: t('Trae {n} tablones a Bruno', 'Porta {n} taulons a en Bruno'),
    thanks: t('¡Justo los que necesitaba! Toma, por la ayuda.', 'Just els que necessitava! Té, per l’ajuda.'),
  },
  {
    id: 'lina-rescue',
    npc: 'lina',
    kind: 'rescue',
    min: 1,
    max: 3,
    ask: t('Aún quedan criaturas grises escondidas. ¿Rescatas a {n} para mi diario de exploradora?', 'Encara queden criatures grises amagades. En rescates {n} per al meu diari d’exploradora?'),
    objective: t('Rescata {n} criaturas para Lina', 'Rescata {n} criatures per a la Lina'),
    thanks: t('¡Ya las tengo dibujadas! Gracias por la ayuda.', 'Ja les tinc dibuixades! Gràcies per l’ajuda.'),
  },
  {
    id: 'pedrolo-riddles',
    npc: 'pedrolo',
    kind: 'riddles',
    min: 2,
    max: 3,
    ask: t('Grrr… Me aburro. He pensado {n} acertijos nuevos. ¿Te atreves?', 'Grrr… M’avorreixo. He pensat {n} endevinalles noves. T’hi atreveixes?'),
    objective: t('Resuelve {n} acertijos de Pedrolo', 'Resol {n} endevinalles d’en Pedrolo'),
    thanks: t('Nada mal. Nada mal… Vuelve otro día.', 'No està malament. Gens malament… Torna un altre dia.'),
  },
  {
    id: 'tecla-sparks',
    npc: 'tecla',
    kind: 'battles',
    min: 2,
    max: 4,
    ask: t('Las criaturas de la pradera aún tienen poca chispa. ¿Se la devuelves a {n} más?', 'Les criatures de la prada encara tenen poca espurna. Els la tornes a {n} més?'),
    objective: t('Devuelve la chispa a {n} criaturas', 'Torna l’espurna a {n} criatures'),
    thanks: t('Cada chispa cuenta. Gracias, Calculista.', 'Cada espurna compta. Gràcies, Calculista.'),
  },
  // Bosque de las Decenas.
  {
    id: 'olma-acorns',
    npc: 'olma',
    kind: 'collect',
    min: 2,
    max: 4,
    ask: t('Las ardillas del bosque han perdido sus bellotas. ¿Me traes {n}?', 'Els esquirols del bosc han perdut els glans. Me’n portes {n}?'),
    objective: t('Trae {n} bellotas a Olma', "Porta {n} glans a l'Olma"),
    thanks: t('¡Diez, veinte, treinta…! Ya las tengo contadas. Gracias.', 'Deu, vint, trenta…! Ja els tinc comptats. Gràcies.'),
  },
  {
    id: 'cuco-riddles',
    npc: 'cuco',
    kind: 'riddles',
    min: 2,
    max: 3,
    ask: t('Uh-uh… Esta noche he pensado {n} acertijos. ¿Los resolvemos juntos?', 'Uh-uh… Aquesta nit he pensat {n} endevinalles. Les resolem junts?'),
    objective: t('Resuelve {n} acertijos de Cuco', "Resol {n} endevinalles d'en Cuco"),
    thanks: t('Uh-uh. Pensar despacio da buenos frutos.', 'Uh-uh. Pensar a poc a poc dona bons fruits.'),
  },
  {
    id: 'ovillo-rescue',
    npc: 'ovillo',
    kind: 'rescue',
    min: 1,
    max: 3,
    ask: t('Aún hay criaturas enredadas por mi culpa. ¿Rescatas a {n}?', 'Encara hi ha criatures embolicades per culpa meva. En rescates {n}?'),
    objective: t('Rescata {n} criaturas para Ovillo', 'Rescata {n} criatures per al Cabdell'),
    thanks: t('¡Gracias! Ya no queda ningún nudo.', 'Gràcies! Ja no queda cap nus.'),
  },
  // Montes de las Tablas.
  {
    id: 'cima-springs',
    npc: 'cima',
    kind: 'collect',
    min: 2,
    max: 4,
    ask: t('Quiero hacer más botas de saltos para el refugio. ¿Me traes {n} muelles?', 'Vull fer més botes de salts per al refugi. Em portes {n} molles?'),
    objective: t('Trae {n} muelles a Cima', 'Porta {n} molles a la Cima'),
    thanks: t('¡Perfecto! Dos muelles por bota… Toma, por la ayuda.', "Perfecte! Dues molles per bota… Té, per l'ajuda."),
  },
  {
    id: 'eco-riddles',
    npc: 'eco',
    kind: 'riddles',
    min: 2,
    max: 3,
    ask: t('He oído {n} acertijos nuevos en la montaña… montaña… montaña. ¿Los resuelves?', 'He sentit {n} endevinalles noves a la muntanya… muntanya… muntanya. Les resols?'),
    objective: t('Resuelve {n} acertijos de Eco', "Resol {n} endevinalles de l'Eco"),
    thanks: t('¡Muy bien! ¡Bien! ¡Bien!', 'Molt bé! Bé! Bé!'),
  },
  {
    id: 'bolita-rescue',
    npc: 'bolita',
    kind: 'rescue',
    min: 1,
    max: 3,
    ask: t('Cuando rodaba, asusté a muchas criaturas. ¿Rescatas a {n}?', 'Quan rodolava, vaig espantar moltes criatures. En rescates {n}?'),
    objective: t('Rescata {n} criaturas para Bolita', 'Rescata {n} criatures per a la Boleta'),
    thanks: t('¡Gracias! Ya no tienen miedo de la nieve.', 'Gràcies! Ja no tenen por de la neu.'),
  },
  // Valle del Mercado.
  {
    id: 'merce-labels',
    npc: 'merce',
    kind: 'collect',
    min: 2,
    max: 4,
    ask: t('Tengo puestos nuevos y me faltan etiquetas. ¿Me traes {n}?', 'Tinc parades noves i em falten etiquetes. Me’n portes {n}?'),
    objective: t('Trae {n} etiquetas a Mercè', 'Porta {n} etiquetes a la Mercè'),
    thanks: t('¡Ya sé lo que pesa y cuesta cada cosa! Toma, por la ayuda.', "Ja sé què pesa i què costa cada cosa! Té, per l'ajuda."),
  },
  {
    id: 'teo-rescue',
    npc: 'teo',
    kind: 'rescue',
    min: 1,
    max: 3,
    ask: t('Las criaturas se enredan en mis cintas. ¿Rescatas a {n}?', 'Les criatures s’enreden amb les meves cintes. En rescates {n}?'),
    objective: t('Rescata {n} criaturas para Teo', 'Rescata {n} criatures per a en Teo'),
    thanks: t('¡Gracias! Ni un centímetro de cinta enredada.', 'Gràcies! Ni un centímetre de cinta embolicada.'),
  },
  {
    id: 'ona-jug',
    npc: 'ona',
    kind: 'deliver',
    min: 1,
    max: 1,
    to: 'merce',
    ask: t('He llenado un cántaro de un litro para Mercè. ¿Se lo llevas? Yo no puedo dejar la fuente.', 'He omplert un càntir d’un litre per a la Mercè. Li portes? Jo no puc deixar la font.'),
    objective: t('Lleva el cántaro a Mercè', 'Porta el càntir a la Mercè'),
    thanks: t('¡Mil mililitros justos! Dale las gracias a Ona. Toma, por traérmelo.', 'Mil mil·lilitres justos! Dona les gràcies a l’Ona. Té, per portar-me’l.'),
  },
  {
    id: 'merce-purse',
    npc: 'merce',
    kind: 'find',
    min: 1,
    max: 1,
    ask: t('¡Se me ha caído el monedero del cambio! Desde mi puesto: {pista}. ¿Me lo buscas?', "Se m'ha caigut el moneder del canvi! Des de la meva parada: {pista}. Me'l busques?"),
    objective: t('Busca el monedero: desde Mercè, {pista}', 'Busca el moneder: des de la Mercè, {pista}'),
    thanks: t('¡Mi monedero! Ya puedo dar el cambio. Toma, por buscarlo.', 'El meu moneder! Ja puc tornar el canvi. Té, per buscar-lo.'),
  },
  {
    id: 'teo-ribbon',
    npc: 'teo',
    kind: 'deliver',
    min: 1,
    max: 1,
    to: 'ona',
    ask: t('He tejido una cinta de un metro para el cántaro de Ona. ¿Se la llevas? Yo no puedo dejar el telar.', "He teixit una cinta d'un metre per al càntir de l'Ona. Li portes? Jo no puc deixar el teler."),
    objective: t('Lleva la cinta a Ona', "Porta la cinta a l'Ona"),
    thanks: t('¡Cien centímetros de cinta! Dale las gracias a Teo. Toma, por traérmela.', "Cent centímetres de cinta! Dona les gràcies a en Teo. Té, per portar-me-la."),
  },
  {
    id: 'ona-rescue',
    npc: 'ona',
    kind: 'rescue',
    min: 1,
    max: 3,
    ask: t('Unas criaturas se han caído en la fuente. ¿Rescatas a {n}?', "Unes criatures han caigut a la font. En rescates {n}?"),
    objective: t('Rescata {n} criaturas para Ona', "Rescata {n} criatures per a l'Ona"),
    thanks: t('¡Gracias! Ya están secas y contentas.', 'Gràcies! Ja són seques i contentes.'),
  },
  // Costa de los Espejos.
  {
    id: 'albert-maps',
    npc: 'albert',
    kind: 'collect',
    min: 2,
    max: 4,
    ask: t('Quiero dibujar el mapa de la costa de más allá. ¿Me traes {n} trozos de mapa?', 'Vull dibuixar el mapa de la costa de més enllà. Em portes {n} trossos de mapa?'),
    objective: t('Trae {n} trozos de mapa a Albert', 'Porta {n} trossos de mapa a l’Albert'),
    thanks: t('¡Cuadrícula completa! Ya sé dónde está cada roca. Toma, por la ayuda.', "Quadrícula completa! Ja sé on és cada roca. Té, per l'ajuda."),
  },
  {
    id: 'albert-lens',
    npc: 'albert',
    kind: 'find',
    min: 1,
    max: 1,
    ask: t('¡Se me ha caído una lente del faro! Desde aquí: {pista}. ¿Me la buscas?', "Se m'ha caigut una lent del far! Des d'aquí: {pista}. Me la busques?"),
    objective: t('Busca la lente: desde Albert, {pista}', 'Busca la lent: des de l’Albert, {pista}'),
    thanks: t('¡Mi lente! Esta noche el faro brillará. Toma, por buscarla.', 'La meva lent! Aquesta nit el far brillarà. Té, per buscar-la.'),
  },
  {
    id: 'nerea-rescue',
    npc: 'nerea',
    kind: 'rescue',
    min: 1,
    max: 3,
    ask: t('Unas criaturas se han enredado en mis redes. ¿Rescatas a {n}?', "Unes criatures s'han embolicat amb les meves xarxes. En rescates {n}?"),
    objective: t('Rescata {n} criaturas para Nerea', 'Rescata {n} criatures per a la Nerea'),
    thanks: t('¡Gracias! Ni un cuadrito de red roto.', 'Gràcies! Ni un quadret de xarxa trencat.'),
  },
  {
    id: 'nerea-net',
    npc: 'nerea',
    kind: 'deliver',
    min: 1,
    max: 1,
    to: 'lia',
    ask: t('He tejido una red pequeña para Lía. ¿Se la llevas? Yo no puedo dejar las barcas.', 'He teixit una xarxa petita per a la Lia. Li portes? Jo no puc deixar les barques.'),
    objective: t('Lleva la red a Lía', 'Porta la xarxa a la Lia'),
    thanks: t('¡Una red cuadrada, con su borde de doce palitos! Dale las gracias a Nerea. Toma, por traérmela.', 'Una xarxa quadrada, amb la vora de dotze bastonets! Dona les gràcies a la Nerea. Té, per portar-me-la.'),
  },
  {
    id: 'lia-shell',
    npc: 'lia',
    kind: 'deliver',
    min: 1,
    max: 1,
    to: 'albert',
    ask: t('He encontrado una caracola gemela de la que tiene Albert. ¿Se la llevas?', 'He trobat una cargola bessona de la que té l’Albert. Li portes?'),
    objective: t('Lleva la caracola a Albert', 'Porta la cargola a l’Albert'),
    thanks: t('¡Igual que la mía, pero al revés! Dale las gracias a Lía. Toma, por traérmela.', 'Igual que la meva, però al revés! Dona les gràcies a la Lia. Té, per portar-me-la.'),
  },
  {
    id: 'lia-rescue',
    npc: 'lia',
    kind: 'rescue',
    min: 1,
    max: 3,
    ask: t('Unas criaturas se han quedado en las charcas al bajar la marea. ¿Rescatas a {n}?', "Unes criatures s'han quedat a les basses en baixar la marea. En rescates {n}?"),
    objective: t('Rescata {n} criaturas para Lía', 'Rescata {n} criatures per a la Lia'),
    thanks: t('¡Gracias! Ya nadan otra vez en el mar.', 'Gràcies! Ja tornen a nedar al mar.'),
  },
  // Cumbres del Viento.
  {
    id: 'estela-rescue',
    npc: 'estela',
    kind: 'rescue',
    min: 1,
    max: 3,
    ask: t('Unas criaturas del cielo se han perdido en la niebla. ¿Rescatas a {n}?', 'Unes criatures del cel s’han perdut a la boira. En rescates {n}?'),
    objective: t('Rescata {n} criaturas para Estela', 'Rescata {n} criatures per a l’Estela'),
    thanks: t('¡Gracias! Ya están en mi tabla, cada una en su fila.', 'Gràcies! Ja són a la meva taula, cadascuna a la seva fila.'),
  },
  {
    id: 'estela-chart',
    npc: 'estela',
    kind: 'deliver',
    min: 1,
    max: 1,
    to: 'bernat',
    ask: t('He hecho un gráfico de las ovejas de Bernat. ¿Se lo llevas? Yo no puedo dejar el telescopio.', 'He fet un gràfic de les ovelles d’en Bernat. Li portes? Jo no puc deixar el telescopi.'),
    objective: t('Lleva el gráfico a Bernat', 'Porta el gràfic a en Bernat'),
    thanks: t('¡Una barra por cada prado! Dale las gracias a Estela. Toma, por traérmelo.', 'Una barra per cada prat! Dona les gràcies a l’Estela. Té, per portar-me’l.'),
  },
  {
    id: 'bernat-rescue',
    npc: 'bernat',
    kind: 'rescue',
    min: 1,
    max: 3,
    ask: t('Unas criaturas se han metido en mi rebaño. ¿Rescatas a {n}?', 'Unes criatures s’han ficat al meu ramat. En rescates {n}?'),
    objective: t('Rescata {n} criaturas para Bernat', 'Rescata {n} criatures per a en Bernat'),
    thanks: t('¡Gracias! Un palito más en mi cuenta.', 'Gràcies! Un pal més al meu compte.'),
  },
  {
    id: 'bernat-wool',
    npc: 'bernat',
    kind: 'deliver',
    min: 1,
    max: 1,
    to: 'estela',
    ask: t('He esquilado mis ovejas: esta bufanda es para Estela, que pasa frío mirando el cielo. ¿Se la llevas?', 'He esquilat les ovelles: aquesta bufanda és per a l’Estela, que passa fred mirant el cel. La hi portes?'),
    objective: t('Lleva la bufanda a Estela', 'Porta la bufanda a l’Estela'),
    thanks: t('¡Qué calentita! Dale las gracias a Bernat. Toma, por traérmela.', 'Que calentona! Dona les gràcies a en Bernat. Té, per portar-me-la.'),
  },
  {
    id: 'bolita-kites',
    npc: 'bolita',
    kind: 'collect',
    min: 2,
    max: 4,
    ask: t('Quiero llenar el cielo de cometas. ¿Me traes {n} más?', 'Vull omplir el cel d’estels. Me’n portes {n} més?'),
    objective: t('Trae {n} cometas a Bolita', 'Porta {n} estels a la Boleta'),
    thanks: t('¡Cuántas cometas! Las cuento de cinco en cinco. Toma, por la ayuda.', 'Quants estels! Els compto de cinc en cinc. Té, per l’ajuda.'),
  },
  {
    id: 'nubecilla-shade',
    npc: 'nubecilla',
    kind: 'deliver',
    min: 1,
    max: 1,
    to: 'estela',
    ask: t('He contado las estrellas de esta noche. ¿Le llevas la cuenta a Estela?', 'He comptat les estrelles d’aquesta nit. Li portes el compte a l’Estela?'),
    objective: t('Lleva la cuenta a Estela', 'Porta el compte a l’Estela'),
    thanks: t('¡Doce estrellas! Ya no falta ningún dato. Toma, por traérmelo.', 'Dotze estrelles! Ja no hi falta cap dada. Té, per portar-me’l.'),
  },
  {
    id: 'nubecilla-rescue',
    npc: 'nubecilla',
    kind: 'rescue',
    min: 1,
    max: 3,
    ask: t('Unas criaturas se han quedado dentro de mi niebla vieja. ¿Rescatas a {n}?', 'Unes criatures s’han quedat dins la meva boira vella. En rescates {n}?'),
    objective: t('Rescata {n} criaturas para Nubecilla', 'Rescata {n} criatures per a en Nuvolet'),
    thanks: t('¡Gracias! Ya ven las estrellas.', 'Gràcies! Ja veuen les estrelles.'),
  },
  // Lago del Reparto.
  {
    id: 'remo-reeds',
    npc: 'remo',
    kind: 'collect',
    min: 2,
    max: 4,
    ask: t('Quiero hacer más cestas para repartir peces. ¿Me traes {n} mimbres?', 'Vull fer més cistelles per repartir peixos. Em portes {n} vims?'),
    objective: t('Trae {n} mimbres a Remo', 'Porta {n} vims a en Remo'),
    thanks: t('¡Justo los que hacían falta! Una cesta para cada orilla. Toma, por la ayuda.', "Just els que calien! Una cistella per a cada vora. Té, per l'ajuda."),
  },
  {
    id: 'nacar-riddles',
    npc: 'nacar',
    kind: 'riddles',
    min: 2,
    max: 3,
    ask: t('He encontrado {n} acertijos nuevos en el fondo del lago. ¿Los resuelves?', "He trobat {n} endevinalles noves al fons de l'estany. Les resols?"),
    objective: t('Resuelve {n} acertijos de Nácar', 'Resol {n} endevinalles de la Nàcar'),
    thanks: t('¡Muy bien pensado! Te guardo una concha brillante.', 'Molt ben pensat! Et guardo una petxina brillant.'),
  },
  {
    id: 'rizo-rescue',
    npc: 'rizo',
    kind: 'rescue',
    min: 1,
    max: 3,
    ask: t('Cuando giraba, mareé a muchas criaturas. ¿Rescatas a {n}?', 'Quan girava, vaig marejar moltes criatures. En rescates {n}?'),
    objective: t('Rescata {n} criaturas para Rizo', 'Rescata {n} criatures per a en Ris'),
    thanks: t('¡Gracias! Ya no les da vueltas la cabeza.', 'Gràcies! Ja no els dona voltes el cap.'),
  },
  // Llevar, contar y buscar (#147): un segundo tipo para cada personaje.
  {
    id: 'bruno-hammer',
    npc: 'bruno',
    kind: 'find',
    min: 1,
    max: 1,
    ask: t('¡He perdido mi martillo nuevo! Lo dejé por aquí: desde donde estoy, {pista}. ¿Me lo buscas?', "He perdut el meu martell nou! El vaig deixar per aquí: des d'on soc, {pista}. Me'l busques?"),
    objective: t('Busca el martillo: desde Bruno, {pista}', "Busca el martell: des d'en Bruno, {pista}"),
    thanks: t('¡Mi martillo! Ya puedo seguir con la caseta. Toma, por la ayuda.', "El meu martell! Ja puc seguir amb la caseta. Té, per l'ajuda."),
  },
  {
    id: 'lina-ladybugs',
    npc: 'lina',
    kind: 'count',
    min: 1,
    max: 1,
    count: {
      sprite: 'ladybug',
      young: [4, 9],
      older: [12, 24],
      question: t('¿Cuántas mariquitas hay alrededor de Lina?', 'Quantes marietes hi ha al voltant de la Lina?'),
    },
    ask: t('¡Mira cuántas mariquitas hay a mi alrededor! Quiero apuntarlas en mi diario. ¿Las cuentas y me dices cuántas son?', 'Mira quantes marietes hi ha al meu voltant! Les vull apuntar al meu diari. Les comptes i em dius quantes són?'),
    objective: t('Cuenta las mariquitas y díselo a Lina', 'Compta les marietes i digues-ho a la Lina'),
    thanks: t('¡{n} mariquitas! Ya están en mi diario. Gracias.', '{n} marietes! Ja són al meu diari. Gràcies.'),
  },
  {
    id: 'pedrolo-stone',
    npc: 'pedrolo',
    kind: 'deliver',
    min: 1,
    max: 1,
    to: 'tecla',
    ask: t('Grrr… He encontrado una piedra brillante. ¿Se la llevas a la abuela Tecla? A mí me da vergüenza.', "Grrr… He trobat una pedra brillant. La portes a l'àvia Tecla? A mi em fa vergonya."),
    objective: t('Lleva la piedra brillante a la abuela Tecla', "Porta la pedra brillant a l'àvia Tecla"),
    thanks: t('¡Qué piedra tan bonita! Dile a Pedrolo que gracias. Toma, por traérmela.', 'Quina pedra tan bonica! Digues a en Pedrolo que gràcies. Té, per portar-me-la.'),
  },
  {
    id: 'tecla-scarf',
    npc: 'tecla',
    kind: 'deliver',
    min: 1,
    max: 1,
    to: 'lina',
    ask: t('He tejido una bufanda para Lina, que explora con mucho viento. ¿Se la llevas?', 'He teixit una bufanda per a la Lina, que explora amb molt de vent. Li portes?'),
    objective: t('Lleva la bufanda a Lina', 'Porta la bufanda a la Lina'),
    thanks: t('¡Una bufanda de la abuela Tecla! Ya no tendré frío. ¡Gracias!', "Una bufanda de l'àvia Tecla! Ja no tindré fred. Gràcies!"),
  },
  {
    id: 'olma-mushrooms',
    npc: 'olma',
    kind: 'count',
    min: 1,
    max: 1,
    count: {
      sprite: 'mushroom',
      young: [4, 9],
      older: [12, 24],
      question: t('¿Cuántas setas rojas hay alrededor de Olma?', "Quants bolets vermells hi ha al voltant de l'Olma?"),
    },
    ask: t('Han salido setas rojas por todo el bosque. ¿Cuántas hay a mi alrededor? No se comen, ¡solo se cuentan!', "Han sortit bolets vermells per tot el bosc. Quants n'hi ha al meu voltant? No es mengen, només es compten!"),
    objective: t('Cuenta las setas rojas y díselo a Olma', "Compta els bolets vermells i digues-ho a l'Olma"),
    thanks: t('¡{n}! Justo las que yo había contado. Gracias.', '{n}! Just els que jo havia comptat. Gràcies.'),
  },
  {
    id: 'cuco-feather',
    npc: 'cuco',
    kind: 'find',
    min: 1,
    max: 1,
    ask: t('Uh-uh… Se me ha caído una pluma. Desde mi rama: {pista}. ¿Me la buscas?', "Uh-uh… Se m'ha caigut una ploma. Des de la meva branca: {pista}. Me la busques?"),
    objective: t('Busca la pluma: desde Cuco, {pista}', "Busca la ploma: des d'en Cuco, {pista}"),
    thanks: t('Uh-uh. Mi pluma favorita. Gracias por buscarla con calma.', 'Uh-uh. La meva ploma preferida. Gràcies per buscar-la amb calma.'),
  },
  {
    id: 'ovillo-blanket',
    npc: 'ovillo',
    kind: 'deliver',
    min: 1,
    max: 1,
    to: 'olma',
    ask: t('He hecho una manta de lana para Olma. ¿Se la llevas? Si la llevo yo, se me enreda.', "He fet una manta de llana per a l'Olma. Li portes? Si la porto jo, se m'embolica."),
    objective: t('Lleva la manta de lana a Olma', "Porta la manta de llana a l'Olma"),
    thanks: t('¡Qué manta tan suave! Dale las gracias a Ovillo. Toma, por traérmela.', 'Quina manta tan suau! Dona les gràcies al Cabdell. Té, per portar-me-la.'),
  },
  {
    id: 'cima-rope',
    npc: 'cima',
    kind: 'deliver',
    min: 1,
    max: 1,
    to: 'eco',
    ask: t('Eco quiere subir a la cima más alta. ¿Le llevas esta cuerda?', "L'Eco vol pujar al cim més alt. Li portes aquesta corda?"),
    objective: t('Lleva la cuerda a Eco', "Porta la corda a l'Eco"),
    thanks: t('¡Una cuerda! ¡Cuerda! ¡Cuerda! Dale las gracias a Cima.', 'Una corda! Corda! Corda! Dona les gràcies a la Cima.'),
  },
  {
    id: 'eco-stone',
    npc: 'eco',
    kind: 'find',
    min: 1,
    max: 1,
    ask: t('He perdido mi piedra que canta… canta… canta. Desde aquí: {pista}.', "He perdut la meva pedra que canta… canta… canta. Des d'aquí: {pista}."),
    objective: t('Busca la piedra que canta: desde Eco, {pista}', "Busca la pedra que canta: des de l'Eco, {pista}"),
    thanks: t('¡Mi piedra! ¡Piedra! ¡Piedra! Gracias.', 'La meva pedra! Pedra! Pedra! Gràcies.'),
  },
  {
    id: 'bolita-snowballs',
    npc: 'bolita',
    kind: 'count',
    min: 1,
    max: 1,
    count: {
      sprite: 'snowball',
      young: [4, 9],
      older: [12, 24],
      question: t('¿Cuántas bolas de nieve hay alrededor de Bolita?', 'Quantes boles de neu hi ha al voltant de la Boleta?'),
    },
    ask: t('He hecho bolas de nieve como yo, pero más pequeñas. ¿Cuántas hay a mi alrededor?', "He fet boles de neu com jo, però més petites. Quantes n'hi ha al meu voltant?"),
    objective: t('Cuenta las bolas de nieve y díselo a Bolita', 'Compta les boles de neu i digues-ho a la Boleta'),
    thanks: t('¡{n}! ¡Toda mi familia de nieve! Gracias.', '{n}! Tota la meva família de neu! Gràcies.'),
  },
  {
    id: 'remo-net',
    npc: 'remo',
    kind: 'deliver',
    min: 1,
    max: 1,
    to: 'nacar',
    ask: t('He arreglado una red para Nácar, que pesca acertijos. ¿Se la llevas? Yo no puedo dejar la barca.', 'He arreglat una xarxa per a la Nàcar, que pesca endevinalles. Li portes? Jo no puc deixar la barca.'),
    objective: t('Lleva la red a Nácar', 'Porta la xarxa a la Nàcar'),
    thanks: t('¡Una red nueva! Dale las gracias a Remo. Toma, por traérmela.', "Una xarxa nova! Dona les gràcies a en Remo. Té, per portar-me-la."),
  },
  {
    id: 'nacar-pearl',
    npc: 'nacar',
    kind: 'find',
    min: 1,
    max: 1,
    ask: t('¡Se me ha caído mi perla favorita! Desde aquí: {pista}. ¿Me la buscas?', "Se m'ha caigut la meva perla preferida! Des d'aquí: {pista}. Me la busques?"),
    objective: t('Busca la perla: desde Nácar, {pista}', 'Busca la perla: des de la Nàcar, {pista}'),
    thanks: t('¡Mi perla! Brilla más que nunca. Gracias por buscarla.', 'La meva perla! Brilla més que mai. Gràcies per buscar-la.'),
  },
  {
    id: 'rizo-shells',
    npc: 'rizo',
    kind: 'count',
    min: 1,
    max: 1,
    count: {
      sprite: 'shell',
      young: [4, 9],
      older: [12, 24],
      question: t('¿Cuántas conchas hay alrededor de Rizo?', "Quantes petxines hi ha al voltant d'en Ris?"),
    },
    ask: t('Las olas han traído conchas a la orilla. ¿Cuántas hay a mi alrededor? ¡Quiero repartirlas!', "Les onades han portat petxines a la vora. Quantes n'hi ha al meu voltant? Les vull repartir!"),
    objective: t('Cuenta las conchas y díselo a Rizo', 'Compta les petxines i digues-ho a en Ris'),
    thanks: t('¡{n} conchas! Ya sé cómo repartirlas. Gracias.', '{n} petxines! Ja sé com repartir-les. Gràcies.'),
  },
];

/** Tipos de encargo que van con semilla (dónde están las cosas). */
const SEEDED: ReadonlySet<QuestKind> = new Set(['count', 'find']);

/** Cifras de un encargo: más cuanto más largo; llevar, contar y buscar, fijas. */
export function questReward(kind: QuestKind, need: number): number {
  if (kind === 'deliver') return 20;
  if (kind === 'count' || kind === 'find') return 30;
  return 10 * need + 10;
}

/** Cuántas cosas puede haber que contar (de las dos edades): para leer el guardado. */
function countRange(spec: CountSpec): [number, number] {
  return [Math.min(spec.young[0], spec.older[0]), Math.max(spec.young[1], spec.older[1])];
}

/**
 * Encargo siguiente, con semilla: de otro personaje que el anterior y, si
 * puede, de otro tipo. En los de contar, cuántas cosas depende de la edad.
 */
export function nextQuest(rng: Rng, previous?: Quest, templates: readonly QuestTemplate[] = QUEST_TEMPLATES, band: Band = 'young'): Quest {
  const otherNpc = templates.filter((q) => q.npc !== previous?.npc);
  const otherKind = otherNpc.filter((q) => q.kind !== previous?.kind);
  const pool = otherKind.length > 0 ? otherKind : otherNpc.length > 0 ? otherNpc : templates;
  const template = rng.pick(pool);
  const range = template.count?.[band] ?? [template.min, template.max];
  const need = rng.int(range[0], range[1]);
  const quest: Quest = { template: template.id, npc: template.npc, kind: template.kind, need, have: 0, accepted: false, reward: questReward(template.kind, need) };
  return SEEDED.has(template.kind) ? { ...quest, seed: rng.int(0, 2 ** 31 - 1) } : quest;
}

/** Aplica un evento al encargo. No muta. `done` = terminado ahora. */
export function advanceQuest(quest: Quest, event: QuestEvent): { quest: Quest; changed: boolean; done: boolean } {
  if (!quest.accepted) {
    if (event.type === 'talked' && event.npc === quest.npc) return { quest: { ...quest, accepted: true }, changed: true, done: false };
    return { quest, changed: false, done: false };
  }
  // Llevar, contar y buscar se cumplen de una vez.
  const whole =
    (event.type === 'talked' && quest.kind === 'deliver' && event.npc === questTemplate(quest.template)?.to) ||
    (event.type === 'counted' && quest.kind === 'count' && event.answer === quest.need) ||
    (event.type === 'found' && quest.kind === 'find');
  if (whole) return { quest: { ...quest, have: quest.need }, changed: true, done: true };
  const counts =
    (event.type === 'battleWon' && (quest.kind === 'collect' || quest.kind === 'battles')) ||
    (event.type === 'battleWon' && event.rescued && quest.kind === 'rescue') ||
    (event.type === 'riddleSolved' && quest.kind === 'riddles');
  if (!counts) return { quest, changed: false, done: false };
  const have = Math.min(quest.need, quest.have + 1);
  return { quest: { ...quest, have }, changed: true, done: have >= quest.need };
}

export function questTemplate(id: string): QuestTemplate | undefined {
  return QUEST_TEMPLATES.find((q) => q.id === id);
}

/** Texto con `{n}` cambiado (y `{pista}`, en los de buscar). */
export function questText(text: Localized, need: number, locale: 'es' | 'ca', clue = ''): string {
  return text[locale].split('{n}').join(String(need)).split('{pista}').join(clue);
}

/** Si la tarjeta enseña «2/3»: en los de contar sería decir la respuesta, y llevar o buscar es de una vez. */
export function questShowsCounter(kind: QuestKind): boolean {
  return kind === 'collect' || kind === 'rescue' || kind === 'riddles' || kind === 'battles';
}

/** Lee el encargo guardado; lo que no sea válido se descarta (se genera otro). */
export function parseQuest(raw: unknown): Quest | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const template = typeof r.template === 'string' ? questTemplate(r.template) : undefined;
  if (!template) return null;
  const [min, max] = template.count ? countRange(template.count) : [template.min, template.max];
  const need = typeof r.need === 'number' && Number.isInteger(r.need) ? Math.min(Math.max(r.need, min), max) : min;
  const have = typeof r.have === 'number' && Number.isInteger(r.have) ? Math.min(Math.max(0, r.have), need - 1) : 0;
  const quest: Quest = { template: template.id, npc: template.npc, kind: template.kind, need, have, accepted: r.accepted === true, reward: questReward(template.kind, need) };
  if (!SEEDED.has(template.kind)) return quest;
  // Sin su semilla no se sabe dónde están las cosas: se descarta y sale otro.
  const seed = r.seed;
  if (typeof seed !== 'number' || !Number.isInteger(seed) || seed < 0 || seed > 2 ** 31 - 1) return null;
  return { ...quest, seed };
}

export function validateQuests(templates: readonly QuestTemplate[] = QUEST_TEMPLATES): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const q of templates) {
    if (ids.has(q.id)) errors.push(`${q.id}: repetido`);
    ids.add(q.id);
    if (!(q.min >= 1 && q.max >= q.min)) errors.push(`${q.id}: cantidades`);
    for (const text of [q.ask, q.objective, q.thanks, ...(q.count ? [q.count.question] : [])]) if (!text.es.trim() || !text.ca.trim()) errors.push(`${q.id}: falta texto es o ca`);
    if (q.kind === 'deliver' && (!q.to || q.to === q.npc)) errors.push(`${q.id}: llevar necesita a quién (otro personaje)`);
    if (q.kind === 'count' && !q.count) errors.push(`${q.id}: contar necesita qué`);
    if (q.count && !(q.count.young[0] >= 1 && q.count.young[1] >= q.count.young[0] && q.count.older[1] >= q.count.older[0] && q.count.older[0] >= 1)) errors.push(`${q.id}: cantidades de contar`);
    if (q.kind === 'find') for (const text of [q.ask, q.objective]) if (!text.es.includes('{pista}') || !text.ca.includes('{pista}')) errors.push(`${q.id}: falta {pista}`);
    if (q.kind === 'count' && (q.ask.es.includes('{n}') || q.objective.es.includes('{n}') || q.ask.ca.includes('{n}') || q.objective.ca.includes('{n}'))) errors.push(`${q.id}: contar no puede decir cuántas antes`);
    if ((q.kind === 'deliver' || q.kind === 'find' || q.kind === 'count') && !(q.min === 1 && q.max === 1)) errors.push(`${q.id}: es de una vez`);
  }
  // Cada personaje, al menos dos tipos de encargo.
  for (const npc of new Set(templates.map((q) => q.npc))) {
    if (new Set(templates.filter((q) => q.npc === npc).map((q) => q.kind)).size < 2) errors.push(`${npc}: necesita al menos dos tipos de encargo`);
  }
  if (new Set(templates.map((q) => q.npc)).size < 2) errors.push('hacen falta encargos de al menos dos personajes');
  return errors;
}
