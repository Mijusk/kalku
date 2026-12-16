import type { Localized } from '@kalku/exercises';
import { CASTLES, getCastle, type CastleDefinition } from './castles.js';

/**
 * Carta a casa por castillo (#268, idea de Carme en el debate de cuatro;
 * debate de la escuela del 11 dic, duda 4). Media hoja A4 que el docente
 * imprime para toda la clase (o la familia desde «Para adultos»):
 *
 * - Igual para toda la clase: sin nombre del niño, sin notas, sin datos.
 * - Qué hemos aprendido en tres líneas sin jerga, un juego sin pantalla de
 *   diez minutos con cosas que ya hay en casa (nunca comprar nada) y una
 *   pregunta sobre cómo lo hace, no sobre si le sale.
 * - Que no suene a deberes y que diga que no hace falta ningún aparato.
 * - Nada de rapidez ni de ganar al otro (regla 3 y `COMPARES`).
 */

export interface HomeLetter {
  castle: string;
  /** «al Castillo de las Sumas»: con su artículo, para «hemos llegado …». */
  place: Localized;
  learned: readonly [Localized, Localized, Localized];
  game: { title: Localized; text: Localized };
  ask: Localized;
}

const t = (es: string, ca: string): Localized => ({ es, ca });

export const HOME_LETTERS: readonly HomeLetter[] = [
  {
    castle: 'castillo-sumas',
    place: t('al Castillo de las Sumas', 'al Castell de les Sumes'),
    learned: [
      t('Sumar números hasta 20 de cabeza.', 'Sumar nombres fins a 20 de memòria.'),
      t('Sumar «pasando por el 10»: 8 + 5 es 8 + 2 + 3.', 'Sumar «passant pel 10»: 8 + 5 és 8 + 2 + 3.'),
      t('Explicar con palabras cómo se ha hecho una suma.', 'Explicar amb paraules com s’ha fet una suma.'),
    ],
    game: {
      title: t('Cartas que suman', 'Cartes que sumen'),
      text: t(
        'Con una baraja, del 1 al 10. Cada uno saca dos cartas y dice la suma. Si pasa de 10, cuenta su truco: «8 y 2 son 10, y 3 más, 13». No gana nadie: se trata de explicar el truco.',
        'Amb una baralla, de l’1 al 10. Cadascú treu dues cartes i diu la suma. Si passa de 10, explica el seu truc: «8 i 2 fan 10, i 3 més, 13». No guanya ningú: es tracta d’explicar el truc.',
      ),
    },
    ask: t('¿Qué truco usas cuando una suma pasa de 10?', 'Quin truc fas servir quan una suma passa de 10?'),
  },
  {
    castle: 'torre-restas',
    place: t('a la Torre de las Restas', 'a la Torre de les Restes'),
    learned: [
      t('Restar números hasta 20 de cabeza.', 'Restar nombres fins a 20 de memòria.'),
      t('Restar «pasando por el 10»: 13 − 5 es 13 − 3 − 2.', 'Restar «passant pel 10»: 13 − 5 és 13 − 3 − 2.'),
      t('Ver que restar es lo contrario de sumar.', 'Veure que restar és el contrari de sumar.'),
    ],
    game: {
      title: t('Garbanzos bajo la taza', 'Cigrons sota la tassa'),
      text: t(
        'Contad juntos 15 garbanzos (o botones). Uno cierra los ojos y el otro esconde unos cuantos bajo una taza. ¿Cuántos hay debajo? Mirad los que se ven y pensad cuánto falta hasta 15. Levantad la taza para comprobarlo y cambiad.',
        'Compteu junts 15 cigrons (o botons). Un tanca els ulls i l’altre n’amaga uns quants sota una tassa. Quants n’hi ha a sota? Mireu els que es veuen i penseu quant falta fins a 15. Aixequeu la tassa per comprovar-ho i canvieu.',
      ),
    },
    ask: t('¿Cómo sabes cuántos hay debajo de la taza sin mirar?', 'Com saps quants n’hi ha sota la tassa sense mirar?'),
  },
  {
    castle: 'castillo-decenas',
    place: t('al Castillo de las Decenas', 'al Castell de les Desenes'),
    learned: [
      t('Ver los números hasta 100 como decenas y unidades: 47 son 4 decenas y 7 unidades.', 'Veure els nombres fins a 100 com a desenes i unitats: 47 són 4 desenes i 7 unitats.'),
      t('Sumar y restar hasta 100: decenas con decenas y unidades con unidades.', 'Sumar i restar fins a 100: desenes amb desenes i unitats amb unitats.'),
      t('Hacer una decena nueva cuando se juntan más de 10 unidades.', 'Fer una desena nova quan s’ajunten més de 10 unitats.'),
    ],
    game: {
      title: t('Paquetes de diez', 'Paquets de deu'),
      text: t(
        'Con macarrones, palillos o pinzas, haced montones de 10 (en un vaso o con una goma). Uno dice un número, como 36, y el otro lo hace con montones y sueltos: 3 montones y 6 sueltos. Después juntad dos números: montones con montones y sueltos con sueltos.',
        'Amb macarrons, escuradents o pinces, feu munts de 10 (en un got o amb una goma). Un diu un nombre, com 36, i l’altre el fa amb munts i solts: 3 munts i 6 solts. Després ajunteu dos nombres: munts amb munts i solts amb solts.',
      ),
    },
    ask: t('Si tienes 9 sueltos y te dan 3 más, ¿qué haces con ellos?', 'Si tens 9 solts i te’n donen 3 més, què en fas?'),
  },
  {
    castle: 'fortaleza-tablas',
    place: t('a la Fortaleza de las Tablas', 'a la Fortalesa de les Taules'),
    learned: [
      t('Multiplicar es sumar el mismo número varias veces: 4 × 3 es 3 + 3 + 3 + 3.', 'Multiplicar és sumar el mateix nombre diverses vegades: 4 × 3 és 3 + 3 + 3 + 3.'),
      t('Las tablas del 2 al 9, empezando por las del 2, el 5 y el 10.', 'Les taules del 2 al 9, començant per les del 2, el 5 i el 10.'),
      t('Usar una tabla que ya se sabe para otra: 6 × 4 es el doble de 3 × 4.', 'Fer servir una taula que ja se sap per a una altra: 6 × 4 és el doble de 3 × 4.'),
    ],
    game: {
      title: t('Grupos iguales por casa', 'Grups iguals per casa'),
      text: t(
        'Buscad cosas que vayan en grupos iguales: patas de las sillas, ruedas, dedos de las manos, huevos de la huevera. Decid la multiplicación en voz alta: «3 sillas, 4 patas cada una: 3 por 4, 12». Al poner la mesa, ¿cuántos cubiertos hacen falta si cada uno lleva 3?',
        'Busqueu coses que vagin en grups iguals: potes de les cadires, rodes, dits de les mans, ous de l’ouera. Digueu la multiplicació en veu alta: «3 cadires, 4 potes cadascuna: 3 per 4, 12». En parar taula, quants coberts calen si cadascú en porta 3?',
      ),
    },
    ask: t('¿Qué tabla te ayuda a acordarte de otra?', 'Quina taula t’ajuda a recordar-ne una altra?'),
  },
  {
    castle: 'palacio-reparto',
    place: t('al Palacio del Reparto', 'al Palau del Repartiment'),
    learned: [
      t('Repartir en partes iguales y saber cuánto toca a cada uno.', 'Repartir en parts iguals i saber quant toca a cadascú.'),
      t('Dividir con las tablas: 12 ÷ 3 es 4 porque 3 × 4 es 12.', 'Dividir amb les taules: 12 ÷ 3 és 4 perquè 3 × 4 és 12.'),
      t('Qué hacer con lo que sobra cuando no sale exacto.', 'Què fer amb el que sobra quan no surt exacte.'),
    ],
    game: {
      title: t('El reparto de la merienda', 'El repartiment del berenar'),
      text: t(
        'Con fruta troceada, galletas o cartas, repartid entre los que estéis, uno a cada uno por turnos, hasta que no quede o no llegue para todos. ¿Cuánto toca a cada uno? ¿Sobra algo? Decidid juntos qué hacer con lo que sobra.',
        'Amb fruita a trossos, galetes o cartes, repartiu entre els que hi sigueu, un a cadascú per torns, fins que no en quedi o no n’hi hagi per a tothom. Quant toca a cadascú? En sobra cap? Decidiu junts què fer amb el que sobra.',
      ),
    },
    ask: t('Cuando sobra algo al repartir, ¿qué se puede hacer?', 'Quan sobra alguna cosa en repartir, què es pot fer?'),
  },
  {
    castle: 'molino-trozos',
    place: t('al Molino de los Trozos', 'al Molí dels Trossos'),
    learned: [
      t('Partir en trozos iguales y llamarlos por su nombre: mitad, tercio, cuarto…', 'Partir en trossos iguals i dir-los pel seu nom: meitat, terç, quart…'),
      t('Calcular la mitad o un cuarto de una cantidad: la mitad de 12 es 6.', 'Calcular la meitat o un quart d’una quantitat: la meitat de 12 és 6.'),
      t('Que cuanta más gente se reparte algo, más pequeño es cada trozo.', 'Que com més gent es reparteix una cosa, més petit és cada tros.'),
    ],
    game: {
      title: t('Partir la tortilla', 'Partir la truita'),
      text: t(
        'Con una tortilla, una pizza o una hoja de papel, partidla en trozos iguales: en 2, en 4, en 8. ¿Cómo se llama cada trozo? Comparad un trozo de la que se parte en 4 con uno de la que se parte en 8: ¿cuál es más grande?',
        'Amb una truita, una pizza o un full de paper, partiu-la en trossos iguals: en 2, en 4, en 8. Com es diu cada tros? Compareu un tros de la que es parteix en 4 amb un de la que es parteix en 8: quin és més gran?',
      ),
    },
    ask: t('¿Cómo sabes que los trozos son iguales?', 'Com saps que els trossos són iguals?'),
  },
  {
    castle: 'castillo-mercado',
    place: t('al Castillo del Mercado', 'al Castell del Mercat'),
    learned: [
      t('Dar el cambio: cuesta 37 € y pagas con 50 €, te devuelven 13 €.', 'Tornar el canvi: costa 37 € i pagues amb 50 €, et tornen 13 €.'),
      t('Que un metro son 100 centímetros, un kilo 1.000 gramos y un litro 1.000 mililitros.', 'Que un metre són 100 centímetres, un quilo 1.000 grams i un litre 1.000 mil·lilitres.'),
      t('Mirar la unidad antes que el número: medio kilo son 500 g.', 'Mirar la unitat abans que el número: mig quilo són 500 g.'),
    ],
    game: {
      title: t('La tienda de la cocina', 'La botiga de la cuina'),
      text: t(
        'Buscad en la cocina paquetes y botellas y leed juntos lo que pone: ¿1 kg, 500 g, 1 L, 330 ml? Ordenadlos del que pesa poco al que pesa mucho, mirando bien la unidad. Después jugad a la tienda: uno pone precio a un paquete (hasta 100 €) y paga con un billete de 10, 20, 50 o 100; el otro da el cambio contando hacia arriba.',
        'Busqueu a la cuina paquets i ampolles i llegiu junts el que hi diu: 1 kg, 500 g, 1 L, 330 ml? Ordeneu-los del que pesa poc al que pesa molt, mirant bé la unitat. Després jugueu a la botiga: un posa preu a un paquet (fins a 100 €) i paga amb un bitllet de 10, 20, 50 o 100; l’altre torna el canvi comptant endavant.',
      ),
    },
    ask: t('¿Cuántos paquetes de medio kilo hacen un kilo?', 'Quants paquets de mig quilo fan un quilo?'),
  },
  {
    // Debate de cuatro (15 dic): aquí es normal que cueste más; doblar papel y un espejo de mano ayudan más que la pantalla.
    castle: 'castillo-espejos',
    place: t('al Castillo de los Espejos', 'al Castell dels Miralls'),
    learned: [
      t('Contar los lados y los vértices de una figura, aunque esté girada: un cuadrado de punta sigue siendo un cuadrado.', 'Comptar els costats i els vèrtexs d’una figura, encara que estigui girada: un quadrat de punta continua sent un quadrat.'),
      t('Que el perímetro es el borde: se cuentan los lados de fuera, no los cuadritos de dentro.', 'Que el perímetre és la vora: es compten els costats de fora, no els quadrets de dins.'),
      t('Completar una figura simétrica y contar los pasos de un recorrido en una cuadrícula.', 'Completar una figura simètrica i comptar els passos d’un recorregut en una quadrícula.'),
    ],
    game: {
      title: t('El papel doblado', 'El paper doblegat'),
      text: t(
        'Doblad una hoja por la mitad, pintad media figura junto al doblez con un rotulador que traspase o recortadla, y abridla: ¿sale igual a los dos lados? Después, con un espejo de mano sobre la raya, mirad cómo se completa. Si cuesta, es normal: ver formas se entrena jugando, no con prisa.',
        'Doblegueu un full per la meitat, pinteu mitja figura vora el plec amb un retolador que traspassi o retalleu-la, i obriu-lo: surt igual als dos costats? Després, amb un mirall de mà sobre la ratlla, mireu com es completa. Si costa, és normal: veure formes s’entrena jugant, no amb pressa.',
      ),
    },
    ask: t('¿Cuántos lados tiene una señal de stop?', 'Quants costats té un senyal de stop?'),
  },
  {
    // Debate de cuatro (15 dic): los datos se entienden mejor contando cosas de verdad de casa.
    castle: 'observatorio-nubes',
    place: t('al Observatorio de las Nubes', 'a l’Observatori dels Núvols'),
    learned: [
      t('Contar con palitos: cuatro rayas y la quinta cruzada hacen un grupo de cinco.', 'Comptar amb pals: quatre ratlles i la cinquena creuada fan un grup de cinc.'),
      t('Leer una tabla, un pictograma y un gráfico de barras, y decir cuántos más hay de una cosa que de otra.', 'Llegir una taula, un pictograma i un gràfic de barres, i dir quants més n’hi ha d’una cosa que d’una altra.'),
      t('Que la moda es el dato que más se repite, no cuántas veces se repite.', 'Que la moda és la dada que més es repeteix, no quantes vegades es repeteix.'),
    ],
    game: {
      title: t('La encuesta de casa', 'L’enquesta de casa'),
      text: t(
        'Elegid una pregunta (¿qué fruta os gusta más?, ¿de qué color es cada coche que pasa?) y apuntad las respuestas con palitos, cruzando el quinto. Después dibujad un gráfico de barras con un cuadrito por voto. ¿Qué barra es la más alta? Esa es la moda. ¿Cuántos votos más tiene que la más baja?',
        'Trieu una pregunta (quina fruita us agrada més?, de quin color és cada cotxe que passa?) i apunteu les respostes amb pals, creuant el cinquè. Després dibuixeu un gràfic de barres amb un quadret per vot. Quina barra és la més alta? Aquesta és la moda. Quants vots més té que la més baixa?',
      ),
    },
    ask: t('Si tiras un dado diez veces, ¿qué cara ha salido más?', 'Si tires un dau deu vegades, quina cara ha sortit més?'),
  },
  {
    castle: 'torre-reloj',
    place: t('a la Torre del Reloj', 'a la Torre del Rellotge'),
    learned: [
      t('Leer la hora en un reloj de agujas: en punto, y media, y cuarto, menos cuarto y los minutos de 5 en 5.', 'Llegir l’hora en un rellotge d’agulles: en punt, els quarts i els minuts de 5 en 5.'),
      t('Cuánto falta o cuánto dura algo, en minutos.', 'Quant falta o quant dura una cosa, en minuts.'),
      t('Los días de la semana y los meses del año, y cuántos faltan hasta uno.', 'Els dies de la setmana i els mesos de l’any, i quants en falten fins a un.'),
    ],
    game: {
      title: t('El reloj de la cena', 'El rellotge del sopar'),
      text: t(
        'Durante una semana, a la hora de cenar, preguntad: ¿qué hora marca el reloj de agujas? ¿Y cuántos minutos faltan para ir a dormir? Si no tenéis reloj de agujas, haced uno con un plato de cartón y dos agujas de cartulina, una corta y una larga.',
        'Durant una setmana, a l’hora de sopar, pregunteu: quina hora marca el rellotge d’agulles? I quants minuts falten per anar a dormir? Si no teniu rellotge d’agulles, feu-ne un amb un plat de cartró i dues agulles de cartolina, una de curta i una de llarga.',
      ),
    },
    ask: t('¿Cuántos minutos hay en un cuarto de hora?', 'Quants minuts hi ha en un quart d’hora?'),
  },
];

