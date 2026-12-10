import type { StepId } from './story.js';

/**
 * Pasos de la historia por nombre (#196). Hasta el hito 11 el guardado solo
 * llevaba el número del paso (`StoryState.step`), así que rehacer una región
 * rompía las partidas a medias. Ahora cada guardado lleva también el id del
 * paso (`stepId`), y los guardados de antes se traducen con estas tablas.
 *
 * Reglas (con test):
 * - Una partida guardada en cualquier paso de antes carga en un paso válido.
 * - Quien había terminado la región la sigue teniendo terminada.
 * - Un paso que ya no existe lleva al equivalente más cercano del guion nuevo.
 * - Zonas abiertas, tesoros, objetos y Cifras no dependen del paso: nunca se pierden.
 */

/** Id que se guarda cuando la historia de la región está terminada. */
export const END_STEP: StepId = 'end';

/**
 * Un paso de cómo era la región antes del hito 11: su id y, si ha cambiado,
 * adónde lleva ahora (`to`) y cuánto se lleva hecho (`count`; `keep` = lo que tenía).
 */
export interface LegacyStep {
  id: StepId;
  to?: StepId;
  count?: number | 'keep';
}

/**
 * Los pasos de cada región tal como se guardaban por número antes del hito 11.
 * Un guardado sin `stepId` se lee con esta lista: el número es la posición aquí.
 * No se cambia nunca: si una región se rehace otra vez, el guardado ya lleva `stepId`
 * y lo que haga falta va en `STEP_RENAMES`.
 */
export const LEGACY_STEPS: Readonly<Record<string, readonly LegacyStep[]>> = {
  // Pradera Uno de cinco capítulos (hito 3) → seis capítulos con castillos (hito 11).
  'pradera-uno': [
    { id: 'prologue' },
    { id: 'create' },
    { id: 'training' },
    { id: 'first-rescue' },
    { id: 'meet-bruno' },
    // Los tablones ganados en combates pasan a ser huecos del puente ya cerrados.
    { id: 'planks', to: 'bridge', count: 'keep' },
    { id: 'bruno-fix', to: 'bridge', count: 3 },
    // Con el puente arreglado, lo siguiente ahora es el Castillo de las Sumas (la cueva viene después).
    { id: 'meet-lina', to: 'meet-pedrolo' },
    { id: 'crystals', to: 'meet-pedrolo' },
    { id: 'lina-light', to: 'meet-pedrolo' },
    { id: 'meet-pedrolo' },
    // Los acertijos de Pedrolo ahora son una llave del castillo: ya puede entrar.
    { id: 'riddles', to: 'castle-sumas' },
    // Quien estaba con el jefe sigue con el jefe; los castillos quedan abiertos para visitarlos.
    { id: 'boss' },
  ],
  'bosque-decenas': [
    { id: 'meet-olma' },
    // Las bellotas ahora son los sacos de Olma (puzle de varias soluciones): lo hecho se queda.
    { id: 'acorns', count: 'keep' },
    // Con los sacos llenos, Olma abre el claro: quien iba a llevárselos pasa a los farolillos.
    { id: 'olma-acorns', to: 'lanterns' },
    { id: 'lanterns' },
    // Desde el 10 dic ya no hay que volver a contárselo a Olma: se sigue con Cuco.
    { id: 'olma-light', to: 'meet-cuco' },
    { id: 'meet-cuco' },
    // Los acertijos de Cuco ahora son el Castillo de las Decenas (Cuco es el portero).
    { id: 'riddles', to: 'castle-decenas' },
    { id: 'boss' },
  ],
  'montes-tablas': [
    { id: 'meet-cima' },
    { id: 'springs', count: 'keep' },
    // Las botas ahora las da el sello de la Fortaleza: quien iba a recogerlas entra en la fortaleza.
    { id: 'cima-boots', to: 'castle-tablas' },
    // Quien ya tenía las botas las conserva: sigue en un paso de después de la fortaleza.
    { id: 'stone-steps' },
    { id: 'ice-crystals' },
    { id: 'meet-eco' },
    // Ya no hay acertijos de Eco: quien estaba con ellos sigue con el jefe.
    { id: 'riddles', to: 'boss' },
    { id: 'boss' },
  ],
  'lago-reparto': [
    { id: 'meet-remo' },
    { id: 'reeds', count: 'keep' },
    // La cesta ahora la da el sello del Palacio.
    { id: 'remo-basket', to: 'castle-reparto' },
    // Quien ya tenía la cesta la conserva.
    { id: 'sluices' },
    { id: 'cove-lanterns' },
    { id: 'meet-nacar' },
    { id: 'riddles', to: 'boss' },
    { id: 'boss' },
  ],
};

/**
 * Pasos renombrados o quitados después del hito 11 (guardados que ya llevan
 * `stepId`): id viejo → el equivalente más cercano.
 */
export const STEP_RENAMES: Readonly<Record<string, Readonly<Record<StepId, LegacyStep>>>> = {
  'bosque-decenas': {
    // 10 dic 2026 (docs/MISIONES-3.md): los farolillos ya enseñan el camino; quien iba a contárselo a Olma busca a Cuco.
    'olma-light': { id: 'olma-light', to: 'meet-cuco' },
  },
};
