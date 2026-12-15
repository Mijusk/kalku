import { isMastered, type Localized, type MasteryProfile } from '@kalku/exercises';
import { castleProgress, getCastle, type CastlesState } from './castles.js';
import { albumPages, type Collection } from './collection.js';
import { medalsIn, type MedalsState } from './medals.js';
import { SECRETS } from './secrets.js';
import type { Band, CharacterId } from './story/scenes.js';
import { studyCard, STUDY, type StudyState } from './study.js';

/**
 * Artilugios del guion de 3.º (docs/GUION-3.md, «El combate y los
 * artilugios»; acta de la reunión de artilugios del 9 dic y debate de la
 * mochila del 10 dic, en /mnt/project-files/debate-mochila/debate.md).
 *
 * - **Grandes** (uno por castillo): se engarzan en uno de los tres botones
 *   del duelo (Mano, que son las cartas; Escudo; o Cadena) y le cambian la
 *   cara. **Nunca añaden botones.** Suben a «reluciente» al dominar las
 *   habilidades de su castillo; el dorado llega después del final.
 * - **Pequeños:** uno de cada color en los bolsillos. No suben de nivel.
 * - **Combos:** dos piezas que juntas hacen algo nuevo, con nombre. Se
 *   descubren con una pista de una línea en el cuaderno de trucos.
 *
 * Reglas que no se rompen (regla 1 de CLAUDE.md): ninguno se compra, ni con
 * dinero ni con Cifras; nada sale al azar (cada uno sale siempre del mismo
 * sitio, y como sale de lo que el niño ya ha hecho, un guardado viejo los
 * recibe solos); ninguno premia ir rápido; fallar no quita ninguno.
 *
 * Todo va en datos: los 10 grandes, los 34 pequeños y los 9 combos. Cada
 * pieza dice de dónde sale; si ese sitio o su efecto aún no existen
 * (`later`), no se ve en el juego hasta que se construya (debate, tema 1).
 * Los efectos en el duelo están en `duelGear.ts`.
 */

export type BigGadgetId = 'varita' | 'goma' | 'lupa' | 'tambor' | 'paraguas' | 'anillo' | 'brazaletes' | 'capa' | 'catalejo' | 'reloj';

export type SmallGadgetId =
  | 'remache'
  | 'hebilla'
  | 'concha'
  | 'cristal-farero'
  | 'sacapuntas'
  | 'boton-tecla'
  | 'tiza-colores'
  | 'pluma-aina'
  | 'dedal'
  | 'peonza'
  | 'lapiz-automatas'
  | 'estrella-papel'
  | 'cuenta-cristal'
  | 'cubo-remo'
  | 'esponja-aina'
  | 'bola-abaco'
  | 'eslabon-hierro'
  | 'nudo-marinero'
  | 'piedra-rio'
  | 'lazo-olivia'
  | 'red-mimbre'
  | 'piedra-signo'
  | 'monoculo-olma'
  | 'medalla-entera'
  | 'regla-saltarina'
  | 'farolillo'
  | 'semilla-calabaza'
  | 'hilo-cometa'
  | 'brujula-nora'
  | 'libreta-astronoma'
  | 'cascabel-borron'
  | 'timbre-bruno'
  | 'mapa-trotamundos'
  | 'llave-cuerda';

export type GadgetId = BigGadgetId | SmallGadgetId;

export type ComboId =
  | 'tiza-espejo'
  | 'ida-vuelta'
  | 'aguacero'
  | 'borron-cuenta-nueva'
  | 'cifra-a-cifra'
  | 'otra-mitad'
  | 'balanza-tiza'
  | 'doce-en-punto'
  | 'pizarra-llena';

/** El engarce de un grande: uno de los tres botones del duelo. */
export type GadgetSlot = 'hand' | 'shield' | 'chain';
/** El color de un pequeño: escudo, cartas, Cadena, rescate, manías; los de viaje no ocupan bolsillo. */
export type PocketColor = 'blue' | 'orange' | 'purple' | 'green' | 'brown' | 'travel';
/** Nivel de un grande. El dorado llega con la revancha dorada, después del final. */
export type GadgetLevel = 'normal' | 'shiny' | 'gold';

/** De dónde sale una pieza: siempre del mismo sitio, para todos. */
export type GadgetSource =
  /** Ganar al Guardián de un castillo. */
  | { kind: 'castle'; castle: string }
  /** Ganar la revancha de un Guardián (sin nota). */
  | { kind: 'rematch'; castle: string }
  /** Abrir un secreto de una región (el que da su tesoro). */
  | { kind: 'secret'; secret: string }
  /** Completar una página de criaturas del álbum (id de la región). */
  | { kind: 'album'; page: string }
  /** Completar `complete` fichas de estudio. */
  | { kind: 'study'; complete: number }
  /** Encajar una medalla partida. */
  | { kind: 'medal'; medal: string }
  /** Encajar las tres medallas partidas de una región. */
  | { kind: 'medals'; region: string }
  /** Un sitio que aún no existe (castillo nuevo, Sala de la Balanza…): no se ve en el juego. */
  | { kind: 'later'; where: Localized };

interface GadgetBase {
  name: Localized;
  source: GadgetSource;
  /** Qué hace, en una frase corta (lo que se lee en la mochila). */
  line: Localized;
  /**
   * El efecto ya funciona en el duelo. Con `false` la pieza solo es dato:
   * no se puede conseguir hasta que exista su mecánica (rescate exacto,
   * manías, las dos cartas a la vez…).
   */
  ready: boolean;
}

export interface BigGadget extends GadgetBase {
  id: BigGadgetId;
  slot: GadgetSlot;
  /** Lo que añade al ser reluciente (como mucho un 25 % o una cosa). */
  shiny: Localized;
  /** La palabra que dice el compañero cuando actúa («¡La tiza!»). */
  say: Localized;
}

export interface SmallGadget extends GadgetBase {
  id: SmallGadgetId;
  color: PocketColor;
}

export type Gadget = BigGadget | SmallGadget;

