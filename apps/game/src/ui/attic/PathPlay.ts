import { checkPath, eyeText, PATH, pathBoards, pathDrift, pathHint, pathNeighbors, pathSum, tapPath, type PathBoard, type PathPlay as PathScore, type PathTwist } from '@kalku/content';
import { drawTruffle } from '@kalku/art';
import { sfx } from '../../audio/sound';
import { tr, trf } from '../../i18n';
import { expectAttic } from '../../testHook';
import { gridCanvas } from '../spriteCanvas';
import { btn, el, feedbackLine, playHead, ruleKey, tell, type Play, type PlayContext } from './play';

/** Hasta este escalón (1.º), la suma de lo que lleva se ve siempre; después la hace él. */
const SHOW_SUM_TO = 1;

/**
 * El Camino Justo: se arrastra el dedo (o se toca, o con las flechas y Espacio)
 * por casillas vecinas que sumen justo. Al comprobar, dice cuánto falta o
 * sobra y el camino sigue ahí. Tras uno bueno se puede buscar otro más largo.
 */
export class PathPlay implements Play {
  private readonly boards: PathBoard[];
  private readonly scores: PathScore[] = [];
  private path: number[] = [];
  /** El camino bueno más largo de este tablero. */
  private kept = 0;
  private hints = 0;
  private marked: readonly number[] = [];
  private dragging = false;
  /** Comprobaciones fallidas en este tablero: a la tercera, Uni ofrece una pista. */
  private misses = 0;
  /** Se ha apoyado en la última casilla: se quita al levantar el dedo, si no ha tirado de ella. */
  private undo: number | undefined;
  private grid!: HTMLElement;
  private cells: HTMLButtonElement[] = [];
  private trail!: SVGPolylineElement;
  private sum!: HTMLElement;
  private feedback!: HTMLParagraphElement;
  private actions!: HTMLElement;
  private readonly onUp = (): void => {
    this.dragging = false;
    const { undo } = this;
    this.undo = undefined;
    if (undo !== undefined) this.tap(undo);
  };

  constructor(
    private readonly ctx: PlayContext,
    private readonly twist: PathTwist,
  ) {
    this.boards = pathBoards(twist, ctx.step, ctx.seed);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    this.start();
  }

  destroy(): void {
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
    expectAttic(undefined);
  }

  get struggling(): boolean {
    return this.hints >= 2 || this.misses >= 3 || this.scores.some((s) => s.hints >= PATH.hints);
  }

  private get board(): PathBoard {
    return this.boards[Math.min(this.scores.length, this.boards.length - 1)] as PathBoard;
  }

  private num(n: number): string {
    return this.board.unit === 10 ? eyeText({ n, unit: 10 }) : eyeText({ n });
  }

  private start(): void {
    const { ctx, twist, board } = this;
    const { locale } = ctx;
    this.path = [];
    this.kept = 0;
    this.hints = 0;
    this.misses = 0;
    this.marked = [];
    const rule = tr(ruleKey({ game: 'path', twist }), locale);
    const goal = el('p', 'attic-goal');
    goal.append(el('span', '', tr(twist === 'zero' ? 'atticPathGoalZero' : 'atticPathGoal', locale)), el('strong', 'attic-target', this.num(board.target)));
    this.grid = el('div', twist === 'shore' ? 'attic-board has-shores' : 'attic-board');
    this.grid.style.setProperty('--size', String(board.size));
    this.trail = this.makeTrail(board.size);
    this.cells = board.cells.map((value, i) => this.makeCell(value, i));
    this.grid.append(...this.cells, this.trail.ownerSVGElement as SVGSVGElement);
    this.grid.addEventListener('pointermove', (e) => this.drag(e));
    this.sum = el('p', 'attic-sum');
    this.feedback = feedbackLine();
    this.actions = el('div', 'attic-actions');
    ctx.root.replaceChildren(playHead(ctx, tr('atticPath', locale), this.scores.length, PATH.boards, () => `${rule} ${goal.textContent ?? ''}`), el('p', 'attic-rule', rule), goal, this.grid, this.sum, this.feedback, this.actions);
    this.playing();
    this.paint();
    ctx.settle();
    if (this.scores.length === 0) ctx.say(rule);
    expectAttic({ game: 'path', path: board.short, longest: board.longest });
  }

  private makeTrail(size: number): SVGPolylineElement {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
    svg.setAttribute('class', 'attic-trail');
    svg.setAttribute('aria-hidden', 'true');
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    svg.append(line);
    return line;
  }

