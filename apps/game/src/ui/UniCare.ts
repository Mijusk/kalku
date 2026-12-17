import { generateExercise, createRng, randomSeed, type Locale, type Exercise, formatExercise, speakExercise } from '@kalku/exercises';
import { MOODS, moodOffers, shieldChoices, type Mood, type MoodOffer } from '@kalku/content';
import { tr, trf, type StringKey } from '../i18n';
import { hasVoice, speak, stopSpeaking } from '../speech';
import { sfx } from '../audio/sound';
import { confetti, reducedMotion } from './fx';
import { portraitCanvas } from './spriteCanvas';
import { glyph, withIcon, type Glyph } from './icons';
import './uniCare.css';

/**
 * Las tarjetas de Uni (#263): la campana de parar, «¿Cómo vas?» con caritas y
 * lo que ofrece con la carita triste (parar, una cuenta fácil o respirar).
 * HTML con letra clara, botones grandes y voz si está puesta. Nada de lo que
 * se elige aquí se guarda.
 */

export interface CareOptions {
  locale: Locale;
  /** Leer en voz alta (voz automática o «a mi ritmo»). */
  voice: boolean;
}

/** Para dar un id distinto al título de cada tarjeta. */
let cards = 0;

/** Una tarjeta de Uni encima del juego; se cierra al resolver la promesa. */
function card(options: CareOptions, title: string, lines: readonly string[]): { root: HTMLElement; body: HTMLElement; close: () => void } {
  const root = document.createElement('div');
  root.className = 'uni-care';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  const box = document.createElement('div');
  box.className = 'uni-care-box';
  const head = document.createElement('div');
  head.className = 'uni-care-head';
  const h = document.createElement('h2');
  h.className = 'uni-care-title';
  cards += 1;
  h.id = `uni-care-title-${cards}`;
  h.textContent = title;
  root.setAttribute('aria-labelledby', h.id);
  head.append(portraitCanvas('uni', 'uni-care-face'), h);
  const body = document.createElement('div');
  body.className = 'uni-care-body';
  for (const line of lines) {
    const p = document.createElement('p');
    p.className = 'uni-care-line';
    p.textContent = line;
    body.append(p);
  }
  box.append(head, body);
  root.append(box);
  document.body.append(root);
  if (options.voice && hasVoice(options.locale)) speak([title, ...lines].join(' '), options.locale);
  return {
    root,
    body,
    close: () => {
      stopSpeaking();
      root.remove();
    },
  };
}

function btn(label: string, className: string, onClick: () => void, aria?: string): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className;
  b.textContent = label;
  if (aria) b.setAttribute('aria-label', aria);
  b.addEventListener('click', onClick);
  return b;
}

function row(...children: HTMLElement[]): HTMLElement {
  const r = document.createElement('div');
  r.className = 'uni-care-row';
  r.append(...children);
  return r;
}

/** Hay una tarjeta de Uni abierta (el mapa espera). */
export function careOpen(): boolean {
  return document.querySelector('.uni-care') !== null;
}

/**
 * La campana de parar: lo que ha hecho hoy y «Parar aquí» o «Un poco más».
 * Nadie se pone triste por parar.
 */
export function showStopBell(options: CareOptions, today: { answers: number; rescued: number }): Promise<'stop' | 'more'> {
  const { locale } = options;
  const lines = [tr('bellText', locale)];
  if (today.answers > 0) lines.push(today.answers === 1 ? tr('bellTodayOne', locale) : trf('bellTodayMany', locale, { n: today.answers }));
  if (today.rescued > 0) lines.push(today.rescued === 1 ? tr('bellRescuedOne', locale) : trf('bellRescuedMany', locale, { n: today.rescued }));
  return new Promise((resolve) => {
    const c = card(options, tr('bellTitle', locale), lines);
    c.root.classList.add('uni-care-bell');
    const title = c.root.querySelector<HTMLElement>('.uni-care-title');
    if (title) withIcon(title, 'bell', 24);
    const stop = btn(tr('bellStop', locale), 'btn btn-primary', () => {
      c.close();
      resolve('stop');
    });
    const more = btn(tr('bellMore', locale), 'btn', () => {
      c.close();
      resolve('more');
    });
    c.body.append(row(stop, more));
    stop.focus();
  });
}

