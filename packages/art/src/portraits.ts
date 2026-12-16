import { CASTLE_PORTRAITS, type CastlePortraitId } from './castlePortraits.js';
import { hex, newGrid, setPx, type Grid } from './grid.js';

/**
 * Retratos de los personajes de la historia (16×16), dibujados como texto:
 * una letra por píxel y una paleta por retrato ('.' = transparente).
 * Contorno oscuro y luz desde arriba a la izquierda, como el resto.
 * Se ven en la caja de diálogo, ampliados sin suavizar.
 */
export const PORTRAIT_SIZE = 16;

export type PortraitId = 'uni' | 'tecla' | 'bruno' | 'lina' | 'pedrolo' | 'borron' | 'borroncito' | 'olma' | 'cuco' | 'enredo' | 'ovillo' | 'cima' | 'eco' | 'alud' | 'bolita' | 'remo' | 'nacar' | 'remolino' | 'rizo' | 'merce' | 'teo' | 'ona' | 'tortuga' | 'platillo' | 'albert' | 'nerea' | 'lia' | 'cangrejo' | 'pinza' | 'estela' | 'bernat' | 'nubarron' | 'nubecilla' | 'cero' | CastlePortraitId;

interface PortraitSpec {
  rows: readonly string[];
  palette: Readonly<Record<string, string>>;
}

const OUTLINE = '#1b2a1f';

