import { weekStanding, weeklyGoal, type ClassWeek, type WeekStanding, type WeeklyStatus } from '@kalku/content';
import { createRng, getSkill, randomSeed, SKILLS, type Locale, type SkillId } from '@kalku/exercises';
import { tr, trf } from '../i18n';
import { addStudentWithCard, animalName, checkStudentNickname, classEntryUrl, regenerateStudentCard, STUDENT_NICKNAME_MAX, type ClassBackend, type ClassInfo, type StudentCard, type StudentInfo } from '../classes';
import { toTeacherError } from '../teacher';
import type { ClassProgressBackend } from '../classProgress';
import type { WeeklyBackend } from '../weeklyChallenge';
import { ClassProgressPanel } from './ClassProgressPanel';
import { classExportCsv, CONFIRM_WORD, confirmsDeletion, exportFileName, type SchoolDataBackend } from '../schoolData';
import { confirmField, downloadFile, printLines, printReceipt } from './dataTools';
import { printCards } from './cards';
import { button, say, show, status, switchButton, text } from './dom';
import { ERROR_TEXT } from './teacherErrors';

export interface ClassPanelOptions {
  backend: ClassBackend;
  /** Dominio de la clase (#55); sin él no sale el botón. */
  progressBackend?: ClassProgressBackend | null;
  /** Reto de la semana (#128); sin él no sale. */
  weeklyBackend?: WeeklyBackend | null;
  /** Fin de curso y registro de accesos (#156, #157); sin él no salen. */
  dataBackend?: SchoolDataBackend | null;
  onClose(): void;
}

function field(label: string, maxLength: number): HTMLInputElement {
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'nickname-input';
  input.autocomplete = 'off';
  input.maxLength = maxLength;
  input.setAttribute('aria-label', label);
  input.placeholder = label;
  return input;
}

/**
 * Clases del docente (#52): crear una clase, añadir alumnos (apodo o iniciales), regenerar el código
 * y imprimir las tarjetas. Los códigos en claro solo viven aquí, en memoria, hasta cerrar la página.
 */
export class ClassPanel {
  private busy = false;
  /** Tarjetas hechas con esta página abierta (nuevas o regeneradas), por alumno. De todos los paneles: salir de «Mis clases» y volver no las pierde. */
  private static readonly pending = new Map<string, StudentCard>();
  /** Tarjetas sin mandar a imprimir: al cerrar la página se pierden sus códigos, así que el navegador pregunta antes. */
  private static readonly unprinted = new Set<string>();
  /** Alumnos con «a mi ritmo» (#262): el informe lo dice. */
  private ownPaceIds = new Set<string>();
  /** Códigos ya vistos de cada clase en esta sesión, para no repetirlos al generar. */
  private readonly taken = new Map<string, Set<string>>();
  private warnedNickname = '';

  constructor(private readonly root: HTMLElement, private readonly locale: Locale, private readonly options: ClassPanelOptions) {
    window.addEventListener('beforeunload', ClassPanel.askBeforeLosingCards);
    void this.showClasses();
  }

  private static readonly askBeforeLosingCards = (e: BeforeUnloadEvent): void => {
    if (ClassPanel.unprinted.size > 0) e.preventDefault();
  };

  private takenFor(classId: string): Set<string> {
    let set = this.taken.get(classId);
    if (!set) this.taken.set(classId, (set = new Set()));
    return set;
  }

