import { drawHand, drawMaze, drawTowerBell, MAZE_FLOOR_PX, MAZE_HEDGE_PX, MAZE_PITCH_PX, mazeSidePx } from '@kalku/art';
import {
  bellChoices,
  childHint,
  EMPTY_BOARD,
  lineOf,
  mazeHint,
  mazePath,
  mazeReach,
  mazeStep,
  mazeTrail,
  nextBell,
  place,
  resultOf,
  rivalLevel,
  rivalMove,
  type Bell,
  type BellPuzzle,
  type Locale,
  type Mark,
  type Maze,
  type MazeCell,
  type MazeDir,
  type Rng,
} from '@kalku/exercises';
import { sfx, sfxNote } from '../audio/sound';
import { tr, trf, type StringKey } from '../i18n';
import { hasVoice, onVoicesChanged, speak, stopSpeaking } from '../speech';
import { expectLogic } from '../testHook';
import { stripIconMarks } from '../iconText';
import { glyph, iconButton, richTextPlain } from './icons';
import './logic.css';
import { reducedMotion } from './motion';
import { gridCanvas, portraitCanvas, spriteCanvas } from './spriteCanvas';
import { guardTaps, tapCounts } from './tapGuard';

/** Sin tocar nada este rato, el botón «Pista» late (no salta sola: quien piensa no tiene prisa). */
const NUDGE_MS = 12000;
/** Lo que tarda el Borrón en poner la suya: se tiene que ver que la pone él. */
const RIVAL_MS = 550;
/** A partir de esta partida se marca siempre la mejor casilla. */
const GUIDED_ROUND = 3;
/** La nota de cada campana (semitonos sobre Do): un acorde, suena bien en cualquier orden. */
const BELL_NOTES = [0, 4, 7] as const;
const BELL_NAMES = ['logicBellRed', 'logicBellBlue', 'logicBellYellow'] as const satisfies readonly StringKey[];

const ARROWS: Readonly<Record<string, MazeDir>> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

/**
 * Las tres pruebas de lógica del primer minuto (22 dic 2026): el laberinto,
 * el tres en raya con el Borrón y las campanas en orden. Una frase, un dibujo
 * grande y «Pista». Se juegan con el dedo y ninguna se puede perder: no hay
 * tiempo, ni vidas, ni nada que se quite. La lógica está en
 * `@kalku/exercises` (logic/); aquí solo se pinta y se toca.
 *
 * Cada prueba devuelve si hizo falta ayuda, para que Tecla lo diga con verdad.
 */
export class LogicPanel {
  private readonly root = document.createElement('div');
  private readonly title = document.createElement('p');
  private readonly board = document.createElement('div');
  private readonly side = document.createElement('div');
  private readonly hint = document.createElement('button');
  private readonly timers = new Set<number>();
  private nudge: number | undefined;
  private helped = false;
  /** Lo que hay que quitar al acabar cada prueba (el teclado del laberinto). */
  private cleanup: () => void = () => undefined;
  private stopVoices: () => void = () => undefined;
  /** Los toques de la escena de antes no juegan en la próxima prueba (`guardNext`). */
  private guarded = false;

  constructor(
    host: HTMLElement,
    private readonly locale: Locale,
    private readonly autoVoice: boolean,
  ) {
    this.root.className = 'panel logic-panel';
    this.title.className = 'panel-title logic-title';
    this.title.setAttribute('aria-live', 'polite');
    this.board.className = 'logic-board';
    this.side.className = 'logic-side';
    this.hint.type = 'button';
    this.hint.className = 'btn btn-small logic-hint';
    this.hint.textContent = tr('hint', locale);
    this.root.append(this.title, this.board, this.side);
    host.append(this.root);
  }

  destroy(): void {
    this.end();
    for (const t of this.timers) window.clearTimeout(t);
    this.timers.clear();
    this.root.remove();
  }

  /** `on`: el niño venía tocando para acelerar la escena; esos toques no cuentan en la próxima prueba. */
  guardNext(on: boolean): void {
    this.guarded = on;
  }

  /** Quién se ha salvado, en el sitio de la pregunta: el tablero acabado se queda a la vista. */
  saved(text: string): void {
    this.tell(text);
    this.title.classList.add('logic-saved');
  }