/**
 * Al salvar una región (debate del 15 dic): lo de hoy, qué le espera y dos botones iguales, «Parar por hoy» y
 * «Seguir jugando». Ninguno está marcado: parar no es perder y seguir no es lo bueno.
 */
export function showRegionSaved(options: CareOptions, info: { region: string; next?: string }, done: { answers: number; rescued: number }): Promise<'stop' | 'more'> {
  const { locale } = options;
  const lines: string[] = [];
  if (done.answers > 0) lines.push(done.answers === 1 ? tr('bellTodayOne', locale) : trf('bellTodayMany', locale, { n: done.answers }));
  if (done.rescued > 0) lines.push(done.rescued === 1 ? tr('bellRescuedOne', locale) : trf('bellRescuedMany', locale, { n: done.rescued }));
  lines.push(tr('savedText', locale));
  if (info.next) lines.push(trf('savedNext', locale, { region: info.next }));
  return new Promise((resolve) => {
    const c = card(options, trf('savedTitle', locale, { region: info.region }), lines);
    const stop = btn(tr('savedStop', locale), 'btn', () => {
      c.close();
      resolve('stop');
    });
    const more = btn(tr('savedMore', locale), 'btn', () => {
      c.close();
      resolve('more');
    });
    c.body.append(row(stop, more));
  });
}

/** Al parar: hasta la próxima, sin pena ni culpa. */
export function showBye(options: CareOptions): Promise<void> {
  return new Promise((resolve) => {
    const c = card(options, tr('byeTitle', options.locale), [tr('byeText', options.locale)]);
    const ok = btn(tr('byeButton', options.locale), 'btn btn-primary', () => {
      c.close();
      resolve();
    });
    c.body.append(row(ok));
    ok.focus();
  });
}

/** Las tres caras de Uni (pixel art, nunca llorando) y su palabra. */
const FACE: Record<Mood, StringKey> = { happy: 'moodHappy', ok: 'moodOk', sad: 'moodSad' };

/** «¿Cómo vas?» con tres caritas. Se puede no contestar («Seguir»). */
export function askMood(options: CareOptions): Promise<Mood | undefined> {
  const { locale } = options;
  return new Promise((resolve) => {
    const c = card(options, tr('moodAsk', locale), []);
    const faces = MOODS.map((m) =>
      btn('', `btn uni-care-face-btn uni-care-${m}`, () => {
        c.close();
        resolve(m);
      }, tr(FACE[m], locale)),
    );
    faces.forEach((b, i) => {
      const m = MOODS[i] as Mood;
      const face = document.createElement('span');
      face.className = 'uni-care-emoji';
      face.append(glyph({ uni: m }, 64));
      const label = document.createElement('span');
      label.setAttribute('aria-hidden', 'true');
      label.textContent = tr(FACE[m], locale);
      b.append(face, label);
    });
    const skip = btn(tr('moodSkip', locale), 'btn btn-small', () => {
      c.close();
      resolve(undefined);
    });
    c.body.append(row(...faces), row(skip));
    faces[0]?.focus();
  });
}

/** Lo que dice Uni con una carita que no es triste (un globo y se sigue). */
export function moodReply(options: CareOptions, mood: Exclude<Mood, 'sad'>): Promise<void> {
  return new Promise((resolve) => {
    const c = card(options, tr(mood === 'happy' ? 'moodHappyReply' : 'moodOkReply', options.locale), []);
    const ok = btn(tr('moodGo', options.locale), 'btn btn-primary', () => {
      c.close();
      resolve();
    });
    c.body.append(row(ok));
    ok.focus();
  });
}

const OFFER_KEY: Record<MoodOffer, StringKey> = { stop: 'offerStop', easy: 'offerEasy', breathe: 'offerBreathe' };
const OFFER_ICON: Record<MoodOffer, Glyph> = { stop: 'sleep', easy: { uni: 'happy' }, breathe: 'balloon' };