export interface ComboDefinition {
  id: ComboId;
  name: Localized;
  pieces: readonly [GadgetId, GadgetId];
  /** Qué hace, en una frase. */
  line: Localized;
  /** La pista de una línea del cuaderno y quién la da (un personaje; los matemáticos, en sus castillos). */
  hint: { by: CharacterId | 'scholar'; text: Localized; from: GadgetSource };
  /** La pista más clara de Uni si lleva las dos piezas y en tres combates no ha salido. Nunca dice el nombre. */
  uniHint: Localized;
  /** De 8 a 12 solo, o para todos. */
  band: 'all' | 'older';
  /** Solo después del final. */
  afterEnd?: boolean;
}

const t = (es: string, ca: string): Localized => ({ es, ca });
const later = (es: string, ca: string): GadgetSource => ({ kind: 'later', where: t(es, ca) });

// ---------------------------------------------------------------- grandes

export const BIG_GADGETS: readonly BigGadget[] = [
  {
    id: 'varita',
    name: t('Varita de Tiza', 'Vareta de Guix'),
    source: { kind: 'castle', castle: 'castillo-sumas' },
    slot: 'hand',
    line: t('Carta de tiza: si la aciertas, cada golpe pega 2 más que el anterior (hasta +10).', 'Carta de guix: si l’encertes, cada cop pica 2 més que l’anterior (fins a +10).'),
    shiny: t('Reluciente: la tiza también sube lo que devuelve el escudo.', 'Lluent: el guix també puja el que torna l’escut.'),
    say: t('¡La tiza!', 'El guix!'),
    ready: true,
  },
  {
    id: 'goma',
    name: t('Goma de Quito', 'Goma d’en Quito'),
    source: { kind: 'castle', castle: 'torre-restas' },
    slot: 'shield',
    line: t('Si te quitan un corazón, para con la goma en el turno siguiente y lo recuperas.', 'Si et treuen un cor, atura amb la goma al torn següent i el recuperes.'),
    shiny: t('Reluciente: también tras un golpe fuerte (recuperas uno).', 'Lluent: també després d’un cop fort (en recuperes un).'),
    say: t('¡Goma!', 'Goma!'),
    ready: true,
  },
  {
    id: 'lupa',
    name: t('Lupa de las Cifras', 'Lupa de les Xifres'),
    source: { kind: 'castle', castle: 'castillo-decenas' },
    slot: 'hand',
    line: t('Carta de lupa: leer y comparar números. Pega aunque la criatura se proteja.', 'Carta de lupa: llegir i comparar nombres. Pica encara que la criatura es protegeixi.'),
    shiny: t('Reluciente: la carta de lupa pega 10.', 'Lluent: la carta de lupa pica 10.'),
    say: t('¡La lupa!', 'La lupa!'),
    ready: true,
  },
  {
    id: 'tambor',
    name: t('Tambor de las Tablas', 'Tambor de les Taules'),
    source: { kind: 'castle', castle: 'fortaleza-tablas' },
    slot: 'hand',
    line: t('Carta de tambor: tres cuentas seguidas de una tabla, tres golpes de 5.', 'Carta de tambor: tres comptes seguits d’una taula, tres cops de 5.'),
    shiny: t('Reluciente: golpes de 6.', 'Lluent: cops de 6.'),
    say: t('¡Redoble!', 'Redoble!'),
    ready: true,
  },
  {
    id: 'paraguas',
    name: t('Paraguas de Gotas', 'Paraigua de Gotes'),
    source: { kind: 'castle', castle: 'palacio-reparto' },
    slot: 'chain',
    line: t('Parar a la primera llena 2 casillas. Una vez por combate, el escudo pide un reparto.', 'Aturar a la primera omple 2 caselles. Un cop per combat, l’escut demana un repartiment.'),
    shiny: t('Reluciente: parar con ayuda también llena 1 casilla.', 'Lluent: aturar amb ajuda també omple 1 casella.'),
    say: t('¡Gotas!', 'Gotes!'),
    ready: true,
  },
  {
    id: 'anillo',
    name: t('Anillo de la Mitad', 'Anell de la Meitat'),
    source: later('Molino de los Trozos', 'Molí dels Trossos'),
    slot: 'chain',
    line: t('Con medio Chispómetro sueltas una Media Cadena.', 'Amb mig Espurnòmetre deixes anar una Mitja Cadena.'),
    shiny: t('Reluciente: la Media Cadena pega 8 y 12.', 'Lluent: la Mitja Cadena pica 8 i 12.'),
    say: t('¡Media Cadena!', 'Mitja Cadena!'),
    ready: false,
  },
  {
    id: 'brazaletes',
    name: t('Brazaletes del Equilibrio', 'Braçalets de l’Equilibri'),
    source: later('Castillo del Mercado', 'Castell del Mercat'),
    slot: 'shield',
    line: t('Al parar, devuelves lo mismo que pegó tu último golpe.', 'En aturar, tornes el mateix que va picar el teu últim cop.'),
    shiny: t('Reluciente: devuelves tu mejor golpe del combate.', 'Lluent: tornes el teu millor cop del combat.'),
    say: t('¡Lo mismo!', 'El mateix!'),
    ready: false,
  },
  {
    id: 'capa',
    name: t('Capa de los Espejos', 'Capa dels Miralls'),
    source: later('Castillo de los Espejos', 'Castell dels Miralls'),
    slot: 'shield',
    line: t('Si te pegan, en tu turno completas una figura y la capa devuelve el golpe.', 'Si et piquen, al teu torn completes una figura i la capa torna el cop.'),
    shiny: t('Reluciente: también vale con ayuda.', 'Lluent: també val amb ajuda.'),
    say: t('¡Reflejo!', 'Reflex!'),
    ready: false,
  },
  {
    id: 'catalejo',
    name: t('Catalejo de las Nubes', 'Ullera dels Núvols'),
    source: later('Observatorio de las Nubes', 'Observatori dels Núvols'),
    slot: 'hand',
    line: t('Lees un pictograma y ves los tres próximos anuncios de la criatura.', 'Llegeixes un pictograma i veus els tres propers anuncis de la criatura.'),
    shiny: t('Reluciente: la carta sale ya en el primer turno.', 'Lluent: la carta surt ja al primer torn.'),
    say: t('¡A lo lejos!', 'Ben lluny!'),
    ready: false,
  },
  {
    id: 'reloj',
    name: t('Reloj de Bolsillo', 'Rellotge de Butxaca'),
    source: later('Torre del Reloj', 'Torre del Rellotge'),
    slot: 'chain',
    line: t('Con 2 casillas lees la hora y la criatura se salta su turno.', 'Amb 2 caselles llegeixes l’hora i la criatura se salta el torn.'),
    shiny: t('Reluciente: cuesta 1 casilla.', 'Lluent: costa 1 casella.'),
    say: t('¡Agujas quietas!', 'Agulles quietes!'),
    ready: false,
  },
];

