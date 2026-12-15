import {
  classRoute,
  characterName,
  ESFERA_ORDER,
  homeLetter,
  LETTER_TEXT,
  letterHello,
  OFFICIAL_GRADES,
  paperGradeBands,
  paperTitle,
  PORTRAITS_BY_CHARACTER,
  ROUTE_EXTRAS,
  type CastleDefinition,
  type PaperExam,
} from '@kalku/content';
import { answerText, CHANCE_WORDS, formatExercise, getSkill, isChanceExercise, type Exercise, type Locale, type SkillId } from '@kalku/exercises';
import { tr, trf } from '../i18n';
import { letterLocales, sceneLink, sceneSummary, type LetterCopies } from '../paper';
import { portraitCanvas } from './spriteCanvas';

/**
 * Las hojas de los papeles para el aula (#266, #268, #269), en HTML con letra
 * clara. Cada `.paper-sheet` es un A4 (o media hoja en la carta): en pantalla
 * se ven como vista previa y al imprimir sale solo eso (papel.css).
 */

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', content?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

/** El retrato del Guardián como imagen (se imprime nítido, sin suavizar). */
function guardianPicture(castle: CastleDefinition): HTMLElement {
  const id = PORTRAITS_BY_CHARACTER[castle.guardian];
  const img = el('img', 'paper-portrait');
  img.alt = '';
  if (id) img.src = portraitCanvas(id, 'paper-portrait-canvas').toDataURL('image/png');
  return img;
}

/** La cuenta con el hueco como una caja para escribir (o la respuesta en negrita en la plantilla). */
function exerciseNode(ex: Exercise, locale: Locale, answer: boolean): HTMLElement {
  // El azar en papel (debate del 15 dic): «Rodea: seguro · puede salir · imposible», con la buena en negrita en la plantilla.
  if (isChanceExercise(ex)) {
    const node = el('span', 'q-text q-story');
    node.append(`${ex.story?.[locale] ?? ''} ${tr('chanceCircle', locale)} `);
    CHANCE_WORDS.forEach((w, i) => {
      if (i > 0) node.append(' · ');
      node.append(answer && answerText(ex, locale) === w[locale] ? el('strong', 'q-answer', w[locale]) : w[locale]);
    });
    return node;
  }
  const mark = '\u0000';
  const [before = '', after = ''] = formatExercise(ex, mark, locale).split(mark);
  const node = el('span', ex.story ? 'q-text q-story' : 'q-text');
  node.append(before);
  node.append(answer ? el('strong', 'q-answer', String(ex.answer)) : el('span', 'q-blank'));
  node.append(after);
  return node;
}

function skillList(skills: readonly SkillId[], locale: Locale): string {
  return skills.map((s) => getSkill(s).name[locale]).join(', ');
}

/** La hoja del niño: título, nombre, las 12 cuentas con su hueco. Sin nota ni tiempo. */
export function examSheet(exam: PaperExam, locale: Locale): HTMLElement {
  const sheet = el('section', 'paper-sheet exam-sheet');
  sheet.lang = locale;
  const head = el('header', 'paper-head');
  const titles = el('div', 'paper-titles');
  titles.append(el('h2', 'paper-title', paperTitle(exam.castle)[locale]), el('p', 'paper-subtitle', `${exam.castle.name[locale]} · ${trf('paperSheet', locale, { model: exam.model })}`));
  head.append(guardianPicture(exam.castle), titles, el('p', 'paper-brand', 'Kalku'));
  const meta = el('div', 'exam-meta');
  meta.append(el('span', 'exam-field', tr('paperName', locale)), el('span', 'exam-field exam-field-short', tr('paperDate', locale)));
  const list = el('ol', 'exam-questions');
  exam.exercises.forEach((ex, i) => {
    const li = el('li', ex.story ? 'exam-q exam-q-wide' : 'exam-q');
    li.append(el('span', 'q-n', String(i + 1)), exerciseNode(ex, locale, false));
    list.append(li);
  });
  const foot = el('footer', 'paper-foot', `Kalku · ${exam.castle.name[locale]} · ${trf('paperSheet', locale, { model: exam.model })} · ${trf('paperKeyCode', locale, { code: exam.code })}`);
  sheet.append(head, meta, el('p', 'exam-instructions', tr('paperInstructions', locale)), list, foot);
  return sheet;
}

