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
  | 'molan'
  | 'trufa'
  | 'nora'
  | 'tachon'
  | 'capitan-tachon'
  | 'merce'
  | 'teo'
  | 'ona'
  | 'tortuga'
  | 'platillo'
  | 'romana'
  | 'albert'
  | 'nerea'
  | 'lia'
  | 'cangrejo'
  | 'pinza'
  | 'prisma'
  | 'estela'
  | 'bernat'
  | 'nubarron'
  | 'nubecilla'
  | 'moda'
  | 'cero';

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
  { id: 'molan', name: { es: 'Molán', ca: 'Molan' } },
  { id: 'trufa', name: { es: 'Trufa', ca: 'Trufa' } },
  { id: 'nora', name: { es: 'Nora', ca: 'Nora' } },
  { id: 'tachon', name: { es: 'Tachón', ca: 'Ratllot' } },
  { id: 'capitan-tachon', name: { es: 'Capitán Tachón', ca: 'Capità Ratllot' } },
  { id: 'merce', name: { es: 'Mercè', ca: 'Mercè' } },
  { id: 'teo', name: { es: 'Teo', ca: 'Teo' } },
  { id: 'ona', name: { es: 'Ona', ca: 'Ona' } },
  { id: 'tortuga', name: { es: 'Tortuga Báscula', ca: 'Tortuga Bàscula' } },
  { id: 'platillo', name: { es: 'Platillo', ca: 'Platet' } },
  { id: 'romana', name: { es: 'Romana', ca: 'Romana' } },
  { id: 'albert', name: { es: 'Albert', ca: 'Albert' } },
  { id: 'nerea', name: { es: 'Nerea', ca: 'Nerea' } },
  { id: 'lia', name: { es: 'Lía', ca: 'Lia' } },
  { id: 'cangrejo', name: { es: 'Cangrejo Ermitaño', ca: 'Cranc Ermità' } },
  { id: 'pinza', name: { es: 'Pinza', ca: 'Pinça' } },
  { id: 'prisma', name: { es: 'Prisma', ca: 'Prisma' } },
  { id: 'estela', name: { es: 'Estela', ca: 'Estela' } },
  { id: 'bernat', name: { es: 'Bernat', ca: 'Bernat' } },
  { id: 'nubarron', name: { es: 'Nubarrón', ca: 'Nuvolot' } },
  { id: 'nubecilla', name: { es: 'Nubecilla', ca: 'Nuvolet' } },
  { id: 'moda', name: { es: 'Moda', ca: 'Moda' } },
  { id: 'cero', name: { es: 'Cero', ca: 'Zero' } },
];

export interface DialogLine {
  who: CharacterId;
  text: Localized;
}