// ---------------------------------------------------------------- pequeños

const small = (id: SmallGadgetId, color: PocketColor, name: Localized, source: GadgetSource, line: Localized, ready: boolean): SmallGadget => ({ id, color, name, source, line, ready });

export const SMALL_GADGETS: readonly SmallGadget[] = [
  // Azules (escudo).
  small('remache', 'blue', t('Remache de Quito', 'Rebló d’en Quito'), { kind: 'rematch', castle: 'torre-restas' }, t('El escudo devuelve 1 más.', 'L’escut torna 1 més.'), true),
  small('hebilla', 'blue', t('Hebilla de Cima', 'Sivella de la Cima'), { kind: 'secret', secret: 'secreto-derrumbe' }, t('Parar escribiendo tras fallar al elegir devuelve lo mismo que a la primera.', 'Aturar escrivint després de fallar en triar torna el mateix que a la primera.'), true),
  small('concha', 'blue', t('Concha de Nácar', 'Petxina de la Nàcar'), later('Molino de los Trozos', 'Molí dels Trossos'), t('Parar a la primera un golpe fuerte marea a la criatura.', 'Aturar a la primera un cop fort mareja la criatura.'), false),
  small('cristal-farero', 'blue', t('Cristal del farero', 'Vidre del farer'), later('Costa de los Espejos', 'Costa dels Miralls'), t('Deslumbrar con la luz de faro también aturde.', 'Enlluernar amb la llum de far també atordeix.'), false),
  small('sacapuntas', 'blue', t('Sacapuntas de Bruno', 'Maquineta d’en Bruno'), { kind: 'secret', secret: 'secreto-embarcadero' }, t('La primera parada de cada combate llena 1 casilla, aunque sea con ayuda.', 'La primera aturada de cada combat omple 1 casella, encara que sigui amb ajuda.'), true),
  small('boton-tecla', 'blue', t('Botón de la abuela Tecla', 'Botó de l’àvia Tecla'), { kind: 'album', page: 'pradera-uno' }, t('Si te queda 1 corazón, parar a la primera te cura 1.', 'Si et queda 1 cor, aturar a la primera et cura 1.'), true),
  // Naranjas (cartas).
  small('tiza-colores', 'orange', t('Tiza de colores', 'Guix de colors'), { kind: 'album', page: 'bosque-decenas' }, t('La carta estrella pega 2 más.', 'La carta estrella pica 2 més.'), true),
  small('pluma-aina', 'orange', t('Pluma de Aina', 'Ploma de l’Aina'), { kind: 'rematch', castle: 'castillo-sumas' }, t('Tu primera carta de cada combate, a la primera, pega 4 más.', 'La teva primera carta de cada combat, a la primera, pica 4 més.'), true),
  small('dedal', 'orange', t('Dedal de la tendera', 'Didal de la botiguera'), later('Valle del Mercado', 'Vall del Mercat'), t('Si la criatura se protege, tu carta le hace la mitad.', 'Si la criatura es protegeix, la teva carta li fa la meitat.'), false),
  small('peonza', 'orange', t('Peonza de Multina', 'Baldufa de la Multina'), later('Valle del Mercado', 'Vall del Mercat'), t('Con las dos cartas a la vez, la segunda pega 4 más.', 'Amb les dues cartes alhora, la segona pica 4 més.'), false),
  small('lapiz-automatas', 'orange', t('Lápiz de los autómatas', 'Llapis dels autòmats'), later('Sala de los Autómatas', 'Sala dels Autòmats'), t('En el eco del Guardián puedes repetir operación una vez.', 'A l’eco del Guardià pots repetir operació un cop.'), false),
  small('estrella-papel', 'orange', t('Estrella de papel', 'Estrella de paper'), later('Salas «¿Tiene sentido?»', 'Sales «Té sentit?»'), t('Acertar la carta estrella a la primera también aturde.', 'Encertar la carta estrella a la primera també atordeix.'), false),
  // Morados (Cadena).
  small('cuenta-cristal', 'purple', t('Cuenta de cristal', 'Boleta de vidre'), later('Sala de la Balanza', 'Sala de la Balança'), t('Si empiezas con el Chispómetro vacío, empiezas con 1.', 'Si comences amb l’Espurnòmetre buit, comences amb 1.'), false),
  small('cubo-remo', 'purple', t('Cubo de Remo', 'Galleda d’en Remo'), { kind: 'medal', medal: 'medalla-remo' }, t('Los eslabones de la Cadena con ayuda pegan entero.', 'Les baules de la Cadena amb ajuda piquen sencer.'), true),
  small('esponja-aina', 'purple', t('Esponja de Aina', 'Esponja de l’Aina'), { kind: 'medals', region: 'pradera-uno' }, t('Ganar sin perder corazones llena 1 casilla al acabar.', 'Guanyar sense perdre cors omple 1 casella en acabar.'), true),
  small('bola-abaco', 'purple', t('Bola de ábaco', 'Bola d’àbac'), { kind: 'rematch', castle: 'castillo-decenas' }, t('La reserva del ábaco guarda una bola más.', 'La reserva de l’àbac guarda una bola més.'), true),
  small('eslabon-hierro', 'purple', t('Eslabón de hierro', 'Baula de ferro'), { kind: 'rematch', castle: 'fortaleza-tablas' }, t('El último eslabón de la Cadena aturde un turno más.', 'L’última baula de la Cadena atordeix un torn més.'), true),
  small('nudo-marinero', 'purple', t('Nudo de marinero', 'Nus de mariner'), { kind: 'rematch', castle: 'palacio-reparto' }, t('Soltar la Cadena mientras la criatura carga te devuelve 1 casilla.', 'Deixar anar la Cadena mentre la criatura carrega et torna 1 casella.'), true),
  // Verdes (rescate).
  small('piedra-rio', 'green', t('Piedra de río', 'Pedra de riu'), later('Rescate exacto', 'Rescat exacte'), t('En el rescate exacto hay una piedra más para elegir.', 'Al rescat exacte hi ha una pedra més per triar.'), false),
  small('lazo-olivia', 'green', t('Lazo de Olivia', 'Llaç de l’Olívia'), { kind: 'study', complete: 10 }, t('Rescatar llena 1 casilla.', 'Rescatar omple 1 casella.'), true),
  small('red-mimbre', 'green', t('Red de mimbre', 'Xarxa de vímet'), { kind: 'album', page: 'lago-reparto' }, t('Puedes rescatar con un poco más de vida (30 %).', 'Pots rescatar amb una mica més de vida (30 %).'), true),
  small('piedra-signo', 'green', t('Piedra con signo', 'Pedra amb signe'), later('Rescate exacto', 'Rescat exacte'), t('En el rescate exacto vale también dividir.', 'Al rescat exacte també val dividir.'), false),
  small('monoculo-olma', 'green', t('Monóculo de Olma', 'Monocle de l’Olma'), later('Rescate exacto', 'Rescat exacte'), t('La línea de rescate se ve con su número.', 'La línia de rescat es veu amb el seu nombre.'), false),
  small('medalla-entera', 'green', t('Medalla entera', 'Medalla sencera'), later('Rescate exacto', 'Rescat exacte'), t('Una segunda forma en el rescate da borde de oro en el álbum.', 'Una segona manera al rescat dona vora d’or a l’àlbum.'), false),
  // Marrones (manías).
  small('regla-saltarina', 'brown', t('Regla saltarina', 'Regle saltador'), later('Manías de los Sumus', 'Manies dels Sumus'), t('Contra los Sumus: si aciertas dónde cae, se queda aturdido.', 'Contra els Sumus: si encertes on cau, es queda atordit.'), false),
  small('farolillo', 'brown', t('Farolillo de niebla', 'Fanalet de boira'), later('Manías de los Restus', 'Manies dels Restus'), t('Contra los Restus: si lo encuentras a la primera, tu carta hace ×1,5.', 'Contra els Restus: si el trobes a la primera, la teva carta fa ×1,5.'), false),
  small('semilla-calabaza', 'brown', t('Semilla de calabaza', 'Llavor de carbassa'), later('Manías de los Multiplus', 'Manies dels Multiplus'), t('Contra los Multiplus: si aciertas su número, deja de crecer.', 'Contra els Multiplus: si encertes el seu nombre, deixa de créixer.'), false),
  small('hilo-cometa', 'brown', t('Hilo de cometa', 'Fil d’estel'), later('Cumbres del Viento', 'Cims del Vent'), t('Contra los Repartus partidos: tu carta da a las dos mitades.', 'Contra els Repartus partits: la teva carta toca les dues meitats.'), false),
  small('brujula-nora', 'brown', t('Brújula de Nora', 'Brúixola de la Nora'), later('Carrera con Nora', 'Cursa amb la Nora'), t('Contra los Problemus: si eliges bien la operación, le quitas la carga.', 'Contra els Problemus: si tries bé l’operació, li treus la càrrega.'), false),
  small('libreta-astronoma', 'brown', t('Libreta de la astrónoma', 'Llibreta de l’astrònoma'), later('Observatorio de las Nubes', 'Observatori dels Núvols'), t('Contra grupos de Tachones: si los ordenas, chocan dos veces.', 'Contra grups de Ratllots: si els ordenes, xoquen dues vegades.'), false),
  small('cascabel-borron', 'brown', t('Cascabel del Borrón', 'Picarol del Gran Borrón'), later('Después del final', 'Després del final'), t('Contra las legendarias: ves su manía desde el primer turno.', 'Contra les llegendàries: veus la seva mania des del primer torn.'), false),
  // De viaje (no ocupan bolsillo).
  small('timbre-bruno', 'travel', t('Timbre de Bruno', 'Timbre d’en Bruno'), later('Encargo de Bruno con la bici', 'Encàrrec d’en Bruno amb la bici'), t('En bici, las criaturas te dejan pasar si no las tocas.', 'En bici, les criatures et deixen passar si no les toques.'), false),
  small('mapa-trotamundos', 'travel', t('Mapa de Trotamundos', 'Mapa de Rodamón'), later('Final', 'Final'), t('En el mapa ves cuántos secretos faltan en cada región.', 'Al mapa veus quants secrets falten a cada regió.'), false),
  small('llave-cuerda', 'travel', t('Llave de cuerda', 'Clau de corda'), later('Revancha dorada del Gran Borrón', 'Revenja daurada del Gran Borrón'), t('El reloj te lleva a la puerta de cualquier castillo ganado.', 'El rellotge et porta a la porta de qualsevol castell guanyat.'), false),
];