export const PORTRAITS: Readonly<Record<PortraitId, PortraitSpec>> = {
  ...CASTLE_PORTRAITS,
  // Uni: una lucecita amarilla con forma de 1 y ojos grandes.
  uni: {
    rows: [
      '................',
      '......kkkk......',
      '.....kwyyyk.....',
      '....kwyyyyk.....',
      '...kyyyyyyk.....',
      '...kkkyyyyk.....',
      '.....kyyyyk.....',
      '....kyykyykk....',
      '....kyywyywk....',
      '....kyykyykk....',
      '.....koyyook....',
      '.....kyyyyk.....',
      '...kkyyyyyykk...',
      '...kooooooook...',
      '....kkkkkkkk....',
      '................',
    ],
    palette: { k: OUTLINE, y: '#ffd84a', w: '#ffffff', o: '#e8a020' },
  },
  // Abuela Tecla: moño gris, gafas redondas plateadas (dos cristales, dos ojos) y chal morado.
  tecla: {
    rows: [
      '......kkkk......',
      '.....kggggk.....',
      '....kkggggkk....',
      '...kggggggggk...',
      '..kggggggggggk..',
      '..kgssssssssgk..',
      '..ksfffssfffsk..',
      '..ksfkffffkfsk..',
      '..ksfffssfffsk..',
      '..kpsssssssspk..',
      '...ksssrrsssk...',
      '....kssssssk....',
      '...kmmmyymmmk...',
      '..kmmmmyymmmmk..',
      '.kmmmmmyymmmmmk.',
      '.kkkkkkkkkkkkkk.',
    ],
    palette: { k: OUTLINE, g: '#c9c4d6', s: '#f2c79b', f: '#a9b0c8', p: '#e39a7f', r: '#b8432f', m: '#7a4fa3', y: '#f4c542' },
  },
  // Bruno: gorra roja y barba castaña.
  bruno: {
    rows: [
      '................',
      '....kkkkkkkk....',
      '...krrrrrrrrk...',
      '..krrwrrrrrrrk..',
      '..kkkkkkkkkkkkk.',
      '..ksssssssssk...',
      '..ksskksskssk...',
      '..ksskksskssk...',
      '..ksssssssssk...',
      '..kbsssppsssbk..',
      '..kbbbbbbbbbbk..',
      '...kbbbrrbbbk...',
      '....kbbbbbbk....',
      '..kkoookkoookk..',
      '.kooooooooooook.',
      '.kkkkkkkkkkkkkk.',
    ],
    palette: { k: OUTLINE, r: '#c8452f', w: '#ff8a70', s: '#e8b68a', b: '#6b3e26', p: '#c98a5f', o: '#3b6fb6' },
  },
  // Lina: casco amarillo con linterna y pelo naranja.
  lina: {
    rows: [
      '......kkkk......',
      '.....kwwwwk.....',
      '...kkkyyyykkk...',
      '..kyyyyyyyyyyk..',
      '..kyyyyyyyyyyk..',
      '.kkkkkkkkkkkkkk.',
      '.knnsssssssnnk..',
      '.knsskssskssnk..',
      '.knsskssskssnk..',
      '.knssssssssnnk..',
      '..knsssrrssnk...',
      '..knnssssssnk...',
      '...kkggggggkk...',
      '..kgggggggggk...',
      '.kgggggggggggk..',
      '.kkkkkkkkkkkkk..',
    ],
    palette: { k: OUTLINE, w: '#fff6c2', y: '#f4c542', n: '#e0782f', s: '#f2c79b', r: '#d9534f', g: '#4f9a5c' },
  },
  // Pedrolo: guardián de piedra con musgo.
  pedrolo: {
    rows: [
      '...kkkkkkkkkk...',
      '..kmmmmllllllk..',
      '.kmmlllllllllpk.',
      '.kllllllllllppk.',
      '.kllkkklkkklppk.',
      '.kllkykllkyklpk.',
      '.kllkkklkkklppk.',
      '.klllllllllllpk.',
      '.kllllkkkllllpk.',
      '.klllllllllllpk.',
      '.kllkkkkkkkllpk.',
      '.klllllllllllpk.',
      '.kplllllllllppk.',
      '.kpplllllllpppk.',
      '.kkkkkkkkkkkkkk.',
      '................',
    ],
    palette: { k: OUTLINE, l: '#a9a39a', p: '#7d776f', m: '#5fae3f', y: '#ffd84a' },
  },
  // Gran Borrón: nube gris de goma de borrar, ojos enormes y boca abierta.
  borron: {
    rows: [
      '................',
      '....kkk..kkk....',
      '...kllgkkglgk...',
      '..kllggggggggk..',
      '.klgggggggggggk.',
      '.kgwwkgggwwkggk.',
      '.kgwkkgggwkkggk.',
      '.kgwkkgggwkkggk.',
      '.kggggggggggggk.',
      '.kggkkkkkkkkggk.',
      '.kggkrrrrrrkggk.',
      '.kgggkwkkwkgggk.',
      '..kgggggggggdk..',
      '..kdgdggdgddk...',
      '...kkdkkdkkk....',
      '................',
    ],
    palette: { k: OUTLINE, l: '#d6d1e2', g: '#9a94a8', d: '#6c6680', w: '#ffffff', r: '#c0516a' },
  },
  // Borroncito: el Borrón pequeño y contento.
  borroncito: {
    rows: [
      '................',
      '................',
      '................',
      '......kkkk......',
      '....kkllggkk....',
      '...klgggggggk...',
      '..klggggggggk...',
      '..kgwkggwkgggk..',
      '..kgkkggkkgggk..',
      '..kpgggggggpgk..',
      '..kggkggggkggk..',
      '..kgggkkkkgggk..',
      '...kdggggggdk...',
      '....kkdkkdkk....',
      '................',
      '................',
    ],
    palette: { k: OUTLINE, l: '#e3dfec', g: '#b4aec2', d: '#7d7790', w: '#ffffff', p: '#ff9fb4' },
  },
  // Olma: guardabosques del Bosque de las Decenas, con capucha verde.
  olma: {
    rows: [
      '.....kkkkkk.....',
      '...kkhhhgggkk...',
      '..khhhgggggggk..',
      '..khggggggggggk.',
      '.kgggkkkkkkgggk.',
      '.kggksssssskggk.',
      '.kgksseesseskgk.',
      '.kgksswksswkskk.',
      '.kgkssssssssk...',
      '.kkksssrrsssk...',
      '...kkssssssk....',
      '....kkssssk.....',
      '...kccckkccck...',
      '..kcccbbbbccck..',
      '.kcccccbbcccccck',
      '.kkkkkkkkkkkkkkk',
    ],
    palette: { k: OUTLINE, h: '#6fb55a', g: '#3f7d3a', s: '#b9825a', e: OUTLINE, w: '#ffffff', r: '#8a4a3a', c: '#7a5230', b: '#d9b24a' },
  },
  // Cuco: el búho de los acertijos del bosque.
  cuco: {
    rows: [
      '................',
      '...kk......kk...',
      '...kbk....kbk...',
      '...kbbkkkkbbk...',
      '..kbbbbbbbbbbk..',
      '..kbwwkbbkwwbk..',
      '..kbwkwbbwkwbk..',
      '..kbwwkoowwwbk..',
      '..kbbbkookbbbk..',
      '..kblllllllbbk..',
      '..kbllkllklbbk..',
      '..kblllllllbbk..',
      '...kbllkllbbk...',
      '....kbbbbbbk....',
      '....kokkkkok....',
      '...kokk..kkok...',
    ],
    palette: { k: OUTLINE, b: '#8a6a4a', w: '#fff6d8', o: '#f2a33a', l: '#d9c09a' },
  },
  // Gran Enredo: una maraña de lianas que lía las decenas con las unidades.
  enredo: {
    rows: [
      '................',
      '................',
      '................',
      '.....kkkkkkk....',
      '....klllgdggk...',
      '...kldkggkdggk..',
      '..kdkkdggkkgdgk.',
      '..klwwwgdwwwddk.',
      '.kllwwkgdwwkgggk',
      '.klgwwkggwwkggdk',
      '.kgggggdggggdggk',
      '..kdggggdggggdk.',
      '..kgdrdrgrggggk.',
      '...kgdrgrgrdgk..',
      '....kgggdggdk...',
      '.....kkkkkkk....',
    ],
    palette: { k: OUTLINE, g: '#5fa046', d: '#32642d', l: '#aadc78', w: '#ffffff', r: '#c0516a', f: '#8cd264' },
  },
  // Ovillo: el Gran Enredo, ya desenredado.
  ovillo: {
    rows: [
      '................',
      '................',
      '........ff......',
      '.....kkkkkkk....',
      '....klllgdggk...',
      '...kldlgggdggk..',
      '..kdlldgggggdgk.',
      '..kllwwwdwwwddk.',
      '.kllgwkwdwkwgggk',
      '.klggwkwgwkwggdk',
      '.kgggggdggggdggk',
      '..kdggrgdgrggdk.',
      '..kgdgdrrrggggk.',
      '...kgdgggggdgk..',
      '....kgggdggdk...',
      '.....kkkkkkk....',
    ],
    palette: { k: OUTLINE, g: '#96cd78', d: '#5fa055', l: '#cdf0aa', w: '#ffffff', r: '#ff9fb4', f: '#8cd264' },
  },
  // Cima: la del refugio de los Montes, con gorro de lana rojo y bufanda.
  cima: {
    rows: [
      '.......kk.......',
      '......kwwk......',
      '.....kkwwkk.....',
      '....krrrrrrk....',
      '...krrwrrwrrk...',
      '...krrrrrrrrk...',
      '..kwwwwwwwwwwk..',
      '..kbssssssssbk..',
      '..kbskksskksbk..',
      '..kbswksswksbk..',
      '..kbpsssssspbk..',
      '...kbssrrssbk...',
      '....kssssssk....',
      '...krrrrrrrrk...',
      '..kccccrrcccck..',
      '.kkkkkkkkkkkkkk.',
    ],
    palette: { k: OUTLINE, w: '#ffffff', r: '#d9453a', b: '#7a5230', s: '#f2c79b', p: '#f29a8a', c: '#3d7fc4' },
  },
  // Eco: la marmota de los acertijos de los Montes, con sus dientes grandes.
  eco: {
    rows: [
      '................',
      '................',
      '...kk......kk...',
      '..kbbk....kbbk..',
      '..kbbbkkkkbbbk..',
      '..kbbbbbbbbbbk..',
      '.kbbbbbbbbbbbbk.',
      '.kbbkkbbbbkkbbk.',
      '.kbbwkbbbbwkbbk.',
      '.kbbbbllllbbbbk.',
      '.kbblllkklllbbk.',
      '.kbbllllllllbbk.',
      '..kbbllwwllbbk..',
      '...kbbllllbbk...',
      '....kbbbbbbk....',
      '.....kkkkkk.....',
    ],
    palette: { k: OUTLINE, b: '#9a6a3e', l: '#e8d2aa', w: '#ffffff' },
  },
  // Gran Alud: una bola de nieve enorme y enfadada, con piedras pegadas.
  alud: {
    rows: [
      '................',
      '.....kkkkkk.....',
      '...kkwwwwwwkk...',
      '..kwwwwwwggwwk..',
      '.kwwwwwwwgggwwk.',
      '.kwkkwwwwwwkkwk.',
      '.kwwkkwwwwkkwwk.',
      '.kgwwwwwwwwwwwk.',
      '.kggwwkkkkwwwwk.',
      '.kgwwkrrrrkwwwk.',
      '.kwwwwkkkkwwggk.',
      '.kbwwwwwwwwwggk.',
      '..kbbwwwwwwbbk..',
      '...kbbbbbbbbk...',
      '....kkkkkkkk....',
      '................',
    ],
    palette: { k: OUTLINE, w: '#f4f8ff', b: '#bcd4ec', g: '#8a8f99', r: '#c0516a' },
  },
  // Bolita: el Gran Alud, ya pequeñito y tranquilo.
  bolita: {
    rows: [
      '................',
      '................',
      '................',
      '................',
      '.....kkkkkk.....',
      '....kwwwwwwk....',
      '...kwwwwwwwwk...',
      '..kwwkwwwwkwwk..',
      '..kwwkwwwwkwwk..',
      '..kwpwwggwwpwk..',
      '..kwwwkwwkwwwk..',
      '..kbwwwkkwwwbk..',
      '...kbbwwwwbbk...',
      '....kbbbbbbk....',
      '.....kkkkkk.....',
      '................',
    ],
    palette: { k: OUTLINE, w: '#f4f8ff', b: '#bcd4ec', g: '#8a8f99', p: '#ff9fb4' },
  },
  // Lago del Reparto (#166).
  // Remo: barquero con sombrero de paja y camiseta de rayas.
  remo: {
    rows: [
      '................',
      '.....kkkkkk.....',
      '....kyyyyyyk....',
      '....krrrrrrk....',
      '..kkyyyyyyyykk..',
      '..kyyyyyyyyyyk..',
      '...kkssssssk....',
      '...kskssksk.....',
      '...ksssssssk....',
      '...knnsppsnk....',
      '....knnnnnk.....',
      '..kbwbwbwbwbk...',
      '..ksbwbwbwbsk...',
      '...kbwbwbwbk....',
      '....kddkddk.....',
      '....kkkkkkk.....',
    ],
    palette: { k: OUTLINE, y: '#f2d27a', r: '#2f6fb0', s: '#f2c79b', n: '#8a5a2b', p: '#d98a7a', b: '#2f6fb0', w: '#ffffff', d: '#4a3a2a' },
  },
  // Nácar: nutria de los acertijos, con bigotes.
  nacar: {
    rows: [
      '................',
      '................',
      '....kk....kk....',
      '...kbbk..kbbk...',
      '...kbbbkkbbbk...',
      '..kbbbbbbbbbbk..',
      '..kbkkbbbbkkbk..',
      '..kbwkbbbbwkbk..',
      '.kbbbbllllbbbbk.',
      '.kwbllkkkkllbwk.',
      '.kbbllllllllbbk.',
      '..kbbllppllbbk..',
      '...kbbllllbbkk..',
      '....kbbbbbbkbbk.',
      '....kbkkkkbkkbk.',
      '.....k....k..k..',
    ],
    palette: { k: OUTLINE, b: '#6e4a2e', l: '#e6cfa8', w: '#ffffff', p: '#2a1a10' },
  },
  // Gran Remolino: un remolino de agua enfadado que da vueltas sin parar.
  remolino: {
    rows: [
      '................',
      '.....kkkkkk.....',
      '...kkddddddkk...',
      '..kdbbbbbbdddk..',
      '.kdbblllllbbddk.',
      '.kbblkkwwlkkddk.',
      '.kbblkekwlkekdk.',
      '.kbblwwdddwwbdk.',
      '.kbllwdbbbdwlbk.',
      '.kbllwkkkkkwlbk.',
      '.kbblwrrrrrwbbk.',
      '..kbblwkkkwlbk..',
      '..kdbbllllllbk..',
      '...kkdbbbbbkk...',
      '.....kkkkkk.....',
      '................',
    ],
    palette: { k: OUTLINE, w: '#f2fbff', l: '#9fd8f7', b: '#4f9fe0', d: '#2c64a8', e: '#ffffff', r: '#c0516a' },
  },
  // Rizo: el Gran Remolino, ya pequeñito, como una gota con ondas.
  rizo: {
    rows: [
      '................',
      '................',
      '................',
      '.......kk.......',
      '......kwlk......',
      '.....kwllck.....',
      '....kwllllck....',
      '...kllkllkllk...',
      '...klwkllwklk...',
      '..klllllllllck..',
      '..kllppllppllk..',
      '..kcllkkkkllck..',
      '...kcllllllck...',
      '.kkkkcccccckkkk.',
      'kdddkkkkkkkkdddk',
      '.kkk........kkk.',
    ],
    palette: { k: OUTLINE, w: '#ffffff', l: '#9fd8f7', c: '#4f9fe0', p: '#ff9fb4', d: '#7cc8f2' },
  },
  // Costa de los Espejos (15 dic).
  albert: {
    rows: [
      '................',
      '....kkkkkkkk....',
      '...kbbbbbbbbk...',
      '..kkkkkkkkkkkk..',
      '....kssssssk....',
      '....kskssksk....',
      '....kssssssk....',
      '....kwwppwwk....',
      '....kwwwwwwk....',
      '...kyyyywyyyk...',
      '..kyyyyyyyyyyk..',
      '..ksyyyyyyyysk..',
      '...kyyyyyyyyk...',
      '....kbbkkbbk....',
      '....kddkkddk....',
      '....kkk..kkk....',
    ],
    palette: { k: OUTLINE, b: '#2c3e6b', s: '#e8b48c', w: '#f2f2f2', p: '#b0453f', y: '#f3c435', d: '#4a3a2a' },
  },
  nerea: {
    rows: [
      '................',
      '.....kkkkkk.....',
      '....kcccccck....',
      '...kcwcccccck...',
      '...knssssssnk...',
      '...knskssksnk...',
      '...knssssssnk...',
      '...knssppssnk...',
      '....kkssssk.....',
      '...kaaaaaaaak...',
      '..kaaggaaggaak..',
      '..ksgaggaggask..',
      '...kaggaaggak...',
      '....kaaaaaak....',
      '....kddkkddk....',
      '....kkk..kkk....',
    ],
    palette: { k: OUTLINE, c: '#2fa39a', w: '#ffffff', n: '#7a4a2a', s: '#c9926a', p: '#b0453f', a: '#3274b9', g: '#d4d9e1', d: '#4a3a2a' },
  },
  lia: {
    rows: [
      '................',
      '................',
      '.....kkkkkk.....',
      '....knnnnnnk....',
      '...knnnnnnnnk...',
      '...knssssssnk...',
      '..kknskssksnkk..',
      '..knnssssssnnk..',
      '...k.ssppss.k...',
      '....kkssssk.....',
      '....kffffffk....',
      '...ksffffffsk...',
      '....kffwwffk....',
      '....kffffffk....',
      '....kssk.ssk....',
      '....kkk..kkk....',
    ],
    palette: { k: OUTLINE, n: '#e07a2f', s: '#f2c79b', p: '#d98a7a', f: '#f07ea6', w: '#ffffff' },
  },
  pinza: {
    rows: [
      '................',
      '................',
      '................',
      '................',
      '....kkkkkk......',
      '...kmwmmmmk.....',
      '..kmmmmmmmmk....',
      '..kmmwmmmmmk....',
      'kk.kkkkkkkk..kk.',
      'krk.krrrrk..krk.',
      '.krkrrerrerkrk..',
      '..krrrrrrrrrk...',
      '..kkrkkrkkrkk...',
      '...k.k..k..k....',
      '................',
      '................',
    ],
    palette: { k: OUTLINE, m: '#c6a4f3', w: '#ecdcff', r: '#e0574a', e: '#ffffff' },
  },
  cangrejo: {
    rows: [
      '................',
      '.....kkkkkkk....',
      '....kmmmmkwwk...',
      '...kmmwmmkwgwk..',
      '...kmmmmmkwwwk..',
      '....kkkkkkkkk...',
      'kkk.krrrrrrrk.kk',
      'krrkrreerreerkrk',
      'krrkrrekrrekrkrk',
      '.kkrrrrrrrrrrkk.',
      '...krrrrrrrrrk..',
      '....kkkkkkkkk...',
      '...kk.k..k.kk...',
      '..kk..k..k..kk..',
      '................',
      '................',
    ],
    palette: { k: OUTLINE, m: '#9a74d8', w: '#daf4ff', g: '#92d4f7', r: '#e0574a', e: '#ffffff' },
  },
  // Cumbres del Viento (15 dic).
  estela: {
    rows: [
      '................',
      '.....kkkkkk.....',
      '....kbbbbbbk....',
      '...kbbybbbbbk...',
      '...knssssssnk...',
      '...knkwskwsnk...',
      '...knkkskksnk...',
      '...knssppssnk...',
      '....kkssssk.....',
      '...kbbbbbbbbk...',
      '..kbbybbbbbybk..',
      '..ksbbbbybbbsk..',
      '...kbbbbbbbbk...',
      '....kbbbbbbk....',
      '....kddkkddk....',
      '....kkk..kkk....',
    ],
    palette: { k: OUTLINE, b: '#2f3a66', y: '#ffe470', n: '#3a2a1a', s: '#c9926a', w: '#ffffff', p: '#b0453f', d: '#4a3a2a' },
  },
  bernat: {
    rows: [
      '................',
      '....kkkkkkkk....',
      '...khhhhhhhhk...',
      '..kkkkkkkkkkkk..',
      '....kssssssk..k.',
      '....kskssksk..k.',
      '....kssssssk..k.',
      '....kgggggggk.k.',
      '....kkggggkk..k.',
      '...kvvvvvvvvk.k.',
      '..kvvwvvvvwvvkk.',
      '..ksvvvvvvvvsk..',
      '...kvvvvvvvvk...',
      '....kbbkkbbk....',
      '....kddkkddk....',
      '....kkk..kkk....',
    ],
    palette: { k: OUTLINE, h: '#7a5a3a', s: '#e8b48c', g: '#d4d9e1', v: '#5f8f4a', w: '#e9e2c8', b: '#4a3a2a', d: '#2a2018' },
  },
  nubecilla: {
    rows: [
      '................',
      '................',
      '................',
      '................',
      '......kkkk......',
      '....kkwwwwkk....',
      '...kwwwwwwwwk...',
      '..kwwkwwwwkwwk..',
      '..kwwwwwwwwwwk..',
      '.kwwwwwppwwwwwk.',
      '.kwwwwwwwwwwwwk.',
      '..kggggggggggk..',
      '...kkkkkkkkkk...',
      '................',
      '................',
      '................',
    ],
    palette: { k: OUTLINE, w: '#ffffff', g: '#c9d3e6', p: '#ff9fb4' },
  },
  nubarron: {
    rows: [
      '................',
      '................',
      '.....kkkkk......',
      '...kkgggggkkkk..',
      '..kgggglggggggk.',
      '.kggggggggglgggk',
      '.kggwwkgggwwkggk',
      '.kggwekgggwekggk',
      '.kgggggggggggggk',
      '.kggggkkkkkggggk',
      '..kgggkddkgggkk.',
      '...kkkkkkkkkkk..',
      '....y...y...y...',
      '...y...y...y....',
      '................',
      '................',
    ],
    palette: { k: OUTLINE, g: '#8a93a8', l: '#b9c2d4', w: '#ffffff', e: '#24212a', d: '#5b6378', y: '#ffe470' },
  },
  // El Cero (la Torre del Reloj, debate del 15 dic): un aro pequeño color hueso con borde dorado, ojos grandes,
  // mofletes y sin lágrimas. Tímido y algo pillo; el hueco del medio es su forma de ser.
  cero: {
    rows: [
      '................',
      '.....kkkkkk.....',
      '....kyyyyyyk....',
      '...kyhhhhhhyk...',
      '..kyhhkhhkhhyk..',
      '..kyhhkhhkhhyk..',
      '..kyphhhhhhpyk..',
      '..kyhhhkkhhhyk..',
      '..kyhhk..khhyk..',
      '..kyhhhkkhhhyk..',
      '..kyhkhhhhkhyk..',
      '...kyhkkkkhyk...',
      '....kyyyyyyk....',
      '.....kkkkkk.....',
      '......k..k......',
      '.....kk..kk.....',
    ],
    palette: { k: OUTLINE, y: '#e8b93c', h: '#f6ecd4', w: '#ffffff', p: '#ff9fb4' },
  },
  // Valle del Mercado (15 dic).
  merce: {
    rows: [
      '................',
      '.....kkkkkk.....',
      '....knnnnnnk....',
      '...knnnnnnnnk...',
      '...knssssssnk...',
      '...kskssssksk...',
      '...kssssssssk...',
      '....kssppssk....',
      '.....kssssk.....',
      '...kkrrrrrrkk...',
      '..krrggggggrrk..',
      '..ksrggwwggrsk..',
      '...krggggggrk...',
      '....kggggggk....',
      '....kddkkddk....',
      '....kkk..kkk....',
    ],
    palette: { k: OUTLINE, n: '#3a2418', s: '#d9a37a', p: '#b0453f', r: '#c0392b', g: '#4f9a5c', w: '#ffffff', d: '#4a3a2a' },
  },
  teo: {
    rows: [
      '................',
      '.....kkkkkk.....',
      '....kcccccck....',
      '...kcwcccccck...',
      '..kkkkkkkkkkkk..',
      '....kssssssk....',
      '....kskssksk....',
      '....kssssssk....',
      '....knsppsnk....',
      '.....knnnnk.....',
      '...kyyyyyyyyk...',
      '..kbybbbbbbybk..',
      '..ksbbbbbbbbsk..',
      '...kbbbbbbbbk...',
      '....kddkkddk....',
      '....kkk..kkk....',
    ],
    palette: { k: OUTLINE, c: '#7a4fa3', w: '#ffffff', s: '#f2c79b', n: '#8a5a2b', p: '#d98a7a', y: '#ffd84d', b: '#3b6fb6', d: '#4a3a2a' },
  },
  ona: {
    rows: [
      '.....kkkkkk.....',
      '....kjjjjjjk....',
      '....kjwjjjjk....',
      '.....kkkkkk.....',
      '....knnnnnnk....',
      '...knssssssnk...',
      '...knskssksnk...',
      '...knssssssnk...',
      '...knssppssnk...',
      '...knkssssknk...',
      '...kkaaaaaakk...',
      '..ksaaaaaaaask..',
      '...kaaaaaaaak...',
      '...kaawaawaak...',
      '....kddkkddk....',
      '....kkk..kkk....',
    ],
    palette: { k: OUTLINE, j: '#c87a4a', w: '#ffffff', n: '#2a1a10', s: '#a8744f', p: '#b0453f', a: '#2fa39a', d: '#4a3a2a' },
  },
  platillo: {
    rows: [
      '................',
      '................',
      '................',
      '................',
      '...kkkkkkk......',
      '..kyyyyyyyk.....',
      '.kywyyyyyyyk....',
      '.kyyyyyyyyyk.kk.',
      'kooooooooooookgk',
      '.kgggggggggggggk',
      '..kgkkgggggkgk..',
      '...kk.kkkkk.kk..',
      '................',
      '................',
      '................',
      '................',
    ],
    palette: { k: OUTLINE, y: '#e0b84a', w: '#fff8d0', o: '#c99b20', g: '#6fb35a' },
  },
  tortuga: {
    rows: [
      '................',
      '................',
      '......kkkk......',
      '.....kwwwwk.....',
      '....kkyyyykk....',
      '....kwwwwwwk....',
      '...kkyyyyyykk...',
      '..kkllstststk...',
      '.ksllstststsk.k.',
      '.ksstststststkgk',
      '.ktststststskgek',
      'kooooooooooooggk',
      'kppppppppppppgrk',
      '.kkggkkkkkggkkk.',
      '..kggk...kggk...',
      '...kk.....kk....',
    ],
    palette: { k: OUTLINE, w: '#fff2b0', y: '#c99b20', s: '#5f9a4c', t: '#3f7a3a', l: '#9fd07a', o: '#e0b84a', p: '#a87a20', g: '#7cbf5a', e: '#ffffff', r: '#c0516a' },
  },
};

