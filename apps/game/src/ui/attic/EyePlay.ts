import { EYE, eyeDrift, eyeGuides, eyePlace, eyeRings, eyeShots, eyeText, eyeValue, type EyeNumber, type EyeShot, type EyeTwist } from '@kalku/content';
import { sfx } from '../../audio/sound';
import { tr, trf, type StringKey } from '../../i18n';
import { expectAttic } from '../../testHook';
import { keypadKeys } from '../icons';
import { btn, el, feedbackLine, playHead, ruleKey, tell, type Play, type PlayContext } from './play';

const PRAISE: readonly StringKey[] = ['atticEye1', 'atticEye2', 'atticEye3', 'atticEye4', 'atticEye5'];

/** Un número con letra clara; las fracciones, una cifra encima de otra. */
function numberNode(x: EyeNumber, className = ''): HTMLElement {
  if (x.den === undefined) return el('span', className, eyeText(x));
  const node = el('span', `attic-frac ${className}`.trim());
  node.setAttribute('role', 'img');
  node.setAttribute('aria-label', eyeText(x));
  node.append(el('span', '', String(x.n)), el('span', '', String(x.den)));
  return node;
}

/**
 * A Ojo: una recta con solo los extremos y cinco tiros. Se toca la recta (o se
 * arrastra la flecha, o con las teclas) y se dice «¡Aquí!». Si queda lejos,
 * salen tres marcas y se tira otra vez. Al final siempre se ve dónde estaba.
 */
export class EyePlay implements Play {
  private readonly shots: EyeShot[];
  private index = 0;
  private total = 0;
  private second = false;
  /** Anillas del primer tiro: el segundo nunca las baja. */
  private firstRings = 0;
  /** Tiros en los que han hecho falta las marcas. */
  private helped = 0;
  private at: number | undefined;
  private typed = '';
  private phase: 'aim' | 'shown' = 'aim';
  private line!: HTMLElement;
  private arrow!: HTMLElement;
  private box: HTMLElement | undefined;
  private here: HTMLButtonElement | undefined;
  private feedback!: HTMLParagraphElement;
  private rings!: HTMLElement;
  private readonly onKey = (e: KeyboardEvent): void => this.key(e);

