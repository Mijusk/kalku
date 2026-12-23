import { SKILLS, type Locale, type SkillId } from '@kalku/exercises';
import { BOSS_EXAM_SKILLS, CURRICULA, ESFERA_ORDER, REGION_STORIES, type CurriculumId, blockCriteriaCodes, buildClassProgress, esferaTable, officialGrade, officialResultLabel, officialSealLabels, tableToTsv, buildExamReport, cellLabel, classSkills, masteryLevel, reportBlocks, skillsInProgress, uncoveredSabers, type StudentProgress } from '@kalku/content';
import { tr, trf } from '../i18n';
import type { ClassProgressBackend } from '../classProgress';
import { toTeacherError } from '../teacher';
import { button, say, show, status, text } from './dom';
import { ERROR_TEXT } from './teacherErrors';

export interface ClassProgressPanelOptions {
  backend: ClassProgressBackend;
  classId: string;
  className: string;
  /** Alumnos con «a mi ritmo» (#262): sus pruebas son a su nivel y el informe lo dice. */
  ownPace?: ReadonlySet<string>;
  onClose(): void;
}

function skillName(id: SkillId, locale: Locale): string {
  return SKILLS.find((s) => s.id === id)?.name[locale] ?? id;
}

/**
 * Dominio de la clase (#55): tabla alumnos × habilidades y detalle por alumno. Cada casilla lleva
 * color, icono y número (nunca solo color); el orden es alfabético, sin rankings.
 */
export class ClassProgressPanel {
  constructor(private readonly root: HTMLElement, private readonly locale: Locale, private readonly options: ClassProgressPanelOptions) {
    void this.showTable();
  }

  private async load(feedback: HTMLElement): Promise<StudentProgress[]> {
    const { backend, classId } = this.options;
    try {
      const [mastery, days] = await Promise.all([backend.mastery(classId), backend.days(classId)]);
      return buildClassProgress(mastery, days, this.locale);
    } catch (e) {
      say(feedback, tr(ERROR_TEXT[toTeacherError(e).code], this.locale), 'bad');
      return [];
    }
  }

  private async showTable(): Promise<void> {
    const { locale } = this;
    const feedback = status('', 'info');
    show(this.root, text('panel-title', `${tr('progressTitle', locale)} · ${this.options.className}`), feedback);
    const students = await this.load(feedback);
    const back = button('btn btn-small', tr('progressBackToClass', locale), () => this.options.onClose());
    const nodes: HTMLElement[] = [text('panel-title', `${tr('progressTitle', locale)} · ${this.options.className}`), feedback];
    if (students.length === 0) {
      nodes.push(text('panel-feedback', tr('progressEmpty', locale)), back);
      show(this.root, ...nodes);
      return;
    }
    nodes.push(text('panel-feedback', tr('progressIntro', locale)));

    const skills = classSkills(students);
    const table = document.createElement('table');
    table.className = 'progress-table';
    const head = table.createTHead().insertRow();
    for (const label of [tr('progressStudent', locale), ...skills.map((k) => skillName(k, locale))]) {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = label;
      head.append(th);
    }
    const body = table.createTBody();
    for (const s of students) {
      const row = body.insertRow();
      const name = document.createElement('th');
      name.scope = 'row';
      const open = button('btn btn-small', s.nickname, () => void this.showStudent(s));
      if (s.flagged) open.title = tr('progressFlag', locale);
      name.append(open);
      if (s.flagged) name.append(text('progress-flag', tr('progressFlagShort', locale)));
      row.append(name);
      for (const k of skills) {
        const cell = row.insertCell();
        const mastery = s.cells.get(k)?.mastery ?? null;
        cell.className = `progress-cell level-${masteryLevel(mastery).id}`;
        cell.textContent = cellLabel(mastery, locale);
      }
    }
    const wrap = document.createElement('div');
    wrap.className = 'progress-scroll';
    wrap.append(table);
    const curriculum = button('btn btn-small', tr('progressCurriculum', locale), () => void this.showCurriculum());
    nodes.push(wrap, curriculum, back);
    show(this.root, ...nodes);
  }