  private async run(feedback: HTMLElement, action: () => Promise<void>): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    say(feedback, tr('teacherWorking', this.locale));
    try {
      await action();
    } catch (e) {
      say(feedback, tr(ERROR_TEXT[toTeacherError(e).code], this.locale), 'bad');
    } finally {
      this.busy = false;
    }
  }

  private async showClasses(message?: string): Promise<void> {
    const { locale } = this;
    const { backend } = this.options;
    const feedback = status(message ?? '', 'good');
    let classes: ClassInfo[] = [];
    try {
      classes = await backend.listClasses();
    } catch (e) {
      say(feedback, tr(ERROR_TEXT[toTeacherError(e).code], locale), 'bad');
    }
    const nodes: HTMLElement[] = [text('panel-title', tr('classTitle', locale)), feedback];
    if (classes.length === 0) nodes.push(text('panel-feedback', tr('classNoClasses', locale)));
    for (const c of classes) nodes.push(button('btn btn-small', c.name, () => void this.showClass(c)));
    const name = field(tr('classNewName', locale), 60);
    const create = button('btn btn-primary', tr('classCreate', locale), () => {
      if (name.value.trim() === '') return say(feedback, tr('classErrName', locale), 'bad');
      void this.run(feedback, async () => {
        const created = await backend.createClass(name.value);
        await this.showClass(created, tr('classCreated', locale));
      });
    });
    name.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') create.click();
    });
    nodes.push(name, create, button('btn btn-small', tr('back', locale), () => this.options.onClose()));
    show(this.root, ...nodes);
  }

  private progressButton(cls: ClassInfo): HTMLElement[] {
    const { progressBackend } = this.options;
    if (!progressBackend) return [];
    return [
      button('btn btn-primary', tr('progressOpen', this.locale), () => {
        void this.options.dataBackend?.logAccess('report_view', cls.id).catch(() => undefined);
        new ClassProgressPanel(this.root, this.locale, {
          backend: progressBackend,
          classId: cls.id,
          className: cls.name,
          ownPace: this.ownPaceIds,
          onClose: () => void this.showClass(cls),
        });
      }),
    ];
  }

  /**
   * «Lo de esta semana» (revisión del 13 dic, cambio 4): el docente elige la
   * unidad que trabaja y hasta qué día; esa habilidad lleva la mezcla de cada
   * niño (a su nivel). Con una hoja para imprimir de quién necesita ayuda.
   */
  private weekNodes(cls: ClassInfo, week: ClassWeek | null, feedback: HTMLElement): HTMLElement[] {
    const { progressBackend } = this.options;
    if (!progressBackend) return [];
    const { locale } = this;
    const nodes: HTMLElement[] = [text('panel-subtitle', tr('classWeekTitle', locale)), text('panel-feedback', tr('classWeekHelp', locale))];
    if (week) {
      const day = new Date(week.endsAt - 1).toLocaleDateString(locale === 'ca' ? 'ca-ES' : 'es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
      nodes.push(
        text('panel-feedback', trf('classWeekNow', locale, { skill: getSkill(week.skill).name[locale], day })),
        button('btn btn-primary', tr('classWeekPrint', locale), () =>
          void this.run(feedback, async () => {
            const rows = await progressBackend.mastery(cls.id);
            printLines(weekSheet(cls.name, week.skill, rows, locale));
          }),
        ),
        button('btn btn-small', tr('classWeekClear', locale), () =>
          void this.run(feedback, async () => {
            await progressBackend.setWeek(cls.id, null, null);
            await this.showClass(cls);
          }),
        ),
      );
      return nodes;
    }
    const pick = document.createElement('select');
    pick.className = 'nickname-input';
    pick.setAttribute('aria-label', tr('classWeekSkill', locale));
    for (const skill of SKILLS) {
      const option = document.createElement('option');
      option.value = skill.id;
      option.textContent = skill.name[locale];
      pick.append(option);
    }
    const until = document.createElement('input');
    until.type = 'date';
    until.className = 'nickname-input';
    until.setAttribute('aria-label', tr('classWeekUntil', locale));
    const today = new Date();
    until.min = isoDay(today);
    until.max = isoDay(new Date(today.getTime() + 21 * 86_400_000));
    until.value = isoDay(nextFriday(today));
    nodes.push(
      pick,
      until,
      button('btn btn-primary', tr('classWeekSet', locale), () =>
        void this.run(feedback, async () => {
          await progressBackend.setWeek(cls.id, pick.value as SkillId, until.value || null);
          await this.showClass(cls, tr('classWeekSaved', locale));
        }),
      ),
    );
    return nodes;
  }

  /** Reto de la semana (#128): encenderlo o apagarlo y, encendido, el total de la clase. */
  private weeklyNodes(cls: ClassInfo, weekly: WeeklyStatus | null, feedback: HTMLElement): HTMLElement[] {
    const { weeklyBackend } = this.options;
    if (!weeklyBackend || !weekly) return [];
    const { locale } = this;
    const toggle = (on: boolean): void =>
      void this.run(feedback, async () => {
        await weeklyBackend.setOn(cls.id, on);
        await this.showClass(cls);
      });
    return [
      text('panel-subtitle', tr('classWeekly', locale)),
      text('panel-feedback', tr('classWeeklyHelp', locale)),
      text('panel-feedback', weekly.on ? trf('classWeeklyStatus', locale, { n: weekly.hits, goal: weeklyGoal(weekly.students) }) : tr('classWeeklyIsOff', locale)),
      button(weekly.on ? 'btn btn-small' : 'btn btn-primary', tr(weekly.on ? 'classWeeklyTurnOff' : 'classWeeklyTurnOn', locale), () => toggle(!weekly.on)),
    ];
  }

  /** Un alumno de la lista: su código (si es de hoy) y lo que se puede hacer con él. */
  private studentRow(cls: ClassInfo, s: StudentInfo, feedback: HTMLElement): HTMLElement {
    const { locale } = this;
    const { backend } = this.options;
    const row = document.createElement('div');
    row.className = 'student-row';
    row.dataset.student = s.id;
    const fresh = ClassPanel.pending.get(s.id);
    const regenerate = button('btn btn-small', tr('classRegenerate', locale), () =>
      void this.run(feedback, async () => {
        const card = await regenerateStudentCard(backend, cls.id, s, createRng(randomSeed()), this.takenFor(cls.id));
        this.keepCard(s.id, card);
        await this.showClass(cls, trf('classRegenerated', locale, this.cardWords(card)), s.id);
      }),
    );
    const remove = button('btn btn-small', tr('classRemove', locale), () => {
      // Se pregunta en la misma fila; lo seguro (volver) recibe el foco.
      const before = [...row.childNodes];
      const back = button('btn btn-primary btn-small', tr('dataKeep', locale), () => {
        row.replaceChildren(...before);
        remove.focus();
      });
      const yes = button('btn btn-danger btn-small', tr('classRemoveYes', locale), () =>
        void this.run(feedback, async () => {
          await backend.removeStudent(s.id);
          ClassPanel.pending.delete(s.id);
          ClassPanel.unprinted.delete(s.id);
          await this.showClass(cls, trf('classRemoved', locale, { name: s.nickname }), s.id);
        }),
      );
      row.replaceChildren(text('panel-feedback', trf('classRemoveAsk', locale, { name: s.nickname })), back, yes);
      back.focus();
    });
    // «A mi ritmo» (#262): solo un sí/no; el niño ve el juego igual que los demás.
    const ownPace = switchButton(tr('ownPaceSwitch', locale), s.ownPace, { on: tr('ownPaceOn', locale), off: tr('ownPaceOff', locale) }, (on) =>
      void this.run(feedback, async () => {
        await backend.setOwnPace(s.id, on);
        if (on) this.ownPaceIds.add(s.id);
        else this.ownPaceIds.delete(s.id);
        say(feedback, tr(on ? 'ownPaceSavedOn' : 'ownPaceSavedOff', locale), 'good');
      }),
    );
    row.append(text('panel-feedback', `${s.nickname} · ${fresh ? `${fresh.code} · ${animalName(fresh.animal, locale)}` : `${tr('classHint', locale)} ${s.hint}…`}`), regenerate, remove, ownPace);
    return row;
  }

  private keepCard(studentId: string, card: StudentCard): void {
    ClassPanel.pending.set(studentId, card);
    ClassPanel.unprinted.add(studentId);
  }

  private cardWords(card: StudentCard): Record<string, string> {
    return { name: card.nickname, code: card.code, animal: animalName(card.animal, this.locale) };
  }

  /** El enlace que lleva el QR de las tarjetas, para ordenadores sin cámara. */
  private linkNodes(cls: ClassInfo, feedback: HTMLElement): HTMLElement[] {
    const { locale } = this;
    const url = classEntryUrl(window.location.origin, cls.id);
    // Sin permiso para copiar, el enlace se enseña para copiarlo a mano.
    const showLink = (): void => say(feedback, url);
    return [
      button('btn btn-small', tr('classCopyLink', locale), () => {
        if (!navigator.clipboard) return showLink();
        navigator.clipboard.writeText(url).then(() => say(feedback, tr('classLinkCopied', locale), 'good'), showLink);
      }),
      text('panel-note', tr('classCopyLinkHelp', locale)),
    ];
  }

  /** `fromRow`: lo que se tocó en la lista; la página se queda donde estaba. */
  private async showClass(cls: ClassInfo, message?: string, fromRow?: string): Promise<void> {
    const { locale } = this;
    const { backend } = this.options;
    const feedback = status(message ?? '', 'good');
    let students: StudentInfo[] = [];
    try {
      students = await backend.listStudents(cls.id);
    } catch (e) {
      say(feedback, tr(ERROR_TEXT[toTeacherError(e).code], locale), 'bad');
    }
    this.ownPaceIds = new Set(students.filter((s) => s.ownPace).map((s) => s.id));
    let weekly: WeeklyStatus | null = null;
    try {
      weekly = (await this.options.weeklyBackend?.status(cls.id)) ?? null;
    } catch {
      // Sin el reto: el resto de la clase sigue funcionando.
    }
    let week: ClassWeek | null = null;
    try {
      week = (await this.options.progressBackend?.week(cls.id)) ?? null;
    } catch {
      // Sin «lo de esta semana»: el resto de la clase sigue funcionando.
    }
    // La clase puede tener 30 alumnos: el aviso se queda siempre a la vista.
    feedback.classList.add('class-notice');
    // La lista va más abajo: arriba, lo de cada día (antes quedaba a siete pantallas; ensayo del 23 dic 2026).
    const list: HTMLElement[] = [text('panel-subtitle', tr('classList', locale))];
    if (students.length === 0) list.push(text('panel-feedback', tr('classNoStudents', locale)));
    for (const s of students) list.push(this.studentRow(cls, s, feedback));

    const nodes: HTMLElement[] = [text('panel-title', cls.name), text('panel-feedback', `${tr('classStudents', locale)}: ${students.length}/30`), feedback];
    const nickname = field(tr('classNickname', locale), STUDENT_NICKNAME_MAX);
    const add = button('btn btn-primary', tr('classAddStudent', locale), () => {
      const check = checkStudentNickname(nickname.value);
      if (check.ok && check.looksLikeName && this.warnedNickname !== check.nickname) {
        // Aviso de privacidad: se deja seguir si el docente insiste (pueden ser dos apodos, como «Ana P.»).
        this.warnedNickname = check.nickname;
        say(feedback, tr('classNicknameWarn', locale), 'bad');
        return;
      }
      void this.run(feedback, async () => {
        const card = await addStudentWithCard(backend, cls.id, nickname.value, createRng(randomSeed()), this.takenFor(cls.id));
        this.keepCard(card.id, card);
        this.warnedNickname = '';
        await this.showClass(cls, trf('classStudentAdded', locale, this.cardWords(card)));
      });
    });
    nickname.addEventListener('keydown', (e) => {
      // Un Intro de más tras añadir no es un fallo: no tapa el aviso con el código.
      if (e.key === 'Enter' && nickname.value.trim() !== '') add.click();
    });

    const cards = [...ClassPanel.pending.entries()].filter(([id]) => students.some((s) => s.id === id)).map(([, c]) => c);
    const print = button('btn btn-primary', `${tr('classPrint', locale)} (${cards.length})`, () => {
      if (cards.length === 0) say(feedback, tr('classNothingToPrint', locale), 'bad');
      else {
        printCards(cards, cls.id);
        ClassPanel.unprinted.clear();
      }
    });
    nodes.push(
      students.length >= 30 ? text('panel-feedback', tr('teacherErrClassFull', locale)) : nickname,
      ...(students.length >= 30 ? [] : [add]),
      print,
      text('panel-note', tr('classPrintHelp', locale)),
      ...(students.length > 0 ? this.linkNodes(cls, feedback) : []),
      ...this.progressButton(cls),
      // Clase en directo (#127): la pizarra empieza el rato y enseña el total.
      button('btn btn-primary', tr('classLive', locale), () => window.location.assign(`/?pizarra&directo=${encodeURIComponent(cls.id)}&lang=${locale}`)),
      text('panel-note', tr('classLiveHelp', locale)),
      ...this.weekNodes(cls, week, feedback),
      ...this.weeklyNodes(cls, weekly, feedback),
      ...list,
      ...this.dataNodes(cls, students.length, feedback),
      button('btn btn-small', tr('classBack', locale), () => void this.showClasses()),
    );
    const top = window.scrollY;
    show(this.root, ...nodes);
    if (fromRow === undefined) return;
    this.root.querySelector<HTMLElement>(`[data-student="${fromRow}"] button`)?.focus({ preventScroll: true });
    window.scrollTo({ top });
  }

  /** Fin de curso (#156): descargar la clase y borrarla con las cuentas de sus alumnos. */
  private dataNodes(cls: ClassInfo, students: number, feedback: HTMLElement): HTMLElement[] {
    const { dataBackend } = this.options;
    if (!dataBackend) return [];
    const { locale } = this;
    const download = (ext: 'csv' | 'json'): void =>
      void this.run(feedback, async () => {
        const data = await dataBackend.exportClass(cls.id);
        const name = exportFileName(cls.name, data.exported_at, ext);
        if (ext === 'csv') downloadFile(name, classExportCsv(data, locale), 'text/csv;charset=utf-8');
        else downloadFile(name, JSON.stringify(data, null, 2), 'application/json');
        say(feedback, tr('classExported', locale), 'good');
      });
    return [
      text('panel-subtitle', tr('classDataTitle', locale)),
      text('panel-feedback', tr('classDataHelp', locale)),
      button('btn btn-small', tr('classExportCsv', locale), () => download('csv')),
      button('btn btn-small', tr('classExportJson', locale), () => download('json')),
      button('btn btn-small', tr('classEndButton', locale), () => this.confirmEnd(cls, students, dataBackend)),
    ];
  }

  /** Confirmar el borrado escribiendo la palabra; lo seguro (volver) recibe el foco. */
  private confirmEnd(cls: ClassInfo, students: number, dataBackend: SchoolDataBackend): void {
    const { locale } = this;
    const word = CONFIRM_WORD[locale];
    const feedback = status();
    const input = confirmField(trf('dataConfirmInput', locale, { word }));
    const back = button('btn btn-primary', tr('dataKeep', locale), () => void this.showClass(cls));
    const yes = button('btn btn-danger', tr('dataDeleteForever', locale), () => {
      if (!confirmsDeletion(input.value, locale)) {
        say(feedback, trf('dataConfirmWrong', locale, { word }), 'bad');
        return;
      }
      void this.run(feedback, async () => {
        const receipt = await dataBackend.endClass(cls.id);
        ClassPanel.pending.clear();
        ClassPanel.unprinted.clear();
        show(
          this.root,
          text('panel-title', cls.name),
          status(tr('classEnded', locale), 'good'),
          button('btn btn-primary', tr('dataPrintReceipt', locale), () => printReceipt(receipt, { kind: 'class', name: cls.name }, locale)),
          button('btn btn-small', tr('classBack', locale), () => void this.showClasses()),
        );
      });
    });
    show(this.root, text('panel-title', cls.name), text('panel-feedback', trf('classEndConfirm', locale, { name: cls.name, n: students, word })), input, feedback, yes, back);
    back.focus();
  }
}

