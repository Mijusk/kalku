import { MATERIAL, CREATURE_RAMPS, OUTLINE, WHITE } from './palette.js';
import { gridFromRows } from './reward.js';
import type { Grid } from './grid.js';

/**
 * Los animales secretos del login de clase (16×16), dibujados como texto,
 * con contorno oscuro y luz desde arriba a la izquierda. Sustituyen a los
 * emojis de antes (regla de Luis del 14 dic: todo icono en pixel art).
 * Los ids son los de `SECRET_ANIMALS` en `@kalku/content`; `whale` se ve
 * como un delfín (el id no cambia porque está en las tarjetas impresas).
 */
export const ANIMAL_PX = 16;

export type SecretAnimalId = 'fox' | 'owl' | 'frog' | 'whale' | 'hedgehog' | 'turtle';

const K = OUTLINE;
const at = (ramp: readonly number[], i: number): number => ramp[Math.min(i, ramp.length - 1)] ?? K;
const { naranja, marron, verde, azul, gris, rosa, amarillo } = CREATURE_RAMPS;
const { tierra, hoja } = MATERIAL;

interface AnimalDrawing {
  rows: readonly string[];
  colors: Readonly<Record<string, number>>;
}

const ANIMALS: Readonly<Record<SecretAnimalId, AnimalDrawing>> = {
  fox: {
    rows: [
      '................',
      '.kk..........kk.',
      '.kdk........kdk.',
      '.kldk......kddk.',
      '.kllokkkkkkoddk.',
      '..kloooooooodk..',
      '..kooooooooodk..',
      '.kookkooookkodk.',
      '.kookwooookwodk.',
      '.kwwoooooooowwk.',
      '..kwwwwwwwwwwk..',
      '...kwwwkkwwwk...',
      '....kwwkkwwk....',
      '.....kwwwwk.....',
      '......kkkk......',
      '................',
    ],
    colors: { k: K, l: at(naranja, 1), o: at(naranja, 2), d: at(naranja, 3), w: at(naranja, 0) },
  },
  owl: {
    rows: [
      '................',
      '..kk........kk..',
      '..klk......kdk..',
      '..klbkkkkkkbdk..',
      '..kbbbbbbbbbdk..',
      '.kbwwwwbbwwwwdk.',
      '.kwwkkwwwwkkwwk.',
      '.kwkyykwwkyykwk.',
      '.kwkykkwwkykkwk.',
      '.kwwkkwaawkkwwk.',
      '.kbwwwwkkwwwwdk.',
      '.kbbbbbbbbbbbdk.',
      '..kbllbbllbbdk..',
      '..kbbbbbbbbbdk..',
      '...kkkkkkkkkk...',
      '................',
    ],
    colors: { k: K, l: at(marron, 1), b: at(marron, 2), d: at(marron, 3), w: at(marron, 0), y: at(amarillo, 1), a: at(naranja, 2) },
  },
  frog: {
    rows: [
      '................',
      '..kkkk....kkkk..',
      '.klwwlk..kgwwdk.',
      '.klwkkgkkgwkkdk.',
      '.kllkkggggkkgdk.',
      'klllggggggggggdk',
      'klgggggggggggddk',
      'kgpggggggggggpdk',
      'kggkggggggggkgdk',
      '.kggkkkkkkkkggk.',
      '.kgggggggggggdk.',
      '..kgggggggggdk..',
      '..kgkkggggkkdk..',
      '.kggk.kkkk.kgdk.',
      '.kkkk......kkkk.',
      '................',
    ],
    colors: { k: K, l: at(verde, 1), g: at(verde, 2), d: at(verde, 3), w: WHITE, p: at(rosa, 1) },
  },
  whale: {
    rows: [
      '................',
      '........kk......',
      '.......kbk......',
      '......kbbk......',
      '....kkbbbbkk....',
      '...klbbbbbbbkk..',
      '..klbkbbbbbbbdk.',
      'kkllbbbbbbbbbbdk',
      'kwwwwbbbbbbbbbdk',
      '.kkwwwwwwbbbbdk.',
      '...kkwwwwwwbdk..',
      '.....kkwwwbdk.kk',
      '.......kkbdkkkdk',
      '.........kdddddk',
      '..........kkkkk.',
      '................',
    ],
    colors: { k: K, l: at(azul, 1), b: at(azul, 2), d: at(azul, 3), w: at(azul, 0) },
  },
  hedgehog: {
    rows: [
      '................',
      '................',
      '.......k.k.k....',
      '.....kksksksk...',
      '....ksdssdssdkk.',
      '...kfksdssdssdsk',
      '..kffksdssdssddk',
      '.kffkfkdssdssddk',
      'kkffffksdssdsddk',
      'kkffffffksdsddk.',
      '.kmffffffkkkkk..',
      '..kkkffkkffk....',
      '.....kk..kk.....',
      '................',
      '................',
      '................',
    ],
    colors: { k: K, s: at(gris, 2), d: at(gris, 3), f: at(marron, 0), m: at(rosa, 1) },
  },
  turtle: {
    rows: [
      '................',
      '................',
      '......kkkkk.....',
      '....kktsssskk...',
      '...ktsssdsssdk..',
      '..ktssdssssdssk.',
      '.kktsssssdsssdk.',
      'khhkssdsssssdsdk',
      'khkhkkkkkkkkkkkk',
      'khhhhkyyyyyyykk.',
      '.khhhkhhkkkhhk..',
      '..kkkkhhk.khhk..',
      '.....kkkk.kkkk..',
      '................',
      '................',
      '................',
    ],
    colors: { k: K, t: at(tierra, 0), s: at(tierra, 1), d: at(tierra, 3), h: at(hoja, 0), y: at(amarillo, 1) },
  },
};

export const SECRET_ANIMAL_IDS = Object.keys(ANIMALS) as SecretAnimalId[];

export function isSecretAnimalId(id: string): id is SecretAnimalId {
  return Object.prototype.hasOwnProperty.call(ANIMALS, id);
}

/** El dibujo de un animal secreto (16×16). */
export function drawSecretAnimal(id: SecretAnimalId): Grid {
  const d = ANIMALS[id];
  return gridFromRows(d.rows, d.colors);
}
