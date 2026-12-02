import type { PortraitId } from '@kalku/art';
import type { Localized } from '@kalku/exercises';

/**
 * Diálogos de la historia de Pradera Uno, como datos (guion en docs/HISTORIA.md).
 * Cada escena es una lista de globos: quién habla y qué dice, en castellano y
 * catalán. `{apodo}` se cambia por el apodo del niño (nunca su nombre real).
 * Frases cortas: se leen en voz alta.
 */
export type CharacterId = 'narrator' | 'uni' | 'tecla' | 'bruno' | 'lina' | 'pedrolo' | 'borron' | 'borroncito' | 'olma' | 'cuco' | 'enredo' | 'ovillo' | 'cima' | 'eco' | 'alud' | 'bolita' | 'remo' | 'nacar' | 'remolino' | 'rizo';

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
];

export interface DialogLine {
  who: CharacterId;
  text: Localized;
}

export type SceneId =
  | 'prologue'
  | 'cold-open-wake'
  | 'cold-open-hit'
  | 'cold-open-eaten'
  | 'cold-open-rescue'
  | 'uni-hello'
  | 'tecla-training'
  | 'tecla-training-done'
  | 'first-battle-tip'
  | 'first-battle-hit'
  | 'first-battle-rescue'
  | 'first-rescue-done'
  | 'bruno-planks'
  | 'bruno-fixes'
  | 'lina-cave'
  | 'lina-light'
  | 'pedrolo-riddles'
  | 'pedrolo-opens'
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
  | 'cuco-opens'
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
  | 'cima-boots'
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
  | 'remo-basket'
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
  | 'idle-rizo';

const l = (who: CharacterId, es: string, ca: string): DialogLine => ({ who, text: { es, ca } });

