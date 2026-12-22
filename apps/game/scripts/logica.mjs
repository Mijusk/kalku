/**
 * Un paso de la prueba de lógica del prólogo que esté en pantalla (laberinto,
 * tres en raya o campanas), con el ratón o con el dedo. La jugada buena la
 * apunta `src/testHook.ts` en `window.kalkuLogica` (solo con `npm run dev`).
 *
 * `right()` dice si esta vez acierta. Devuelve el juego, o '' si ahora no toca
 * nada (no hay prueba, o es el turno del Borrón).
 */
export async function logicStep(page, right = () => true) {
  const hint = await page.evaluate(() => (document.querySelector('.logic-panel') ? window.kalkuLogica : undefined));
  if (!hint) return '';
  if (hint.game === 'maze') {
    const box = await page.locator('.logic-board').boundingBox();
    if (!box) return '';
    const side = box.width / hint.size;
    const at = (cell) => [box.x + ((cell % hint.size) + 0.5) * side, box.y + (Math.floor(cell / hint.size) + 0.5) * side];
    // Arrastra a Mía unas casillas; si se equivoca, suelta antes de llegar y lo retoma.
    const path = right() ? hint.path : hint.path.slice(0, 4);
    await page.mouse.move(...at(path[0]));
    await page.mouse.down();
    for (const cell of path.slice(1)) {
      await page.mouse.move(...at(cell), { steps: 2 });
      await page.waitForTimeout(40);
    }
    await page.mouse.up();
    return 'maze';
  }
  if (hint.game === 'row') {
    if (hint.best === undefined) return '';
    const free = hint.board.flatMap((m, i) => (m ? [] : [i]));
    const cell = right() ? hint.best : free[free.length - 1];
    await page.locator('.logic-cell').nth(cell).click({ force: true });
    return 'row';
  }
  const bells = page.locator('.logic-bell-choice');
  const count = await bells.count();
  await bells.nth(right() ? hint.choice : (hint.choice + 1) % count).click({ force: true });
  return 'bells';
}
