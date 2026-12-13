import type { PortraitId } from '@kalku/art';
import type { Localized } from '@kalku/exercises';

/**
 * Diálogos de la historia de Pradera Uno, como datos (guion en docs/HISTORIA.md).
 * Cada escena es una lista de globos: quién habla y qué dice, en castellano y
 * catalán. `{apodo}` se cambia por el apodo del niño (nunca su nombre real).
 * Frases cortas: se leen en voz alta.
 */
export type CharacterId =
  | 'narrator'
  | 'uni'
  | 'tecla'
  | 'bruno'
  | 'lina'
  | 'pedrolo'
  | 'borron'
  | 'borroncito'
  | 'olma'
  | 'cuco'
  | 'enredo'
  | 'ovillo'
  | 'cima'
  | 'eco'
  | 'alud'
  | 'bolita'
  | 'remo'
  | 'nacar'
  | 'remolino'
  | 'rizo'
  // Hito 11: Guardianes de los castillos, Trufa, Nora y los Tachones (nombres provisionales hasta que Luis los vea).
  | 'aina'
  | 'quito'
  | 'decimon'
  | 'multina'
  | 'mitad'
  | 'trufa'
  | 'nora'
  | 'tachon'
  | 'capitan-tachon';

export interface CharacterDefinition {
  id: CharacterId;
  name: Localized;
}

export const CHARACTERS: readonly CharacterDefinition[] = [
  { id: 'narrator', name: { es: '', ca: '' } },
  { id: 'uni', name: { es: 'Uni', ca: 'Uni' } },
  { id: 'tecla', name: { es: 'Abuela Tecla', ca: 'Àvia Tecla' } },
  { id: 'bruno', name: { es: 'Bruno', ca: 'Bruno' } },
  { id: 'lina', name: { es: 'Lina', ca: 'Lina' } },
  { id: 'pedrolo', name: { es: 'Pedrolo', ca: 'Pedrolo' } },
  { id: 'borron', name: { es: 'Gran Borrón', ca: 'Gran Borrón' } },
  { id: 'borroncito', name: { es: 'Borroncito', ca: 'Borronet' } },
  { id: 'olma', name: { es: 'Olma', ca: 'Olma' } },
  { id: 'cuco', name: { es: 'Cuco', ca: 'Cuco' } },
  { id: 'enredo', name: { es: 'Gran Enredo', ca: 'Gran Embolic' } },
  { id: 'ovillo', name: { es: 'Ovillo', ca: 'Cabdell' } },
  { id: 'cima', name: { es: 'Cima', ca: 'Cima' } },
  { id: 'eco', name: { es: 'Eco', ca: 'Eco' } },
  { id: 'alud', name: { es: 'Gran Alud', ca: 'Gran Allau' } },
  { id: 'bolita', name: { es: 'Bolita', ca: 'Boleta' } },
  { id: 'remo', name: { es: 'Remo', ca: 'Remo' } },
  { id: 'nacar', name: { es: 'Nácar', ca: 'Nàcar' } },
  { id: 'remolino', name: { es: 'Gran Remolino', ca: 'Gran Remolí' } },
  { id: 'rizo', name: { es: 'Rizo', ca: 'Ris' } },
  { id: 'aina', name: { es: 'Guardiana Aina', ca: 'Guardiana Aina' } },
  { id: 'quito', name: { es: 'Quito', ca: 'Quito' } },
  { id: 'decimon', name: { es: 'Decimón', ca: 'Decimó' } },
  { id: 'multina', name: { es: 'Multina', ca: 'Multina' } },
  { id: 'mitad', name: { es: 'Mitad', ca: 'Meitat' } },
  { id: 'trufa', name: { es: 'Trufa', ca: 'Trufa' } },
  { id: 'nora', name: { es: 'Nora', ca: 'Nora' } },
  { id: 'tachon', name: { es: 'Tachón', ca: 'Ratllot' } },
  { id: 'capitan-tachon', name: { es: 'Capitán Tachón', ca: 'Capità Ratllot' } },
];

export interface DialogLine {
  who: CharacterId;
  text: Localized;
}

export type SceneId =
  | 'prologue'
  | 'uni-hello'
  | 'tecla-training'
  | 'tecla-training-done'
  | 'first-battle-tip'
  | 'first-battle-miss'
  | 'first-battle-chain'
  | 'first-battle-hit'
  | 'first-battle-rescue'
  | 'first-rescue-done'
  | 'bruno-fixes'
  | 'lina-cave'
  | 'pedrolo-riddles'
  | 'borron-appears'
  | 'borron-shrinks'
  | 'finale'
  | 'defeat'
  | 'idle-uni'
  | 'idle-tecla'
  | 'idle-bruno'
  | 'idle-lina'
  | 'idle-pedrolo'
  | 'idle-borroncito'
  | 'after-ending'
  // Bosque de las Decenas
  | 'forest-arrive'
  | 'olma-hello'
  | 'olma-path'
  | 'olma-lanterns'
  | 'cuco-riddles'
  | 'enredo-appears'
  | 'enredo-shrinks'
  | 'forest-finale'
  | 'forest-after-ending'
  | 'idle-olma'
  | 'idle-cuco'
  | 'idle-ovillo'
  // Montes de las Tablas
  | 'mountain-arrive'
  | 'cima-hello'
  | 'stones-climbed'
  | 'ice-lit'
  | 'eco-riddles'
  | 'eco-opens'
  | 'alud-appears'
  | 'alud-shield'
  | 'alud-shield-crack'
  | 'alud-shrinks'
  | 'mountain-finale'
  | 'mountain-after-ending'
  | 'idle-cima'
  | 'idle-eco'
  | 'idle-bolita'
  // Lago del Reparto
  | 'lake-arrive'
  | 'remo-hello'
  | 'sluices-open'
  | 'lake-lit'
  | 'nacar-riddles'
  | 'nacar-opens'
  | 'remolino-appears'
  | 'remolino-shield'
  | 'remolino-shield-crack'
  | 'remolino-shrinks'
  | 'lake-finale'
  | 'lake-after-ending'
  | 'idle-remo'
  | 'idle-nacar'
  | 'idle-rizo'
  // Hito 11: castillos con campanas
  | 'bruno-bridge'
  | 'bridge-tachon'
  | 'bridge-twist'
  | 'pedrolo-castle'
  | 'aina-throne'
  | 'aina-phase'
  | 'aina-bell'
  | 'tecla-trufa'
  | 'trufa-freed'
  | 'brambles-twist'
  | 'brambles-gone'
  | 'lina-tower'
  | 'quito-throne'
  | 'quito-phase'
  | 'quito-bell'
  | 'idle-trufa'
  | 'cuco-castle'
  | 'decimon-throne'
  | 'decimon-phase'
  | 'decimon-bell'
  | 'cima-fortress'
  | 'multina-throne'
  | 'multina-phase'
  | 'multina-bell'
  | 'remo-palace'
  | 'mitad-throne'
  | 'mitad-phase'
  | 'mitad-bell'
  // 10 dic 2026: misiones con historia (docs/MISIONES-3.md)
  | 'lantern-one'
  | 'lantern-two'
  | 'springs-one'
  | 'springs-two'
  | 'cima-stones'
  | 'ice-one'
  | 'ice-two'
  | 'reeds-one'
  | 'reeds-two'
  | 'remo-sluices'
  | 'lake-one'
  | 'lake-two'
  | 'bruno-bike';