export const SCENES: Readonly<Record<SceneId, readonly DialogLine[]>> = {
  // El primer minuto: dos viñetas y, enseguida, el duelo contra el Borrón (PrologueScene).
  prologue: [
    l('narrator', 'Esto es Kalku, un mundo que funciona con números.', 'Això és Kalku, un món que funciona amb números.'),
    l(
      'narrator',
      'Pero esta noche ha llegado el Gran Borrón, una nube de goma de borrar… ¡y se está comiendo los números!',
      'Però aquesta nit ha arribat el Gran Borrón, un núvol de goma d’esborrar… i s’està menjant els números!',
    ),
  ],
  'cold-open-wake': [
    l('uni', '¡Eh, tú! ¡Despierta! ¡El Borrón se está comiendo el pueblo!', 'Ei, tu! Desperta! El Borrón s’està menjant el poble!'),
    l('borron', '¡Ñam, ñam! ¡Qué números tan ricos!', 'Nyam, nyam! Quins números més bons!'),
    l('uni', 'Soy Uni. ¡Rápido, lánzale una chispa! Las chispas salen de las cuentas bien hechas.', 'Soc la Uni. Ràpid, llança-li una espurna! Les espurnes surten dels comptes ben fets.'),
  ],
  'cold-open-hit': [
    l('borron', '¿Una chispa? ¡ÑAM! ¡Gracias por el postre!', 'Una espurna? NYAM! Gràcies per les postres!'),
    l('uni', '¡Has acertado! Pero… ¡se la ha comido! ¡Lánzale otra, más fuerte!', 'Ho has encertat! Però… se l’ha menjada! Llança-li’n una altra, més forta!'),
  ],
  'cold-open-eaten': [
    l('borron', '¡Más, más! ¡Cuantas más chispas me lanzas, más grande me hago!', 'Més, més! Com més espurnes em llances, més gran em faig!'),
    l('borron', 'Y ahora… ¡a BORRAR!', 'I ara… a ESBORRAR!'),
    l('uni', '¡Agárrate fuerte!', 'Agafa’t fort!'),
  ],
  'cold-open-rescue': [
    l('tecla', '¡Fuera de aquí, Borrón!', 'Fora d’aquí, Borrón!'),
    l('borron', 'Grrr… ¡Volveré a por más números!', 'Grrr… Tornaré a buscar més números!'),
    l('tecla', 'Has acertado las dos cuentas. ¡Qué valiente!', 'Has encertat els dos comptes. Quina valentia!'),
    l('tecla', 'Pero contra el Borrón, una chispa sola no basta. Hace falta un Calculista. Mañana te enseño.', 'Però contra el Borrón, una espurna sola no n’hi ha prou. Cal un Calculista. Demà t’ensenyo.'),
    l(
      'narrator',
      'A la mañana siguiente, el pueblo estaba gris y las criaturas, sin su chispa, se escondían asustadas.',
      'L’endemà al matí, el poble era gris i les criatures, sense la seva espurna, s’amagaven espantades.',
    ),
  ],
  'uni-hello': [
    l('uni', '¡Buenos días! ¡Por fin te despiertas! Anoche estuviste genial.', 'Bon dia! Per fi et despertes! Ahir a la nit vas estar genial.'),
    l('uni', 'Con tanto gris casi no te veo. ¿Cómo eres?', 'Amb tant de gris gairebé no et veig. Com ets?'),
  ],
  'tecla-training': [
    l('tecla', '¡{apodo}! Qué alegría verte de pie. Anoche le plantaste cara al Borrón.', "{apodo}! Quina alegria veure't en peu. Ahir a la nit vas plantar cara al Borrón."),
    l('tecla', 'Tus chispas son buenas, pero pequeñas. Para devolver los números hacen falta chispas de Calculista.', 'Les teves espurnes són bones, però petites. Per tornar els números calen espurnes de Calculista.'),
    l('tecla', 'Vamos a entrenar. Resuelve mis cuentas sin prisa: aquí no se puede fallar.', 'Entrenem. Resol els meus comptes sense pressa: aquí no es pot fallar.'),
  ],
  'tecla-training-done': [
    l('tecla', '¡Qué buena puntería! Ya sé por dónde tienes que empezar.', 'Quina bona punteria! Ja sé per on has de començar.'),
    l('tecla', 'Escucha… En la hierba alta hay un Sumus Brote asustado. ¿Le ayudas?', 'Escolta… A l’herba alta hi ha un Sumus Brot espantat. L’ajudes?'),
    l('uni', '¡Vamos! Yo te enseño cómo se hace.', 'Som-hi! Jo t’ensenyo com es fa.'),
  ],
  'first-battle-tip': [
    l('uni', '¡Está gris: ha perdido su chispa! Toca «Suma» y resuelve la cuenta.', 'Està gris: ha perdut la seva espurna! Toca «Suma» i resol el compte.'),
    l('uni', 'Mira el bocadillo: te dice lo que hará. Si va a atacar, perderás un corazón. ¡Con el Escudo lo paras!', 'Mira la bafarada: et diu què farà. Si atacarà, perdràs un cor. Amb l’Escut l’atures!'),
    l('uni', 'Si te equivocas, no pasa nada: te doy una pista y lo vuelves a intentar.', 'Si t’equivoques, no passa res: et dono una pista i ho tornes a provar.'),
  ],
  'first-battle-hit': [
    l('uni', '¡Mira, ya recupera el color! Sigue así.', 'Mira, ja recupera el color! Continua així.'),
  ],
  'first-battle-rescue': [
    l('uni', '¡Ya casi brilla! Toca «Rescatar», resuelve la cuenta y se vendrá con nosotros.', 'Ja gairebé brilla! Toca «Rescatar», resol el compte i vindrà amb nosaltres.'),
  ],
  'first-rescue-done': [
    l('uni', '¡Lo has conseguido! Ya tenemos un amigo más.', 'Ho has aconseguit! Ja tenim un amic més.'),
    l('tecla', '¿Lo ves? Ya ha vuelto un poco de color al pueblo.', 'Ho veus? Ja ha tornat una mica de color al poble.'),
    l('tecla', 'Bruno, el carpintero, está muy triste junto al río. Ve a verle, por favor.', 'En Bruno, el fuster, està molt trist vora el riu. Ves a veure’l, si us plau.'),
  ],
  'bruno-planks': [
    l('bruno', '¡Ay, ay, ay! El Borrón se comió los números del puente y se ha caído.', 'Ai, ai, ai! El Borrón es va menjar els números del pont i ha caigut.'),
    l('bruno', 'Y unas criaturas traviesas se han llevado mis tres tablones.', "I unes criatures entremaliades s'han endut els meus tres taulons."),
    l('bruno', 'Si les devuelves la chispa, seguro que te los dan. ¡Busca en la hierba alta!', 'Si els tornes l’espurna, segur que te’ls donen. Busca a l’herba alta!'),
  ],
  'bruno-fixes': [
    l('bruno', '¡Mis tres tablones! Gracias, {apodo}.', 'Els meus tres taulons! Gràcies, {apodo}.'),
    l('bruno', 'Uno, más otro, más otro… ¡tres! El puente vuelve a sostenerse.', 'Un, més un altre, més un altre… tres! El pont torna a aguantar-se.'),
    l('uni', '¡Al otro lado hay un cofre! Y mira… vuelve el color.', 'A l’altre costat hi ha un cofre! I mira… torna el color.'),
    l('uni', 'Lina, la exploradora, nos espera en la cueva.', 'La Lina, l’exploradora, ens espera a la cova.'),
  ],
  'lina-cave': [
    l('lina', '¡Hola! Soy Lina. Quiero explorar la cueva, pero está oscurísima.', 'Hola! Soc la Lina. Vull explorar la cova, però està foscíssima.'),
    l('lina', 'El Borrón apagó los tres cristales que la iluminan. Unas criaturas grises los vigilan.', 'El Borrón va apagar els tres cristalls que la il·luminen. Unes criatures grises els vigilen.'),
    l('lina', 'Toca cada cristal y devuelve la chispa a quien lo vigila. ¡Se encenderán!', "Toca cada cristall i torna l'espurna a qui el vigila. S'encendran!"),
  ],
  'lina-light': [
    l('lina', '¡Qué brillo! Ahora la cueva es preciosa.', 'Quina brillantor! Ara la cova és preciosa.'),
    l('lina', 'He visto huellas grises que van a la Puerta de Piedra. ¡El Borrón está cerca!', 'He vist petjades grises que van a la Porta de Pedra. El Borrón és a prop!'),
  ],
  'pedrolo-riddles': [
    l('pedrolo', 'Grrr… Soy Pedrolo, guardián de la Puerta de Piedra.', 'Grrr… Soc en Pedrolo, guardià de la Porta de Pedra.'),
    l('pedrolo', 'Nadie pasa sin resolver mis tres acertijos. Piensa con calma: aquí no hay prisa.', 'Ningú no passa sense resoldre les meves tres endevinalles. Pensa amb calma: aquí no hi ha pressa.'),
  ],
  'pedrolo-opens': [
    l('pedrolo', 'Tres de tres. Eres Calculista de verdad.', 'Tres de tres. Ets Calculista de debò.'),
    l('pedrolo', 'El Borrón se esconde en el claro del este. ¡Ve con cuidado!', "El Borrón s'amaga a la clariana de l'est. Vés amb compte!"),
    l('uni', '¡Vamos, {apodo}! Las criaturas que has rescatado vienen con nosotros.', 'Som-hi, {apodo}! Les criatures que has rescatat vénen amb nosaltres.'),
  ],
  'borron-appears': [
    l('borron', '¡ÑAM! ¿Quién se atreve a molestarme mientras ceno números?', 'ÑAM! Qui s’atreveix a molestar-me mentre sopo números?'),
    l('uni', '¡Devuelve los números a Kalku!', 'Torna els números a Kalku!'),
    l('borron', '¡Nunca! ¡Están riquísimos!', 'Mai! Són boníssims!'),
  ],
  'borron-shrinks': [l('borron', '¡Uf! Me estoy haciendo pequeño…', 'Uf! M’estic fent petit…')],
  finale: [
    l('borroncito', 'Snif… Solo tenía hambre. Y estaba muy solo.', 'Snif… Només tenia gana. I estava molt sol.'),
    l('tecla', 'Pequeño, los números no se comen. Pero tengo algo mejor: ¡tachones de cuadernos viejos!', 'Petit, els números no es mengen. Però tinc una cosa millor: ratllades de quaderns vells!'),
    l('borroncito', '¡Ñam! ¡Buenísimos! ¿Me puedo quedar en el pueblo?', 'Ñam! Boníssimes! Em puc quedar al poble?'),
    l('uni', '¡Claro! Y mira, {apodo}: ¡Kalku vuelve a tener todos sus colores!', 'És clar! I mira, {apodo}: Kalku torna a tenir tots els colors!'),
    l('tecla', 'Gracias, Calculista. Pero al otro lado del río está el Bosque de las Decenas… Continuará.', "Gràcies, Calculista. Però a l'altra banda del riu hi ha el Bosc de les Desenes… Continuarà."),
  ],
  defeat: [
    l('uni', '¡Uf, se ha escapado! Vamos a descansar un poco y lo volvemos a intentar. No has perdido nada: todo lo que tenías sigue aquí.', "Uf, s'ha escapat! Descansem una mica i ho tornem a provar. No has perdut res: tot el que tenies continua aquí."),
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
    l('olma', '¿Les devuelves la chispa? Cada una te dará una bellota. Necesito tres.', 'Els tornes l’espurna? Cadascuna et donarà un gla. En necessito tres.'),
  ],
  'olma-path': [
    l('olma', '¡Tres bellotas! Con ellas abro el camino del claro de los farolillos.', 'Tres glans! Amb ells obro el camí de la clariana dels fanalets.'),
    l('olma', 'Pero los farolillos se han apagado. Cada uno se enciende con una buena cuenta.', 'Però els fanalets s’han apagat. Cadascun s’encén amb un bon compte.'),
  ],
  'olma-lanterns': [
    l('olma', '¡Mira qué luz! Ya se ve el camino al Árbol Hueco.', 'Mira quina llum! Ja es veu el camí de l’Arbre Buit.'),
    l('olma', 'Allí vive Cuco, el búho. Solo deja pasar a quien resuelve sus acertijos.', 'Allà hi viu en Cuco, el mussol. Només deixa passar qui resol les seves endevinalles.'),
  ],
  'cuco-riddles': [
    l('cuco', '¡Uh-uh! ¿Quién viene? ¿Alguien que sabe calcular?', 'Uh-uh! Qui ve? Algú que sap calcular?'),
    l('cuco', 'Si resuelves tres acertijos, te abro el Árbol Hueco. Piensa despacio, que no hay prisa.', 'Si resols tres endevinalles, t’obro l’Arbre Buit. Pensa a poc a poc, que no hi ha pressa.'),
  ],
  'cuco-opens': [
    l('cuco', '¡Uh-uh! ¡Tres de tres! Pasa, pasa.', 'Uh-uh! Tres de tres! Passa, passa.'),
    l('cuco', 'El Gran Enredo está en el corazón del bosque. No es malo… solo está muy liado.', 'El Gran Embolic és al cor del bosc. No és dolent… només està molt embolicat.'),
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
    l('uni', '¡Hemos salvado el Bosque de las Decenas! Y mira el cartel del campamento: ¡ya se puede subir a los Montes de las Tablas!', 'Hem salvat el Bosc de les Desenes! I mira el cartell del campament: ja es pot pujar a les Muntanyes de les Taules!'),
    l('uni', 'Mientras, Olma, Cuco y Ovillo tienen encargos para ti.', 'Mentrestant, l’Olma, en Cuco i en Cabdell tenen encàrrecs per a tu.'),
  ],
  'idle-olma': [l('olma', 'Diez bellotas hacen una decena. ¡Así se cuenta en el bosque!', 'Deu glans fan una desena. Així es compta al bosc!')],
  'idle-cuco': [l('cuco', 'Uh-uh… Pensar despacio también es pensar bien.', 'Uh-uh… Pensar a poc a poc també és pensar bé.')],
  'idle-ovillo': [l('ovillo', '¡Ya no me enredo! Mira: cuatro decenas y siete unidades, cuarenta y siete.', 'Ja no m’embolico! Mira: quatre desenes i set unitats, quaranta-set.')],

  // Montes de las Tablas (docs/HISTORIA.md): las tablas de multiplicar.
  'mountain-arrive': [
    l('uni', '¡Qué frío! Son los Montes de las Tablas. Aquí todo va a saltos: de dos en dos, de cinco en cinco…', 'Quin fred! Són les Muntanyes de les Taules. Aquí tot va a salts: de dos en dos, de cinc en cinc…'),
    l('uni', 'Pero la nieve lo ha tapado todo de gris. Vamos a buscar el refugio.', 'Però la neu ho ha tapat tot de gris. Anem a buscar el refugi.'),
  ],
  'cima-hello': [
    l('cima', '¡Hola! Soy Cima y cuido este refugio. ¡Qué bien que hayas subido, {apodo}!', 'Hola! Soc la Cima i cuido aquest refugi. Quina sort que hagis pujat, {apodo}!'),
    l('cima', 'El Gran Alud bajó rodando y lo tapó todo de nieve. Para subir hasta arriba hacen falta botas de saltos.', "La Gran Allau va baixar rodolant i ho va tapar tot de neu. Per pujar fins a dalt calen botes de salts."),
    l('cima', 'Las criaturas se han quedado mis muelles. Devuélveles la chispa y te los darán. Necesito tres.', "Les criatures s'han quedat les meves molles. Torna'ls l'espurna i te les donaran. En necessito tres."),
  ],
  'cima-boots': [
    l('cima', '¡Tres muelles! Uno para cada bota… y uno de repuesto. ¡Ya tienes botas de saltos!', 'Tres molles! Una per a cada bota… i una de recanvi. Ja tens botes de salts!'),
    l('cima', 'Con ellas se sube de tres en tres, de cuatro en cuatro… Pruébalas en los saltos de piedra, que llevan al paso de los cristales.', 'Amb elles es puja de tres en tres, de quatre en quatre… Prova-les als salts de pedra, que porten al pas dels cristalls.'),
    l('cima', 'Cada salto sube lo mismo. Di el número de cada piedra antes de pisarla, ¡o se hunde!', 'Cada salt puja el mateix. Digues el número de cada pedra abans de trepitjar-la, o s’enfonsa!'),
  ],
  'stones-climbed': [
    l('uni', '¡Arriba! Desde aquí se ve el paso de los cristales. ¡Ya está abierto!', 'A dalt! Des d’aquí es veu el pas dels cristalls. Ja és obert!'),
    l('uni', 'Pero está oscuro: los cristales de hielo se han apagado. ¡Vamos a encenderlos!', 'Però està fosc: els cristalls de gel s’han apagat. Anem a encendre’ls!'),
    l('uni', 'Y con las botas… quizá haya piedras altas en la pradera y en el bosque. ¡Habrá que volver a mirar!', 'I amb les botes… potser hi ha pedres altes a la prada i al bosc. Caldrà tornar a mirar!'),
  ],
  'ice-lit': [
    l('uni', '¡Qué brillo! Los cristales de hielo vuelven a lucir.', 'Quina brillantor! Els cristalls de gel tornen a brillar.'),
    l('uni', 'Ahora se ve el sendero que sube a la cueva de Eco, la marmota.', "Ara es veu el sender que puja a la cova de l'Eco, la marmota."),
  ],
  'eco-riddles': [
    l('eco', '¡Hola, hola, hola! Soy Eco, la marmota. Todo lo que oigo… lo repito, repito, repito.', "Hola, hola, hola! Soc l'Eco, la marmota. Tot el que sento… ho repeteixo, repeteixo, repeteixo."),
    l('eco', 'Repetir es como multiplicar: tres veces cuatro es cuatro, más cuatro, más cuatro. Resuelve mis tres acertijos y te abro la cueva.', "Repetir és com multiplicar: tres vegades quatre és quatre, més quatre, més quatre. Resol les meves tres endevinalles i t'obro la cova."),
  ],
  'eco-opens': [
    l('eco', '¡Tres de tres! ¡Tres de tres! La cueva sale arriba, a la cima.', 'Tres de tres! Tres de tres! La cova surt a dalt, al cim.'),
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
    l('remo', 'Pero el Gran Remolino lo revuelve todo y me ha roto la cesta. Sin cesta, no puedo repartir.', "Però el Gran Remolí ho remena tot i m'ha trencat la cistella. Sense cistella, no puc repartir."),
    l('remo', 'Las criaturas se han llevado mis mimbres. Devuélveles la chispa y te los darán. Necesito tres.', "Les criatures s'han endut els meus vims. Torna'ls l'espurna i te'ls donaran. En necessito tres."),
  ],
  'remo-basket': [
    l('remo', '¡Tres mimbres! Ya está: una cesta del reparto, para ti.', 'Tres vims! Ja està: una cistella del repartiment, per a tu.'),
    l('remo', 'Con ella se reparten los peces a partes iguales: uno a cada cesta, otro a cada cesta… hasta que no quedan.', "Amb ella es reparteixen els peixos a parts iguals: un a cada cistella, un altre a cada cistella… fins que no en queden."),
    l('remo', 'Las compuertas de la orilla solo se abren si repartes bien sus peces. ¡Pruébala!', 'Les comportes de la vora només s’obren si reparteixes bé els seus peixos. Prova-la!'),
  ],
  'sluices-open': [
    l('uni', '¡Las dos compuertas abiertas! El agua ya corre hacia la cala.', 'Les dues comportes obertes! L’aigua ja corre cap a la cala.'),
    l('uni', 'Pero la cala está a oscuras: alguien ha apagado los farolillos.', 'Però la cala està a les fosques: algú ha apagat els fanalets.'),
    l('uni', 'Y con la cesta… quizá haya compuertas escondidas en el bosque y en los montes. ¡Habrá que volver a mirar!', 'I amb la cistella… potser hi ha comportes amagades al bosc i a les muntanyes. Caldrà tornar a mirar!'),
  ],
  'lake-lit': [
    l('uni', '¡Qué bonito brilla el agua! Los farolillos de la cala vuelven a lucir.', 'Que bonic que brilla l’aigua! Els fanalets de la cala tornen a fer llum.'),
    l('uni', 'Ahora se ve el camino a la gruta de Nácar, la nutria.', 'Ara es veu el camí de la gruta de la Nàcar, la llúdria.'),
  ],
  'nacar-riddles': [
    l('nacar', '¡Hola! Soy Nácar. Me encantan los acertijos… y las conchas brillantes.', "Hola! Soc la Nàcar. M'encanten les endevinalles… i les petxines brillants."),
    l('nacar', 'Repartir es dividir: doce conchas entre tres amigos, cuatro para cada uno. Resuelve mis tres acertijos y te abro la gruta.', "Repartir és dividir: dotze petxines entre tres amics, quatre per a cadascun. Resol les meves tres endevinalles i t'obro la gruta."),
  ],
  'nacar-opens': [
    l('nacar', '¡Tres de tres! Por la gruta se llega al remolino, en mitad del lago.', "Tres de tres! Per la gruta s'arriba al remolí, al mig de l'estany."),
    l('nacar', 'Allí está el Gran Remolino. No es malo… solo da vueltas y vueltas y no sabe parar.', 'Allà hi ha el Gran Remolí. No és dolent… només dona voltes i voltes i no sap parar.'),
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