/** AAAA-MM-DD en la hora de este aparato. */
function isoDay(d: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** El próximo viernes (hoy si es viernes): lo normal para «esta semana». */
function nextFriday(d: Date): Date {
  const days = (5 - d.getDay() + 7) % 7;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
}

const STANDING_ORDER: readonly WeekStanding[] = ['needsHelp', 'notYet', 'onTrack', 'mastered'];
const STANDING_KEY = { needsHelp: 'classWeekNeedsHelp', notYet: 'classWeekNotYet', onTrack: 'classWeekOnTrack', mastered: 'classWeekMastered' } as const;

/**
 * La hoja de «lo de esta semana»: por grupos, con apodos y sin números de
 * más (solo el docente la ve y la imprime).
 */
export function weekSheet(
  className: string,
  skill: SkillId,
  rows: readonly { studentId: string; nickname: string; skill: SkillId | null; mastery: number | null; attempts: number | null; correct: number | null }[],
  locale: Locale,
): string[] {
  const students = new Map<string, string>();
  for (const r of rows) students.set(r.studentId, r.nickname);
  const groups = new Map<WeekStanding, string[]>(STANDING_ORDER.map((k) => [k, []]));
  for (const [id, nickname] of students) {
    const row = rows.find((r) => r.studentId === id && r.skill === skill);
    groups.get(row ? weekStanding(row) : 'notYet')?.push(nickname);
  }
  const lines = [`${tr('classWeekTitle', locale)} · ${className}`, getSkill(skill).name[locale]];
  for (const key of STANDING_ORDER) {
    const names = (groups.get(key) ?? []).sort((a, b) => a.localeCompare(b, locale));
    lines.push(`${tr(STANDING_KEY[key], locale)} (${names.length}): ${names.length > 0 ? names.join(', ') : '—'}`);
  }
  return lines;
}