/** La plantilla del docente: soluciones de las hojas, tabla de conversión y la regla de corrección. */
export function keySheet(exams: readonly PaperExam[], locale: Locale): HTMLElement {
  const first = exams[0];
  const sheet = el('section', 'paper-sheet key-sheet');
  sheet.lang = locale;
  if (!first) return sheet;
  const head = el('header', 'paper-head');
  const titles = el('div', 'paper-titles');
  titles.append(el('h2', 'paper-title', `${tr('paperKeyTitle', locale)} · ${first.castle.name[locale]}`), el('p', 'paper-subtitle', trf('paperKeyCode', locale, { code: first.code })));
  head.append(guardianPicture(first.castle), titles, el('p', 'paper-brand', 'Kalku'));
  sheet.append(head, el('p', 'key-how', tr('paperKeyHow', locale)));
  sheet.append(el('p', 'key-note', first.atLevel ? trf('paperKeyAtLevel', locale, { skills: skillList(first.skills, locale) }) : trf('paperKeyMeasures', locale, { skills: skillList(first.skills, locale) })));

  const table = el('table', 'key-table');
  const head2 = table.createTHead().insertRow();
  for (const label of [tr('paperKeyQuestion', locale), ...exams.map((e) => trf('paperSheet', locale, { model: e.model }))]) {
    const th = el('th', '', label);
    th.scope = 'col';
    head2.append(th);
  }
  const body = table.createTBody();
  for (let i = 0; i < first.exercises.length; i++) {
    const row = body.insertRow();
    const n = el('th', '', String(i + 1));
    n.scope = 'row';
    row.append(n);
    for (const e of exams) {
      const cell = row.insertCell();
      const ex = e.exercises[i];
      if (ex) cell.append(exerciseNode(ex, locale, true));
    }
  }
  sheet.append(table);

  const total = first.exercises.length;
  const grades = el('table', 'key-grades');
  const caption = el('caption', '', tr('paperKeyGrades', locale));
  grades.append(caption);
  const gbody = grades.createTBody();
  const bands = paperGradeBands(total);
  for (const level of ESFERA_ORDER) {
    const band = bands.find((b) => b.level === level);
    if (!band) continue;
    const row = gbody.insertRow();
    const range = band.from === band.to ? String(band.from) : `${band.from}–${band.to}`;
    const th = el('th', '', trf('paperKeyRight', locale, { range, total }));
    th.scope = 'row';
    row.append(th);
    const g = OFFICIAL_GRADES[level];
    row.insertCell().append(el('strong', '', g.code), ` · ${g.name[locale]}`);
  }
  sheet.append(grades);
  const saved = el('div', 'key-saved');
  saved.append(el('p', '', tr('paperKeyNotSaved', locale)), el('span', 'exam-field', ''));
  sheet.append(saved, el('footer', 'paper-foot', `Kalku · ${tr('paperKeyTitle', locale)} · ${trf('paperKeyCode', locale, { code: first.code })}`));
  return sheet;
}

