import type { Locale } from '@kalku/exercises';
import { tr, trf } from '../i18n';
import { CONTRACT_URL, formatSchoolCode, teacherProviders, type TeacherProvider, loadTeacherView, registerSchool, SCHOOL_DOCS, schoolDocUrl, toTeacherError, type SchoolInfo, type TeacherBackend } from '../teacher';
import type { ClassBackend } from '../classes';
import { ClassPanel } from './ClassPanel';
import type { ClassProgressBackend } from '../classProgress';
import type { WeeklyBackend } from '../weeklyChallenge';
import { ERROR_TEXT } from './teacherErrors';
import { box, button, checkRow, choiceCard, externalLink, say, show, status, text } from './dom';
import { showEmailStep } from './mailStep';
import { accessLine, CONFIRM_WORD, confirmsDeletion, type SchoolDataBackend } from '../schoolData';
import { confirmField, printLines, printReceipt } from './dataTools';
import { QUOTE_STUDENTS_MAX, quotableYears, quoteFor, schoolYearLabel, validStudents, type Quote } from '@kalku/content';
import { quoteLines, quoteMailto, quoteOffered, type QuoteClient } from '../schoolQuote';

export interface TeacherCallbacks {
  /** `null` sin servidor: el panel solo avisa. */
  backend: TeacherBackend | null;
  /** Clases y tarjetas (#52). */
  classBackend?: ClassBackend | null;
  progressBackend?: ClassProgressBackend | null;
  /** Reto de la semana (#128). */
  weeklyBackend?: WeeklyBackend | null;
  /** Fin de curso y registro de accesos (#156, #157). */
  dataBackend?: SchoolDataBackend | null;
  onClose(): void;
}

export function field(label: string, type = 'text'): HTMLInputElement {
  const input = document.createElement('input');
  input.type = type;
  input.className = 'nickname-input';
  input.autocomplete = type === 'email' ? 'email' : 'off';
  input.setAttribute('aria-label', label);
  input.placeholder = label;
  return input;
}

/** Pantalla de docentes (#51): entrar con enlace de correo, dar de alta un centro o unirse a uno con su código. */
export class TeacherPanel {
  private busy = false;

  constructor(private readonly root: HTMLElement, private readonly locale: Locale, private readonly options: TeacherCallbacks) {
    void this.start();
  }

  private async start(): Promise<void> {
    const { backend } = this.options;
    if (!backend) {
      const again = (): void => void this.start();
      show(this.root, text('panel-title', tr('teacherTitle', this.locale)), status(tr('teacherUnavailable', this.locale), 'bad'), this.pizarraCard(), this.papersCard(), this.docsCard(again), ...this.quoteCard(again), this.backButton());
      return;
    }
    try {
      const view = await loadTeacherView(backend);
      // Registro de accesos (#157): entrar en el panel queda apuntado; si falla, se sigue igual.
      if (view.kind !== 'login') void this.options.dataBackend?.logAccess('panel_open').catch(() => undefined);
      if (view.kind === 'login') this.showLogin(backend);
      else if (view.kind === 'school') this.showSchool(backend, view.school);
      else await this.showNoSchool(backend);
    } catch {
      this.showLogin(backend);
    }
  }

  private backButton(): HTMLButtonElement {
    return button('btn btn-small', tr('teacherBack', this.locale), () => this.options.onClose());
  }

  private errorText(e: unknown): string {
    return tr(ERROR_TEXT[toTeacherError(e).code], this.locale);
  }