// ---------------------------------------------------------------- combos

export const COMBOS: readonly ComboDefinition[] = [
  {
    id: 'borron-cuenta-nueva',
    name: t('Borrón y Cuenta Nueva', 'Fer Taula Rasa'),
    pieces: ['goma', 'sacapuntas'],
    line: t('Cuando la goma te devuelve un corazón, también le borra el plan a la criatura: descansa.', 'Quan la goma et torna un cor, també li esborra el pla a la criatura: descansa.'),
    hint: {
      by: 'quito',
      text: t('Con la goma bien afilada se borra hasta lo que iba a hacer.', 'Amb la goma ben esmolada s’esborra fins i tot el que anava a fer.'),
      from: { kind: 'rematch', castle: 'torre-restas' },
    },
    uniHint: t('Si llevas la goma y algo para afilarla, prueba a parar justo después de que te peguen.', 'Si portes la goma i alguna cosa per esmolar-la, prova d’aturar just després que et piquin.'),
    band: 'all',
  },
  {
    id: 'pizarra-llena',
    name: t('Pizarra Llena', 'Pissarra Plena'),
    pieces: ['varita', 'esponja-aina'],
    line: t('Al acabar, la tiza no se borra: el combate siguiente empieza con el Trazo en +2.', 'En acabar, el guix no s’esborra: el combat següent comença amb el Traç a +2.'),
    hint: {
      by: 'aina',
      text: t('Mi esponja no borra lo que se ha aprendido.', 'La meva esponja no esborra el que s’ha après.'),
      from: { kind: 'rematch', castle: 'castillo-sumas' },
    },
    uniHint: t('Escribe con la tiza y gana sin perder corazones: a ver qué pasa en el combate siguiente.', 'Escriu amb el guix i guanya sense perdre cors: a veure què passa al combat següent.'),
    band: 'all',
  },
  {
    id: 'aguacero',
    name: t('Aguacero', 'Xàfec'),
    pieces: ['paraguas', 'cubo-remo'],
    line: t('Con el Chispómetro lleno, cada parada a la primera echa una gota en el cubo; cada gota es un eslabón más de la Cadena.', 'Amb l’Espurnòmetre ple, cada aturada a la primera tira una gota a la galleda; cada gota és una baula més de la Cadena.'),
    hint: {
      by: 'remo',
      text: t('Un paraguas sin cubo solo moja el suelo.', 'Un paraigua sense galleda només mulla el terra.'),
      from: { kind: 'medal', medal: 'medalla-remo' },
    },
    uniHint: t('Con el Chispómetro lleno, sigue parando antes de soltar la Cadena.', 'Amb l’Espurnòmetre ple, continua aturant abans de deixar anar la Cadena.'),
    band: 'all',
  },
  {
    id: 'cifra-a-cifra',
    name: t('Cifra a Cifra', 'Xifra a Xifra'),
    pieces: ['lupa', 'monoculo-olma'],
    line: t('Cada carta de lupa deja puestas las decenas en el rescate.', 'Cada carta de lupa deixa posades les desenes al rescat.'),
    hint: { by: 'olma', text: t('Primero las decenas y luego las unidades: así se leen los carteles.', 'Primer les desenes i després les unitats: així es llegeixen els cartells.'), from: later('Rescate exacto', 'Rescat exacte') },
    uniHint: t('Usa la lupa antes de rescatar.', 'Fes servir la lupa abans de rescatar.'),
    band: 'all',
  },
  {
    id: 'tiza-espejo',
    name: t('Tiza en el Espejo', 'Guix al Mirall'),
    pieces: ['varita', 'capa'],
    line: t('Lo que devuelve la capa sube la tiza y rebota otra vez.', 'El que torna la capa puja el guix i rebota un altre cop.'),
    hint: { by: 'scholar', text: t('Lo que se escribe delante de un espejo, se escribe dos veces.', 'El que s’escriu davant d’un mirall, s’escriu dues vegades.'), from: later('Castillo de los Espejos', 'Castell dels Miralls') },
    uniHint: t('Escribe con la tiza y deja que la capa devuelva un golpe.', 'Escriu amb el guix i deixa que la capa torni un cop.'),
    band: 'older',
  },
  {
    id: 'ida-vuelta',
    name: t('Ida y Vuelta', 'Anada i Tornada'),
    pieces: ['tambor', 'anillo'],
    line: t('El doble y luego la mitad: vuelves al número y la criatura queda aturdida dos turnos.', 'El doble i després la meitat: tornes al nombre i la criatura queda atordida dos torns.'),
    hint: { by: 'scholar', text: t('Lo que doblas y luego partes vuelve a ser lo que era.', 'El que dobles i després parteixes torna a ser el que era.'), from: later('Molino de los Trozos', 'Molí dels Trossos') },
    uniHint: t('Suelta la Media Cadena justo después del tambor.', 'Deixa anar la Mitja Cadena just després del tambor.'),
    band: 'older',
  },
  {
    id: 'otra-mitad',
    name: t('La Otra Mitad', 'L’Altra Meitat'),
    pieces: ['capa', 'anillo'],
    line: t('Cuando la capa devuelve un golpe, la Media Cadena queda lista.', 'Quan la capa torna un cop, la Mitja Cadena queda a punt.'),
    hint: { by: 'scholar', text: t('A cada figura le falta su otra mitad.', 'A cada figura li falta l’altra meitat.'), from: later('Castillo de los Espejos', 'Castell dels Miralls') },
    uniHint: t('Deja que la capa devuelva un golpe y mira el Chispómetro.', 'Deixa que la capa torni un cop i mira l’Espurnòmetre.'),
    band: 'older',
  },
  {
    id: 'balanza-tiza',
    name: t('Balanza de Tiza', 'Balança de Guix'),
    pieces: ['brazaletes', 'varita'],
    line: t('Lo que devuelven los brazaletes cuenta como golpe de tiza.', 'El que tornen els braçalets compta com a cop de guix.'),
    hint: { by: 'scholar', text: t('Lo que pesa en un plato tiene que pesar en el otro.', 'El que pesa en un plat ha de pesar a l’altre.'), from: later('Valle del Mercado', 'Vall del Mercat') },
    uniHint: t('Escribe con la tiza y para con los brazaletes.', 'Escriu amb el guix i atura amb els braçalets.'),
    band: 'older',
  },
  {
    id: 'doce-en-punto',
    name: t('Las Doce en Punto', 'Les Dotze en Punt'),
    pieces: ['catalejo', 'reloj'],
    line: t('Para las agujas cuando el catalejo marca un golpe fuerte: te quedas su carga.', 'Atura les agulles quan l’ullera marca un cop fort: et quedes la seva càrrega.'),
    hint: { by: 'scholar', text: t('Quien sabe qué hora será, sabe cuándo parar el reloj.', 'Qui sap quina hora serà, sap quan aturar el rellotge.'), from: later('Torre del Reloj', 'Torre del Rellotge') },
    uniHint: t('Mira lejos con el catalejo y para el reloj a tiempo.', 'Mira lluny amb l’ullera i atura el rellotge a temps.'),
    band: 'older',
    afterEnd: true,
  },
];