  /**
   * Informe por criterio (#137): alumnos × bloques del currículo con la última prueba de jefe.
   * Orden alfabético, sin rankings ni tiempos. Se puede imprimir.
   */
  private async showCurriculum(curriculum: CurriculumId = 'cat'): Promise<void> {
    const { locale } = this;
    const law = CURRICULA.find((c) => c.id === curriculum)?.law ?? '';
    const other = CURRICULA.find((c) => c.id !== curriculum);
    const title = text('panel-title', `${tr('curriculumTitle', locale)} (${law}) · ${this.options.className}`);
    const feedback = status('', 'info');
    show(this.root, title, feedback);
    let report: ReturnType<typeof buildExamReport> = [];
    try {
      report = buildExamReport(await this.options.backend.exams(this.options.classId));
    } catch (e) {
      say(feedback, tr(ERROR_TEXT[toTeacherError(e).code], locale), 'bad');
    }
    // Solo las columnas con alguna prueba: doce columnas de «sin prueba» no dejaban ver las notas ni cabían en el papel.
    const tested = (id: string): boolean => report.some((s) => [...s.blocks].some(([block, r]) => block === id && r.kind === 'done'));
    const blocks = reportBlocks().filter((b) => tested(b.id));
    const pending = reportBlocks().filter((b) => !tested(b.id)).map((b) => b.name[locale]);
    const table = document.createElement('table');
    table.className = 'progress-table curriculum-table';
    const head = table.createTHead().insertRow();
    const corner = document.createElement('th');
    corner.scope = 'col';
    corner.textContent = tr('progressStudent', locale);
    head.append(corner);
    for (const b of blocks) {
      const th = document.createElement('th');
      th.scope = 'col';
      // Un bloque sin criterios en este currículo sale solo con el nombre.
      const codes = blockCriteriaCodes(b, curriculum);
      th.textContent = codes ? `${b.name[locale]} · ${codes}` : b.name[locale];
      head.append(th);
    }
    const body = table.createTBody();
    for (const s of report) {
      const row = body.insertRow();
      const name = document.createElement('th');
      name.scope = 'row';
      name.textContent = s.nickname;
      // «A mi ritmo» (#262): sus pruebas son a su nivel, y el informe lo dice.
      if (this.options.ownPace?.has(s.studentId)) {
        const tag = document.createElement('span');
        tag.className = 'progress-seal';
        tag.textContent = tr('ownPaceReport', locale);
        name.append(tag);
      }
      row.append(name);
      for (const b of blocks) {
        const result = s.blocks.get(b.id);
        const cell = row.insertCell();
        cell.className = `progress-cell exam-${result?.kind === 'done' ? result.level : 'notPractised'}`;
        // Palabras oficiales de Esfer@ (#267): «AN · Assoliment notable · 75 % (9/12)».
        cell.textContent = officialResultLabel(result, locale);
        // Los sellos de los castillos de ese bloque, con su nota (#201): «Sello de la Suma: Notable».
        for (const seal of officialSealLabels(s, b.id, locale)) {
          const line = document.createElement('span');
          line.className = 'progress-seal';
          line.textContent = seal;
          cell.append(line);
        }
      }
    }
    const wrap = document.createElement('div');
    wrap.className = 'progress-scroll';
    wrap.append(table);
    const missing = uncoveredSabers('inicial', curriculum).map((x) => x.text[locale]);
    const nodes: HTMLElement[] = [title, feedback, text('panel-feedback', trf('curriculumIntro', locale, { law })), this.gradeLegend()];
    if (report.length === 0) nodes.push(text('panel-feedback', tr('progressEmpty', locale)));
    else if (blocks.length === 0) nodes.push(text('panel-feedback', tr('curriculumNoExams', locale)));
    else {
      nodes.push(wrap);
      if (pending.length > 0) nodes.push(text('panel-feedback', `${tr('curriculumPending', locale)} ${pending.join(' · ')}`));
      nodes.push(...this.esferaBox(report));
    }
    nodes.push(
      text('panel-feedback', `${tr('curriculumNotCovered', locale)} ${[...missing, tr('curriculumOtherSenses', locale)].join(' · ')}`),
      ...this.examLauncher(),
      ...(other ? [button('btn btn-small', trf('curriculumSwitch', locale, { name: other.name[locale], law: other.law }), () => void this.showCurriculum(other.id))] : []),
      button('btn btn-small', tr('curriculumPrint', locale), () => window.print()),
      button('btn btn-small', tr('progressBackToTable', locale), () => void this.showTable()),
    );
    show(this.root, ...nodes);
  }

  /** La leyenda de las palabras oficiales, en el orden de Esfer@ (AE, AN, AS, NA), y lo que es «—». */
  private gradeLegend(): HTMLElement {
    const { locale } = this;
    const box = document.createElement('div');
    box.className = 'grade-legend';
    const list = document.createElement('ul');
    for (const level of [...ESFERA_ORDER.map((l) => officialGrade(l, locale)), tr('esferaNoCode', locale)]) {
      const li = document.createElement('li');
      li.textContent = level;
      list.append(li);
    }
    box.append(text('panel-feedback', tr('esferaLegend', locale)), list);
    return box;
  }