const l = (who: CharacterId, es: string, ca: string): DialogLine => ({ who, text: { es, ca } });

export const SCENES: Readonly<Record<SceneId, readonly DialogLine[]>> = {
  prologue: [
    l(
      'narrator',
      'Esto es Kalku, un mundo que funciona con números. El puente se sostiene con sumas y el reloj de la plaza da las horas con sus campanas.',
      "Això és Kalku, un món que funciona amb números. El pont s'aguanta amb sumes i el rellotge de la plaça toca les hores amb les seves campanes.",
    ),
    l(
      'narrator',
      'Una noche pasó volando el Gran Borrón, una nube de goma de borrar con muchísima hambre… ¡de números!',
      'Una nit va passar volant el Gran Borrón, un núvol de goma d’esborrar amb moltíssima gana… de números!',
    ),
    l(
      'narrator',
      'Se comió los números del puente, se llevó las campanas del reloj y se fue muy lejos. El pueblo se quedó gris y las criaturas, sin su chispa, se escondieron asustadas.',
      "Es va menjar els números del pont, es va endur les campanes del rellotge i se'n va anar molt lluny. El poble es va quedar gris i les criatures, sense la seva espurna, es van amagar espantades.",
    ),
    l(
      'narrator',
      'Pero en una casita del pueblo, alguien se está despertando… ¡Eres tú!',
      "Però en una caseta del poble, algú s'està despertant… Ets tu!",
    ),
  ],
  'uni-hello': [
    l('uni', '¡Hola! Soy Uni, una chispa de número. ¡Por fin te despiertas!', 'Hola! Soc la Uni, una espurna de número. Per fi et despertes!'),
    l('uni', 'Con tanto gris casi no te veo. ¿Cómo eres?', 'Amb tant de gris gairebé no et veig. Com ets?'),
  ],
  'tecla-training': [
    l('tecla', '¡{apodo}! Qué alegría verte. Soy la abuela Tecla, la última Calculista del pueblo.', "{apodo}! Quina alegria veure't. Soc l'àvia Tecla, l'última Calculista del poble."),
    l('tecla', 'Para devolver los números necesitamos chispas. Y las chispas salen de las cuentas bien hechas.', 'Per tornar els números necessitem espurnes. I les espurnes surten dels comptes ben fets.'),
    l('tecla', 'Vamos a entrenar un poco. Resuelve mis cuentas sin prisa: aquí no se puede fallar.', 'Entrenem una mica. Resol els meus comptes sense pressa: aquí no es pot fallar.'),
  ],
  'tecla-training-done': [
    l('tecla', '¡Qué buena puntería! Ya sé por dónde tienes que empezar.', 'Quina bona punteria! Ja sé per on has de començar.'),
    l('tecla', 'Toma mi tapa de olla, pintada de azul. Es tu Escudo: ¡para parar los golpes!', 'Té la meva tapa d’olla, pintada de blau. És el teu Escut: per aturar els cops!'),
    l('tecla', 'Escucha… En la hierba alta hay un Sumus Brote asustado. ¿Le ayudas?', 'Escolta… A l’herba alta hi ha un Sumus Brot espantat. L’ajudes?'),
    l('uni', '¡Vamos! Yo te enseño cómo se hace.', 'Som-hi! Jo t’ensenyo com es fa.'),
  ],
  // Dos globos antes de jugar; cada regla, cuando aparece (revisión del 13 dic, cambio 3).
  'first-battle-tip': [
    l('uni', '¡Está gris: ha perdido su chispa! Toca «Suma» y resuelve la cuenta.', 'Està gris: ha perdut la seva espurna! Toca «Suma» i resol el compte.'),
    l('uni', 'Mira el bocadillo: dice lo que hará. Si ataca y no paras, pierdes un corazón. ¡El Escudo lo para!', 'Mira la bafarada: diu què farà. Si ataca i no atures, perds un cor. L’Escut l’atura!'),
  ],
  'first-battle-miss': [
    l('uni', 'Si te equivocas, no pasa nada: te doy una pista y lo vuelves a intentar.', 'Si t’equivoques, no passa res: et dono una pista i ho tornes a provar.'),
    l('uni', 'Si te atascas, toca mi cara 🤝 y la hacemos juntos. Me puedes llamar 3 veces por combate.', 'Si t’encalles, toca la meva cara 🤝 i el fem junts. Em pots cridar 3 vegades per combat.'),
  ],
  'first-battle-chain': [
    l('uni', 'Cada acierto a la primera enciende una casilla del ⚡. Llénalo y suelta la Cadena.', 'Cada encert a la primera encén una casella del ⚡. Omple’l i deixa anar la Cadena.'),
  ],
  'first-battle-hit': [
    l('uni', '¡Mira, ya recupera el color! Sigue así.', 'Mira, ja recupera el color! Continua així.'),
  ],
  'first-battle-rescue': [
    l('uni', '¡Ya casi brilla! Toca «Rescatar» y junta dos piedras que hagan su chispa justa.', 'Ja gairebé brilla! Toca «Rescatar» i ajunta dues pedres que facin la seva espurna justa.'),
  ],
  'first-rescue-done': [
    l('uni', '¡Lo has conseguido! Ya tenemos un amigo más.', 'Ho has aconseguit! Ja tenim un amic més.'),
    l('tecla', '¿Lo ves? Vuelve el color. Pero el reloj de la plaza sigue parado en las doce.', 'Ho veus? Torna el color. Però el rellotge de la plaça continua aturat a les dotze.'),
    l('uni', 'Le faltan sus campanas. Cuando suenen todas, el tiempo volverá a andar.', 'Li falten les campanes. Quan sonin totes, el temps tornarà a córrer.'),
    l('tecla', 'Bruno, el carpintero, está muy triste junto al río. Ve a verle, por favor.', 'En Bruno, el fuster, està molt trist vora el riu. Ves a veure’l, si us plau.'),
  ],
  'bruno-fixes': [
    l('bruno', '¡Cinco de cinco! El puente vuelve a sostenerse. Gracias, {apodo}.', 'Cinc de cinc! El pont torna a aguantar-se. Gràcies, {apodo}.'),
    l('uni', '¡Al otro lado está el Castillo de las Sumas! Y en la puerta hay alguien de piedra…', 'A l’altra banda hi ha el Castell de les Sumes! I a la porta hi ha algú de pedra…'),
  ],
  'lina-cave': [
    l('lina', '¡Hola! Soy Lina. Los Tachones tienen su guarida en mi cueva… ¡y la han dejado a oscuras!', 'Hola! Soc la Lina. Els Ratllots tenen el cau a la meva cova… i l’han deixada a les fosques!'),
    l('lina', 'Unos Restus apagaron los tres cristales. Si les devuelves la chispa, se encenderán.', 'Uns Restus van apagar els tres cristalls. Si els tornes l’espurna, s’encendran.'),
    l('lina', 'Con luz encontraremos a Trufa. ¡Vamos!', 'Amb llum trobarem la Trufa. Som-hi!'),
  ],
  'pedrolo-riddles': [
    l('pedrolo', 'Grrr… Soy Pedrolo, guardián de la Puerta de Piedra.', 'Grrr… Soc en Pedrolo, guardià de la Porta de Pedra.'),
    l('pedrolo', 'Nadie pasa sin resolver mis tres acertijos. Piensa con calma: aquí no hay prisa.', 'Ningú no passa sense resoldre les meves tres endevinalles. Pensa amb calma: aquí no hi ha pressa.'),
  ],
  'borron-appears': [
    l('borron', '¡ÑAM! ¿Otra vez tú? ¡La otra noche no pudiste conmigo!', 'NYAM! Una altra vegada tu? L’altra nit no vas poder amb mi!'),
    l('uni', '¡Ahora tenemos dos sellos y dos campanas! ¡Devuelve los números a Kalku!', 'Ara tenim dos segells i dues campanes! Torna els números a Kalku!'),
    l('borron', '¡Nunca! ¡Están riquísimos!', 'Mai! Són boníssims!'),
  ],
  'borron-shrinks': [l('borron', '¡Uf! Me estoy haciendo pequeño…', 'Uf! M’estic fent petit…')],
  finale: [
    l('borroncito', 'Snif… Solo tenía hambre. Y estaba muy solo.', 'Snif… Només tenia gana. I estava molt sol.'),
    l('tecla', 'Pequeño, los números no se comen. ¡Toma, tachones de cuadernos viejos!', 'Petit, els números no es mengen. Té, ratllades de quaderns vells!'),
    l('borroncito', '¡Ñam! Me quedo en el pueblo, con los Tachones. Las otras campanas las escondí en los castillos.', 'Nyam! Em quedo al poble, amb els Ratllots. Les altres campanes les vaig amagar als castells.'),
    l('borroncito', 'Y la más grande… se la di a alguien muy redondo. Lo siento.', 'I la més gran… la vaig donar a algú molt rodó. Ho sento.'),
    l('uni', 'El pueblo vuelve a tener color y suenan dos campanas. ¡Vamos a buscar las demás, {apodo}!', 'El poble torna a tenir color i sonen dues campanes. Anem a buscar les altres, {apodo}!'),
  ],
  defeat: [
    l('uni', '¡Uf, se ha escapado! Descansamos un poco y lo volvemos a intentar. No has perdido nada: todo sigue aquí.', 'Uf, s’ha escapat! Descansem una mica i ho tornem a provar. No has perdut res: tot continua aquí.'),
  ],
  'idle-uni': [l('uni', '¿Seguimos? Mira la tarjeta de arriba: ahí pone qué toca.', 'Continuem? Mira la targeta de dalt: hi diu què toca.')],
  'idle-tecla': [l('tecla', 'Cada cuenta bien hecha es una chispa, {apodo}. ¡Ánimo!', 'Cada compte ben fet és una espurna, {apodo}. Ànim!')],
  'idle-bruno': [l('bruno', '¡Hola, {apodo}! Este puente aguantará cien años.', 'Hola, {apodo}! Aquest pont aguantarà cent anys.')],
  'idle-lina': [l('lina', 'Algún día exploraré todas las cuevas de Kalku.', 'Algun dia exploraré totes les coves de Kalku.')],
  'idle-pedrolo': [l('pedrolo', 'Grrr… Una puerta abierta también hay que vigilarla.', 'Grrr… Una porta oberta també s’ha de vigilar.')],
  'idle-borroncito': [l('borroncito', '¡Ñam, tachones! ¿Tienes algún cuaderno viejo?', 'Ñam, ratllades! Tens algun quadern vell?')],
  'after-ending': [
    l('uni', '¡Hemos salvado Pradera Uno! Aún quedan criaturas por rescatar y gemas por ganar.', 'Hem salvat Pradera Un! Encara queden criatures per rescatar i gemmes per guanyar.'),
    l('uni', 'Y mira el cartel del camino: ¡ya se puede ir al Bosque de las Decenas!', 'I mira el cartell del camí: ja es pot anar al Bosc de les Desenes!'),
  ],

  // Bosque de las Decenas (docs/HISTORIA.md): números hasta 100.
  'forest-arrive': [
    l('uni', '¡Qué árboles tan altos! Aquí todo va de diez en diez: diez hojas, diez ramas, diez bellotas…', 'Quins arbres tan alts! Aquí tot va de deu en deu: deu fulles, deu branques, deu glans…'),
    l('uni', 'Pero algo lo ha enredado todo. Mira, ¡las lianas lo tapan todo de gris!', 'Però alguna cosa ho ha embolicat tot. Mira, les lianes ho tapen tot de gris!'),
  ],
  'olma-hello': [
    l('olma', '¡Hola! Soy Olma, la guardabosques. ¡Qué bien que hayas venido, {apodo}!', 'Hola! Soc l’Olma, la guardaboscos. Quina sort que hagis vingut, {apodo}!'),
    l('olma', 'El Gran Enredo ha mezclado las decenas con las unidades. Las criaturas ya no saben contar sus bellotas.', 'El Gran Embolic ha barrejat les desenes amb les unitats. Les criatures ja no saben comptar els glans.'),
    l('olma', 'Cada familia del bosque necesita un saco con justo sus bellotas. ¿Me ayudas a llenarlos?', 'Cada família del bosc necessita un sac amb just els seus glans. M’ajudes a omplir-los?'),
  ],
  'olma-path': [
    l('olma', '¡Tres sacos llenos! Pero mira: se hace de noche y los farolillos del claro están apagados.', 'Tres sacs plens! Però mira: es fa fosc i els fanalets de la clariana estan apagats.'),
    l('olma', 'Las crías del bosque no encuentran su madriguera. ¡El Gran Enredo ha liado lianas encima de los farolillos!', 'Les cries del bosc no troben el cau. El Gran Embolic ha embolicat lianes damunt dels fanalets!'),
    l('uni', 'Al lado hay criaturas enredadas. Si les devolvemos la chispa, ¡podremos encenderlos!', 'Al costat hi ha criatures embolicades. Si els tornem l’espurna, els podrem encendre!'),
  ],
  'olma-lanterns': [
    l('olma', '¡Todas las crías están en casa! Gracias, {apodo}.', 'Totes les cries són a casa! Gràcies, {apodo}.'),
    l('olma', 'Y mira: con luz se ve el camino al Árbol Hueco. Allí vive Cuco, el búho.', 'I mira: amb llum es veu el camí de l’Arbre Buit. Allà hi viu en Cuco, el mussol.'),
    l('uni', 'Cuco es el portero del Castillo de las Decenas. ¡Vamos a verle!', 'En Cuco és el porter del Castell de les Desenes. Anem a veure’l!'),
  ],
  'cuco-riddles': [
    l('cuco', '¡Uh-uh! ¿Quién viene? ¿Alguien que sabe calcular?', 'Uh-uh! Qui ve? Algú que sap calcular?'),
    l('cuco', 'Si resuelves tres acertijos, te abro el Árbol Hueco. Piensa despacio, que no hay prisa.', 'Si resols tres endevinalles, t’obro l’Arbre Buit. Pensa a poc a poc, que no hi ha pressa.'),
  ],
  'enredo-appears': [
    l('enredo', '¡Grrr! ¡Cuarenta y siete, setenta y cuatro, todo es lo mismo!', 'Grrr! Quaranta-set, setanta-quatre, tot és el mateix!'),
    l('uni', '¡No es lo mismo! Las decenas van delante y las unidades detrás. ¡Te lo enseñamos!', 'No és el mateix! Les desenes van davant i les unitats darrere. T’ho ensenyem!'),
  ],
  'enredo-shrinks': [l('enredo', '¡Eh! Cada cuenta bien hecha me deshace un nudo…', 'Eh! Cada compte ben fet em desfà un nus…')],
  'forest-finale': [
    l('ovillo', '¡Qué ligero me siento! Era un ovillo de lana y me enredé con todos los números.', 'Que lleuger que em sento! Era un cabdell de llana i em vaig embolicar amb tots els números.'),
    l('olma', 'Pues aquí te quedas, Ovillo. Nos ayudarás a contar bellotas de diez en diez.', 'Doncs aquí et quedes, Cabdell. Ens ajudaràs a comptar glans de deu en deu.'),
    l('uni', '¡El bosque vuelve a tener color, {apodo}! ¿Qué habrá más allá de los árboles?', 'El bosc torna a tenir color, {apodo}! Què hi haurà més enllà dels arbres?'),
  ],
  'forest-after-ending': [
    l('uni', '¡Bosque salvado! Mira el cartel del campamento: ¡ya se puede subir a los Montes de las Tablas!', 'Bosc salvat! Mira el cartell del campament: ja es pot pujar a les Muntanyes de les Taules!'),
    l('uni', 'Mientras, Olma, Cuco y Ovillo tienen encargos para ti.', 'Mentrestant, l’Olma, en Cuco i en Cabdell tenen encàrrecs per a tu.'),
  ],
  'idle-olma': [l('olma', 'Diez bellotas hacen una decena. ¡Así se cuenta en el bosque!', 'Deu glans fan una desena. Així es compta al bosc!')],
  'idle-cuco': [l('cuco', 'Uh-uh… Pensar despacio también es pensar bien.', 'Uh-uh… Pensar a poc a poc també és pensar bé.')],
  'idle-ovillo': [l('ovillo', '¡Ya no me enredo! Mira: cuatro decenas y siete unidades, cuarenta y siete.', 'Ja no m’embolico! Mira: quatre desenes i set unitats, quaranta-set.')],

  // Montes de las Tablas (docs/HISTORIA.md): las tablas de multiplicar.
  'mountain-arrive': [
    l('uni', '¡Qué frío! Los Montes de las Tablas. Aquí todo va a saltos: de dos en dos, de cinco en cinco.', 'Quin fred! Les Muntanyes de les Taules. Aquí tot va a salts: de dos en dos, de cinc en cinc.'),
    l('uni', 'Pero la nieve lo ha tapado todo de gris. Vamos a buscar el refugio.', 'Però la neu ho ha tapat tot de gris. Anem a buscar el refugi.'),
  ],
  'cima-hello': [
    l('cima', '¡Hola! Soy Cima y cuido este refugio. ¡Qué bien que hayas subido, {apodo}!', 'Hola! Soc la Cima i cuido aquest refugi. Quina sort que hagis pujat, {apodo}!'),
    l('cima', 'La puerta de la Fortaleza es de muelles. El Gran Alud la cerró de un portazo.', 'La porta de la Fortalesa és de molles. La Gran Allau la va tancar d’un cop de porta.'),
    l('cima', '¡Y los muelles salieron volando! Las criaturas los han cogido para saltar. Necesito tres.', 'I les molles van sortir volant! Les criatures les han agafat per saltar. Me’n calen tres.'),
    l('uni', 'Si les devolvemos la chispa, seguro que nos los dan. ¡Boing!', 'Si els tornem l’espurna, segur que ens les donen. Boing!'),
  ],
  'stones-climbed': [
    l('uni', '¡Arriba! Ahí está el paso de los cristales… y la madriguera de Eco, tapada de nieve.', 'A dalt! Aquí hi ha el pas dels cristalls… i el cau de l’Eco, tapat de neu.'),
    l('uni', 'Las marmotas se despiertan cuando los cristales brillan: así saben que es primavera. ¡Pero están apagados!', 'Les marmotes es desperten quan els cristalls brillen: així saben que és primavera. Però estan apagats!'),
    l('uni', 'Si encendemos los tres, Eco se despertará. ¡Vamos!', 'Si n’encenem tots tres, l’Eco es despertarà. Som-hi!'),
    l('uni', 'Y con las botas… quizá haya piedras altas en la pradera y en el bosque. ¡Habrá que mirar!', 'I amb les botes… potser hi ha pedres altes a la prada i al bosc. Caldrà mirar-ho!'),
  ],
  'ice-lit': [
    l('uni', '¡Los tres cristales brillan! Las marmotas salen a tomar el sol.', 'Els tres cristalls brillen! Les marmotes surten a prendre el sol.'),
    l('uni', 'Y en la madriguera grande se mueve algo… ¡Es Eco! Vamos a saludarla.', 'I al cau gran es mou alguna cosa… És l’Eco! Anem a saludar-la.'),
  ],
  'eco-riddles': [
    l('eco', '¡Hola, hola, hola! Soy Eco, la marmota. Todo lo que oigo… lo repito, repito, repito.', 'Hola, hola, hola! Soc l’Eco, la marmota. Tot el que sento… ho repeteixo, repeteixo, repeteixo.'),
    l('eco', 'Repetir es multiplicar: tres veces cuatro es cuatro más cuatro más cuatro. Resuelve mis acertijos y te abro la cueva.', 'Repetir és multiplicar: tres vegades quatre és quatre més quatre més quatre. Resol les meves endevinalles i t’obro la cova.'),
  ],
  'eco-opens': [
    l('eco', '¡Hola, hola, hola! Soy Eco. ¡Qué siesta tan larga, larga, larga!', 'Hola, hola, hola! Soc l’Eco. Quina migdiada tan llarga, llarga, llarga!'),
    l('eco', 'Gracias por despertarnos. Te abro mi cueva: sale arriba, a la cima.', 'Gràcies per despertar-nos. T’obro la meva cova: surt a dalt, al cim.'),
    l('eco', 'Allí está el Gran Alud. No es malo… solo rueda y rueda sin parar.', 'Allà hi ha la Gran Allau. No és dolenta… només rodola i rodola sense parar.'),
  ],
  'alud-appears': [
    l('alud', '¡BRRRUM! ¡Apartaos, que voy rodando y no sé parar!', 'BRRRUM! Aparteu-vos, que vaig rodolant i no sé parar!'),
    l('uni', '¡Te ayudamos a parar! Cada cuenta bien hecha te hará más pequeño.', "T'ajudem a parar! Cada compte ben fet et farà més petita."),
    l('alud', '¡Ya veremos! ¡Soy más grande que diez montañas!', 'Ja ho veurem! Soc més gran que deu muntanyes!'),
  ],
  'alud-shield': [
    l('uni', '¡Mira! El Gran Alud se ha hecho un escudo de rocas. Así no nos oye.', "Mira! La Gran Allau s'ha fet un escut de roques. Així no ens sent."),
    l('alud', '¡RUEDO, RUEDO! ¡Nadie sube hasta aquí!', 'RODOLO, RODOLO! Ningú no puja fins aquí!'),
    l('uni', 'Con las botas, sí. Sube por las piedras de saltos y el escudo se romperá.', 'Amb les botes, sí. Puja per les pedres de salts i l’escut es trencarà.'),
  ],
  'alud-shield-crack': [
    l('alud', '¿Eh? ¡Mi escudo tiene una grieta!', 'Eh? El meu escut té una esquerda!'),
    l('uni', '¡Una subida más y lo rompemos del todo!', 'Una pujada més i el trenquem del tot!'),
  ],
  'alud-shrinks': [l('alud', '¡Uy! Me estoy haciendo pequeño… y redondito.', "Ui! M'estic fent petita… i rodoneta.")],
  'mountain-finale': [
    l('bolita', '¡Uf, qué mareo! Era una bolita de nieve. Empecé a rodar y me hice enorme.', 'Uf, quin mareig! Era una boleta de neu. Vaig començar a rodolar i em vaig fer enorme.'),
    l('cima', 'Aquí arriba se está fresquito. Quédate en el refugio, Bolita.', "Aquí dalt s'hi està fresquet. Queda't al refugi, Boleta."),
    l('bolita', '¡Sí! Y ayudaré a contar copos: de diez en diez.', 'Sí! I ajudaré a comptar flocs: de deu en deu.'),
    l('uni', '¡Los Montes vuelven a brillar, {apodo}! Desde aquí arriba se ve todo Kalku.', "Les Muntanyes tornen a brillar, {apodo}! Des d'aquí dalt es veu tot Kalku."),
  ],
  'mountain-after-ending': [
    l('uni', '¡Hemos salvado los Montes de las Tablas! Pronto se abrirán más caminos.', "Hem salvat les Muntanyes de les Taules! Aviat s'obriran més camins."),
    l('uni', 'Mientras, Cima, Eco y Bolita tienen encargos para ti.', "Mentrestant, la Cima, l'Eco i la Boleta tenen encàrrecs per a tu."),
  ],
  'idle-cima': [l('cima', 'Cinco dedos en cada mano: dos manos, diez dedos. ¡Así cuento yo!', 'Cinc dits a cada mà: dues mans, deu dits. Així compto jo!')],
  'idle-eco': [l('eco', '¡Dos por tres, seis! ¡Seis! ¡Seis!', 'Dos per tres, sis! Sis! Sis!')],
  'idle-bolita': [l('bolita', '¡Ya no ruedo! Bueno… solo un poquito, de dos en dos.', 'Ja no rodolo! Bé… només una miqueta, de dos en dos.')],
  // Lago del Reparto (docs/HISTORIA.md): dividir, repartir a partes iguales.
  'lake-arrive': [
    l('uni', '¡Mira cuánta agua! Es el Lago del Reparto. Aquí todo se reparte a partes iguales.', "Mira quanta aigua! És l'Estany del Repartiment. Aquí tot es reparteix a parts iguals."),
    l('uni', 'Pero el agua da vueltas y vueltas… Vamos a buscar el muelle.', 'Però l’aigua dona voltes i voltes… Anem a buscar el moll.'),
  ],
  'remo-hello': [
    l('remo', '¡Hola! Soy Remo, el barquero. Llevo peces a todas las orillas: a cada una, lo mismo.', 'Hola! Soc en Remo, el barquer. Porto peixos a totes les vores: a cadascuna, el mateix.'),
    l('remo', 'Pero el Gran Remolino lo revuelve todo y me ha roto la cesta. Sin cesta, no puedo repartir.', 'Però el Gran Remolí ho remena tot i m’ha trencat la cistella. Sense cistella, no puc repartir.'),
    l('remo', 'Las criaturas se han llevado mis mimbres para hacerse nidos en las islas. Necesito tres.', 'Les criatures s’han endut els meus vims per fer-se nius a les illes. En necessito tres.'),
  ],
  'sluices-open': [
    l('uni', '¡Compuertas abiertas! El agua corre hacia la cala… pero está a oscuras.', 'Comportes obertes! L’aigua corre cap a la cala… però és a les fosques.'),
    l('remo', '¡Ay! Nácar salió a buscar conchas, y el remolino apagó los farolillos. ¡Se ha perdido en el lago!', 'Ai! La Nàcar va sortir a buscar petxines, i el remolí va apagar els fanalets. S’ha perdut a l’estany!'),
    l('uni', 'Si encendemos los farolillos, verá la orilla. ¡Vamos!', 'Si encenem els fanalets, veurà la vora. Som-hi!'),
    l('uni', 'Y con la cesta… quizá haya compuertas escondidas en el bosque y en los montes.', 'I amb la cistella… potser hi ha comportes amagades al bosc i a les muntanyes.'),
  ],
  'lake-lit': [
    l('nacar', '¡Ya estoy en la orilla! Gracias, {apodo}. ¡Qué miedo daba el lago a oscuras!', 'Ja soc a la vora! Gràcies, {apodo}. Quina por que feia l’estany a les fosques!'),
    l('uni', 'Nácar vive en una gruta junto al agua. ¡Vamos a acompañarla!', 'La Nàcar viu en una gruta vora l’aigua. Anem a acompanyar-la!'),
  ],
  'nacar-riddles': [
    l('nacar', '¡Hola! Soy Nácar. Me encantan los acertijos… y las conchas brillantes.', 'Hola! Soc la Nàcar. M’encanten les endevinalles… i les petxines brillants.'),
    l('nacar', 'Repartir es dividir: doce conchas entre tres amigos, cuatro para cada uno. Resuelve mis acertijos y te abro la gruta.', 'Repartir és dividir: dotze petxines entre tres amics, quatre per a cadascun. Resol les meves endevinalles i t’obro la gruta.'),
  ],
  'nacar-opens': [
    l('nacar', 'Esta es mi gruta. ¡Te la abro: tiene un cofre precioso!', 'Aquesta és la meva gruta. Te l’obro: té un cofre preciós!'),
    l('nacar', 'Por la gruta se llega al remolino. Allí está el Gran Remolino.', 'Per la gruta s’arriba al remolí. Allà hi ha el Gran Remolí.'),
    l('nacar', 'No es malo… solo da vueltas y no sabe parar.', 'No és dolent… només dona voltes i no sap parar.'),
  ],
  'remolino-appears': [
    l('remolino', '¡FIUUUM! ¡Vueltas y más vueltas! ¡Todo para mí y nada para nadie!', 'FIUUUM! Voltes i més voltes! Tot per a mi i res per a ningú!'),
    l('uni', '¡Repartir es mejor! Cada cuenta bien hecha te hará más pequeño.', 'Repartir és millor! Cada compte ben fet et farà més petit.'),
    l('remolino', '¡Ya veremos! ¡Soy el remolino más grande del mundo!', 'Ja ho veurem! Soc el remolí més gran del món!'),
  ],
  'remolino-shield': [
    l('uni', '¡Mira! El Gran Remolino ha cerrado dos compuertas a su alrededor. Así no podemos llegar.', 'Mira! El Gran Remolí ha tancat dues comportes al seu voltant. Així no hi podem arribar.'),
    l('remolino', '¡GIRO, GIRO! ¡Nadie pasa!', 'GIRO, GIRO! Ningú no passa!'),
    l('uni', 'Con la cesta, sí. Reparte bien los peces y las compuertas se abrirán.', 'Amb la cistella, sí. Reparteix bé els peixos i les comportes s’obriran.'),
  ],
  'remolino-shield-crack': [
    l('remolino', '¿Eh? ¡Se me ha abierto una compuerta!', "Eh? Se m'ha obert una comporta!"),
    l('uni', '¡Un reparto más y llegamos hasta él!', 'Un repartiment més i hi arribem!'),
  ],
  'remolino-shrinks': [l('remolino', '¡Uy! Me estoy haciendo pequeño… y ya no giro tan deprisa.', "Ui! M'estic fent petit… i ja no giro tan de pressa.")],
  'lake-finale': [
    l('rizo', '¡Uf, qué mareo! Era una onda pequeñita. Empecé a girar y no supe parar.', 'Uf, quin mareig! Era una ona petitona. Vaig començar a girar i no vaig saber parar.'),
    l('remo', 'En el muelle hay sitio para todos. Quédate con nosotros, Rizo.', 'Al moll hi ha lloc per a tothom. Queda’t amb nosaltres, Ris.'),
    l('rizo', '¡Sí! Y ayudaré a repartir: a cada orilla, lo mismo.', 'Sí! I ajudaré a repartir: a cada vora, el mateix.'),
    l('uni', '¡El lago vuelve a brillar, {apodo}! Ahora todo se reparte bien.', "L'estany torna a brillar, {apodo}! Ara tot es reparteix bé."),
  ],
  'lake-after-ending': [
    l('uni', '¡Hemos salvado el Lago del Reparto! Pronto se abrirán más caminos.', "Hem salvat l'Estany del Repartiment! Aviat s'obriran més camins."),
    l('uni', 'Mientras, Remo, Nácar y Rizo tienen encargos para ti.', 'Mentrestant, en Remo, la Nàcar i en Ris tenen encàrrecs per a tu.'),
  ],
  'idle-remo': [l('remo', 'Doce peces en tres barcas: cuatro en cada una. ¡Así reparto yo!', 'Dotze peixos en tres barques: quatre a cadascuna. Així reparteixo jo!')],
  'idle-nacar': [l('nacar', 'Si sobran conchas, me las guardo para el próximo acertijo.', "Si sobren petxines, me les guardo per a la propera endevinalla.")],
  'idle-rizo': [l('rizo', '¡Ya no giro! Bueno… solo un poquito, y a partes iguales.', 'Ja no giro! Bé… només una mica, i a parts iguals.')],
  'bruno-bridge': [
    l('bruno', '¡Ay, ay! Al otro lado del río está el Castillo de las Sumas, y el puente tiene cinco huecos.', 'Ai, ai! A l’altra banda del riu hi ha el Castell de les Sumes, i el pont té cinc forats.'),
    l('bruno', 'Han sido los Tachones, la banda del Borrón: son de goma y se han comido los tablones.', 'Han estat els Ratllots, la colla del Borrón: són de goma i s’han menjat els taulons.'),
    l('bruno', 'Me quedan tablones de muchos largos. Cada hueco mide un número: elige tablones que sumen justo eso.', 'Em queden taulons de molts llargs. Cada forat mesura un número: tria taulons que sumin just això.'),
    l('uni', '¡Hay muchas formas de cerrar cada hueco! Vale cualquiera que sume justo lo que falta.', 'Hi ha moltes maneres de tancar cada forat! Val qualsevol que sumi just el que falta.'),
  ],
  'bridge-tachon': [
    l('uni', '¡Mira! El Tachón que estaba sentado en el hueco se ha caído al agua. ¡Plof!', 'Mira! El Ratllot que seia al forat ha caigut a l’aigua. Plof!'),
    l('tachon', '¡Glub! ¡Me voy, me voy! ¡Se lo diré al Capitán!', 'Glub! Me’n vaig, me’n vaig! Ho diré al Capità!'),
  ],
  'bridge-twist': [
    l('bruno', 'Último hueco… y me quedan muy pocos tablones. Solo hay una forma de cerrarlo.', 'Últim forat… i em queden molt pocs taulons. Només hi ha una manera de tancar-lo.'),
    l('uni', 'Piensa con calma: ¿qué tablones suman justo lo que falta?', 'Pensa amb calma: quins taulons sumen just el que falta?'),
  ],
  'pedrolo-castle': [
    l('pedrolo', 'Grrr… Soy Pedrolo, el portero del Castillo de las Sumas.', 'Grrr… Soc en Pedrolo, el porter del Castell de les Sumes.'),
    l('pedrolo', 'El Borrón escondió una campana del reloj aquí dentro. La guarda la Guardiana Aina.', 'El Borrón va amagar una campana del rellotge aquí dins. La guarda la Guardiana Aina.'),
    l('pedrolo', 'Dentro hay cuatro salas, y cada una te da una llave. Con las cuatro, Aina te recibe en el trono.', 'A dins hi ha quatre sales, i cadascuna et dona una clau. Amb les quatre, l’Aina et rep al tron.'),
    l('pedrolo', 'Grrr… Consejo de piedra: cuando Aina coja carrerilla, ponte el escudo. ¡Y aguanta firme!', 'Grrr… Consell de pedra: quan l’Aina agafi embranzida, posa’t l’escut. I aguanta ferm!'),
  ],
  'aina-throne': [
    l('aina', 'Soy Aina, Guardiana del Castillo de las Sumas. Has ganado las cuatro llaves.', 'Soc l’Aina, Guardiana del Castell de les Sumes. Has guanyat les quatre claus.'),
    l('aina', 'Ahora, un duelo. Si me ganas, la campana es tuya. ¡En guardia!', 'Ara, un duel. Si em guanyes, la campana és teva. En guàrdia!'),
  ],
  'aina-phase': [
    l('aina', '¡Uy! Sumas muy bien. Ahora voy en serio.', 'Uix! Sumes molt bé. Ara vaig de debò.'),
  ],
  'aina-bell': [
    l('aina', '¡Bien hecho! Aquí tienes el Sello de la Suma y la primera campana.', 'Ben fet! Aquí tens el Segell de la Suma i la primera campana.'),
    l('aina', 'Y un poder: con el tablón cruzarás los huecos pequeños del río. Toma también la Varita de Tiza.', 'I un poder: amb el tauló creuaràs els forats petits del riu. Té també la Vareta de Guix.'),
    l('uni', '¡La campana ya vuela hacia la torre del reloj! Vamos al pueblo a oírla.', 'La campana ja vola cap a la torre del rellotge! Anem al poble a sentir-la.'),
  ],
  'tecla-trufa': [
    l('tecla', '¿Oyes, {apodo}? ¡La primera campana vuelve a sonar!', 'Ho sents, {apodo}? La primera campana torna a sonar!'),
    l('tecla', 'Pero tengo un disgusto: los Tachones se han llevado a Trufa, mi criatura glotona.', 'Però tinc un disgust: els Ratllots s’han endut la Trufa, la meva criatura golafre.'),
    l('tecla', 'Sin Trufa, que se come las zarzas, ha crecido una muralla de zarzas delante de la Torre de las Restas.', 'Sense la Trufa, que es menja els esbarzers, ha crescut una muralla d’esbarzers davant de la Torre de les Restes.'),
    l('uni', 'Lina conoce la cueva donde se esconden los Tachones. ¡Vamos a buscarla!', 'La Lina coneix la cova on s’amaguen els Ratllots. Anem a buscar-la!'),
  ],
  'trufa-freed': [
    l('lina', '¡Mira, ahí está Trufa, atada con una goma!', 'Mira, allà hi ha la Trufa, lligada amb una goma!'),
    l('capitan-tachon', '¡Grrr! ¡Mi cueva iluminada! ¡Tachones, retirada!', 'Grrr! La meva cova il·luminada! Ratllots, retirada!'),
    l('trufa', '¡Ñam, ñam! ¡Gracias! Tengo muchísima hambre…', 'Nyam, nyam! Gràcies! Tinc moltíssima gana…'),
    l('lina', 'Trufa come zarzas. ¡Vamos a la muralla de la torre!', 'La Trufa menja esbarzers. Anem a la muralla de la torre!'),
  ],
  'brambles-twist': [
    l('trufa', '¡Última capa! Pero quedan poquitas zarzas… Solo hay una forma de llenarme justo.', 'Última capa! Però queden poquets esbarzers… Només hi ha una manera d’omplir-me just.'),
  ],
  'brambles-gone': [
    l('trufa', '¡Ñam! ¡Qué rico! Ya no queda ni una zarza.', 'Nyam! Que bo! Ja no queda ni un esbarzer.'),
    l('lina', '¡Ahí está la Torre de las Restas! Te espero en la puerta.', 'Allà hi ha la Torre de les Restes! T’espero a la porta.'),
    l('uni', 'Y Trufa se viene con nosotros: si vemos más zarzas, ¡se las come!', 'I la Trufa ve amb nosaltres: si veiem més esbarzers, se’ls menja!'),
  ],
  'lina-tower': [
    l('lina', 'Esta es la Torre de las Restas. La guarda Quito, un caballero que siempre quiere quitar algo.', 'Aquesta és la Torre de les Restes. La guarda en Quito, un cavaller que sempre vol treure alguna cosa.'),
    l('lina', 'Guarda la segunda campana. Para llegar a él hacen falta cuatro llaves.', 'Guarda la segona campana. Per arribar-hi calen quatre claus.'),
    l('lina', 'Truco de exploradora: cuando Quito cargue, ponte el escudo. ¡Como en la cueva cuando caen piedras!', 'Truc d’exploradora: quan en Quito carregui, posa’t l’escut. Com a la cova quan cauen pedres!'),
  ],
  'quito-throne': [
    l('quito', '¡Alto! Soy Quito, Guardián de la Torre de las Restas. A todo le quito algo.', 'Alto! Soc en Quito, Guardià de la Torre de les Restes. A tot li trec alguna cosa.'),
    l('quito', 'Si me ganas, te devuelvo la campana. ¡En guardia!', 'Si em guanyes, et torno la campana. En guàrdia!'),
  ],
  'quito-phase': [
    l('quito', '¡Me has quitado la mitad de la fuerza! Ahora verás.', 'M’has tret la meitat de la força! Ara veuràs.'),
  ],
  'quito-bell': [
    l('quito', '¡Bien restado! Toma el Sello de la Resta y la segunda campana.', 'Ben restat! Té el Segell de la Resta i la segona campana.'),
    l('quito', 'Y un poder: quitar los bloques de piedra que tapan caminos. Y toma la Goma de Quito.', 'I un poder: treure els blocs de pedra que tapen camins. I té la Goma d’en Quito.'),
    l('uni', '¡Dos campanas! Ahora sí: el Gran Borrón nos espera en el claro del este.', 'Dues campanes! Ara sí: el Gran Borrón ens espera a la clariana de l’est.'),
  ],
  'idle-trufa': [
    l('trufa', '¡Ñam! ¿Hay más zarzas por ahí?', 'Nyam! Hi ha més esbarzers per aquí?'),
  ],
  'cuco-castle': [
    l('cuco', '¡Uh-uh! Soy Cuco, el portero del Castillo de las Decenas. Te abro mi árbol: ¡tiene un cofre!', 'Uh-uh! Soc en Cuco, el porter del Castell de les Desenes. T’obro el meu arbre: té un cofre!'),
    l('cuco', 'En el castillo está Decimón, que guarda la tercera campana. Con cuatro llaves llegarás a él.', 'Al castell hi ha en Decimó, que guarda la tercera campana. Amb quatre claus hi arribaràs.'),
    l('cuco', '¡Uh-uh! Cuando Decimón cargue, ponte el escudo. Los búhos lo vemos venir desde lejos… ¡y tú también!', 'Uh-uh! Quan en Decimó carregui, posa’t l’escut. Els mussols ho veiem venir de lluny… i tu també!'),
  ],
  'decimon-throne': [
    l('decimon', '¡Diez, veinte, treinta! Soy Decimón, Guardián del Castillo de las Decenas.', 'Deu, vint, trenta! Soc en Decimó, Guardià del Castell de les Desenes.'),
    l('decimon', 'Gáname y la campana es tuya. ¡En guardia!', 'Guanya’m i la campana és teva. En guàrdia!'),
  ],
  'decimon-phase': [
    l('decimon', '¡Uf! Has llegado a la segunda decena. ¡Sigo!', 'Uf! Has arribat a la segona desena. Continuo!'),
  ],
  'decimon-bell': [
    l('decimon', '¡Bien contado! Toma el Sello de las Decenas y la tercera campana.', 'Ben comptat! Té el Segell de les Desenes i la tercera campana.'),
    l('decimon', 'Y un poder: la cuerda de nudos, para cruzar entre los árboles. Y la Lupa de las Cifras.', 'I un poder: la corda de nusos, per creuar entre els arbres. I la Lupa de les Xifres.'),
    l('uni', '¡La campana vuela hasta Pradera Uno! Ahora, a buscar al Gran Enredo.', 'La campana vola fins a Pradera Un! Ara, anem a buscar el Gran Embolic.'),
  ],
  'cima-fortress': [
    l('cima', '¡Tres muelles! Los pongo en la puerta y… ¡boing! La Fortaleza de las Tablas está abierta.', 'Tres molles! Les poso a la porta i… boing! La Fortalesa de les Taules és oberta.'),
    l('cima', 'Dentro está Multina, que guarda la cuarta campana… y las botas de saltos.', 'A dins hi ha la Multina, que guarda la quarta campana… i les botes de salts.'),
    l('cima', 'Consejo de montaña: cuando Multina cargue, ponte el escudo. ¡Como cuando cae nieve del tejado!', 'Consell de muntanya: quan la Multina carregui, posa’t l’escut. Com quan cau neu de la teulada!'),
  ],
  'multina-throne': [
    l('multina', '¡Dos por dos, cuatro! Soy Multina, Guardiana de la Fortaleza de las Tablas.', 'Dos per dos, quatre! Soc la Multina, Guardiana de la Fortalesa de les Taules.'),
    l('multina', 'Gáname y te llevas la campana y las botas. ¡En guardia!', 'Guanya’m i t’emportes la campana i les botes. En guàrdia!'),
  ],
  'multina-phase': [
    l('multina', '¡Uy! Me has multiplicado el cansancio. ¡Sigo!', 'Uix! M’has multiplicat el cansament. Continuo!'),
  ],
  'multina-bell': [
    l('multina', '¡Bien multiplicado! El Sello de las Tablas y la cuarta campana son tuyos.', 'Ben multiplicat! El Segell de les Taules i la quarta campana són teus.'),
    l('multina', 'Su poder son las botas de saltos. Y llévate también mi Tambor de las Tablas.', 'El seu poder són les botes de salts. I emporta’t també el meu Tambor de les Taules.'),
    l('uni', '¡Botas nuevas! Vamos a enseñárselas a Cima.', 'Botes noves! Anem a ensenyar-les a la Cima.'),
  ],
  'remo-palace': [
    l('remo', '¡Tres mimbres! Con ellos abro la puerta del Palacio del Reparto.', 'Tres vims! Amb ells obro la porta del Palau del Repartiment.'),
    l('remo', 'Dentro está Mitad, que guarda la quinta campana… y la cesta del reparto.', 'A dins hi ha la Meitat, que guarda la cinquena campana… i la cistella del repartiment.'),
    l('remo', 'Consejo de barquero: cuando Mitad cargue, ponte el escudo. ¡Como cuando viene una ola grande!', 'Consell de barquer: quan la Meitat carregui, posa’t l’escut. Com quan ve una onada grossa!'),
  ],
  'mitad-throne': [
    l('mitad', '¡A cada uno, lo mismo! Soy Mitad, Guardiana del Palacio del Reparto.', 'A cadascú, el mateix! Soc la Meitat, Guardiana del Palau del Repartiment.'),
    l('mitad', 'Gáname y te llevas la campana y la cesta. ¡En guardia!', 'Guanya’m i t’emportes la campana i la cistella. En guàrdia!'),
  ],
  'mitad-phase': [
    l('mitad', '¡Me has dejado a la mitad! ¡Sigo!', 'M’has deixat a la meitat! Continuo!'),
  ],
  'mitad-bell': [
    l('mitad', '¡Bien repartido! El Sello del Reparto y la quinta campana son tuyos.', 'Ben repartit! El Segell del Repartiment i la cinquena campana són teus.'),
    l('mitad', 'Su poder es la cesta del reparto. Y llévate el Paraguas de Gotas.', 'El seu poder és la cistella del repartiment. I emporta’t el Paraigua de Gotes.'),
    l('uni', '¡Remo nos espera en el muelle!', 'En Remo ens espera al moll!'),
  ],
  // 10 dic 2026 (docs/MISIONES-3.md): frases a mitad de las misiones y escenas de para quién es cada una.
  'lantern-one': [
    l('uni', '¡Mira! Una cría ve su madriguera y se mete dentro. ¡Ya está en casa!', 'Mira! Una cria veu el seu cau i s’hi fica. Ja és a casa!'),
  ],
  'lantern-two': [
    l('uni', '¡Otra cría a casa! Solo queda un farolillo.', 'Una altra cria a casa! Només queda un fanalet.'),
  ],
  'springs-one': [
    l('uni', '¡Boing, boing, boing! Saltaba de dos en dos: tres saltos, ¡seis! Y nos ha dado su muelle.', 'Boing, boing, boing! Saltava de dos en dos: tres salts, sis! I ens ha donat la seva molla.'),
  ],
  'springs-two': [
    l('uni', '¡Otro muelle! Con este se saltaba de cinco en cinco: cinco, diez, quince… ¡Solo falta uno!', 'Una altra molla! Amb aquesta se saltava de cinc en cinc: cinc, deu, quinze… Només en falta una!'),
  ],
  'cima-stones': [
    l('cima', '¡Qué botas! Con ellas subes los saltos de piedra, de dos en dos o de cinco en cinco.', 'Quines botes! Amb elles puges els salts de pedra, de dos en dos o de cinc en cinc.'),
    l('cima', 'Arriba del paso viven Eco y las marmotas. Desde el alud no he sabido nada de ellas.', 'Dalt del pas hi viuen l’Eco i les marmotes. Des de l’allau no n’he sabut res.'),
    l('uni', '¡Subimos a ver si están bien!', 'Pugem a veure si estan bé!'),
  ],
  'ice-one': [
    l('uni', '¡Mira! Una marmota ha sacado el hocico de la nieve… ¡y ha bostezado!', 'Mira! Una marmota ha tret el morro de la neu… i ha badallat!'),
  ],
  'ice-two': [
    l('uni', '¡Otra marmota despierta! Se frota los ojos: «¿Ya es primavera?».', 'Una altra marmota desperta! Es frega els ulls: «Ja és primavera?».'),
  ],
  'reeds-one': [
    l('uni', '¡Un mimbre! Y mira: la criatura reparte sus peces con su hermano. ¡Tres y tres!', 'Un vim! I mira: la criatura reparteix els peixos amb el seu germà. Tres i tres!'),
  ],
  'reeds-two': [
    l('uni', '¡Otro mimbre! Ahora se hace el nido con hierba. ¡Solo falta uno!', 'Un altre vim! Ara es fa el niu amb herba. Només en falta un!'),
  ],
  'remo-sluices': [
    l('remo', '¡La cesta del reparto! Con ella podemos abrir las compuertas del muelle.', 'La cistella del repartiment! Amb ella podem obrir les comportes del moll.'),
    l('remo', 'Cada compuerta se abre repartiendo peces a partes iguales. Así el agua llegará a la cala.', 'Cada comporta s’obre repartint peixos a parts iguals. Així l’aigua arribarà a la cala.'),
    l('uni', '¡Vamos a repartir!', 'Anem a repartir!'),
  ],
  'lake-one': [
    l('uni', '¡Mira, allí! Una cabecita en el agua… ¡Es Nácar! Ya ve una luz.', 'Mira, allà! Un caparró a l’aigua… És la Nàcar! Ja veu una llum.'),
  ],
  'lake-two': [
    l('nacar', '¡Ya casi llego! ¡Un farolillo más, por favor!', 'Ja gairebé hi soc! Un fanalet més, si us plau!'),
  ],
  'bruno-bike': [
    l('bruno', '¡{apodo}! Con los tablones que sobraron del puente te he hecho una cosa…', '{apodo}! Amb els taulons que van sobrar del pont t’he fet una cosa…'),
    l('bruno', '¡Una bici! Para que vayas más rápido por todo Kalku.', 'Una bici! Perquè vagis més de pressa per tot Kalku.'),
    l('uni', '¡Qué chula! ¡Gracias, Bruno!', 'Que xula! Gràcies, Bruno!'),
  ],
};