// ---------------------------------------------------------------- consultas

export const GADGETS: readonly Gadget[] = [...BIG_GADGETS, ...SMALL_GADGETS];

export function isBigGadget(g: Gadget): g is BigGadget {
  return 'slot' in g;
}

export function getGadget(id: string): Gadget | undefined {
  return GADGETS.find((g) => g.id === id);
}

export function getBigGadget(id: string): BigGadget | undefined {
  return BIG_GADGETS.find((g) => g.id === id);
}

export function getSmallGadget(id: string): SmallGadget | undefined {
  return SMALL_GADGETS.find((g) => g.id === id);
}

export function getCombo(id: string): ComboDefinition | undefined {
  return COMBOS.find((c) => c.id === id);
}

/** ¿Existe ya en el juego? Su sitio existe y su efecto funciona. Lo demás no se ve. */
export function gadgetAvailable(g: Gadget): boolean {
  return g.ready && g.source.kind !== 'later';
}

/** Un combo se puede hacer hoy si sus dos piezas existen y su pista tiene sitio. */
export function comboAvailable(c: ComboDefinition): boolean {
  return c.pieces.every((id) => {
    const g = getGadget(id);
    return g !== undefined && gadgetAvailable(g);
  }) && c.hint.from.kind !== 'later' && c.afterEnd !== true;
}