  /**
   * La tabla «Para Esfer@» (#267): solo los códigos, en el orden de los criterios,
   * y un botón para copiarla (en el portapapeles de este aparato; no se envía a nadie).
   */
  private esferaBox(report: ReturnType<typeof buildExamReport>): HTMLElement[] {
    const { locale } = this;
    const ownPace = this.options.ownPace ?? new Set<string>();
    const rows = esferaTable(report, locale, ownPace);
    const table = document.createElement('table');
    table.className = 'progress-table esfera-table';
    rows.forEach((row, i) => {
      const tr2 = i === 0 ? table.createTHead().insertRow() : (table.tBodies[0] ?? table.createTBody()).insertRow();
      row.forEach((cell, j) => {
        const node = document.createElement(i === 0 || j === 0 ? 'th' : 'td');
        if (i === 0) node.setAttribute('scope', 'col');
        else if (j === 0) node.setAttribute('scope', 'row');
        node.textContent = cell;
        tr2.append(node);
      });
    });
    const wrap = document.createElement('div');
    wrap.className = 'progress-scroll';
    wrap.append(table);
    const copied = status('', 'info');
    const copy = button('btn btn-small no-print', tr('esferaCopy', locale), () => {
      const done = (ok: boolean): void => say(copied, tr(ok ? 'esferaCopied' : 'esferaCopyFailed', locale), ok ? 'good' : 'bad');
      if (!navigator.clipboard) return done(false);
      navigator.clipboard.writeText(tableToTsv(rows)).then(() => done(true), () => done(false));
    });
    const nodes: HTMLElement[] = [text('panel-subtitle', tr('esferaTitle', locale)), text('panel-feedback', tr('esferaHelp', locale)), wrap];
    if (rows.some((r) => r[0]?.endsWith(' *'))) nodes.push(text('panel-feedback', tr('esferaOwnPace', locale)));
    nodes.push(copy, copied);
    return nodes;
  }

  /**
   * Prueba de clase: el docente elige una región y toda la clase la hace en su próximo combate
   * (20 minutos). La misma prueba que la del jefe; su resultado sale en esta tabla.
   */
  private examLauncher(): HTMLElement[] {
    const { locale } = this;
    const { backend, classId } = this.options;
    const feedback = status('', 'info');
    const box = document.createElement('div');
    box.className = 'exam-launcher no-print';
    const regions = REGION_STORIES.filter((r) => (BOSS_EXAM_SKILLS[r.id]?.length ?? 0) > 0);
    const launch = async (regionId: string, name: string): Promise<void> => {
      const skill = BOSS_EXAM_SKILLS[regionId]?.[0];
      if (!skill) return;
      try {
        const { endsAt } = await backend.startExam(classId, regionId, skill);
        const until = new Date(endsAt).toLocaleTimeString(locale === 'ca' ? 'ca-ES' : 'es-ES', { hour: '2-digit', minute: '2-digit' });
        say(feedback, trf('classExamLaunched', locale, { region: name, until }), 'good');
      } catch (e) {
        say(feedback, tr(ERROR_TEXT[toTeacherError(e).code], locale), 'bad');
      }
    };
    const stop = async (): Promise<void> => {
      try {
        await backend.stopExam(classId);
        say(feedback, tr('classExamStopped', locale), 'info');
      } catch (e) {
        say(feedback, tr(ERROR_TEXT[toTeacherError(e).code], locale), 'bad');
      }
    };
    box.append(
      text('panel-feedback', tr('classExamIntro', locale)),
      ...regions.map((r) => button('btn btn-small', trf('classExamLaunch', locale, { region: r.name[locale] }), () => void launch(r.id, r.name[locale]))),
      button('btn btn-small', tr('classExamStop', locale), () => void stop()),
      feedback,
    );
    return [box];
  }

  private showStudent(s: StudentProgress): void {
    const { locale } = this;
    const nodes: HTMLElement[] = [text('panel-title', s.nickname)];
    if (s.flagged) nodes.push(text('panel-feedback', tr('progressFlag', locale)));
    if (this.options.ownPace?.has(s.studentId)) nodes.push(text('panel-feedback', tr('ownPaceReport', locale)));
    if (s.cells.size === 0 && s.days.length === 0) nodes.push(text('panel-feedback', tr('progressNotStarted', locale)));

    nodes.push(text('panel-feedback', tr('progressInProgress', locale)));
    const current = skillsInProgress(s);
    if (current.length === 0) nodes.push(text('panel-feedback', tr('progressNoneInProgress', locale)));
    for (const c of current) nodes.push(text('panel-feedback', `${skillName(c.skill, locale)}: ${cellLabel(c.mastery, locale)}`));

    nodes.push(text('panel-feedback', tr('progressSessions', locale)));
    if (s.days.length === 0) nodes.push(text('panel-feedback', tr('progressNoSessions', locale)));
    for (const d of s.days.slice(0, 7)) {
      nodes.push(text('panel-feedback', `${d.day}: ${d.correct}/${d.attempts} ${tr('progressSessionLine', locale)}`));
    }
    nodes.push(button('btn btn-small', tr('progressBackToTable', locale), () => void this.showTable()));
    show(this.root, ...nodes);
  }
}