export function characterName(id: CharacterId): Localized {
  return CHARACTERS.find((c) => c.id === id)?.name ?? { es: '', ca: '' };
}

/** Pone el apodo en `{apodo}`. Si no hay apodo, «Calculista». */
export function fillText(text: string, nickname: string | undefined, locale: 'es' | 'ca'): string {
  // «Calculista» se dice igual en los dos idiomas.
  const name = nickname && nickname.trim() !== '' ? nickname.trim() : locale === 'ca' ? 'Calculista' : 'Calculista';
  return text.split('{apodo}').join(name);
}

/** Retrato (de `@kalku/art`) de cada personaje. El narrador no tiene. */
export const PORTRAITS_BY_CHARACTER: Readonly<Record<CharacterId, PortraitId | undefined>> = {
  narrator: undefined,
  uni: 'uni',
  tecla: 'tecla',
  bruno: 'bruno',
  lina: 'lina',
  pedrolo: 'pedrolo',
  borron: 'borron',
  borroncito: 'borroncito',
  olma: 'olma',
  cuco: 'cuco',
  enredo: 'enredo',
  ovillo: 'ovillo',
  cima: 'cima',
  eco: 'eco',
  alud: 'alud',
  bolita: 'bolita',
  remo: 'remo',
  nacar: 'nacar',
  remolino: 'remolino',
  rizo: 'rizo',
  aina: 'aina',
  quito: 'quito',
  decimon: 'decimon',
  multina: 'multina',
  mitad: 'mitad',
  trufa: 'trufa',
  nora: 'nora',
  tachon: 'tachon',
  'capitan-tachon': 'capitan-tachon',
};

/**
 * Tramo de la historia (docs/JUEGO-SIN-FIN.md §1): `young` = «Brote» (5–8
 * años), `older` = «Aventura» (8–12). Solo cambia el tono, nunca las mates.
 */
export type Band = 'young' | 'older';

export const BANDS: readonly Band[] = ['young', 'older'];

/** Curso escolar: 0 = Infantil 5 años, 1–6 = Primaria. */
export const GRADES: readonly number[] = [0, 1, 2, 3, 4, 5, 6];

/** Tramo que le toca a un curso: hasta 2.º, «Brote»; desde 3.º, «Aventura». */
export function bandForGrade(grade: number): Band {
  return grade >= 3 ? 'older' : 'young';
}