/** La carita triste: Uni ofrece parar, una cuenta fácil o respirar (o seguir sin más). */
export function offerAfterSad(options: CareOptions): Promise<MoodOffer | undefined> {
  const { locale } = options;
  return new Promise((resolve) => {
    const c = card(options, tr('moodSadOffer', locale), []);
    const offers = moodOffers('sad').map((o) =>
      withIcon(
        btn(tr(OFFER_KEY[o], locale), `btn uni-care-offer uni-care-offer-${o}`, () => {
          c.close();
          resolve(o);
        }),
        OFFER_ICON[o],
        36,
      ),
    );
    const none = btn(tr('offerNone', locale), 'btn btn-small', () => {
      c.close();
      resolve(undefined);
    });
    c.body.append(row(...offers), row(none));
    offers[0]?.focus();
  });
}

/** Respirar con Uni: un globo que crece (inspira) y se encoge (suelta) tres veces. */
export function breathe(options: CareOptions): Promise<void> {
  const { locale } = options;
  return new Promise((resolve) => {
    const c = card(options, tr('breatheTitle', locale), []);
    const ball = document.createElement('div');
    ball.className = 'uni-care-balloon';
    ball.setAttribute('aria-hidden', 'true');
    const say = document.createElement('p');
    say.className = 'uni-care-line uni-care-breath';
    say.setAttribute('aria-live', 'polite');
    c.body.append(ball, say);
    const steps: { key: StringKey; grow: boolean }[] = [];
    for (let i = 0; i < 3; i++) steps.push({ key: 'breatheIn', grow: true }, { key: 'breatheOut', grow: false });
    const stepMs = reducedMotion() ? 2500 : 4000;
    let i = 0;
    const next = (): void => {
      const step = steps[i];
      if (!step) {
        say.textContent = tr('breatheDone', locale);
        ball.classList.remove('grow');
        const ok = btn(tr('moodGo', locale), 'btn btn-primary', () => {
          c.close();
          resolve();
        });
        c.body.append(row(ok));
        ok.focus();
        return;
      }
      say.textContent = tr(step.key, locale);
      if (options.voice && hasVoice(locale)) speak(say.textContent, locale);
      ball.classList.toggle('grow', step.grow);
      i += 1;
      window.setTimeout(next, stepMs);
    };
    next();
  });
}

/**
 * Una cuenta fácil, solo para sentirse bien: tres botones grandes, sin
 * tiempo. Si falla, se marcan las otras y vuelve a elegir. No cuenta para nada.
 */
export function easySum(options: CareOptions, exercise: Exercise = generateExercise('add-within-10', createRng(randomSeed()))): Promise<void> {
  const { locale } = options;
  return new Promise((resolve) => {
    const c = card(options, tr('easyAsk', locale), []);
    const sum = document.createElement('p');
    sum.className = 'exercise uni-care-sum';
    sum.textContent = formatExercise(exercise, '▢', locale);
    const feedback = document.createElement('p');
    feedback.className = 'uni-care-line';
    feedback.setAttribute('aria-live', 'polite');
    if (options.voice && hasVoice(locale)) speak(speakExercise(exercise, locale), locale);
    const answer = exercise.answer;
    const shuffled = shieldChoices(answer, createRng(randomSeed()));
    const choices = shuffled.map((n) =>
      btn(String(n), 'btn btn-choice', () => {
        if (n === answer) {
          sfx('correct');
          confetti(40);
          feedback.textContent = tr('easyDone', locale);
          choicesRow.replaceChildren(
            btn(tr('moodGo', locale), 'btn btn-primary', () => {
              c.close();
              resolve();
            }),
          );
          (choicesRow.firstElementChild as HTMLElement | null)?.focus();
        } else {
          sfx('wrong');
          feedback.textContent = tr('wrongRetry', locale);
          choices.forEach((b) => {
            if (b.textContent === String(n)) b.disabled = true;
          });
        }
      }),
    );
    const choicesRow = row(...choices);
    c.body.append(sum, choicesRow, feedback);
    choices[0]?.focus();
  });
}