  constructor(
    private readonly ctx: PlayContext,
    private readonly twist: EyeTwist,
  ) {
    this.shots = eyeShots(twist, ctx.step, ctx.seed);
    window.addEventListener('keydown', this.onKey);
    this.start();
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onKey);
    expectAttic(undefined);
  }

  get struggling(): boolean {
    return this.helped >= 2;
  }

  private get shot(): EyeShot {
    return this.shots[Math.min(this.index, this.shots.length - 1)] as EyeShot;
  }

  private get reading(): boolean {
    return this.twist === 'read';
  }

  private get place(): number {
    return eyePlace(this.shot, eyeValue(this.shot.answer));
  }

  private start(): void {
    const { ctx, shot, twist } = this;
    const { locale } = ctx;
    this.second = false;
    this.firstRings = 0;
    this.typed = '';
    this.at = this.reading ? this.place : undefined;
    this.phase = 'aim';
    const question = el('p', 'attic-question attic-eye-ask', tr(this.reading ? 'atticEyeWhat' : 'atticEyeWhere', locale));
    const { ask } = shot;
    if (ask.kind === 'number') question.append(numberNode(ask.value, 'attic-eye-number'));
    if (ask.kind === 'sum') {
      const sum = el('span', 'attic-eye-number');
      sum.append(numberNode(ask.a), el('span', '', ask.op), numberNode(ask.b));
      question.append(sum);
    }
    this.line = this.makeLine();
    this.rings = el('div', 'attic-rings');
    this.feedback = feedbackLine();
    const parts: HTMLElement[] = [playHead(ctx, tr('atticEye', locale), this.index, EYE.shots, () => `${tr(ruleKey({ game: 'eye', twist }), locale)} ${this.askText()}`)];
    if (this.index === 0) parts.push(el('p', 'attic-rule', tr(ruleKey({ game: 'eye', twist }), locale)));
    parts.push(question, this.line, this.rings, this.feedback);
    if (this.reading) {
      this.box = el('span', 'attic-typed');
      this.box.setAttribute('role', 'status');
      question.append(this.box);
      const keypad = el('div', 'keypad attic-keypad');
      keypad.append(...keypadKeys((d) => this.type(d), () => this.erase(), () => this.throw(), { erase: tr('erase', locale), ok: tr('check', locale) }));
      parts.push(keypad);
    } else {
      this.here = btn(tr('atticEyeHere', locale), 'btn btn-primary attic-main', () => this.throw());
      parts.push(this.here);
      tell(this.feedback, tr('atticEyeTouch', locale));
    }
    ctx.root.replaceChildren(...parts);
    ctx.settle();
    this.paint();
    if (this.index === 0) ctx.say(tr(ruleKey({ game: 'eye', twist }), locale));
    expectAttic({ game: 'eye', at: this.place, answer: shot.answer.n, read: this.reading });
  }

  /** La pregunta, para leerla en voz alta. */
  private askText(): string {
    const { ask } = this.shot;
    const what = ask.kind === 'number' ? eyeText(ask.value) : ask.kind === 'sum' ? `${eyeText(ask.a)} ${ask.op} ${eyeText(ask.b)}` : '';
    return `${tr(this.reading ? 'atticEyeWhat' : 'atticEyeWhere', this.ctx.locale)} ${what}`;
  }

  private makeLine(): HTMLElement {
    const { shot, ctx } = this;
    const line = el('div', 'attic-line');
    const track = el('div', 'attic-track');
    this.arrow = el('span', 'attic-arrow');
    const ends = ([[0, shot.from], [1, shot.to]] as const).map(([at, value]) => this.tick(at, value, 'is-end'));
    track.append(...ends, this.arrow);
    line.append(track);
    const name = trf('atticEyeLine', ctx.locale, { from: eyeText(shot.from), to: eyeText(shot.to) });
    line.setAttribute('aria-label', name);
    if (this.reading) {
      line.setAttribute('role', 'img');
      line.setAttribute('aria-label', `${name}. ${trf('atticEyeAt', ctx.locale, { n: Math.round(this.place * 100) })}`);
      return line;
    }
    line.classList.add('is-live');
    line.tabIndex = 0;
    line.setAttribute('role', 'slider');
    line.setAttribute('aria-valuemin', '0');
    line.setAttribute('aria-valuemax', '100');
    const move = (e: PointerEvent): void => {
      if (this.phase !== 'aim') return;
      const rect = track.getBoundingClientRect();
      this.aim((e.clientX - rect.left) / rect.width);
    };
    line.addEventListener('pointerdown', (e) => {
      line.setPointerCapture(e.pointerId);
      sfx('tap');
      move(e);
    });
    line.addEventListener('pointermove', (e) => {
      if (line.hasPointerCapture(e.pointerId)) move(e);
    });
    line.addEventListener('keydown', (e) => {
      const by = { ArrowLeft: -0.01, ArrowDown: -0.01, ArrowRight: 0.01, ArrowUp: 0.01, PageDown: -0.1, PageUp: 0.1 }[e.key];
      const to = e.key === 'Home' ? 0 : e.key === 'End' ? 1 : by === undefined ? undefined : (this.at ?? 0.5) + by;
      if (to === undefined || this.phase !== 'aim') return;
      e.preventDefault();
      this.aim(to);
    });
    return line;
  }

  private tick(at: number, value: EyeNumber, className: string): HTMLElement {
    const node = el('span', `attic-tick ${className}`);
    node.style.left = `${at * 100}%`;
    node.append(numberNode(value));
    return node;
  }

  private aim(at: number): void {
    this.at = Math.max(0, Math.min(1, at));
    this.paint();
  }

  private paint(): void {
    const { at, ctx } = this;
    this.arrow.hidden = at === undefined;
    if (at !== undefined) this.arrow.style.left = `${at * 100}%`;
    if (!this.reading) {
      this.line.setAttribute('aria-valuenow', String(Math.round((at ?? 0.5) * 100)));
      this.line.setAttribute('aria-valuetext', at === undefined ? tr('atticEyeTouch', ctx.locale) : trf('atticEyeAt', ctx.locale, { n: Math.round(at * 100) }));
    }
    if (this.here) this.here.disabled = at === undefined;
    if (this.box) {
      this.box.textContent = this.typed;
      this.box.dataset.empty = String(this.typed === '');
    }
  }

  private type(digit: string): void {
    if (this.phase !== 'aim' || this.typed.length >= String(this.shot.to.n).length) return;
    sfx('tap');
    this.typed = this.typed === '0' ? digit : this.typed + digit;
    this.paint();
  }

  private erase(): void {
    if (this.phase !== 'aim') return;
    this.typed = this.typed.slice(0, -1);
    this.paint();
  }

  private key(e: KeyboardEvent): void {
    if (this.phase !== 'aim' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.attic-ask')) return;
    if (this.reading && /^\d$/.test(e.key)) this.type(e.key);
    else if (this.reading && e.key === 'Backspace') this.erase();
    else if (e.key === 'Enter' && !document.activeElement?.matches('button:focus-visible') && (this.reading || document.activeElement === this.line)) this.throw();
    else return;
    e.preventDefault();
  }

  private throw(): void {
    if (this.phase !== 'aim' || (this.reading ? this.typed === '' : this.at === undefined)) return;
    const { shot, ctx } = this;
    const { locale } = ctx;
    const truth = eyeValue(shot.answer);
    const at = this.reading ? eyePlace(shot, Number(this.typed)) : (this.at ?? 0);
    let rings = eyeRings(shot, at);
    if (!this.second && rings <= EYE.helpAt) {
      // Lejos: tres marcas y otro tiro.
      sfx('wrong');
      this.second = true;
      this.helped += 1;
      this.firstRings = rings;
      this.line.querySelector('.attic-track')?.append(...eyeGuides(shot).map((g) => this.tick(g.at, g.value, 'is-guide')));
      const more = at < this.place;
      const text = tr(this.reading ? (more ? 'atticEyeBigger' : 'atticEyeSmaller') : more ? 'atticEyeMore' : 'atticEyeLess', locale);
      tell(this.feedback, text, 'soft');
      ctx.say(text);
      if (this.reading) this.typed = '';
      this.paint();
      return;
    }
    const aim = rings;
    if (this.second) rings = Math.max(this.firstRings, Math.min(EYE.secondMax, rings));
    this.phase = 'shown';
    this.total += rings;
    ctx.onScore(this.total);
    sfx(rings >= 3 ? 'correct' : 'tap');
    if (rings >= 3) ctx.stage.cheer(rings === 5);
    this.line.classList.remove('is-live');
    this.line.classList.add('is-shown');
    [...this.line.querySelectorAll('.is-end')].forEach((end, i) => end.classList.toggle('is-near', Math.abs(this.place - i) < 0.15));
    const flag = this.tick(eyePlace(shot, truth), shot.answer, 'is-truth');
    this.line.querySelector('.attic-track')?.append(flag);
    this.rings.setAttribute('role', 'img');
    this.rings.setAttribute('aria-label', trf('atticEyeRings', locale, { n: rings }));
    this.rings.append(...Array.from({ length: 5 }, (_, i) => el('span', i < rings ? 'attic-ring is-on' : 'attic-ring')));
    // Con ayuda las anillas tienen tope, pero la frase dice la verdad: si ha clavado el sitio, lo ha clavado.
    const text = tr(this.second && aim === 5 ? 'atticEyeHelped' : (PRAISE[aim - 1] ?? 'atticEye1'), locale);
    tell(this.feedback, text, aim >= 3 ? 'good' : 'info');
    ctx.say(text);
    const last = this.index === EYE.shots - 1;
    const next = btn(tr(last ? 'atticSee' : 'atticNext', locale), 'btn btn-primary attic-main', () => {
      this.index += 1;
      if (last) ctx.onDone(this.total, eyeDrift(this.total));
      else this.start();
    });
    (this.here ?? ctx.root.querySelector('.keypad'))?.replaceWith(next);
    this.here = undefined;
    ctx.settle();
    next.focus({ preventScroll: true });
    expectAttic(undefined);
  }
}