export type SceneId =
  | 'prologue'
  // El primer minuto (coldOpen.ts): dos cuentas y el Borrón se lleva las campanas.
  | 'cold-open-wake'
  | 'cold-open-hit'
  | 'cold-open-eaten'
  | 'cold-open-erase'
  | 'cold-open-flee'
  | 'cold-open-praise'
  | 'cold-open-praise-helped'
  | 'cold-open-lid'
  | 'uni-hello'
  | 'tecla-training'
  | 'tecla-training-done'
  | 'first-battle-tip'
  | 'first-battle-shield'
  | 'shield-remind'
  | 'color-back'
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
  /** Cierre de temporada al salvar la última región programada (debate del 15 dic). */
  | 'season-close'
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
  | 'nacar-mill'
  | 'grain-back'
  | 'molan-throne'
  | 'molan-phase'
  | 'molan-bell'
  | 'market-arrive'
  | 'merce-hello'
  | 'labels-one'
  | 'labels-two'
  | 'merce-castle'
  | 'romana-throne'
  | 'romana-phase'
  | 'romana-bell'
  | 'teo-giants'
  | 'crates-done'
  | 'fountain-one'
  | 'fountain-two'
  | 'fountain-lit'
  | 'tortuga-appears'
  | 'tortuga-shield'
  | 'tortuga-shield-crack'
  | 'tortuga-shrinks'
  | 'market-finale'
  | 'market-after-ending'
  | 'idle-merce'
  | 'idle-teo'
  | 'idle-ona'
  | 'idle-platillo'
  | 'coast-arrive'
  | 'albert-hello'
  | 'map-one'
  | 'map-two'
  | 'albert-castle'
  | 'prisma-throne'
  | 'prisma-phase'
  | 'prisma-bell'
  | 'nerea-nets'
  | 'tiles-done'
  | 'pools-one'
  | 'pools-two'
  | 'pools-lit'
  | 'cangrejo-appears'
  | 'cangrejo-shield'
  | 'cangrejo-shield-crack'
  | 'cangrejo-shrinks'
  | 'coast-finale'
  | 'coast-after-ending'
  | 'idle-albert'
  | 'idle-nerea'
  | 'idle-lia'
  | 'idle-pinza'
  | 'peaks-arrive'
  | 'estela-hello'
  | 'night-one'
  | 'night-two'
  | 'estela-castle'
  | 'moda-throne'
  | 'moda-phase'
  | 'moda-bell'
  | 'bernat-fog'
  | 'fog-done'
  | 'kites-one'
  | 'kites-two'
  | 'kites-up'
  | 'nubarron-appears'
  | 'nubarron-shield'
  | 'nubarron-shield-crack'
  | 'nubarron-shrinks'
  | 'peaks-finale'
  | 'peaks-after-ending'
  | 'idle-estela'
  | 'idle-bernat'
  | 'idle-nubecilla'
  // 15 dic 2026: el final, la Torre del Reloj (debate de cuatro)
  | 'clock-call'
  | 'borron-revenge'
  | 'borron-revenge-phase'
  | 'tower-shrinks'
  | 'zero-meets'
  | 'zero-place'
  | 'trotamundos'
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
  // Tres viñetas y, enseguida, el primer minuto (coldOpen.ts). Brote: en la pradera, al atardecer.
  prologue: [
    l(
      'narrator',
      'Esto es Kalku, un mundo que funciona con números. Las campanas del reloj de la plaza dan las horas: ¡din, don!',
      "Això és Kalku, un món que funciona amb números. Les campanes del rellotge de la plaça toquen les hores: ding, dong!",
    ),
    l(
      'narrator',
      'Una tarde llegó volando el Gran Borrón, una nube de goma de borrar con muchísima hambre… ¡de números!',
      'Una tarda va arribar volant el Gran Borrón, un núvol de goma d’esborrar amb moltíssima gana… de números!',
    ),
    l(
      'narrator',
      'Tú estabas en la pradera. Y a tu lado cayó una chispa pequeñita, apagada y asustada.',
      'Tu eres a la prada. I al teu costat va caure una espurna petitona, apagada i espantada.',
    ),
  ],
  'cold-open-wake': [
    l('uni', '¡Hola! Soy Uni, una chispa de número. ¡Me he quedado sin luz!', 'Hola! Soc la Uni, una espurna de número. M’he quedat sense llum!'),
    l('uni', '¡El Borrón va a por la casa de Mía! Cuenta las estrellas y se las lanzamos.', 'El Borrón va a buscar la casa de la Mia! Compta les estrelles i les hi llancem.'),
  ],
  'cold-open-hit': [
    l('uni', '¡Ya brillo! Y Mía ha salvado su color.', 'Ja brillo! I la Mia ha salvat el seu color.'),
    l('borron', '¡Ñam! ¿Y esa casa azul tan rica?', 'Nyam! I aquesta casa blava tan bona?'),
  ],
  'cold-open-eaten': [
    l('borron', 'Mmm… ¡Las campanas de la torre!', 'Mmm… Les campanes de la torre!'),
    l('uni', '¡El campanero está dormido! Despiértalo con estrellas.', 'El campaner està adormit! Desperta’l amb estrelles.'),
  ],
  'cold-open-erase': [l('borron', '¡Uf, cuánto pesan! Me las llevo rodando.', 'Uf, quant pesen! Me les emporto rodolant.')],
  'cold-open-flee': [l('borron', '¡Burp! ¡Adiós! ¡Volveré a por más números!', 'Burp! Adéu! Tornaré a buscar més números!')],
  'cold-open-praise': [l('tecla', '¡Qué bien has contado! Mía, Bruno y el campanero están a salvo gracias a ti.', 'Que bé que has comptat! La Mia, en Bruno i el campaner són fora de perill gràcies a tu.')],
  'cold-open-praise-helped': [l('tecla', 'Has seguido aunque costaba. ¡Y están todos a salvo gracias a ti!', 'Has seguit tot i que costava. I tots són fora de perill gràcies a tu!')],
  'cold-open-lid': [
    l('tecla', 'Soy la abuela Tecla. Lo que sabes no se borra.', 'Soc l’àvia Tecla. El que saps no s’esborra.'),
    l('uni', 'Cuando suenen todas las campanas, el tiempo volverá a andar.', 'Quan sonin totes les campanes, el temps tornarà a córrer.'),
  ],
  'uni-hello': [
    l('uni', '¡Qué susto! Gracias por ayudarme.', 'Quin ensurt! Gràcies per ajudar-me.'),
    l('uni', 'Con tanto gris casi no te veo. ¿Cómo eres?', 'Amb tant de gris gairebé no et veig. Com ets?'),
  ],
  // Un solo globo antes y uno de cierre; durante las cuentas, solo gestos (debate del entrenamiento, 14 dic).
  'tecla-training': [
    l('tecla', '¡{apodo}! Mi tapa se ha quedado gris. Lanza tus estrellas y la pintamos. Sin prisa.', '{apodo}! La meva tapa s’ha quedat grisa. Llança les teves estrelles i la pintem. Sense pressa.'),
  ],
  'tecla-training-done': [
    l('tecla', 'Uf… ¡Es tu Escudo! Para los golpes.', 'Uf… És el teu Escut! Atura els cops.'),
    l('uni', '¡A por las campanas! Primero, un Sumus Brote asustado en la hierba alta. ¡Vamos!', 'A buscar les campanes! Primer, un Sumus Brot espantat a l’herba alta. Som-hi!'),
  ],
  // Dos globos antes de jugar; cada regla, cuando aparece (revisión del 13 dic, cambio 3).
  'first-battle-tip': [
    l('uni', '¡Está gris! Toca la carta que brilla y haz la cuenta.', 'Està gris! Toca la carta que brilla i fes el compte.'),
  ],
  // El Escudo se enseña cuando hace falta: la primera vez que la criatura anuncia un golpe (remates del 14 dic).
  'first-battle-shield': [
    l('uni', '¡Va a atacar! Toca tu tapa: el Escudo lo para.', 'Atacarà! Toca la teva tapa: l’Escut l’atura.'),
  ],
  // Cuando se pierden corazones sin parar (debate del 15 dic): como mucho dos veces por combate.
  'shield-remind': [l('uni', '¡Cuando avise que ataca, toca el Escudo! Así no pierdes corazones.', 'Quan avisi que ataca, toca l’Escut! Així no perds cors.')],
  // Cuando el gris del mapa baja al terminar un capítulo (remates del 14 dic): el gris es «lo que yo arreglo».
  'color-back': [l('uni', '¡Mira, vuelve el color! Lo has hecho tú.', 'Mira, torna el color! Ho has fet tu.')],
  'first-battle-miss': [
    l('uni', 'Si te equivocas, no pasa nada: te doy una pista y lo vuelves a intentar.', 'Si t’equivoques, no passa res: et dono una pista i ho tornes a provar.'),
    l('uni', 'Si te atascas, toca mi cara y la hacemos juntos. Me puedes llamar 3 veces por combate.', 'Si t’encalles, toca la meva cara i el fem junts. Em pots cridar 3 vegades per combat.'),
  ],
  'first-battle-chain': [
    l('uni', 'Cada acierto a la primera enciende una casilla del Chispómetro. Llénalo y suelta la Cadena.', 'Cada encert a la primera encén una casella de l’Espurnòmetre. Omple’l i deixa anar la Cadena.'),
  ],
  'first-battle-hit': [
    l('uni', '¡Mira, ya recupera el color! Sigue así.', 'Mira, ja recupera el color! Continua així.'),
  ],
  'first-battle-rescue': [
    l('uni', '¡Ya casi brilla! Toca «Rescatar» y junta dos piedras que hagan su chispa justa.', 'Ja gairebé brilla! Toca «Rescatar» i ajunta dues pedres que facin la seva espurna justa.'),
  ],
  'first-rescue-done': [
    l('tecla', '¿Lo ves? Vuelve el color. ¡Una chispa menos para el Borrón! Pero el reloj sigue parado.', 'Ho veus? Torna el color. Una espurna menys per al Borrón! Però el rellotge continua aturat.'),
    l('tecla', 'Bruno, el carpintero, está triste junto al río. Ve a verle, por favor.', 'En Bruno, el fuster, està trist al costat del riu. Vés a veure’l, si us plau.'),
  ],
  'bruno-fixes': [
    l('bruno', '¡Cinco de cinco! El puente vuelve a sostenerse. Gracias, {apodo}.', 'Cinc de cinc! El pont torna a aguantar-se. Gràcies, {apodo}.'),
    l('uni', '¡Al otro lado está el Castillo de las Sumas! Y en la puerta hay alguien de piedra…', 'A l’altra banda hi ha el Castell de les Sumes! I a la porta hi ha algú de pedra…'),
  ],
  'lina-cave': [
    l('lina', '¡Hola! Soy Lina. Los Tachones han dejado mi cueva a oscuras: apagaron los tres cristales.', 'Hola! Soc la Lina. Els Ratllots han deixat la meva cova a les fosques: han apagat els tres cristalls.'),
    l('lina', 'Devuelve la chispa a los Restus y se encenderán. ¡Con luz encontraremos a Trufa!', 'Torna l’espurna als Restus i s’encendran. Amb llum trobarem la Trufa!'),
  ],
  'pedrolo-riddles': [
    l('pedrolo', 'Grrr… Soy Pedrolo, guardián de la Puerta de Piedra.', 'Grrr… Soc en Pedrolo, guardià de la Porta de Pedra.'),
    l('pedrolo', 'Nadie pasa sin resolver mis tres acertijos. Piensa con calma: aquí no hay prisa.', 'Ningú no passa sense resoldre les meves tres endevinalles. Pensa amb calma: aquí no hi ha pressa.'),
  ],
  'borron-appears': [
    l('borron', '¡ÑAM! ¿Otra vez tú? ¿Me traes más estrellas? ¡Los números están riquísimos y no pienso devolverlos!', 'NYAM! Una altra vegada tu? Em portes més estrelles? Els números són boníssims i no penso tornar-los!'),
    l('uni', 'Aquella tarde no teníamos escudo. ¡Ahora sí, y dos campanas! ¡Vamos, {apodo}!', 'Aquella tarda no teníem escut. Ara sí, i dues campanes! Som-hi, {apodo}!'),
  ],
  'borron-shrinks': [l('borron', '¡Uf! Me estoy haciendo pequeño…', 'Uf! M’estic fent petit…')],
  finale: [
    l('borroncito', 'Snif… Solo tenía hambre, y estaba muy solo.', 'Snif… Només tenia gana, i estava molt sol.'),
    l('tecla', 'Pequeño, los números no se comen. ¡Toma, tachones de cuadernos viejos!', 'Petit, els números no es mengen. Té, ratllades de quaderns vells!'),
    l('borroncito', '¡Ñam! Las otras campanas están en los castillos. Y la grande… se la di a alguien muy redondo. Lo siento.', 'Nyam! Les altres campanes són als castells. I la gran… la vaig donar a algú molt rodó. Ho sento.'),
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
    l('olma', '¡Hola, {apodo}! Soy Olma, la guardabosques. El Gran Enredo ha mezclado las decenas con las unidades.', 'Hola, {apodo}! Soc l’Olma, la guardaboscos. El Gran Embolic ha barrejat les desenes amb les unitats.'),
    l('olma', 'Cada familia necesita un saco con justo sus bellotas. ¿Me ayudas a llenarlos?', 'Cada família necessita un sac amb just les seves glans. M’ajudes a omplir-los?'),
  ],
  'olma-path': [
    l('olma', '¡Sacos llenos! Pero se hace de noche y las lianas tapan los farolillos: las crías no encuentran su casa.', 'Sacs plens! Però es fa fosc i les lianes tapen els fanalets: les cries no troben casa seva.'),
    l('uni', 'Devuelve la chispa a las criaturas enredadas de al lado y podremos encenderlos.', 'Torna l’espurna a les criatures embolicades del costat i podrem encendre’ls.'),
  ],
  'olma-lanterns': [
    l('olma', '¡Todas las crías en casa! Gracias, {apodo}. Con luz se ve el camino al Árbol Hueco.', 'Totes les cries a casa! Gràcies, {apodo}. Amb llum es veu el camí a l’Arbre Buit.'),
    l('uni', 'Allí vive Cuco, el portero del Castillo de las Decenas. ¡Vamos a verle!', 'Allà viu en Cuco, el porter del Castell de les Desenes. Anem a veure’l!'),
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
    l('ovillo', '¡Qué ligero me siento! Era un ovillo de lana y me enredé con los números.', 'Que lleuger que em sento! Era un cabdell de llana i em vaig embolicar amb els números.'),
    l('olma', 'Quédate, Ovillo: nos ayudarás a contar bellotas de diez en diez.', 'Queda’t, Cabdell: ens ajudaràs a comptar glans de deu en deu.'),
    l('uni', '¡El bosque vuelve a tener color, {apodo}!', 'El bosc torna a tenir color, {apodo}!'),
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
    l('cima', '¡Hola, {apodo}! Soy Cima. El Gran Alud cerró la Fortaleza y sus muelles salieron volando.', 'Hola, {apodo}! Soc la Cima. La Gran Allau va tancar la Fortalesa i les seves molles van sortir volant.'),
    l('uni', 'Las criaturas los usan para saltar. Devuélveles la chispa y nos darán tres. ¡Boing!', 'Les criatures les fan servir per saltar. Torna’ls l’espurna i ens en donaran tres. Boing!'),
  ],
  'stones-climbed': [
    l('uni', '¡Arriba! La madriguera de Eco está tapada de nieve y los tres cristales, apagados. Si los encendemos, se despertará.', 'Amunt! El cau de l’Eco està tapat de neu i els tres cristalls, apagats. Si els encenem, es despertarà.'),
    l('uni', 'Y con las botas… ¡quizá haya piedras altas en la pradera y en el bosque!', 'I amb les botes… potser hi ha pedres altes al prat i al bosc!'),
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
    l('eco', '¡Hola, hola, hola! Soy Eco. ¡Gracias por despertarnos! Mi cueva sube hasta la cima.', 'Hola, hola, hola! Soc l’Eco. Gràcies per despertar-nos! La meva cova puja fins al cim.'),
    l('eco', 'Allí está el Gran Alud. No es malo… solo rueda y rueda sin parar.', 'Allà hi ha la Gran Allau. No és dolenta… només roda i roda sense parar.'),
  ],
  'alud-appears': [
    l('alud', '¡BRRRUM! ¡Apartaos, que voy rodando y no sé parar!', 'BRRRUM! Aparteu-vos, que vaig rodolant i no sé parar!'),
    l('uni', '¡Te ayudamos! Cada cuenta bien hecha te hará más pequeño.', 'T’ajudem! Cada compte ben fet et farà més petita.'),
  ],
  'alud-shield': [
    l('alud', '¡RUEDO, RUEDO! ¡Me he hecho un escudo de rocas y nadie sube hasta aquí!', 'RODO, RODO! M’he fet un escut de roques i ningú no puja fins aquí!'),
    l('uni', 'Con las botas, sí. Sube por las piedras de saltos y el escudo se romperá.', 'Amb les botes, sí. Puja per les pedres de salts i l’escut es trencarà.'),
  ],
  'alud-shield-crack': [
    l('alud', '¿Eh? ¡Mi escudo tiene una grieta!', 'Eh? El meu escut té una esquerda!'),
    l('uni', '¡Una subida más y lo rompemos del todo!', 'Una pujada més i el trenquem del tot!'),
  ],
  'alud-shrinks': [l('alud', '¡Uy! Me estoy haciendo pequeño… y redondito.', "Ui! M'estic fent petita… i rodoneta.")],
  'mountain-finale': [
    l('bolita', '¡Uf, qué mareo! Era una bolita de nieve: empecé a rodar y me hice enorme.', 'Uf, quin mareig! Era una boleta de neu: vaig començar a rodolar i em vaig fer enorme.'),
    l('cima', 'Quédate en el refugio, Bolita: nos ayudarás a contar copos de diez en diez.', 'Queda’t al refugi, Boleta: ens ajudaràs a comptar flocs de deu en deu.'),
    l('uni', '¡Los Montes vuelven a brillar, {apodo}!', 'Els Monts tornen a brillar, {apodo}!'),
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
    l('remo', '¡Hola! Soy Remo, el barquero: reparto peces, a cada orilla lo mismo. Pero el Gran Remolino me rompió la cesta.', 'Hola! Soc en Remo, el barquer: reparteixo peixos, a cada riba igual. Però el Gran Remolí m’ha trencat la cistella.'),
    l('remo', 'Las criaturas se llevaron mis mimbres a las islas. Necesito tres.', 'Les criatures es van endur els meus vims a les illes. En necessito tres.'),
  ],
  'sluices-open': [
    l('remo', '¡Compuertas abiertas! Pero la cala está a oscuras y Nácar se ha perdido en el lago.', 'Comportes obertes! Però la cala és a les fosques i la Nàcar s’ha perdut al llac.'),
    l('uni', 'Si encendemos los farolillos, verá la orilla. ¡Vamos!', 'Si encenem els fanalets, veurà la riba. Som-hi!'),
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
    l('nacar', '¡Gracias! Te abro mi gruta: tiene un cofre precioso y lleva al Gran Remolino.', 'Gràcies! T’obro la meva gruta: té un cofre preciós i porta al Gran Remolí.'),
    l('nacar', 'No es malo… solo da vueltas y no sabe parar.', 'No és dolent… només dona voltes i no sap parar.'),
  ],
  'remolino-appears': [
    l('remolino', '¡FIUUUM! ¡Vueltas y más vueltas! ¡Todo para mí y nada para nadie!', 'FIUUUM! Voltes i més voltes! Tot per a mi i res per a ningú!'),
    l('uni', '¡Repartir es mejor! Cada cuenta bien hecha te hará más pequeño.', 'Repartir és millor! Cada compte ben fet et farà més petit.'),
  ],
  'remolino-shield': [
    l('remolino', '¡GIRO, GIRO! ¡He cerrado dos compuertas y nadie pasa!', 'GIRO, GIRO! He tancat dues comportes i ningú no passa!'),
    l('uni', 'Con la cesta, sí. Reparte bien los peces y las compuertas se abrirán.', 'Amb la cistella, sí. Reparteix bé els peixos i les comportes s’obriran.'),
  ],
  'remolino-shield-crack': [
    l('remolino', '¿Eh? ¡Se me ha abierto una compuerta!', "Eh? Se m'ha obert una comporta!"),
    l('uni', '¡Un reparto más y llegamos hasta él!', 'Un repartiment més i hi arribem!'),
  ],
  'remolino-shrinks': [l('remolino', '¡Uy! Me estoy haciendo pequeño… y ya no giro tan deprisa.', "Ui! M'estic fent petit… i ja no giro tan de pressa.")],
  'lake-finale': [
    l('rizo', '¡Uf, qué mareo! Era una onda pequeñita: empecé a girar y no supe parar.', 'Uf, quin mareig! Era una oneta petita: vaig començar a girar i no vaig saber parar.'),
    l('remo', 'Quédate en el muelle, Rizo: nos ayudarás a repartir, a cada orilla lo mismo.', 'Queda’t al moll, Ris: ens ajudaràs a repartir, a cada riba el mateix.'),
    l('uni', '¡El lago vuelve a brillar, {apodo}!', 'El llac torna a brillar, {apodo}!'),
  ],
  'season-close': [
    l('tecla', '¡Escucha! La Torre del Reloj suena con las campanas que has ganado. Las siete tierras vuelven a tener color.', 'Escolta! La Torre del Rellotge sona amb les campanes que has guanyat. Les set terres tornen a tenir color.'),
    l('bruno', 'Has sumado, restado, multiplicado, repartido, medido, dibujado formas y contado datos. ¡Nadie en Kalku había hecho tanto!', 'Has sumat, restat, multiplicat, repartit, mesurat, dibuixat formes i comptat dades. Ningú a Kalku no havia fet tant!'),
    l('tecla', 'Por eso te doy el Sello de las siete tierras, {apodo}. Es tuyo.', 'Per això et dono el Segell de les set terres, {apodo}. És teu.'),
    l('uni', 'Mira, hay una nota en la puerta de la torre: «La Torre aún no da la hora… ¿Quién la ayudará?»', 'Mira, hi ha una nota a la porta de la torre: «La Torre encara no dona l’hora… Qui l’ajudarà?»'),
    l('uni', '¡Lo has conseguido, {apodo}! Esta parte de la aventura termina aquí. Continuará…', 'Ho has aconseguit, {apodo}! Aquesta part de l’aventura s’acaba aquí. Continuarà…'),
  ],
  'lake-after-ending': [
    l('uni', '¡Hemos salvado el Lago del Reparto! Pronto se abrirán más caminos.', "Hem salvat l'Estany del Repartiment! Aviat s'obriran més camins."),
    l('uni', 'Mientras, Remo, Nácar y Rizo tienen encargos para ti.', 'Mentrestant, en Remo, la Nàcar i en Ris tenen encàrrecs per a tu.'),
  ],
  'idle-remo': [l('remo', 'Doce peces en tres barcas: cuatro en cada una. ¡Así reparto yo!', 'Dotze peixos en tres barques: quatre a cadascuna. Així reparteixo jo!')],
  'idle-nacar': [l('nacar', 'Si sobran conchas, me las guardo para el próximo acertijo.', 'Si sobren petxines, me les guardo per a la propera endevinalla.')],
  'idle-rizo': [l('rizo', '¡Ya no giro! Bueno… solo un poquito, y a partes iguales.', 'Ja no giro! Bé… només una mica, i a parts iguals.')],
  'bruno-bridge': [
    l('bruno', '¡Ay! Los Tachones se comieron los tablones del puente: quedan cinco huecos. Y detrás está el Castillo de las Sumas.', 'Ai! Els Ratllots s’han menjat els taulons del pont: queden cinc forats. Darrere hi ha el Castell de les Sumes.'),
    l('uni', 'Cada hueco mide un número: elige tablones que sumen justo eso. ¡Hay muchas formas!', 'Cada forat mesura un número: tria taulons que sumin just això. Hi ha moltes maneres!'),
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
    l('pedrolo', 'Grrr… Soy Pedrolo, el portero. Dentro, Aina guarda una campana. Cada una de las cuatro salas da una llave.', 'Grrr… Soc en Pedrolo, el porter. A dins, l’Aina guarda una campana. Cadascuna de les quatre sales dona una clau.'),
    l('pedrolo', 'Consejo de piedra: cuando Aina coja carrerilla, ponte el escudo.', 'Consell de pedra: quan l’Aina agafi embranzida, posa’t l’escut.'),
  ],
  'aina-throne': [
    l('aina', 'Soy Aina, Guardiana del Castillo de las Sumas. Has ganado las cuatro llaves.', 'Soc l’Aina, Guardiana del Castell de les Sumes. Has guanyat les quatre claus.'),
    l('aina', 'Ahora, un duelo. Si me ganas, la campana es tuya. ¡En guardia!', 'Ara, un duel. Si em guanyes, la campana és teva. En guàrdia!'),
  ],
  'aina-phase': [
    l('aina', '¡Uy! Sumas muy bien. Ahora voy en serio.', 'Uix! Sumes molt bé. Ara vaig de debò.'),
  ],
  'aina-bell': [
    l('aina', '¡Bien hecho! Sello de la Suma, primera campana y Varita de Tiza. Con el tablón cruzarás el río.', 'Ben fet! Segell de la Suma, primera campana i Vareta de Guix. Amb el tauló creuaràs el riu.'),
    l('uni', '¡La campana vuela hacia el reloj! Vamos al pueblo a oírla.', 'La campana vola cap al rellotge! Anem al poble a sentir-la.'),
  ],
  'tecla-trufa': [
    l('tecla', '¡Suena la primera campana! Pero los Tachones se llevaron a Trufa, y sin ella las zarzas tapan la Torre.', 'Sona la primera campana! Però els Ratllots es van endur la Trufa, i sense ella els esbarzers tapen la Torre.'),
    l('uni', 'Lina conoce su cueva. ¡Vamos a buscarla!', 'La Lina coneix la seva cova. Anem a buscar-la!'),
  ],
  'trufa-freed': [
    l('capitan-tachon', '¡Grrr! ¡Mi cueva iluminada! ¡Ratllots, retirada!', 'Grrr! La meva cova il·luminada! Ratllots, retirada!'),
    l('trufa', '¡Ñam, ñam! ¡Gracias! Tengo muchísima hambre…', 'Nyam, nyam! Gràcies! Tinc moltíssima gana…'),
    l('lina', 'Trufa come zarzas. ¡Vamos a la muralla de la torre!', 'La Trufa menja esbarzers. Anem a la muralla de la torre!'),
  ],
  'brambles-twist': [
    l('trufa', '¡Última capa! Pero quedan poquitas zarzas… Solo hay una forma de llenarme justo.', 'Última capa! Però queden poquets esbarzers… Només hi ha una manera d’omplir-me just.'),
  ],
  'brambles-gone': [
    l('trufa', '¡Ñam! Ya no queda ni una zarza.', 'Nyam! Ja no queda ni un esbarzer.'),
    l('lina', '¡Ahí está la Torre de las Restas! Te espero en la puerta. Y Trufa se viene con nosotros.', 'Allà hi ha la Torre de les Restes! T’espero a la porta. I la Trufa ve amb nosaltres.'),
  ],
  'lina-tower': [
    l('lina', 'Es la Torre de las Restas. Quito, un caballero que siempre quiere quitar algo, guarda la campana. ¡Cuatro llaves!', 'És la Torre de les Restes. En Quito, un cavaller que sempre vol treure coses, guarda la campana. Quatre claus!'),
    l('lina', 'Truco de exploradora: cuando Quito cargue, ponte el escudo.', 'Truc d’exploradora: quan en Quito carregui, posa’t l’escut.'),
  ],
  'quito-throne': [
    l('quito', '¡Alto! Soy Quito, Guardián de la Torre de las Restas. A todo le quito algo.', 'Alto! Soc en Quito, Guardià de la Torre de les Restes. A tot li trec alguna cosa.'),
    l('quito', 'Si me ganas, te devuelvo la campana. ¡En guardia!', 'Si em guanyes, et torno la campana. En guàrdia!'),
  ],
  'quito-phase': [
    l('quito', '¡Me has quitado la mitad de la fuerza! Ahora verás.', 'M’has tret la meitat de la força! Ara veuràs.'),
  ],
  'quito-bell': [
    l('quito', '¡Bien restado! El Sello de la Resta, la segunda campana y mi Goma. Ya puedes quitar los bloques del camino.', 'Ben restat! El Segell de la Resta, la segona campana i la meva Goma. Ja pots treure els blocs.'),
    l('uni', '¡Dos campanas! El Gran Borrón nos espera en el claro del este.', 'Dues campanes! El Gran Borrón ens espera a la clariana de l’est.'),
  ],
  'idle-trufa': [
    l('trufa', '¡Ñam! ¿Hay más zarzas por ahí?', 'Nyam! Hi ha més esbarzers per aquí?'),
  ],
  'cuco-castle': [
    l('cuco', '¡Uh-uh! Soy Cuco. Mi árbol tiene un cofre, ¡te lo abro! En el castillo, Decimón guarda la tercera campana.', 'Uh-uh! Soc en Cuco. El meu arbre té un cofre, te l’obro! Al castell, en Decimó guarda la tercera campana.'),
    l('cuco', 'Cuando Decimón cargue, ponte el escudo. ¡Los búhos lo vemos venir!', 'Quan en Decimó carregui, posa’t l’escut. Els mussols ho veiem venir!'),
  ],
  'decimon-throne': [
    l('decimon', '¡Diez, veinte, treinta! Soy Decimón, Guardián del Castillo de las Decenas.', 'Deu, vint, trenta! Soc en Decimó, Guardià del Castell de les Desenes.'),
    l('decimon', 'Gáname y la campana es tuya. ¡En guardia!', 'Guanya’m i la campana és teva. En guàrdia!'),
  ],
  'decimon-phase': [
    l('decimon', '¡Uf! Has llegado a la segunda decena. ¡Sigo!', 'Uf! Has arribat a la segona desena. Continuo!'),
  ],
  'decimon-bell': [
    l('decimon', '¡Bien contado! El Sello de las Decenas, la tercera campana y la Lupa. Con la cuerda cruzarás entre los árboles.', 'Ben comptat! El Segell de les Desenes, la tercera campana i la Lupa. Amb la corda creuaràs entre els arbres.'),
    l('uni', '¡Ahora, a buscar al Gran Enredo!', 'Ara, a buscar el Gran Embolic!'),
  ],
  'cima-fortress': [
    l('cima', '¡Boing! La Fortaleza de las Tablas está abierta. Dentro, Multina guarda la cuarta campana y las botas de saltos.', 'Boing! La Fortalesa de les Taules és oberta. A dins, la Multina guarda la quarta campana i les botes.'),
    l('cima', 'Consejo de montaña: cuando Multina cargue, ponte el escudo.', 'Consell de muntanya: quan la Multina carregui, posa’t l’escut.'),
  ],
  'multina-throne': [
    l('multina', '¡Dos por dos, cuatro! Soy Multina, Guardiana de la Fortaleza de las Tablas.', 'Dos per dos, quatre! Soc la Multina, Guardiana de la Fortalesa de les Taules.'),
    l('multina', 'Gáname y te llevas la campana y las botas. ¡En guardia!', 'Guanya’m i t’emportes la campana i les botes. En guàrdia!'),
  ],
  'multina-phase': [
    l('multina', '¡Uy! Me has multiplicado el cansancio. ¡Sigo!', 'Uix! M’has multiplicat el cansament. Continuo!'),
  ],
  'multina-bell': [
    l('multina', '¡Bien multiplicado! El Sello de las Tablas, la cuarta campana, las botas de saltos y mi Tambor.', 'Ben multiplicat! El Segell de les Taules, la quarta campana, les botes de salts i el meu Tambor.'),
    l('uni', '¡Botas nuevas! Vamos a enseñárselas a Cima.', 'Botes noves! Anem a ensenyar-les a la Cima.'),
  ],
  'remo-palace': [
    l('remo', '¡Tres mimbres! El Palacio del Reparto está abierto. Dentro, Mitad guarda la quinta campana y la cesta.', 'Tres vims! El Palau del Repartiment és obert. A dins, la Meitat guarda la cinquena campana i la cistella.'),
    l('remo', 'Consejo de barquero: cuando Mitad cargue, ponte el escudo.', 'Consell de barquer: quan la Meitat carregui, posa’t l’escut.'),
  ],
  'mitad-throne': [
    l('mitad', '¡A cada uno, lo mismo! Soy Mitad, Guardiana del Palacio del Reparto.', 'A cadascú, el mateix! Soc la Meitat, Guardiana del Palau del Repartiment.'),
    l('mitad', 'Gáname y te llevas la campana y la cesta. ¡En guardia!', 'Guanya’m i t’emportes la campana i la cistella. En guàrdia!'),
  ],
  'mitad-phase': [
    l('mitad', '¡Me has dejado a la mitad! ¡Sigo!', 'M’has deixat a la meitat! Continuo!'),
  ],
  'mitad-bell': [
    l('mitad', '¡Bien repartido! El Sello del Reparto, la quinta campana, la cesta y el Paraguas de Gotas.', 'Ben repartit! El Segell del Repartiment, la cinquena campana, la cistella i el Paraigua de Gotes.'),
    l('uni', '¡Remo nos espera en el muelle!', 'En Remo ens espera al moll!'),
  ],
  // Molino de los Trozos (15 dic): Nácar es la portera; Molán, el Guardián panadero que cree que un octavo es más que un cuarto.
  'nacar-mill': [
    l('nacar', '¡El Borrón ha esparcido el trigo del molino! Las criaturas se han llevado los sacos.', 'El Borrón ha escampat el blat del molí! Les criatures s’han endut els sacs.'),
    l('nacar', '¿Me traes tres sacos de trigo?', 'Em portes tres sacs de blat?'),
  ],
  'grain-back': [
    l('nacar', '¡Tres sacos! Pero el molino corta el pan en trozos desiguales.', 'Tres sacs! Però el molí talla el pa en trossos desiguals.'),
    l('nacar', 'Dentro está Molán. Cuando cargue, ¡escudo!', 'A dins hi ha en Molan. Quan carregui, escut!'),
  ],
  'molan-throne': [
    l('molan', '¡Soy Molán, el panadero! Yo me quedo un octavo, que 8 es más que 4.', 'Soc en Molan, el forner! Jo em quedo un vuitè, que 8 és més que 4.'),
    l('molan', 'Gáname y te llevas la campana. ¡En guardia!', 'Guanya’m i t’emportes la campana. En guàrdia!'),
  ],
  'molan-phase': [
    l('molan', '¡Me has dejado en un cuarto de fuerza! ¡Sigo!', 'M’has deixat amb un quart de força! Continuo!'),
  ],
  'molan-bell': [
    l('molan', '¡Trozos iguales! El Sello de los Trozos, la sexta campana y la muela partidora.', 'Trossos iguals! El Segell dels Trossos, la sisena campana i la mola partidora.'),
    l('uni', 'Más gente, trozo más pequeño. ¡Ahora el pan se reparte bien!', 'Més gent, tros més petit. Ara el pa es reparteix bé!'),
  ],
  // Valle del Mercado (15 dic): Mercè la tendera, Teo el tejedor, Ona la aguadora, la Romana y la Tortuga Báscula.
  'market-arrive': [
    l('uni', '¡Qué ruido! Es el Valle del Mercado: aquí se pesa, se mide y se da el cambio.', 'Quin xivarri! És la Vall del Mercat: aquí es pesa, es mesura i es dona el canvi.'),
    l('uni', 'Pero hay etiquetas en blanco por todas partes… Vamos a la plaza.', 'Però hi ha etiquetes en blanc per tot arreu… Anem a la plaça.'),
  ],
  'merce-hello': [
    l('merce', '¡Hola! Soy Mercè, la tendera. El Borrón ha pasado por el mercado y ha borrado mis etiquetas.', 'Hola! Soc la Mercè, la botiguera. El Borrón ha passat pel mercat i m’ha esborrat les etiquetes.'),
    l('merce', 'Las criaturas se las han llevado para jugar. ¿Me traes tres?', 'Les criatures se les han endut per jugar. Me’n portes tres?'),
  ],
  'labels-one': [
    l('uni', '¡Una etiqueta! Pone «1 kg». Un kilo son mil gramos.', 'Una etiqueta! Hi diu «1 kg». Un quilo són mil grams.'),
  ],
  'labels-two': [
    l('uni', '¡Otra! Esta pone «1 m»: cien centímetros. ¡Solo falta una!', 'Una altra! Aquesta diu «1 m»: cent centímetres. Només en falta una!'),
  ],
  'merce-castle': [
    l('merce', '¡Mis tres etiquetas! Pero el Castillo del Mercado sigue cerrado. Dentro, la Romana guarda la séptima campana.', 'Les meves tres etiquetes! Però el Castell del Mercat continua tancat. A dins, la Romana guarda la setena campana.'),
    l('merce', 'Ella pesa a ojo y se equivoca. Cuando cargue, ¡escudo!', 'Ella pesa a ull i s’equivoca. Quan carregui, escut!'),
  ],
  'romana-throne': [
    l('romana', '¡Soy la Romana! Medio kilo pesa más que un kilo, porque 500 es más que 1.', 'Soc la Romana! Mig quilo pesa més que un quilo, perquè 500 és més que 1.'),
    l('romana', 'Gáname y te llevas la campana. ¡En guardia!', 'Guanya’m i t’emportes la campana. En guàrdia!'),
  ],
  'romana-phase': [
    l('romana', '¡Me has quitado medio kilo de fuerza! ¡Sigo!', 'M’has tret mig quilo de força! Continuo!'),
  ],
  'romana-bell': [
    l('romana', '¡Medida justa, trato justo! El Sello de la Medida, la séptima campana y mi balanza de bolsillo.', 'Mesura justa, tracte just! El Segell de la Mesura, la setena campana i la meva balança de butxaca.'),
    l('uni', 'Mira la unidad antes que el número. ¡Teo nos busca en los telares!', 'Mira la unitat abans que el número. En Teo ens busca als telers!'),
  ],
  'teo-giants': [
    l('teo', '¡Hola! Soy Teo, el tejedor. Hago los gigantes de la fiesta, pero el Borrón les ha borrado la altura.', 'Hola! Soc en Teo, el teixidor. Faig els gegants de la festa, però el Borrón els ha esborrat l’alçada.'),
    l('teo', 'Y mis cajas de tela tapan el camino a la fuente. Con la balanza, pésalas y las apartamos.', 'I les meves caixes de tela tapen el camí a la font. Amb la balança, pesa-les i les apartem.'),
  ],
  'crates-done': [
    l('teo', '¡Camino libre! Ona, la aguadora, prepara los cántaros de la fiesta en la fuente.', 'Camí lliure! L’Ona, l’aiguadora, prepara els càntirs de la festa a la font.'),
    l('uni', 'Pero los farolillos de la fuente están apagados. ¡Vamos a encenderlos!', 'Però els fanalets de la font estan apagats. Anem a encendre’ls!'),
  ],
  'fountain-one': [
    l('uni', '¡Un farolillo! Y mira: un gigante ha crecido hasta su altura de siempre.', 'Un fanalet! I mira: un gegant ha crescut fins a la seva alçada de sempre.'),
  ],
  'fountain-two': [
    l('uni', '¡Otro! Ya bailan dos gigantes. ¡Solo falta uno!', 'Un altre! Ja ballen dos gegants. Només en falta un!'),
  ],
  'fountain-lit': [
    l('ona', '¡La fuente brilla! Soy Ona. Gracias, {apodo}: ya puedo llenar los cántaros de la fiesta.', 'La font brilla! Soc l’Ona. Gràcies, {apodo}: ja puc omplir els càntirs de la festa.'),
    l('ona', 'Pero la Tortuga Báscula se ha sentado en el patio del este y no deja pasar a nadie.', 'Però la Tortuga Bàscula s’ha assegut al pati de l’est i no deixa passar ningú.'),
  ],
  'tortuga-appears': [
    l('tortuga', '¡Todo lo que pesa es mío! ¡Pesas, sacos y cántaros, a mi caparazón!', 'Tot el que pesa és meu! Peses, sacs i càntirs, a la meva closca!'),
    l('uni', '¡Medir bien es mejor! Cada cuenta justa te quitará una pesa.', 'Mesurar bé és millor! Cada compte just et traurà una pesa.'),
  ],
  'tortuga-shield': [
    l('tortuga', '¡Mira mi escudo: pesas y más pesas apiladas! ¡No me moverás!', 'Mira el meu escut: peses i més peses apilades! No em mouràs!'),
    l('uni', 'Con la balanza, sí. Equilibra los platos y las pesas caerán.', 'Amb la balança, sí. Equilibra els plats i les peses cauran.'),
  ],
  'tortuga-shield-crack': [
    l('tortuga', '¿Eh? ¡Se me ha caído una torre de pesas!', 'Eh? Se m’ha caigut una torre de peses!'),
    l('uni', '¡Una balanza más y llegamos hasta ella!', 'Una balança més i hi arribem!'),
  ],
  'tortuga-shrinks': [
    l('tortuga', '¡Uy! Peso menos… ¡y ya no me puedo quedar con todo!', 'Ui! Peso menys… i ja no em puc quedar amb tot!'),
  ],
  'market-finale': [
    l('platillo', '¡Uf, qué ligera me siento! Era una tortuguita: cogí una pesa, luego otra… y no supe parar.', 'Uf, que lleugera em sento! Era una tortugueta: vaig agafar una pesa, després una altra… i no vaig saber parar.'),
    l('merce', 'Quédate en la plaza, Platillo: serás el plato de mi balanza.', 'Queda’t a la plaça, Platet: seràs el plat de la meva balança.'),
    l('uni', '¡El mercado vuelve a sonar, {apodo}!', 'El mercat torna a sonar, {apodo}!'),
  ],
  'market-after-ending': [
    l('uni', '¡Hemos salvado el Valle del Mercado! Pronto se abrirán más caminos.', 'Hem salvat la Vall del Mercat! Aviat s’obriran més camins.'),
    l('uni', 'Mientras, Mercè, Teo, Ona y Platillo tienen encargos para ti.', 'Mentrestant, la Mercè, en Teo, l’Ona i en Platet tenen encàrrecs per a tu.'),
  ],
  'idle-merce': [
    l('merce', '¿Cuesta 35 € y me pagas con 50? Te devuelvo 15. ¡Así cobro yo!', 'Costa 35 € i em pagues amb 50? Et torno 15. Així cobro jo!'),
  ],
  'idle-teo': [
    l('teo', 'Un metro son cien centímetros: ni uno más, ni uno menos.', 'Un metre són cent centímetres: ni un més, ni un menys.'),
  ],
  'idle-ona': [
    l('ona', 'Dos jarras de medio litro llenan un litro. ¡Cuéntalas!', 'Dues gerres de mig litre omplen un litre. Compta-les!'),
  ],
  'idle-platillo': [
    l('platillo', '¡Ya no me quedo las pesas! Bueno… solo una, de 100 gramos.', 'Ja no em quedo les peses! Bé… només una, de 100 grams.'),
  ],
  // Costa de los Espejos (15 dic): Albert el farero, Nerea la pescadora, Lía, Prisma y el Cangrejo Ermitaño.
  'coast-arrive': [
    l('uni', '¡Huele a mar! Es la Costa de los Espejos: aquí el agua lo refleja todo.', 'Fa olor de mar! És la Costa dels Miralls: aquí l’aigua ho reflecteix tot.'),
    l('uni', 'Pero a muchas cosas les falta la mitad… Vamos al puerto.', 'Però a moltes coses els falta la meitat… Anem al port.'),
  ],
  'albert-hello': [
    l('albert', '¡Hola! Soy Albert, el farero. El Borrón ha roto mi mapa de la costa.', 'Hola! Soc l’Albert, el farer. El Borrón m’ha trencat el mapa de la costa.'),
    l('albert', 'Las criaturas tienen los trozos. ¿Me traes tres?', 'Les criatures tenen els trossos. Me’n portes tres?'),
  ],
  'map-one': [
    l('uni', '¡Un trozo del mapa! Tiene cuadritos, como una cuadrícula.', 'Un tros del mapa! Té quadrets, com una quadrícula.'),
  ],
  'map-two': [
    l('uni', '¡Otro! Ya se ve el faro y el mar. ¡Solo falta uno!', 'Un altre! Ja es veu el far i el mar. Només en falta un!'),
  ],
  'albert-castle': [
    l('albert', '¡Mi mapa entero! Mira el agua: ¡se refleja un castillo! Es el Castillo de los Espejos.', 'El meu mapa sencer! Mira l’aigua: s’hi reflecteix un castell! És el Castell dels Miralls.'),
    l('albert', 'Dentro, Prisma guarda la octava campana. Cuando cargue, ¡escudo!', 'A dins, en Prisma guarda la vuitena campana. Quan carregui, escut!'),
  ],
  'prisma-throne': [
    l('prisma', '¡Soy Prisma! Mi salón mide 6: tiene 6 baldosas. El borde, ¿qué más da?', 'Soc en Prisma! El meu saló fa 6: té 6 rajoles. La vora, què més dona?'),
    l('prisma', 'Gáname y te llevas la campana. ¡En guardia!', 'Guanya’m i t’emportes la campana. En guàrdia!'),
  ],
  'prisma-phase': [
    l('prisma', '¡Me has dado la vuelta entera! ¡Sigo!', 'M’has fet la volta sencera! Continuo!'),
  ],
  'prisma-bell': [
    l('prisma', '¡El borde se cuenta por fuera! El Sello de las Formas, la octava campana y mi capa.', 'La vora es compta per fora! El Segell de les Formes, la vuitena campana i la meva capa.'),
    l('uni', 'Recorre el borde con el dedo. ¡Nerea nos busca junto al faro!', 'Recorre la vora amb el dit. La Nerea ens busca vora el far!'),
  ],
  'nerea-nets': [
    l('nerea', '¡Hola! Soy Nerea, la pescadora. Mis redes son cuadrículas, ¡y el Borrón les ha hecho agujeros!', 'Hola! Soc la Nerea, la pescadora. Les meves xarxes són quadrícules, i el Borrón els ha fet forats!'),
    l('nerea', 'Y ha roto las losas del camino a las charcas. Con el Sello, complétalas.', 'I ha trencat les lloses del camí a les basses. Amb el Segell, completa-les.'),
  ],
  'tiles-done': [
    l('nerea', '¡Camino arreglado! Lía, mi sobrina, juega en las charcas.', 'Camí arreglat! La Lia, la meva neboda, juga a les basses.'),
    l('uni', 'Pero las caracolas de las charcas están apagadas. ¡Vamos!', 'Però les cargoles de les basses estan apagades. Som-hi!'),
  ],
  'pools-one': [
    l('uni', '¡Una caracola! Y en el agua, su gemela al revés.', 'Una cargola! I a l’aigua, la seva bessona al revés.'),
  ],
  'pools-two': [
    l('uni', '¡Otra! Las charcas vuelven a hacer de espejo. ¡Solo falta una!', 'Una altra! Les basses tornen a fer de mirall. Només en falta una!'),
  ],
  'pools-lit': [
    l('lia', '¡Me veo en el agua! Soy Lía. Gracias, {apodo}.', 'M’hi veig a l’aigua! Soc la Lia. Gràcies, {apodo}.'),
    l('lia', 'Pero el Cangrejo Ermitaño está en la poza del acantilado y se lleva lo que brilla.', 'Però el Cranc Ermità és a la bassa del penya-segat i s’emporta el que brilla.'),
  ],
  'cangrejo-appears': [
    l('cangrejo', '¡Todo lo que brilla es mío! ¡Caracolas, cristales y espejos, a mi concha!', 'Tot el que brilla és meu! Cargoles, vidres i miralls, a la meva closca!'),
    l('uni', '¡Le falta media concha! Cada cuenta justa se la completa.', 'Li falta mitja closca! Cada compte just la hi completa.'),
  ],
  'cangrejo-shield': [
    l('cangrejo', '¡Mira mi escudo: medio escudo de espejo! ¡No me ganarás!', 'Mira el meu escut: mig escut de mirall! No em guanyaràs!'),
    l('uni', 'Con el Sello de las Formas, sí. Completa la figura y el escudo caerá.', 'Amb el Segell de les Formes, sí. Completa la figura i l’escut caurà.'),
  ],
  'cangrejo-shield-crack': [
    l('cangrejo', '¿Eh? ¡Se me ha caído un trozo de espejo!', 'Eh? Se m’ha caigut un tros de mirall!'),
    l('uni', '¡Una figura más y llegamos hasta él!', 'Una figura més i hi arribem!'),
  ],
  'cangrejo-shrinks': [
    l('cangrejo', '¡Uy! Ahora tengo la concha entera… ¡y ya no necesito nada más!', 'Ui! Ara tinc la closca sencera… i ja no necessito res més!'),
  ],
  'coast-finale': [
    l('pinza', '¡Qué a gusto! Era un cangrejito sin casa: cogí media concha, luego un espejo… y no supe parar.', 'Que bé! Era un cranquet sense casa: vaig agafar mitja closca, després un mirall… i no vaig saber parar.'),
    l('albert', 'Quédate en el puerto, Pinza: tu concha brillará como el faro.', 'Queda’t al port, Pinça: la teva closca brillarà com el far.'),
    l('uni', '¡La costa vuelve a brillar, {apodo}!', 'La costa torna a brillar, {apodo}!'),
  ],
  'coast-after-ending': [
    l('uni', '¡Hemos salvado la Costa de los Espejos! Pronto se abrirán más caminos.', 'Hem salvat la Costa dels Miralls! Aviat s’obriran més camins.'),
    l('uni', 'Mientras, Albert, Nerea, Lía y Pinza tienen encargos para ti.', 'Mentrestant, l’Albert, la Nerea, la Lia i en Pinça tenen encàrrecs per a tu.'),
  ],
  'idle-albert': [
    l('albert', 'Del faro a la barca: cuento los pasos, no la casilla de salida.', 'Del far a la barca: compto els passos, no la casella de sortida.'),
  ],
  'idle-nerea': [
    l('nerea', 'El borde de mi red se cuenta palito a palito, por fuera.', 'La vora de la meva xarxa es compta bastonet a bastonet, per fora.'),
  ],
  'idle-lia': [
    l('lia', 'Si doblo el papel por la raya, las dos mitades coinciden. ¡Es simétrica!', 'Si doblego el paper per la ratlla, les dues meitats coincideixen. És simètrica!'),
  ],
  'idle-pinza': [
    l('pinza', '¡Ya no me llevo lo que brilla! Bueno… solo me miro en las charcas.', 'Ja no m’enduc el que brilla! Bé… només em miro a les basses.'),
  ],
  // Cumbres del Viento (15 dic): Estela la astrónoma, el pastor Bernat, Bolita, Moda y el Nubarrón.
  'peaks-arrive': [
    l('uni', '¡Qué viento! Son las Cumbres del Viento: desde aquí se ve todo el cielo.', 'Quin vent! Són els Cims del Vent: des d’aquí es veu tot el cel.'),
    l('uni', 'Pero hay niebla y no se ve ninguna estrella… Vamos al refugio.', 'Però hi ha boira i no es veu cap estrella… Anem al refugi.'),
  ],
  'estela-hello': [
    l('estela', '¡Hola! Soy Estela, la astrónoma. El Borrón ha llenado mi tabla de ceros.', 'Hola! Soc l’Estela, l’astrònoma. El Borrón m’ha omplert la taula de zeros.'),
    l('estela', 'Hay criaturas del cielo posadas en tres nubes. ¿Las cuentas por mí?', 'Hi ha criatures del cel posades en tres núvols. Les comptes per mi?'),
  ],
  'night-one': [
    l('uni', '¡Una nube contada! Hacemos un palito por cada una y, al llegar a cinco, ¡la raya cruzada!', 'Un núvol comptat! Fem un pal per cadascuna i, quan arribem a cinc, la ratlla creuada!'),
  ],
  'night-two': [
    l('uni', '¡Otra! La tabla de Estela ya tiene dos números. ¡Solo falta una nube!', 'Un altre! La taula de l’Estela ja té dos números. Només en falta un!'),
  ],
  'estela-castle': [
    l('estela', '¡Mi tabla entera! Y mira: la niebla se abre y aparece el Observatorio de las Nubes.', 'La meva taula sencera! I mira: la boira s’obre i apareix l’Observatori dels Núvols.'),
    l('estela', 'Dentro, Moda guarda la novena campana. Cuando cargue, ¡escudo!', 'A dins, la Moda guarda la novena campana. Quan carregui, escut!'),
  ],
  'moda-throne': [
    l('moda', '¡Soy Moda! El 3 ha salido 5 veces, así que la moda es 5. ¿A que sí?', 'Soc la Moda! El 3 ha sortit 5 vegades, així que la moda és 5. Oi que sí?'),
    l('moda', 'Gáname y te llevas la campana. ¡En guardia!', 'Guanya’m i t’emportes la campana. En guàrdia!'),
  ],
  'moda-phase': [
    l('moda', '¡Has contado mejor que yo! ¡Sigo!', 'Has comptat millor que jo! Continuo!'),
  ],
  'moda-bell': [
    l('moda', '¡La moda es lo que más sale! El Sello de los Datos, la novena campana y mi banderín.', 'La moda és el que surt més! El Segell de les Dades, la novena campana i el meu banderí.'),
    l('uni', 'El Sello hace viento. ¡Bernat, el pastor, nos busca junto al observatorio!', 'El Segell fa vent. En Bernat, el pastor, ens busca vora l’observatori!'),
  ],
  'bernat-fog': [
    l('bernat', '¡Hola! Soy Bernat, el pastor. Cuento mis ovejas con palitos, pero con esta niebla no las veo.', 'Hola! Soc en Bernat, el pastor. Compto les ovelles amb pals, però amb aquesta boira no les veig.'),
    l('bernat', 'Dos bancos de niebla tapan el camino al collado. Con tu viento, ¡sóplalos!', 'Dos bancs de boira tapen el camí al coll. Amb el teu vent, bufa’ls!'),
  ],
  'fog-done': [
    l('bernat', '¡Ya se ve el collado! Allí está Bolita, muy triste.', 'Ja es veu el coll! Allà hi ha la Boleta, molt trista.'),
    l('uni', 'Las criaturas del collado se han llevado sus cometas. ¡Vamos!', 'Les criatures del coll s’han endut els seus estels. Som-hi!'),
  ],
  'kites-one': [
    l('uni', '¡Una cometa! Sube y sube con el viento.', 'Un estel! Puja i puja amb el vent.'),
  ],
  'kites-two': [
    l('uni', '¡Otra cometa! Ya hay dos en el cielo. ¡Solo falta una!', 'Un altre estel! Ja n’hi ha dos al cel. Només en falta un!'),
  ],
  'kites-up': [
    l('bolita', '¡Mis tres cometas! Gracias, {apodo}.', 'Els meus tres estels! Gràcies, {apodo}.'),
    l('bolita', 'Pero el Nubarrón está en la cima y no deja ver el cielo.', 'Però el Nuvolot és al cim i no deixa veure el cel.'),
  ],
  'nubarron-appears': [
    l('nubarron', '¡Fuera números! Si nadie cuenta nada, ¡todo el cielo es mío!', 'Fora números! Si ningú no compta res, tot el cel és meu!'),
    l('uni', '¡Cada cuenta justa le quita un poco de niebla!', 'Cada compte just li treu una mica de boira!'),
  ],
  'nubarron-shield': [
    l('nubarron', '¡Mira mi escudo de niebla! ¡No me ganarás!', 'Mira el meu escut de boira! No em guanyaràs!'),
    l('uni', 'Con el Sello de los Datos, sí. Cuenta bien y el viento lo apartará.', 'Amb el Segell de les Dades, sí. Compta bé i el vent l’apartarà.'),
  ],
  'nubarron-shield-crack': [
    l('nubarron', '¿Eh? ¡Se me ha ido un trozo de niebla!', 'Eh? Se me n’ha anat un tros de boira!'),
    l('uni', '¡Una cuenta más y llegamos hasta él!', 'Un compte més i hi arribem!'),
  ],
  'nubarron-shrinks': [
    l('nubarron', '¡Uy! Ya no tapo nada… ¡y se ven las estrellas!', 'Ui! Ja no tapo res… i es veuen les estrelles!'),
  ],
  'peaks-finale': [
    l('nubecilla', '¡Qué ligera estoy! Era una nubecilla: me tapé para que nadie me contara… y no supe parar.', 'Que lleugera que estic! Era un nuvolet: em vaig tapar perquè ningú no em comptés… i no vaig saber parar.'),
    l('estela', 'Quédate en el refugio, Nubecilla: serás la primera de mi tabla.', 'Queda’t al refugi, Nuvolet: seràs el primer de la meva taula.'),
    l('uni', '¡Las cumbres vuelven a brillar, {apodo}!', 'Els cims tornen a brillar, {apodo}!'),
  ],
  // El final: la Torre del Reloj (debate de cuatro del 15 dic; escenas de docs/MISIONES-3.md).
  'clock-call': [
    l('tecla', '¡{apodo}! Con nueve campanas el reloj anda, pero va mal. El panadero abre tarde.', '{apodo}! Amb nou campanes el rellotge camina, però va malament. El forner obre tard.'),
    l('bruno', 'Y el Borroncito no está. Hay huellas redondas hacia la torre.', 'I el Borronet no hi és. Hi ha petjades rodones cap a la torre.'),
    l('uni', '¡Vamos al pueblo! La Torre del Reloj nos espera.', 'Anem al poble! La Torre del Rellotge ens espera.'),
  ],
  'borron-revenge': [
    l('borron', '¡Vuelvo a ser grande! Me dieron los números del reloj, y nunca se acaban.', 'Torno a ser gran! Em van donar els números del rellotge, i no s’acaben mai.'),
    l('borron', 'Si me ganas, el reloj vuelve a ser del pueblo. ¡En guardia!', 'Si em guanyes, el rellotge torna a ser del poble. En guàrdia!'),
  ],
  'borron-revenge-phase': [
    l('borron', '¡Me estás quitando los números uno a uno!', 'M’estàs prenent els números un a un!'),
  ],
  'tower-shrinks': [
    l('borroncito', 'Snif… Me dijo que los números del reloj nunca se acaban.', 'Snif… Em va dir que els números del rellotge no s’acaben mai.'),
    l('borroncito', 'Era el Cero. Está ahí arriba, con la campana grande.', 'Era el Zero. És allà dalt, amb la campana gran.'),
  ],
  'zero-meets': [
    l('cero', 'Hola… Soy el Cero. Mira el reloj: del 1 al 12. Y yo no estoy.', 'Hola… Soc el Zero. Mira el rellotge: de l’1 al 12. I jo no hi soc.'),
    l('cero', 'Por eso lo paré. Para que alguien me viera.', 'Per això el vaig aturar. Perquè algú em veiés.'),
    l('uni', '¡Pero si estás en muchos sitios! Vamos a enseñarle dónde, {apodo}.', 'Però si ets a molts llocs! Anem a ensenyar-li on, {apodo}.'),
  ],
  'zero-place': [
    l('tecla', 'Y sin ti, el 10 sería un 1. Tú guardas el sitio, pequeño.', 'I sense tu, el 10 seria un 1. Tu guardes el lloc, petit.'),
    l('cero', 'Perdón por pararlo todo. ¿Puedo tocar yo la campana?', 'Perdó per aturar-ho tot. Puc tocar jo la campana?'),
    l('uni', '¡Claro! Es la décima campana. Tócala fuerte.', 'És clar! És la desena campana. Toca-la fort.'),
  ],
  'trotamundos': [
    l('tecla', '¡Diez campanas! El tiempo vuelve a andar y el pueblo tiene todos sus colores.', 'Deu campanes! El temps torna a córrer i el poble té tots els colors.'),
    l('tecla', 'Has sumado, repartido, medido, contado y leído la hora. Eres Trotamundos de Kalku, {apodo}.', 'Has sumat, repartit, mesurat, comptat i llegit l’hora. Ets Rodamón de Kalku, {apodo}.'),
    l('uni', 'Mira desde la torre: más allá de las Cumbres hay una tierra en blanco.', 'Mira des de la torre: més enllà dels Cims hi ha una terra en blanc.'),
    l('uni', 'Ahí no ha llegado nadie todavía… ¿Oyes? Una campana que no es de este reloj.', 'Allà no hi ha arribat ningú encara… Sents? Una campana que no és d’aquest rellotge.'),
  ],
  'peaks-after-ending': [
    l('uni', '¡Hemos salvado las Cumbres del Viento! Pronto se abrirán más caminos.', 'Hem salvat els Cims del Vent! Aviat s’obriran més camins.'),
    l('uni', 'Mientras, Estela, Bernat, Bolita y Nubecilla tienen encargos para ti.', 'Mentrestant, l’Estela, en Bernat, la Boleta i en Nuvolet tenen encàrrecs per a tu.'),
  ],
  'idle-estela': [
    l('estela', 'Hago una tabla: a un lado lo que cuento y al otro cuántas veces sale.', 'Faig una taula: a un costat el que compto i a l’altre quantes vegades surt.'),
  ],
  'idle-bernat': [
    l('bernat', 'Cuatro palitos y uno cruzado: cinco ovejas. ¡Así no se me escapa ninguna!', 'Quatre pals i un de creuat: cinc ovelles. Així no se me n’escapa cap!'),
  ],
  'idle-nubecilla': [
    l('nubecilla', '¡Ya no tapo el cielo! Bueno… solo un poquito, para hacer sombra.', 'Ja no tapo el cel! Bé… només una miqueta, per fer ombra.'),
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
    l('cima', '¡Qué botas! Con ellas subes los saltos de piedra. Arriba viven Eco y las marmotas. ¿Estarán bien?', 'Quines botes! Amb elles puges els salts de pedra. A dalt viuen l’Eco i les marmotes. Estaran bé?'),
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
    l('remo', '¡La cesta! Cada compuerta se abre repartiendo peces a partes iguales. Así el agua llegará a la cala.', 'La cistella! Cada comporta s’obre repartint peixos a parts iguals. Així l’aigua arribarà a la cala.'),
    l('uni', '¡Vamos a repartir!', 'Som-hi, a repartir!'),
  ],
  'lake-one': [
    l('uni', '¡Mira, allí! Una cabecita en el agua… ¡Es Nácar! Ya ve una luz.', 'Mira, allà! Un caparró a l’aigua… És la Nàcar! Ja veu una llum.'),
  ],
  'lake-two': [
    l('nacar', '¡Ya casi llego! ¡Un farolillo más, por favor!', 'Ja gairebé hi soc! Un fanalet més, si us plau!'),
  ],
  'bruno-bike': [
    l('bruno', '¡{apodo}! Con los tablones que sobraron te he hecho una bici, para ir más rápido por Kalku.', '{apodo}! Amb els taulons que van sobrar t’he fet una bici, per anar més de pressa per Kalku.'),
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
  molan: 'molan',
  trufa: 'trufa',
  nora: 'nora',
  tachon: 'tachon',
  'capitan-tachon': 'capitan-tachon',
  merce: 'merce',
  teo: 'teo',
  ona: 'ona',
  tortuga: 'tortuga',
  platillo: 'platillo',
  romana: 'romana',
  albert: 'albert',
  nerea: 'nerea',
  lia: 'lia',
  cangrejo: 'cangrejo',
  pinza: 'pinza',
  prisma: 'prisma',
  estela: 'estela',
  bernat: 'bernat',
  nubarron: 'nubarron',
  nubecilla: 'nubecilla',
  moda: 'moda',
  cero: 'cero',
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
