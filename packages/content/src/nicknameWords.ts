/**
 * Filtro de la lista de apodos (debate de cuatro, apartado 5, #264): la lista
 * de adjetivo + animal (#185) no puede tener animales que son insulto en el
 * patio ni adjetivos de cuerpo, rapidez o listeza. Aquí está como dato, para
 * que cualquier lista de nombres que vea un niño (apodos propuestos, animales
 * secretos, códigos de tarjeta) se compruebe con el mismo test.
 *
 * Se compara la palabra entera, sin tildes ni mayúsculas, también en plural
 * («cerdos», «gordas»). Las listas ya traen las dos formas de género cuando
 * las dos son insulto («gordo» y «gorda»), pero no al revés: «Zorro» vale.
 */

/** Animales que en el patio se usan para insultar (es y ca). */
export const UNKIND_ANIMALS: readonly string[] = [
  // Castellano
  'cerdo', 'cerda', 'marrano', 'puerco', 'burro', 'asno', 'foca', 'ballena', 'gallina', 'vaca', 'rata', 'mono', 'mona',
  'besugo', 'cabra', 'oveja', 'borrego', 'gusano', 'piojo', 'sapo', 'buitre', 'hiena', 'morsa', 'hipopotamo', 'cachalote',
  'babosa', 'cucaracha', 'mosquita', 'perro', 'perra', 'zorra', 'lagarta', 'pato', 'pava', 'pavo', 'gallo', 'chinche',
  // Català
  'porc', 'porca', 'garri', 'ase', 'ruc', 'burra', 'balena', 'gallina', 'vaca', 'rata', 'mona', 'cabra', 'ovella', 'cuc',
  'poll', 'gripau', 'voltor', 'hiena', 'morsa', 'hipopotam', 'llimac', 'panerola', 'gos', 'gossa', 'llangardaixa',
];

/** Adjetivos de cuerpo, rapidez o listeza: en el patio también son insulto (es y ca). */
export const UNKIND_ADJECTIVES: readonly string[] = [
  // Cuerpo
  'gordo', 'gorda', 'flaco', 'flaca', 'gordito', 'gordita', 'enano', 'enana', 'bajito', 'bajita', 'alto', 'alta', 'grandote',
  'feo', 'fea', 'guapo', 'guapa', 'orejon', 'narigon', 'bizco', 'cojo', 'calvo', 'peludo', 'gafotas', 'canijo', 'fofo',
  'gras', 'grassa', 'grasset', 'prim', 'prima', 'nan', 'nana', 'baixet', 'baixeta', 'lleig', 'lletja', 'orellut', 'nassut', 'guerxo', 'coix', 'calb', 'pelut',
  // Rapidez
  'lento', 'lenta', 'rapido', 'rapida', 'veloz', 'lent', 'lenta', 'rapid', 'rapida', 'veloç', 'tard', 'tardon', 'tardona',
  // Listeza
  'listo', 'lista', 'listillo', 'tonto', 'tonta', 'torpe', 'lerdo', 'bobo', 'boba', 'empollon', 'empollona', 'genio', 'sabiondo',
  'cerebrito', 'burrito', 'zoquete', 'llest', 'llesta', 'ximple', 'babau', 'maldestre', 'beneit', 'enze', 'empollo', 'geni', 'saberut',
];

/** La palabra sin tildes ni mayúsculas, para comparar. */
export function plainWord(word: string): string {
  return word
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

const BLOCKED = new Set([...UNKIND_ANIMALS, ...UNKIND_ADJECTIVES].map(plainWord));

/** Formas que se comprueban de una palabra: tal cual y sin plural. */
function forms(word: string): string[] {
  const w = plainWord(word);
  return [...new Set([w, w.replace(/s$/, ''), w.replace(/es$/, '')])];
}

/** ¿Se puede usar esta palabra en un apodo o un nombre que vea otro niño? */
export function isKindNicknameWord(word: string): boolean {
  return !forms(word).some((f) => BLOCKED.has(f));
}

/** ¿Algún trozo del apodo es insulto en el patio? (separa por espacios y guiones). */
export function isKindNickname(nickname: string): boolean {
  return nickname
    .split(/[\s\-_]+/)
    .filter((w) => w.length > 0)
    .every(isKindNicknameWord);
}

/** Problemas de una lista de palabras (vacío si está bien): lo usan los tests de cada lista. */
export function validateNicknameWords(words: readonly string[]): string[] {
  return words.filter((w) => !isKindNickname(w)).map((w) => `«${w}» es un insulto en el patio`);
}