/** Lo que hace falta del progreso para saber qué tiene. Todo sale de lo que ya ha hecho. */
export interface GadgetProgress {
  castles: CastlesState;
  treasures: readonly string[];
  collection: Collection;
  study: StudyState;
  medals: MedalsState;
}

/** ¿Ha hecho ya lo que da la pieza? (Un sitio `later` nunca.) */
export function sourceDone(source: GadgetSource, p: GadgetProgress): boolean {
  switch (source.kind) {
    case 'castle':
      return castleProgress(p.castles, source.castle).won;
    case 'rematch':
      return castleProgress(p.castles, source.castle).rematchWon === true;
    case 'secret': {
      const secret = SECRETS.find((s) => s.id === source.secret);
      return secret !== undefined && p.treasures.includes(secret.treasure.id);
    }
    case 'album':
      return albumPages(p.collection).find((page) => page.id === source.page)?.complete === true;
    case 'study':
      return completeStudyCards(p.study) >= source.complete;
    case 'medal':
      return p.medals.done.includes(source.medal);
    case 'medals': {
      const all = medalsIn(source.region);
      return all.length > 0 && all.every((m) => p.medals.done.includes(m.id));
    }
    case 'later':
      return false;
  }
}

/** Fichas de estudio completas. */
export function completeStudyCards(study: StudyState): number {
  return STUDY.filter((e) => studyCard(study, e.creature)?.complete === true).length;
}

/** Las piezas que tiene, en orden de datos: las de los sitios que ya ha hecho. */
export function gadgetsOwned(p: GadgetProgress): GadgetId[] {
  return GADGETS.filter((g) => gadgetAvailable(g) && sourceDone(g.source, p)).map((g) => g.id);
}

/** Dónde se consigue, en una frase («Sale de: …»). */
export function sourceText(source: GadgetSource): Localized {
  switch (source.kind) {
    case 'castle': {
      const name = getCastle(source.castle)?.name ?? t(source.castle, source.castle);
      return t(`Gana al Guardián de ${name.es}.`, `Guanya el Guardià de ${name.ca}.`);
    }
    case 'rematch': {
      const castle = getCastle(source.castle);
      const name = castle?.name ?? t(source.castle, source.castle);
      return t(`Gana la revancha de ${name.es}.`, `Guanya la revenja de ${name.ca}.`);
    }
    case 'secret': {
      const secret = SECRETS.find((s) => s.id === source.secret);
      const name = secret?.name ?? t(source.secret, source.secret);
      return t(`Encuentra el secreto «${name.es}».`, `Troba el secret «${name.ca}».`);
    }
    case 'album':
      return t('Completa una página del álbum.', 'Completa una pàgina de l’àlbum.');
    case 'study':
      return t(`Completa ${source.complete} fichas de estudio.`, `Completa ${source.complete} fitxes d’estudi.`);
    case 'medal':
      return t('Encaja una medalla partida.', 'Encaixa una medalla partida.');
    case 'medals':
      return t('Encaja las tres medallas partidas de una región.', 'Encaixa les tres medalles partides d’una regió.');
    case 'later':
      return source.where;
  }
}

// ---------------------------------------------------------------- niveles

/**
 * Nivel de un grande: normal al ganarlo; reluciente al dominar todas las
 * habilidades de su castillo (si ya las dominaba, llega reluciente). Nunca
 * baja: se guarda la mejor marca en `shinyKept`. El dorado llega con la
 * revancha dorada, después del final (aún no existe).
 */
export function gadgetLevel(g: BigGadget, profile: MasteryProfile, shinyKept: readonly string[] = []): GadgetLevel {
  if (shinyKept.includes(g.id)) return 'shiny';
  if (g.source.kind !== 'castle') return 'normal';
  const castle = getCastle(g.source.castle);
  if (!castle || castle.skills.length === 0) return 'normal';
  return castle.skills.every((s) => isMastered(profile[s])) ? 'shiny' : 'normal';
}

// ---------------------------------------------------------------- mochila