  /** Un aviso en el sitio de la pregunta (sin dejar puesta la frase que leía el lector de pantalla). */
  private tell(text: string): void {
    this.title.removeAttribute('aria-label');
    this.title.textContent = text;
  }

  // ── Lo común ─────────────────────────────────────────────────────────

  private start(game: 'maze' | 'row' | 'bells', ask: StringKey, onHint: () => void): void {
    this.end();
    this.helped = false;
    this.root.dataset.game = game;
    this.board.replaceChildren();
    this.board.className = `logic-board logic-${game}`;
    this.board.removeAttribute('style');
    this.title.classList.remove('logic-saved');
    this.ask(ask);
    this.hint.onclick = () => {
      sfx('tap');
      this.helped = true;
      this.touched();
      onHint();
    };
    this.side.replaceChildren(this.hint);
    const text = stripIconMarks(tr(ask, this.locale));
    const speaker = (): void => {
      if (this.side.querySelector('.btn-speaker') || !hasVoice(this.locale)) return;
      this.side.prepend(iconButton('sound', 'btn-speaker', () => speak(text, this.locale), tr('listen', this.locale)));
      if (this.autoVoice) speak(text, this.locale);
    };
    speaker();
    this.stopVoices = onVoicesChanged(speaker);
    this.touched();
    if (this.guarded) guardTaps(this.root);
  }

  /** Se acabó la prueba: nada más se puede tocar. */
  private end(): void {
    this.cleanup();
    this.cleanup = () => undefined;
    this.stopVoices();
    this.stopVoices = () => undefined;
    stopSpeaking();
    window.clearTimeout(this.nudge);
    this.hint.classList.remove('btn-face-pulse');
    this.side.replaceChildren();
    expectLogic(undefined);
  }

  private ask(key: StringKey): void {
    this.title.removeAttribute('aria-label');
    richTextPlain(this.title, tr(key, this.locale), 36);
  }

  /** El niño ha hecho algo: vuelve a contar el rato hasta que «Pista» late. */
  private touched(): void {
    this.hint.classList.remove('btn-face-pulse');
    window.clearTimeout(this.nudge);
    this.nudge = window.setTimeout(() => this.hint.classList.add('btn-face-pulse'), NUDGE_MS);
  }