/** Media hoja de la carta a casa, en un idioma. */
function letterHalf(castle: CastleDefinition, locale: Locale): HTMLElement {
  const letter = homeLetter(castle.id);
  const art = el('article', 'letter');
  art.lang = locale;
  if (!letter) return art;
  const head = el('header', 'paper-head');
  const titles = el('div', 'paper-titles');
  titles.append(el('p', 'letter-kicker', LETTER_TEXT.title[locale]), el('h2', 'paper-title', castle.name[locale]));
  head.append(guardianPicture(castle), titles, el('p', 'paper-brand', 'Kalku'));
  const learned = el('ul', 'letter-learned');
  for (const l of letter.learned) learned.append(el('li', '', l[locale]));
  const game = el('div', 'letter-game');
  game.append(el('h3', 'letter-h', `${LETTER_TEXT.gameTitle[locale]}: ${letter.game.title[locale]}`), el('p', '', letter.game.text[locale]));
  art.append(
    head,
    el('p', 'letter-hello', letterHello(letter, locale)),
    el('h3', 'letter-h', LETTER_TEXT.learnedTitle[locale]),
    learned,
    game,
    el('h3', 'letter-h', LETTER_TEXT.askTitle[locale]),
    el('p', 'letter-ask', letter.ask[locale]),
    el('p', 'letter-small', `${LETTER_TEXT.noPressure[locale]} ${LETTER_TEXT.noDevice[locale]}`),
    el('footer', 'paper-foot', LETTER_TEXT.footer[locale]),
  );
  return art;
}

/** Una hoja A4 con dos medias cartas y la línea de cortar. */
export function letterSheet(castle: CastleDefinition, copies: LetterCopies, locale: Locale): HTMLElement {
  const sheet = el('section', 'paper-sheet letter-sheet');
  const [top, bottom] = letterLocales(copies);
  const cut = el('div', 'letter-cut');
  cut.append(el('span', 'letter-cut-label', tr('paperCut', locale)));
  sheet.append(letterHalf(castle, top), cut, letterHalf(castle, bottom));
  return sheet;
}

/** La guía del camino de clase de un castillo: sesiones con su escena, paradas y minutos, y los extras. */
export function routeSheet(castle: CastleDefinition, locale: Locale): HTMLElement {
  const sheet = el('section', 'paper-sheet route-sheet');
  sheet.lang = locale;
  const route = classRoute(castle.id);
  const head = el('header', 'paper-head');
  const titles = el('div', 'paper-titles');
  titles.append(el('h2', 'paper-title', `${tr('paperRouteCard', locale)} · ${castle.name[locale]}`), el('p', 'paper-subtitle', route ? trf('paperRouteSummary', locale, { min: route.minutes, n: route.sessions.length }) : ''));
  head.append(guardianPicture(castle), titles, el('p', 'paper-brand', 'Kalku'));
  sheet.append(head, el('p', 'route-intro', tr('paperRouteIntro', locale)));
  for (const s of route?.sessions ?? []) {
    const box = el('div', 'route-session');
    box.append(el('h3', 'route-h', trf('paperRouteSession', locale, { n: s.index, min: s.minutes })));
    if (s.scene) {
      const scene = el('p', 'route-scene');
      scene.append(el('strong', '', `${tr('paperRouteScene', locale)} `), sceneSummary(s.scene, locale));
      box.append(scene);
      const project = el('a', 'btn btn-small route-project no-print', tr('paperRouteProject', locale));
      project.href = sceneLink(castle.id, s.index, locale);
      box.append(project);
    }
    box.append(el('p', 'route-devices', tr('paperRouteDevices', locale)));
    const list = el('ul', 'route-stops');
    for (const stop of s.stops) {
      const li = el('li', `route-stop route-${stop.kind}`);
      li.append(el('span', '', stop.label[locale]), el('span', 'route-min', `${stop.minutes} min`));
      list.append(li);
    }
    box.append(list);
    sheet.append(box);
  }
  const extras = el('ul', 'route-extras');
  for (const x of ROUTE_EXTRAS) extras.append(el('li', '', x[locale]));
  sheet.append(el('h3', 'route-h', tr('paperRouteExtras', locale)), extras, el('footer', 'paper-foot', `Kalku · ${tr('paperRouteCard', locale)} · ${characterName(castle.guardian)[locale]}`));
  return sheet;
}