  private makeCell(value: number, i: number): HTMLButtonElement {
    const { board, ctx } = this;
    const truffle = board.truffle === i;
    const b = el('button', truffle ? 'attic-cell has-truffle' : 'attic-cell');
    b.type = 'button';
    b.append(el('span', '', this.num(value)));
    if (truffle) b.append(gridCanvas(drawTruffle(), 'attic-truffle'));
    b.setAttribute('aria-label', trf(truffle ? 'atticPathCellTruffle' : 'atticPathCell', ctx.locale, { row: Math.floor(i / board.size) + 1, col: (i % board.size) + 1, n: this.num(value) }));
    b.addEventListener('pointerdown', (e) => {
      // En táctil el dedo queda «atrapado» en la primera casilla: se suelta para poder arrastrar.
      if (b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId);
      this.dragging = true;
      if (this.path[this.path.length - 1] === i) this.undo = i;
      else this.tap(i);
    });
    // Con el teclado o el lector de pantalla no hay puntero: el clic llega sin `detail`.
    b.addEventListener('click', (e) => {
      if (e.detail === 0) this.tap(i);
    });
    b.addEventListener('keydown', (e) => {
      const move = { ArrowUp: -board.size, ArrowDown: board.size, ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (move === undefined) return;
      e.preventDefault();
      const to = i + move;
      if (to >= 0 && to < board.cells.length && pathNeighbors(board.size, i, to)) this.cells[to]?.focus();
    });
    return b;
  }

  private tap(i: number): void {
    if (this.grid.dataset.locked === 'true') return;
    const next = tapPath(this.board.size, this.path, i);
    if (next.length === this.path.length && next.length > 1) {
      tell(this.feedback, tr('atticPathFar', this.ctx.locale));
      return;
    }
    this.path = next;
    sfx('step');
    this.changed();
  }

  /** La casilla que se ha saltado un gesto rápido, si iba en línea recta. */
  private between(from: number, to: number): number | undefined {
    const { size } = this.board;
    const mid = (from + to) / 2;
    return Number.isInteger(mid) && pathNeighbors(size, from, mid) && pathNeighbors(size, mid, to) && !this.path.includes(mid) ? mid : undefined;
  }

  /** Arrastrar: añade la vecina que pisa el dedo o, si vuelve sobre sus pasos, quita la última. */
  private drag(e: PointerEvent): void {
    if (!this.dragging || this.grid.dataset.locked === 'true') return;
    const i = this.cells.indexOf(document.elementFromPoint(e.clientX, e.clientY)?.closest('.attic-cell') as HTMLButtonElement);
    const last = this.path[this.path.length - 1];
    if (i < 0 || i === last) return;
    this.undo = undefined;
    if (i === this.path[this.path.length - 2]) this.path = this.path.slice(0, -1);
    else if (last !== undefined && !this.path.includes(i) && pathNeighbors(this.board.size, last, i)) this.path = [...this.path, i];
    else {
      const mid = last !== undefined && !this.path.includes(i) ? this.between(last, i) : undefined;
      if (mid === undefined) return;
      this.path = [...this.path, mid, i];
    }
    sfx('step');
    this.changed();
  }

  private changed(): void {
    tell(this.feedback, '');
    this.paint();
  }

  private paint(): void {
    const { board, path } = this;
    this.cells.forEach((c, i) => {
      const on = path.includes(i);
      c.classList.toggle('is-on', on);
      c.classList.toggle('is-last', path[path.length - 1] === i);
      c.classList.toggle('is-hint', this.marked.includes(i) && !on);
      c.setAttribute('aria-pressed', String(on));
    });
    this.trail.setAttribute('points', path.map((i) => `${(i % board.size) + 0.5},${Math.floor(i / board.size) + 0.5}`).join(' '));
    const values = path.map((i) => this.num(board.cells[i] ?? 0));
    const zero = this.twist === 'zero';
    let text = zero ? [this.num(board.target), ...values].join(' − ') : values.join(' + ');
    if (path.length === 0) text = tr('atticPathStart', this.ctx.locale);
    else if (this.ctx.step <= SHOW_SUM_TO && (zero || path.length > 1)) {
      const sum = pathSum(board, path);
      if (!zero || sum <= board.target) text += ` = ${this.num(zero ? board.target - sum : sum)}`;
    }
    this.sum.textContent = text;
    this.sum.dataset.empty = String(path.length === 0);
    for (const b of this.actions.querySelectorAll<HTMLButtonElement>('[data-needs-path]')) b.disabled = path.length < 2;
  }

  /** Botones mientras busca. */
  private playing(): void {
    const { locale } = this.ctx;
    this.grid.dataset.locked = 'false';
    const check = btn(tr('atticPathCheck', locale), 'btn btn-primary attic-main', () => this.check());
    check.dataset.needsPath = '';
    const clear = btn(tr('atticPathClear', locale), 'btn btn-small', () => {
      this.path = [];
      this.changed();
    });
    clear.dataset.needsPath = '';
    const row: HTMLElement[] = [check, clear];
    // Con un camino ya guardado, puede quedárselo cuando quiera; las pistas son para encontrar el primero.
    if (this.kept > 0) row.push(btn(trf('atticPathKeep', locale, { n: this.kept }), 'btn btn-small', () => this.next()));
    else if (this.hints < PATH.hints) row.push(btn(tr('atticHint', locale), 'btn btn-small attic-hint', () => this.hint()));
    this.actions.replaceChildren(...row);
  }

  private hint(): void {
    const { locale } = this.ctx;
    this.hints = Math.min(PATH.hints, this.hints + 1);
    this.marked = pathHint(this.board, this.hints as 1 | 2 | 3);
    this.path = this.hints === 1 ? [] : [...this.marked];
    sfx('spark');
    this.playing();
    this.paint();
    const text = tr(this.hints === 1 ? 'atticPathHint1' : this.hints === 2 ? 'atticPathHint2' : 'atticPathHint3', locale);
    tell(this.feedback, text);
    this.ctx.say(text);
  }

  private check(): void {
    const { board, ctx, path } = this;
    const { locale } = ctx;
    const result = checkPath(board, path);
    if (result.kind !== 'exact') {
      sfx('wrong');
      const zero = this.twist === 'zero';
      const sum = this.num(pathSum(board, path));
      this.misses += 1;
      const what =
        result.kind === 'rule'
          ? tr(this.twist === 'shore' ? 'atticPathNoShore' : 'atticPathNoTruffle', locale)
          : trf(result.kind === 'under' ? (zero ? 'atticPathUnderZero' : 'atticPathUnder') : zero ? 'atticPathOverZero' : 'atticPathOver', locale, { sum, by: this.num(result.by) });
      const text = this.misses % 3 === 0 && this.kept === 0 && this.hints < PATH.hints ? `${what} ${tr('atticPathWantHint', locale)}` : what;
      tell(this.feedback, text, 'soft');
      ctx.say(text);
      return;
    }
    sfx('correct');
    ctx.stage.cheer();
    this.kept = Math.max(this.kept, path.length);
    ctx.onScore(this.scores.reduce((s, p) => s + p.tiles, 0) + this.kept);
    this.grid.dataset.locked = 'true';
    this.cells.forEach((c) => c.classList.toggle('is-exact', c.classList.contains('is-on')));
    const longest = path.length >= board.longest;
    const text = `${trf('atticPathRight', locale, { n: path.length })} ${longest ? tr('atticPathLongest', locale) : trf('atticPathLonger', locale, { n: board.longest })}`;
    tell(this.feedback, text, 'good');
    ctx.say(text);
    ctx.settle();
    const last = this.scores.length === PATH.boards - 1;
    if (longest) {
      const next = btn(tr(last ? 'atticSee' : 'atticNext', locale), 'btn btn-primary attic-main', () => this.next());
      this.actions.replaceChildren(next);
      next.focus({ preventScroll: true });
      return;
    }
    const search = btn(tr('atticPathSearch', locale), 'btn btn-small', () => {
      this.path = [];
      this.marked = [];
      this.cells.forEach((c) => c.classList.remove('is-exact'));
      this.playing();
      this.changed();
    });
    const keep = btn(trf('atticPathKeep', locale, { n: this.kept }), 'btn btn-small', () => this.next());
    this.actions.replaceChildren(search, keep);
    search.focus({ preventScroll: true });
  }

  private next(): void {
    this.scores.push({ tiles: this.kept, longest: this.board.longest, hints: this.hints });
    if (this.scores.length < PATH.boards) {
      this.start();
      return;
    }
    this.ctx.onDone(this.scores.reduce((s, p) => s + p.tiles, 0), pathDrift(this.scores));
  }
}