  private later(ms: number, run: () => void): void {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      run();
    }, ms);
    this.timers.add(id);
  }

  // ── 1. El laberinto ──────────────────────────────────────────────────

  /** Llevar a Mía hasta Uni con el dedo (o con las flechas). */
  maze(maze: Maze): Promise<boolean> {
    return new Promise((resolve) => {
      let trail: readonly MazeCell[] = [maze.start];
      let over = false;
      const at = (): MazeCell => trail[trail.length - 1] ?? maze.start;
      const side = mazeSidePx(maze.size);

      this.start('maze', 'logicMazeAsk', () => showHint());
      const board = this.board;
      board.append(gridCanvas(drawMaze(maze.size, maze.open), 'logic-maze-art'));
      const path = document.createElement('canvas');
      path.className = 'logic-maze-art logic-maze-trail';
      path.width = side;
      path.height = side;
      path.setAttribute('aria-hidden', 'true');
      const put = (el: HTMLElement, cell: MazeCell): void => {
        el.style.left = `${((MAZE_HEDGE_PX + (cell % maze.size) * MAZE_PITCH_PX) / side) * 100}%`;
        el.style.top = `${((MAZE_HEDGE_PX + Math.floor(cell / maze.size) * MAZE_PITCH_PX) / side) * 100}%`;
        el.style.width = `${(MAZE_FLOOR_PX / side) * 100}%`;
      };
      const goal = portraitCanvas('uni', 'logic-piece logic-goal');
      const mia = spriteCanvas('mia', 'logic-piece logic-mia');
      put(goal, maze.goal);
      put(mia, maze.start);
      board.append(path, goal, mia);

      const paint = (): void => {
        const ctx = path.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, side, side);
        ctx.fillStyle = '#e8901c';
        const mid = (c: number): number => MAZE_HEDGE_PX + c * MAZE_PITCH_PX + MAZE_FLOOR_PX / 2;
        trail.forEach((cell, i) => {
          const next = trail[i + 1];
          if (next === undefined) return;
          const [x1, x2] = [mid(cell % maze.size), mid(next % maze.size)].sort((a, b) => a - b) as [number, number];
          const [y1, y2] = [mid(Math.floor(cell / maze.size)), mid(Math.floor(next / maze.size))].sort((a, b) => a - b) as [number, number];
          ctx.fillRect(x1 - 2, y1 - 2, x2 - x1 + 4, y2 - y1 + 4);
        });
      };

      const clearHint = (): void => board.querySelectorAll('.logic-step').forEach((e) => e.remove());
      const showHint = (): void => {
        if (over) return;
        hand.remove();
        clearHint();
        for (const [i, cell] of mazeHint(maze, at()).entries()) {
          const dot = document.createElement('span');
          dot.className = 'logic-step';
          dot.style.animationDelay = `${i * 160}ms`;
          put(dot, cell);
          board.append(dot);
        }
      };

      const expect = (): void => expectLogic({ game: 'maze', size: maze.size, path: mazePath(maze, at(), maze.goal) });
      const walk = (cells: readonly MazeCell[]): void => {
        if (over || cells.length === 0) return;
        hand.remove();
        clearHint();
        const before = trail.length;
        for (const cell of cells) trail = mazeTrail(trail, cell);
        if (trail.length > before) sfxNote([0, 2, 4, 7, 9][trail.length % 5] ?? 0);
        put(mia, at());
        paint();
        this.touched();
        expect();
        if (at() !== maze.goal) return;
        over = true;
        this.end();
        sfx('correct');
        board.classList.add('logic-done');
        this.later(700, () => resolve(this.helped));
      };

      const cellAt = (x: number, y: number): MazeCell | undefined => {
        const box = board.getBoundingClientRect();
        const col = Math.floor(((x - box.left) / box.width) * maze.size);
        const row = Math.floor(((y - box.top) / box.height) * maze.size);
        return col < 0 || row < 0 || col >= maze.size || row >= maze.size ? undefined : row * maze.size + col;
      };
      let last: { x: number; y: number } | undefined;
      const guarded = this.guarded;
      const shown = performance.now();
      let tapped = -Infinity;
      const reach = (x: number, y: number): void => {
        const cell = cellAt(x, y);
        if (cell !== undefined) walk(mazeReach(maze, at(), cell));
      };
      board.onpointerdown = (e) => {
        if (over) return;
        e.preventDefault();
        board.setPointerCapture(e.pointerId);
        last = { x: e.clientX, y: e.clientY };
        const now = performance.now();
        const gap = now - tapped;
        tapped = now;
        // Un toque de la escena de antes no mueve a la vecina; si el dedo arrastra, sí.
        if (guarded && !tapCounts(now - shown, gap)) return;
        const before = at();
        reach(e.clientX, e.clientY);
        // Tocar a Uni (o a la vecina) no hacía nada y parecía roto: la vecina salta, que es a quien se arrastra.
        if (at() === before) bounce(mia);
      };
      board.onpointermove = (e) => {
        if (!last || over) return;
        // Un dedo rápido salta de un punto a otro: se miran también los de en medio.
        const step = board.getBoundingClientRect().width / maze.size / 2;
        const n = Math.max(1, Math.ceil(Math.hypot(e.clientX - last.x, e.clientY - last.y) / step));
        const from = last;
        for (let i = 1; i <= n; i++) reach(from.x + ((e.clientX - from.x) * i) / n, from.y + ((e.clientY - from.y) * i) / n);
        last = { x: e.clientX, y: e.clientY };
      };
      board.onpointerup = board.onpointercancel = () => (last = undefined);
      const onKey = (e: KeyboardEvent): void => {
        const dir = ARROWS[e.key];
        if (!dir) return;
        e.preventDefault();
        const to = mazeStep(maze, at(), dir);
        if (to !== undefined) walk([to]);
      };
      document.addEventListener('keydown', onKey);
      this.cleanup = () => {
        document.removeEventListener('keydown', onKey);
        board.onpointerdown = board.onpointermove = board.onpointerup = board.onpointercancel = null;
      };

      // La mano enseña el gesto (arrastrar) en las primeras casillas, hasta que el niño toca.
      const hand = this.handOn(board);
      const first = mazePath(maze, maze.start, maze.goal).slice(0, 3);
      const spot = (cell: MazeCell): Keyframe => ({
        left: `${(((cell % maze.size) + 0.5) / maze.size) * 100}%`,
        top: `${((Math.floor(cell / maze.size) + 0.5) / maze.size) * 100}%`,
      });
      Object.assign(hand.style, spot(maze.start));
      if (!reducedMotion()) {
        hand.animate([...first.map(spot), { ...spot(first[first.length - 1] ?? maze.start), opacity: 0 }], { duration: 2200, iterations: Infinity, easing: 'ease-in-out' });
      }
      expect();
    });
  }

  /** La mano dibujada, encima del tablero. */
  private handOn(board: HTMLElement): HTMLCanvasElement {
    const hand = gridCanvas(drawHand(), 'logic-hand');
    board.append(hand);
    return hand;
  }

  // ── 2. Tres en raya con el Borrón ────────────────────────────────────

  /** Partidas de tres en raya hasta que el niño gana una (el Borrón se despista más en cada una). */
  row(grade: number | null, rng: Rng): Promise<boolean> {
    return new Promise((resolve) => {
      let board = EMPTY_BOARD;
      let round = 0;
      let busy = false;
      this.start('row', 'logicRowAsk', () => showBest());
      const cells = Array.from({ length: 9 }, (_, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'logic-cell';
        b.addEventListener('click', () => play(i));
        this.board.append(b);
        return b;
      });

      const label = (i: number): void => {
        const mark = board[i];
        const what = tr(mark === 'child' ? 'logicMine' : mark === 'rival' ? 'logicTheirs' : 'logicFree', this.locale);
        cells[i]?.setAttribute('aria-label', `${trf('logicCell', this.locale, { row: Math.floor(i / 3) + 1, col: (i % 3) + 1 })}: ${what}`);
      };
      const put = (i: number, mark: Mark): void => {
        board = place(board, i, mark);
        cells[i]?.replaceChildren(mark === 'child' ? glyph('star', 48) : spriteCanvas('borron', 'logic-rival'));
        label(i);
      };
      const clearBest = (): void => cells.forEach((c) => c.classList.remove('logic-best'));
      const showBest = (): void => {
        if (busy) return;
        clearBest();
        const best = childHint(board);
        if (best !== undefined) cells[best]?.classList.add('logic-best');
      };
      const childTurn = (): void => {
        busy = false;
        if (round + 1 >= GUIDED_ROUND) showBest();
        expectLogic({ game: 'row', best: childHint(board), board });
      };
      const newRound = (): void => {
        board = EMPTY_BOARD;
        cells.forEach((c, i) => {
          c.replaceChildren();
          c.classList.remove('logic-line', 'logic-line-rival');
          label(i);
        });
        childTurn();
      };
      /** Mira si se ha acabado. Perder o empatar es solo otra partida. */
      const finished = (): boolean => {
        const result = resultOf(board);
        if (result === 'playing') return false;
        busy = true;
        if (result === 'child') {
          for (const i of lineOf(board, 'child') ?? []) cells[i]?.classList.add('logic-line');
          this.end();
          sfx('correct');
          this.later(1000, () => resolve(this.helped));
          return true;
        }
        this.helped = true;
        round += 1;
        for (const i of lineOf(board, 'rival') ?? []) cells[i]?.classList.add('logic-line-rival');
        sfx('tap');
        this.tell(tr('logicRowAgain', this.locale));
        this.later(1500, () => {
          this.ask('logicRowAsk');
          newRound();
        });
        return true;
      };
      const play = (i: number): void => {
        if (busy || board[i] !== undefined) return;
        busy = true;
        expectLogic({ game: 'row', board });
        this.touched();
        clearBest();
        put(i, 'child');
        sfxNote(7);
        if (finished()) return;
        this.later(RIVAL_MS, () => {
          const to = rivalMove(board, rivalLevel(grade, round), rng);
          if (to !== undefined) put(to, 'rival');
          sfxNote(-5);
          if (!finished()) childTurn();
        });
      };
      newRound();
    });
  }

  // ── 3. Las campanas en orden ─────────────────────────────────────────

  /** Poner las campanas que faltan. Al final suena la fila entera. */
  bells(puzzle: BellPuzzle): Promise<boolean> {
    return new Promise((resolve) => {
      let filled = 0;
      let misses = 0;
      let over = false;
      this.start('bells', 'logicBellsAsk', () => help());
      const fill = (slot: HTMLElement, bell: Bell): void => {
        slot.replaceChildren(gridCanvas(drawTowerBell(bell), 'logic-bell-art'));
        slot.setAttribute('aria-label', this.bellName(bell));
      };
      const row = document.createElement('div');
      row.className = 'logic-bell-row';
      row.style.setProperty('--n', String(puzzle.row.length));
      const slots = puzzle.row.map((bell, i) => {
        const slot = document.createElement('span');
        slot.className = 'logic-bell-slot';
        slot.setAttribute('role', 'img');
        if (puzzle.gaps.includes(i)) slot.setAttribute('aria-label', tr('logicGap', this.locale));
        else fill(slot, bell);
        row.append(slot);
        return slot;
      });
      const choices = document.createElement('div');
      choices.className = 'logic-bell-choices';
      const buttons = bellChoices(puzzle).map((bell) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn logic-bell-choice';
        b.setAttribute('aria-label', this.bellName(bell));
        b.append(gridCanvas(drawTowerBell(bell), 'logic-bell-art'));
        b.addEventListener('click', () => pick(bell, b));
        choices.append(b);
        return { bell, b };
      });
      this.board.append(row, choices);

      const ring = (i: number): void => {
        sfxNote(BELL_NOTES[puzzle.row[i] ?? 0] ?? 0);
        bounce(slots[i]);
      };
      /** Suenan las campanas de `from` a `to`, una detrás de otra. */
      const melody = (from: number, to: number, ms: number): number => {
        let n = 0;
        for (let i = from; i < to; i++) {
          if (puzzle.gaps.indexOf(i) >= filled) continue;
          this.later(n * ms, () => ring(i));
          n += 1;
        }
        return n * ms;
      };
      const mark = (): void => {
        slots.forEach((s, i) => s.classList.toggle('logic-gap-now', i === puzzle.gaps[filled]));
        buttons.forEach(({ b }) => b.classList.remove('logic-best'));
        expectLogic({ game: 'bells', choice: buttons.findIndex((x) => x.bell === nextBell(puzzle, filled)) });
      };
      /** Primero se ve el trozo que se repite; si aún no sale, cuál toca. */
      const help = (): void => {
        if (over) return;
        this.helped = true;
        misses += 1;
        slots.forEach((s, i) => s.classList.toggle('logic-unit', Math.floor(i / puzzle.unit) % 2 === 0));
        row.classList.add('logic-units');
        if (misses >= 2) buttons.find((x) => x.bell === nextBell(puzzle, filled))?.b.classList.add('logic-best');
      };
      const pick = (bell: Bell, button: HTMLElement): void => {
        if (over) return;
        this.touched();
        const at = puzzle.gaps[filled];
        if (at === undefined || bell !== nextBell(puzzle, filled)) {
          sfx('wrong');
          shake(button);
          return help();
        }
        const slot = slots[at];
        if (slot) fill(slot, bell);
        filled += 1;
        misses = 0;
        ring(at);
        mark();
        if (filled < puzzle.gaps.length) return;
        over = true;
        this.end();
        choices.classList.add('logic-choices-off');
        this.later(450, () => {
          const ms = melody(0, puzzle.row.length, 150);
          this.later(ms + 150, () => sfx('bells'));
          this.later(ms + 700, () => resolve(this.helped));
        });
      };
      mark();
      // Al empezar, la fila suena una vez: el orden también se oye.
      melody(0, puzzle.row.length, 260);
    });
  }

  private bellName(bell: Bell): string {
    return tr(BELL_NAMES[bell] ?? 'logicBellRed', this.locale);
  }
}

function bounce(el: HTMLElement | undefined): void {
  if (!el || reducedMotion()) return;
  el.animate([{ transform: 'none' }, { transform: 'translateY(-6px) rotate(-12deg)' }, { transform: 'rotate(10deg)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
}

function shake(el: HTMLElement): void {
  if (reducedMotion()) return;
  el.animate([{ transform: 'none' }, { transform: 'rotate(-10deg)' }, { transform: 'rotate(10deg)' }, { transform: 'rotate(-6deg)' }, { transform: 'none' }], { duration: 360 });
}