/** Lo que lleva puesto: grandes (en engarces distintos) y pequeños (de colores distintos). */
export interface Backpack {
  big: BigGadgetId[];
  small: SmallGadgetId[];
}

export const EMPTY_BACKPACK: Backpack = { big: [], small: [] };

/** El castillo desde el que de 8 a 12 años se llevan dos grandes y dos pequeños (guion: «segundo engarce»). */
export const SECOND_SLOT_CASTLE = 'fortaleza-tablas';

/** Cuántos caben: de 5 a 8, 1 y 1; de 8 a 12, 1 y 1 hasta la Fortaleza de las Tablas y luego 2 y 2. */
export function backpackSlots(band: Band, castles: CastlesState): { big: number; small: number } {
  if (band === 'older' && castleProgress(castles, SECOND_SLOT_CASTLE).won) return { big: 2, small: 2 };
  return { big: 1, small: 1 };
}

/**
 * Lee lo guardado sin fiarse: solo piezas que tiene, sin repetir, un grande
 * por engarce, un pequeño por color (los de viaje no van en bolsillos) y sin
 * pasar de los huecos.
 */
export function parseBackpack(raw: unknown, owned: readonly string[], slots: { big: number; small: number }): Backpack {
  const r = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  const have = new Set(owned);
  const big: BigGadgetId[] = [];
  const usedSlots = new Set<GadgetSlot>();
  for (const id of list(r.big)) {
    const g = getBigGadget(id);
    if (!g || !have.has(id) || big.includes(g.id) || usedSlots.has(g.slot) || big.length >= slots.big) continue;
    big.push(g.id);
    usedSlots.add(g.slot);
  }
  const smallOut: SmallGadgetId[] = [];
  const usedColors = new Set<PocketColor>();
  for (const id of list(r.small)) {
    const g = getSmallGadget(id);
    if (!g || g.color === 'travel' || !have.has(id) || smallOut.includes(g.id) || usedColors.has(g.color) || smallOut.length >= slots.small) continue;
    smallOut.push(g.id);
    usedColors.add(g.color);
  }
  return { big, small: smallOut };
}

/** Por qué no se puede llevar ahora (o undefined si sí). */
export type EquipBlock = 'notOwned' | 'full' | 'sameSlot' | 'sameColor' | 'travel';

export function equipBlock(pack: Backpack, id: GadgetId, owned: readonly string[], slots: { big: number; small: number }): EquipBlock | undefined {
  if (!owned.includes(id)) return 'notOwned';
  const big = getBigGadget(id);
  if (big) {
    if (pack.big.includes(big.id)) return undefined;
    if (pack.big.some((b) => getBigGadget(b)?.slot === big.slot)) return 'sameSlot';
    return pack.big.length >= slots.big ? 'full' : undefined;
  }
  const s = getSmallGadget(id);
  if (!s) return 'notOwned';
  if (s.color === 'travel') return 'travel';
  if (pack.small.includes(s.id)) return undefined;
  if (pack.small.some((x) => getSmallGadget(x)?.color === s.color)) return 'sameColor';
  return pack.small.length >= slots.small ? 'full' : undefined;
}

/**
 * Lleva una pieza (sin mutar). Si su engarce o su color ya están ocupados,
 * la cambia por la que había; si no hay hueco, cambia la última puesta.
 */
export function equipGadget(pack: Backpack, id: GadgetId, owned: readonly string[], slots: { big: number; small: number }): Backpack {
  if (!owned.includes(id)) return pack;
  const big = getBigGadget(id);
  if (big) {
    if (pack.big.includes(big.id)) return pack;
    let list = pack.big.filter((b) => getBigGadget(b)?.slot !== big.slot);
    if (list.length >= slots.big) list = list.slice(0, Math.max(0, slots.big - 1));
    return { ...pack, big: [...list, big.id] };
  }
  const s = getSmallGadget(id);
  if (!s || s.color === 'travel' || pack.small.includes(s.id)) return pack;
  let list = pack.small.filter((x) => getSmallGadget(x)?.color !== s.color);
  if (list.length >= slots.small) list = list.slice(0, Math.max(0, slots.small - 1));
  return { ...pack, small: [...list, s.id] };
}

/** Se quita una pieza (sin mutar). */
export function unequipGadget(pack: Backpack, id: GadgetId): Backpack {
  return { big: pack.big.filter((b) => b !== id), small: pack.small.filter((s) => s !== id) };
}

/** Lo nuevo se pone solo si hay hueco libre en su engarce o bolsillo (debate, tema 7). */
export function autoEquip(pack: Backpack, fresh: readonly GadgetId[], owned: readonly string[], slots: { big: number; small: number }): Backpack {
  let out = pack;
  for (const id of fresh) if (equipBlock(out, id, owned, slots) === undefined) out = equipGadget(out, id, owned, slots);
  return out;
}

// ---------------------------------------------------------------- combos y cuaderno

/** Combos activos a la vez: 1 de 5 a 8 y 2 de 8 a 12 (3 después del final, cuando exista). */
export const ACTIVE_COMBOS: Readonly<Record<Band, number>> = { young: 1, older: 2 };

/** Los combos que hacen sus piezas puestas, en orden de datos y sin pasar del tope por edad. */
export function activeCombos(pack: Backpack, band: Band): ComboId[] {
  const on = new Set<string>([...pack.big, ...pack.small]);
  return COMBOS.filter((c) => comboAvailable(c) && (c.band === 'all' || band === 'older') && c.pieces.every((p) => on.has(p)))
    .slice(0, ACTIVE_COMBOS[band])
    .map((c) => c.id);
}

/** Lo que se guarda del cuaderno de trucos: combos descubiertos y combates con las dos piezas sin que salga. */
export interface TrickBook {
  found: ComboId[];
  /** Combates seguidos con las dos piezas puestas sin que salga (para la pista clara de Uni). */
  misses: Partial<Record<ComboId, number>>;
}

export const NEW_TRICK_BOOK: TrickBook = { found: [], misses: {} };