/** Dibuja un retrato en una rejilla de 16×16. */
export function drawPortrait(id: PortraitId): Grid {
  const spec = PORTRAITS[id];
  const g = newGrid(PORTRAIT_SIZE, PORTRAIT_SIZE);
  spec.rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const color = spec.palette[ch];
      if (color !== undefined) setPx(g, x, y, hex(color));
    });
  });
  return g;
}

export type UniMood = 'happy' | 'ok' | 'sad';

/**
 * Uni con tres caras (sustituyen a las caritas de «Uni te cuida»): sonrisa,
 * boca recta y boca un poco hacia abajo con el ceño, sin mofletes.
 * Preocupada, nunca llorando. Solo cambian los ojos y la boca del retrato.
 */
const EYES = '....kykyykyk....';
const NO_EYES = '....kyyyyyyk....';
const UNI_FACE: Readonly<Record<UniMood, Readonly<Record<number, string>>>> = {
  happy: { 7: EYES, 8: EYES, 9: NO_EYES, 10: '.....kkyykok....', 11: '.....kykkyk.....' },
  ok: { 7: EYES, 8: EYES, 9: NO_EYES, 10: '.....koyyyok....', 11: '.....kykkyk.....' },
  sad: { 7: NO_EYES, 8: EYES, 9: EYES, 10: '.....kykkyyk....', 11: '.....kkyykk.....' },
};

export function drawUniMood(mood: UniMood): Grid {
  const base = PORTRAITS.uni;
  const face = UNI_FACE[mood];
  const rows = base.rows.map((row, y) => face[y] ?? row);
  const g = newGrid(PORTRAIT_SIZE, PORTRAIT_SIZE);
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const color = base.palette[ch];
      if (color !== undefined) setPx(g, x, y, hex(color));
    });
  });
  return g;
}

/** Errores de los datos: filas de 16, letras con color. */
export function validatePortraits(): string[] {
  const errors: string[] = [];
  for (const [id, spec] of Object.entries(PORTRAITS)) {
    if (spec.rows.length !== PORTRAIT_SIZE) errors.push(`${id}: tiene ${spec.rows.length} filas`);
    spec.rows.forEach((row, y) => {
      if (row.length !== PORTRAIT_SIZE) errors.push(`${id}: la fila ${y} mide ${row.length}`);
      for (const ch of row) if (ch !== '.' && spec.palette[ch] === undefined) errors.push(`${id}: letra sin color «${ch}»`);
    });
  }
  return errors;
}