  /** Corre una acción larga con un solo clic a la vez y un aviso de espera. */
  private async run(feedback: HTMLElement, action: () => Promise<void>): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    say(feedback, tr('teacherWorking', this.locale));
    try {
      await action();
    } catch (e) {
      say(feedback, this.errorText(e), 'bad');
    } finally {
      this.busy = false;
    }
  }

  private classesButton(back: () => void): HTMLButtonElement | null {
    const { classBackend } = this.options;
    if (!classBackend) return null;
    return button('btn btn-primary', tr('teacherMyClasses', this.locale), () => {
      new ClassPanel(this.root, this.locale, { backend: classBackend, progressBackend: this.options.progressBackend ?? null, weeklyBackend: this.options.weeklyBackend ?? null, dataBackend: this.options.dataBackend ?? null, onClose: back });
    });
  }

  /** Modo pizarra (#125): no necesita cuenta, así que sale en todas las pantallas. */
  private pizarraCard(): HTMLButtonElement {
    const { locale } = this;
    return choiceCard(tr('adultsPizarraCard', locale), tr('teacherPizarraText', locale), () => window.location.assign(`/?pizarra&lang=${locale}`), 'gold');
  }

  /** Papeles para el aula (#266, #268, #269): Guardián en papel, carta a casa y camino de clase. Sin cuenta. */
  private papersCard(): HTMLButtonElement {
    const { locale } = this;
    return choiceCard(tr('teacherPapersCard', locale), tr('teacherPapersText', locale), () => window.location.assign(`/papel.html?lang=${locale}`), 'gold');
  }

  /** Papeles para centros públicos (#155): sin cuenta, para que la dirección y el DPD los vean antes. */
  private docsCard(back: () => void): HTMLButtonElement {
    const { locale } = this;
    return choiceCard(tr('docsCard', locale), tr('docsCardText', locale), () => this.showDocs(back), 'blue');
  }

  private showDocs(back: () => void): void {
    const { locale } = this;
    const links = SCHOOL_DOCS.map((d) => externalLink(schoolDocUrl(d.file, locale), tr(d.label, locale)));
    links.push(externalLink(`/privacidad.html?lang=${locale}`, tr('docsPrivacy', locale)), externalLink(`/accesibilidad.html?lang=${locale}`, tr('docsAccessibility', locale)));
    show(this.root, text('panel-title', tr('docsTitle', locale)), text('panel-note', tr('docsHelp', locale)), ...links, button('btn btn-small', tr('back', locale), back));
  }

  /** Presupuesto para centros (#158): solo cuando hay titular (o en la vista previa con `?presupuesto`). */
  private quoteCard(back: () => void): HTMLButtonElement[] {
    if (!quoteOffered(window.location.search)) return [];
    const { locale } = this;
    return [choiceCard(tr('quoteCard', locale), tr('quoteCardText', locale), () => this.showQuoteForm(back), 'gold')];
  }

  private showQuoteForm(back: () => void, client: QuoteClient = { school: '', nif: '', email: '' }, students = ''): void {
    const { locale } = this;
    const school = field(tr('quoteSchool', locale));
    school.value = client.school;
    school.maxLength = 120;
    const nif = field(tr('quoteSchoolNif', locale));
    nif.value = client.nif;
    nif.maxLength = 12;
    const count = field(tr('quoteStudents', locale), 'number');
    count.min = '1';
    count.max = String(QUOTE_STUDENTS_MAX);
    count.inputMode = 'numeric';
    count.value = students;
    const email = field(tr('quoteEmail', locale), 'email');
    email.value = client.email;
    const years = quotableYears(new Date());
    const year = document.createElement('select');
    year.className = 'nickname-input';
    year.setAttribute('aria-label', tr('quoteYear', locale));
    for (const y of years) {
      const o = document.createElement('option');
      o.value = String(y.startYear);
      o.textContent = `${tr('quoteYear', locale)} ${schoolYearLabel(y)}`;
      year.append(o);
    }
    year.value = String(years[years.length - 1]?.startYear ?? '');
    const feedback = status();
    const make = button('btn btn-primary', tr('quoteMake', locale), () => {
      const c: QuoteClient = { school: school.value, nif: nif.value, email: email.value };
      const n = Number(count.value);
      if (!c.school.trim()) return say(feedback, tr('quoteNeedSchool', locale), 'bad');
      if (!validStudents(n)) return say(feedback, tr('quoteNeedStudents', locale), 'bad');
      const q = quoteFor(c.school, n, { startYear: Number(year.value) }, new Date());
      this.showQuote(back, q, c);
    });
    show(this.root, text('panel-title', tr('quoteTitle', locale)), text('panel-note', tr('quoteHelp', locale)), school, nif, count, year, email, feedback, make, button('btn btn-small', tr('back', locale), back));
    school.focus();
  }

  private showQuote(back: () => void, q: Quote, client: QuoteClient): void {
    const { locale } = this;
    const lines = quoteLines(q, client, locale);
    const sheet = box(...lines.map((l, i) => text(i === 0 ? 'panel-subtitle' : 'panel-note', l)));
    const nodes: HTMLElement[] = [text('panel-title', tr('quoteTitle', locale)), sheet, button('btn btn-primary', tr('quotePrint', locale), () => printLines(lines))];
    const mail = quoteMailto(q, client, locale);
    if (mail) nodes.push(externalLink(mail, tr('quoteSend', locale)));
    nodes.push(button('btn btn-small', tr('back', locale), () => this.showQuoteForm(back, client, String(q.students))));
    show(this.root, ...nodes);
  }

  private signOutButton(backend: TeacherBackend): HTMLButtonElement {
    return button('btn btn-small', tr('teacherSignOut', this.locale), () => {
      void backend.signOut().then(() => this.showLogin(backend));
    });
  }

  private showLogin(backend: TeacherBackend): void {
    const { locale } = this;
    showEmailStep(this.root, locale, {
      title: tr('teacherIntroTitle', locale),
      benefits: [tr('teacherBenefit1', locale), tr('teacherBenefit2', locale), tr('teacherBenefit3', locale)],
      note: tr('teacherNoPassword', locale),
      label: tr('teacherEmail', locale),
      sendLabel: tr('teacherSendLink', locale),
      invalidText: tr('teacherEmailInvalid', locale),
      send: (email) => backend.sendLoginLink(email, `${window.location.origin}${window.location.pathname}`),
      errorText: (e) => this.errorText(e),
      extra: [...this.providerButtons(backend), this.pizarraCard(), this.papersCard(), this.docsCard(() => this.showLogin(backend)), ...this.quoteCard(() => this.showLogin(backend))],
      back: this.backButton(),
    });
  }

  /** Entrar con Google o Microsoft (#159): solo si están encendidos y solo para adultos. */
  private providerButtons(backend: TeacherBackend): HTMLElement[] {
    const { locale } = this;
    const signIn = backend.signInWithProvider?.bind(backend);
    const providers = teacherProviders(import.meta.env.VITE_TEACHER_OAUTH);
    if (!signIn || providers.length === 0) return [];
    const feedback = status();
    const label: Record<TeacherProvider, string> = { google: tr('teacherWithGoogle', locale), microsoft: tr('teacherWithMicrosoft', locale) };
    const buttons = providers.map((p) =>
      button('btn btn-provider', label[p], () => {
        void this.run(feedback, () => signIn(p, `${window.location.origin}${window.location.pathname}`));
      }),
    );
    return [text('panel-note', tr('teacherOrProvider', locale)), ...buttons, feedback];
  }

  /** Adulto con sesión y sin centro: tres caminos, cada uno en su pantalla. */
  private async showNoSchool(backend: TeacherBackend, message = ''): Promise<void> {
    const { locale } = this;
    const { classBackend } = this.options;
    // Quien ya tiene clase vuelve cada día a ella: su botón va el primero, sin preguntarle otra vez por el centro.
    const hasClasses = ((await classBackend?.listClasses().catch(() => [])) ?? []).length > 0;
    const openClasses = hasClasses ? this.classesButton(() => void this.showNoSchool(backend)) : null;
    const nodes: HTMLElement[] = openClasses
      ? [text('panel-title', tr('teacherTitle', locale)), status(message, 'good'), openClasses, this.pizarraCard(), this.papersCard(), text('panel-subtitle', tr('teacherStartTitle', locale))]
      : [text('panel-title', tr('teacherStartTitle', locale)), status(message, 'good')];
    nodes.push(
      choiceCard(tr('teacherStartJoin', locale), tr('teacherStartJoinText', locale), () => this.showJoin(backend)),
      choiceCard(tr('teacherStartCreate', locale), tr('teacherStartCreateText', locale), () => this.showCreate(backend), 'blue'),
    );
    if (classBackend && !hasClasses) {
      nodes.push(
        choiceCard(tr('teacherStartTry', locale), tr('teacherStartTryText', locale), () =>
          new ClassPanel(this.root, locale, { backend: classBackend, progressBackend: this.options.progressBackend ?? null, weeklyBackend: this.options.weeklyBackend ?? null, dataBackend: this.options.dataBackend ?? null, onClose: () => void this.showNoSchool(backend) }), 'gold'),
      );
    }
    if (!hasClasses) nodes.push(this.pizarraCard(), this.papersCard());
    nodes.push(this.signOutButton(backend), this.backButton());
    show(this.root, ...nodes);
  }

  /** Unirse al centro con el código que da la dirección. */
  private showJoin(backend: TeacherBackend): void {
    const { locale } = this;
    const feedback = status();
    const code = field(tr('teacherCodeInput', locale));
    code.classList.add('code-input');
    code.maxLength = 12;
    const join = button('btn btn-primary', tr('teacherJoin', locale), () => {
      if (code.value.trim() === '') return;
      void this.run(feedback, async () => {
        const school = await backend.joinWithCode(code.value);
        this.showSchool(backend, { name: school.name, role: 'docente' }, `${tr('teacherJoined', locale)} ${school.name}`);
      });
    });
    code.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') join.click();
    });
    show(this.root, text('panel-title', tr('teacherJoinTitle', locale)), text('panel-note', tr('teacherJoinHelp', locale)), code, join, feedback, button('btn btn-small', tr('back', locale), () => void this.showNoSchool(backend)));
  }

  /** Dar de alta el centro: nombre y aceptar el contrato (el botón solo se activa al marcarlo). */
  private showCreate(backend: TeacherBackend): void {
    const { locale } = this;
    const feedback = status();
    const name = field(tr('teacherSchoolName', locale));
    name.maxLength = 80;
    const { row, input: accepts } = checkRow('teacher-contract', tr('teacherContract', locale));
    const create = button('btn btn-primary', tr('teacherCreate', locale), () =>
      void this.run(feedback, async () => {
        const created = await registerSchool(backend, name.value, accepts.checked);
        this.showSchool(backend, { name: created.name, role: 'director' }, tr('teacherCreated', locale), created.code);
      }),
    );
    const refresh = (): void => {
      create.disabled = !accepts.checked || name.value.trim() === '';
    };
    accepts.addEventListener('change', refresh);
    name.addEventListener('input', refresh);
    refresh();
    show(
      this.root,
      text('panel-title', tr('teacherCreateTitle', locale)),
      text('panel-note', tr('teacherCreateHelp', locale)),
      name,
      externalLink(CONTRACT_URL[locale], tr('teacherContractLink', locale)),
      row,
      create,
      feedback,
      button('btn btn-small', tr('back', locale), () => void this.showNoSchool(backend)),
    );
  }

  /** Adulto con centro. `message` y `newCode` solo al llegar de unirse, dar de alta o renovar. */
  private showSchool(backend: TeacherBackend, school: SchoolInfo, message?: string, newCode?: string): void {
    const { locale } = this;
    const feedback = status(message ?? '', 'good');
    const nodes: HTMLElement[] = [
      text('panel-title', `${tr('teacherYourSchool', locale)} ${school.name}`),
      text('step-tag', tr(school.role === 'director' ? 'teacherRoleDirector' : 'teacherRoleTeacher', locale)),
      feedback,
    ];
    if (newCode) nodes.push(box(text('big-code', formatSchoolCode(newCode)), text('panel-note', tr('teacherCodeOnce', locale))));
    const classes = this.classesButton(() => this.showSchool(backend, school));
    if (classes) nodes.push(classes);
    nodes.push(this.pizarraCard(), this.papersCard(), this.docsCard(() => this.showSchool(backend, school)), ...this.quoteCard(() => this.showSchool(backend, school)));
    nodes.push(button('btn btn-small', tr('teacherMore', locale), () => this.showSchoolOptions(backend, school)), this.backButton());
    show(this.root, ...nodes);
  }

  /** Lo que se usa poco: renovar el código (dirección), dejar el centro (docente) y cerrar sesión. */
  private showSchoolOptions(backend: TeacherBackend, school: SchoolInfo): void {
    const { locale } = this;
    const feedback = status();
    const nodes: HTMLElement[] = [text('panel-title', tr('teacherMore', locale)), feedback];
    if (school.role === 'director') {
      nodes.push(
        box(
          text('panel-note', tr('teacherRotateHelp', locale)),
          button('btn btn-small', tr('teacherRotate', locale), () =>
            void this.run(feedback, async () => {
              const code = await backend.rotateCode();
              this.showSchool(backend, school, tr('teacherNewCode', locale), code);
            }),
          ),
        ),
      );
    } else {
      nodes.push(
        button('btn btn-small', tr('teacherLeave', locale), () =>
          void this.run(feedback, async () => {
            await backend.leaveSchool();
            await this.showNoSchool(backend, tr('teacherLeft', locale));
          }),
        ),
      );
    }
    const { dataBackend } = this.options;
    if (dataBackend) {
      nodes.push(button('btn btn-small', tr('accessLogButton', locale), () => void this.showAccessLog(backend, school, dataBackend)));
      if (school.role === 'director') {
        nodes.push(
          box(
            text('panel-note', tr('schoolDeleteHelp', locale)),
            button('btn btn-small', tr('schoolDeleteButton', locale), () => this.confirmDeleteSchool(backend, school, dataBackend)),
          ),
        );
      }
    }
    nodes.push(this.signOutButton(backend), button('btn btn-small', tr('back', locale), () => this.showSchool(backend, school)));
    show(this.root, ...nodes);
  }

  /** Registro de accesos (#157): la dirección ve el de todo el centro; un docente, el suyo. */
  private async showAccessLog(backend: TeacherBackend, school: SchoolInfo, dataBackend: SchoolDataBackend): Promise<void> {
    const { locale } = this;
    const feedback = status();
    const list = document.createElement('ul');
    list.className = 'access-log';
    try {
      const entries = await dataBackend.accessLog();
      if (entries.length === 0) say(feedback, tr('accessLogEmpty', locale));
      for (const e of entries) {
        const li = document.createElement('li');
        li.textContent = accessLine(e, locale);
        list.append(li);
      }
    } catch (e) {
      say(feedback, this.errorText(e), 'bad');
    }
    show(this.root, text('panel-title', tr('accessLogButton', locale)), text('panel-note', tr('accessLogHelp', locale)), feedback, list, button('btn btn-small', tr('back', locale), () => this.showSchoolOptions(backend, school)));
  }

  /** Borrar todo el centro (#156): escribir la palabra; lo seguro (volver) recibe el foco. */
  private confirmDeleteSchool(backend: TeacherBackend, school: SchoolInfo, dataBackend: SchoolDataBackend): void {
    const { locale } = this;
    const word = CONFIRM_WORD[locale];
    const feedback = status();
    const input = confirmField(trf('dataConfirmInput', locale, { word }));
    const back = button('btn btn-primary', tr('dataKeep', locale), () => this.showSchoolOptions(backend, school));
    const yes = button('btn btn-danger', tr('dataDeleteForever', locale), () => {
      if (!confirmsDeletion(input.value, locale)) {
        say(feedback, trf('dataConfirmWrong', locale, { word }), 'bad');
        return;
      }
      void this.run(feedback, async () => {
        const receipt = await dataBackend.deleteSchool();
        show(
          this.root,
          text('panel-title', school.name),
          status(tr('schoolDeleted', locale), 'good'),
          button('btn btn-primary', tr('dataPrintReceipt', locale), () => printReceipt(receipt, { kind: 'school', name: school.name }, locale)),
          button('btn btn-small', tr('teacherBack', locale), () => void this.showNoSchool(backend)),
        );
      });
    });
    show(this.root, text('panel-title', school.name), text('panel-feedback', trf('schoolDeleteConfirm', locale, { name: school.name, word })), input, feedback, yes, back);
    back.focus();
  }
}