/** Lo que es igual en todas las cartas. */
export const LETTER_TEXT = {
  title: t('Carta a casa', 'Carta a casa'),
  hello: t('Hola, familia. En clase hemos llegado {place} de Kalku.', 'Hola, família. A classe hem arribat {place} de Kalku.'),
  learnedTitle: t('Qué hemos aprendido', 'Què hem après'),
  gameTitle: t('Un juego sin pantalla (10 minutos)', 'Un joc sense pantalla (10 minuts)'),
  askTitle: t('Una pregunta para hacerle', 'Una pregunta per fer-li'),
  noPressure: t('Si un día no puede ser, no pasa nada. Equivocarse también es aprender.', 'Si un dia no pot ser, no passa res. Equivocar-se també és aprendre.'),
  noDevice: t('Para seguir la historia no hace falta ningún aparato en casa.', 'Per seguir la història no cal cap aparell a casa.'),
  footer: t('Kalku · matemáticas en clase', 'Kalku · matemàtiques a classe'),
} as const;

export function homeLetter(castleId: string): HomeLetter | undefined {
  return HOME_LETTERS.find((l) => l.castle === castleId);
}

/** El saludo de la carta con su sitio: «Hola, familia. En clase hemos llegado al Castillo de las Sumas de Kalku.» */
export function letterHello(letter: HomeLetter, locale: 'es' | 'ca'): string {
  return LETTER_TEXT.hello[locale].replace('{place}', letter.place[locale]);
}

/** Comprueba las cartas: una por castillo, textos en es y ca, y que el sitio nombra su castillo. */
export function validateHomeLetters(letters: readonly HomeLetter[] = HOME_LETTERS, castles: readonly CastleDefinition[] = CASTLES): string[] {
  const errors: string[] = [];
  for (const c of castles) {
    const letter = letters.find((l) => l.castle === c.id);
    if (!letter) {
      errors.push(`${c.id}: no tiene carta`);
      continue;
    }
    const texts = [letter.place, ...letter.learned, letter.game.title, letter.game.text, letter.ask];
    for (const x of texts) if (!x.es.trim() || !x.ca.trim()) errors.push(`${c.id}: falta un texto en es o ca`);
    if (!letter.place.es.includes(c.name.es) || !letter.place.ca.includes(c.name.ca)) errors.push(`${c.id}: el sitio no nombra el castillo`);
  }
  for (const l of letters) if (!getCastle(l.castle)) errors.push(`${l.castle}: la carta es de un castillo que no existe`);
  return errors;
}