/** Combates con las dos piezas sin que salga antes de que Uni dé la pista clara. */
export const UNI_COMBO_HINT_AFTER = 3;

export function parseTrickBook(raw: unknown): TrickBook {
  const r = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const found = Array.isArray(r.found) ? [...new Set(r.found.filter((x): x is ComboId => typeof x === 'string' && getCombo(x) !== undefined))] : [];
  const misses: Partial<Record<ComboId, number>> = {};
  const m = typeof r.misses === 'object' && r.misses !== null ? (r.misses as Record<string, unknown>) : {};
  for (const [id, n] of Object.entries(m)) {
    if (getCombo(id) && typeof n === 'number' && Number.isInteger(n) && n > 0 && !found.includes(id as ComboId)) misses[id as ComboId] = Math.min(n, 99);
  }
  return { found, misses };
}

/** Apunta un combo descubierto (sin mutar). La segunda vez no cambia nada. */
export function findCombo(book: TrickBook, id: ComboId): TrickBook {
  if (book.found.includes(id)) return book;
  const misses = { ...book.misses };
  delete misses[id];
  return { found: [...book.found, id], misses };
}

/**
 * Al acabar un combate: los combos activos que no han salido suman un
 * combate más. Devuelve los que piden ya la pista clara de Uni.
 */
export function countComboMisses(book: TrickBook, active: readonly ComboId[], fired: readonly ComboId[]): TrickBook {
  const misses = { ...book.misses };
  for (const id of active) {
    if (book.found.includes(id) || fired.includes(id)) continue;
    misses[id] = Math.min(99, (misses[id] ?? 0) + 1);
  }
  return { ...book, misses };
}

/** Los combos activos sin descubrir que ya piden la pista clara de Uni al empezar el combate. */
export function uniComboHints(book: TrickBook, active: readonly ComboId[]): ComboId[] {
  return active.filter((id) => !book.found.includes(id) && (book.misses[id] ?? 0) >= UNI_COMBO_HINT_AFTER);
}

/** ¿Ya ha oído la pista? Se oye al conseguir lo que la da (o al descubrir el combo). */
export function comboHintKnown(c: ComboDefinition, p: GadgetProgress, book: TrickBook): boolean {
  return book.found.includes(c.id) || sourceDone(c.hint.from, p);
}

/** Una página del cuaderno: los combos que existen hoy, con lo que sabe el niño de cada uno. */
export interface TrickPage {
  combo: ComboDefinition;
  found: boolean;
  hintKnown: boolean;
  /** Lleva las dos piezas y ya ha oído la pista: la mochila lo marca con una chispita. */
  ready: boolean;
}

export function trickPages(p: GadgetProgress, book: TrickBook, pack: Backpack, band: Band): TrickPage[] {
  const active = new Set(activeCombos(pack, band));
  return COMBOS.filter((c) => comboAvailable(c) && (c.band === 'all' || band === 'older')).map((combo) => {
    const found = book.found.includes(combo.id);
    const hintKnown = comboHintKnown(combo, p, book);
    return { combo, found, hintKnown, ready: hintKnown && active.has(combo.id) };
  });
}

/** Las pistas que se oyen al conseguir una pieza (o hacer lo que la da): las de los combos cuyo sitio es ese. */
export function hintsFrom(source: GadgetSource): ComboDefinition[] {
  return COMBOS.filter((c) => comboAvailable(c) && JSON.stringify(c.hint.from) === JSON.stringify(source));
}

/**
 * Lo que dice Uni en la mochila: piezas que hacen lo mismo y no se suman (el
 * tope de 1 corazón por combate). Devuelve los pares que lleva a la vez.
 */
export const OVERLAPS: readonly { pieces: readonly GadgetId[]; line: Localized }[] = [
  {
    pieces: ['goma', 'boton-tecla'],
    line: t('La goma y el botón curan, y solo se cura 1 corazón por combate.', 'La goma i el botó curen, i només es cura 1 cor per combat.'),
  },
];

export function overlapsIn(pack: Backpack): Localized[] {
  const on = new Set<string>([...pack.big, ...pack.small]);
  return OVERLAPS.filter((o) => o.pieces.every((p) => on.has(p))).map((o) => o.line);
}

// ---------------------------------------------------------------- comprobación

/** Errores de los datos (para el test). */
export function validateGadgets(): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const g of GADGETS) {
    if (ids.has(g.id)) errors.push(`${g.id}: repetido`);
    ids.add(g.id);
    if (!g.name.es || !g.name.ca || !g.line.es || !g.line.ca) errors.push(`${g.id}: falta texto en es o ca`);
    const s = g.source;
    if ((s.kind === 'castle' || s.kind === 'rematch') && !getCastle(s.castle)) errors.push(`${g.id}: el castillo ${s.castle} no existe`);
    if (s.kind === 'secret' && !SECRETS.some((x) => x.id === s.secret)) errors.push(`${g.id}: el secreto ${s.secret} no existe`);
    if (s.kind === 'medals' && medalsIn(s.region).length === 0) errors.push(`${g.id}: la región ${s.region} no tiene medallas`);
    if (isBigGadget(g) && (!g.shiny.es || !g.shiny.ca || !g.say.es || !g.say.ca)) errors.push(`${g.id}: falta texto de nivel o de voz`);
  }
  // Cada sitio da una sola pieza (salvo los que aún no existen).
  const places = new Map<string, string>();
  for (const g of GADGETS) {
    if (g.source.kind === 'later') continue;
    const key = JSON.stringify(g.source);
    const other = places.get(key);
    if (other) errors.push(`${g.id} y ${other} salen del mismo sitio`);
    places.set(key, g.id);
  }
  for (const c of COMBOS) {
    for (const p of c.pieces) if (!getGadget(p)) errors.push(`${c.id}: la pieza ${p} no existe`);
    if (!c.name.es || !c.name.ca || !c.line.es || !c.line.ca || !c.hint.text.es || !c.hint.text.ca || !c.uniHint.es || !c.uniHint.ca) errors.push(`${c.id}: falta texto en es o ca`);
  }
  return errors;
}
