import type { Locale } from '@kalku/exercises';
import { aula, leaveAula } from '../aula';
import { tr as t, trf } from '../i18n';
import { appBackend, deleteChildData, exportChildData, NICKNAME_KEY } from '../sync';
import { appFamilyBackend } from '../family';
import { box, button, choiceCard, showAdultGate, show, switchButton, text } from './dom';
import { loadProgress, saveProgress } from '../progress';
import { FamilyPanel } from './FamilyPanel';
import { loadPairProfiles, removePairProfile } from '../pairProfiles';
import { NICKNAMES } from '../nickname';
import { GRADE_NAMES } from '../scenes/GradeScene';

export interface AdultsCallbacks {
  /** Vuelve a los ajustes. */
  onClose(): void;
  /** Se borró todo (servidor y aparato). */
  onDeleted(): void;
  /** Modo pizarra (#125); sin él no sale la tarjeta (desde Ajustes, en medio de una partida). */
  onPizarra?(): void;
}

/**
 * Zona de adultos: un solo sitio para familias, docentes, los datos de este
 * aparato (#50: descargar en JSON y borrar) y la privacidad. Se llega desde la
 * pantalla de inicio y desde Ajustes, tras una cuenta que un niño no resuelva
 * de cabeza (solo evita accidentes).
 */
export class AdultsPanel {
  private busy = false;

  constructor(private readonly root: HTMLElement, private readonly locale: Locale, private readonly callbacks: AdultsCallbacks) {
    this.showGate();
  }

  private show(...nodes: HTMLElement[]): void {
    show(this.root, ...nodes);
  }

  private showGate(): void {
    showAdultGate(this.root, this.locale, () => this.showMenu(), () => this.callbacks.onClose());
  }

  private showMenu(): void {
    const { locale } = this;
    const nickname = localStorage.getItem(NICKNAME_KEY);
    const nodes: HTMLElement[] = [
      text('panel-title', t('adultsHubTitle', locale)),
      text('panel-feedback', t('adultsHubIntro', locale)),
      // Sin cuenta no hay familia que unir: en su sitio, qué hacer con la partida de clase.
      aula()
        ? choiceCard(t('adultsAulaCard', locale), t('adultsAulaCardText', locale), () => this.showAula())
        : choiceCard(t('adultsFamilyCard', locale), t('adultsFamilyCardText', locale), () => this.showFamily()),
      choiceCard(t('adultsTeacherCard', locale), t('adultsTeacherCardText', locale), () => window.location.assign(`/docentes.html?lang=${locale}`), 'blue'),
    ];
    // En la partida de clase, en la misma pestaña: una nueva no recuerda la clase y al volver abriría la de casa.
    const tab = aula() ? '_self' : '_blank';
    const { onPizarra } = this.callbacks;
    if (onPizarra) nodes.push(choiceCard(t('adultsPizarraCard', locale), t('adultsPizarraCardText', locale), () => onPizarra(), 'blue'));
    if (nickname) nodes.push(choiceCard(t('adultsDataCard', locale), t('adultsDataCardText', locale), () => this.showData(nickname), 'gold'));
    // Carta a casa (#268): la misma página que imprime el docente, en otra pestaña.
    nodes.push(choiceCard(t('adultsLetterCard', locale), t('adultsLetterCardText', locale), () => window.open(`/papel.html?que=carta&desde=juego&lang=${locale}`, tab, 'noopener'), 'blue'));
    nodes.push(choiceCard(t('adultsOwnPaceCard', locale), t('adultsOwnPaceCardText', locale), () => this.showOwnPace(), 'gold'));
    // Compañeros de pareja guardados en este aparato (#182): solo sale si hay alguno.
    if (loadPairProfiles().length > 0) nodes.push(choiceCard(t('pairAdultsTitle', locale), t('pairAdultsCardText', locale), () => this.showPairProfiles(), 'gold'));
    nodes.push(
      choiceCard(t('adultsPrivacyCard', locale), t('adultsPrivacyCardText', locale), () => window.open(`/privacidad.html?lang=${locale}`, tab, 'noopener'), 'grey'),
      button('btn btn-small', t('back', locale), () => this.callbacks.onClose()),
    );
    this.show(...nodes);
  }

  /** Datos de este aparato: descargar o borrar la partida, con lo que pasa si nadie da permiso. */
  private showData(nickname: string, message = '', kind = 'info'): void {
    const { locale } = this;
    const feedback = text('panel-feedback', message);
    feedback.setAttribute('role', 'status');
    feedback.dataset.kind = kind;
    const download = button('btn btn-primary', t('adultsDownload', locale), () => void this.download(feedback));
    const del = button('btn btn-small btn-danger', t('adultsDelete', locale), () => this.showConfirm());
    const back = button('btn btn-small', t('back', locale), () => this.showMenu());
    this.show(text('panel-title', t('adultsDataCard', locale)), text('panel-feedback', trf('adultsDataIntro', locale, { name: nickname })), box(text('panel-note', t('adultsExpiry', locale))), download, del, feedback, back);
  }

  /** La partida de clase sin cuenta (`aula.ts`): borrarla para que empiece otro niño, o volver al juego de siempre. */
  private showAula(): void {
    const { locale } = this;
    const del = button('btn btn-small btn-danger', t('adultsAulaDelete', locale), () => this.showConfirm());
    const leave = button('btn btn-small', t('adultsAulaLeave', locale), () => {
      leaveAula();
      window.location.assign(window.location.pathname);
    });
    const back = button('btn btn-small', t('back', locale), () => this.showMenu());
    this.show(text('panel-title', t('adultsAulaCard', locale)), text('panel-feedback', t('adultsAulaIntro', locale)), del, box(text('panel-note', t('adultsAulaLeaveNote', locale))), leave, back);
  }

  /**
   * «A mi ritmo» (#262) en este aparato: un sí/no que va en la partida del
   * niño (y se sincroniza con ella). Nunca se pregunta ni se guarda el motivo.
   */
  private showOwnPace(): void {
    const { locale } = this;
    const progress = loadProgress();
    const toggle = switchButton(t('ownPaceSwitch', locale), progress.settings.ownPace, { on: t('ownPaceOn', locale), off: t('ownPaceOff', locale) }, (on) => {
      const now = loadProgress();
      now.settings = { ...now.settings, ownPace: on };
      saveProgress(now);
    });
    const nodes: HTMLElement[] = [text('panel-title', t('adultsOwnPaceCard', locale)), text('panel-feedback', t('ownPaceIntro', locale)), box(text('panel-note', t('ownPacePrivacy', locale))), toggle];
    if (progress.settings.ownPaceClass) nodes.push(text('panel-feedback', t('ownPaceByTeacher', locale)));
    nodes.push(button('btn btn-small', t('back', locale), () => this.showMenu()));
    this.show(...nodes);
  }

  /** Los compañeros de pareja (#182): apodo y curso, y borrar cada uno. Nunca se envían. */
  private showPairProfiles(): void {
    const { locale } = this;
    const list = loadPairProfiles();
    const nodes: HTMLElement[] = [text('panel-title', t('pairAdultsTitle', locale)), box(text('panel-note', t('pairAdultsNote', locale)))];
    if (list.length === 0) nodes.push(text('panel-feedback', t('pairAdultsNone', locale)));
    for (const p of list) {
      const name = `${NICKNAMES[p.nick]?.[locale] ?? '?'} · ${GRADE_NAMES[locale][p.grade] ?? ''}`;
      nodes.push(
        button('btn btn-small btn-danger', trf('pairAdultsDelete', locale, { name }), () => {
          removePairProfile(p.id);
          this.showPairProfiles();
        }),
      );
    }
    nodes.push(button('btn btn-small', t('back', locale), () => this.showMenu()));
    this.show(...nodes);
  }

  private showFamily(): void {
    new FamilyPanel(this.root, this.locale, {
      backend: appFamilyBackend(),
      onClose: () => this.showMenu(),
      // Entró como otro niño: se recarga el juego con su sesión y su progreso.
      onEntered: () => window.location.reload(),
    });
  }

  private showConfirm(message = ''): void {
    const { locale } = this;
    const feedback = text('panel-feedback', message);
    feedback.setAttribute('role', 'alert');
    feedback.dataset.kind = 'bad';
    const yes = button('btn btn-small btn-danger', t('adultsConfirmYes', locale), () => void this.remove(yes, feedback));
    const no = button('btn btn-primary', t('adultsConfirmNo', locale), () => (aula() ? this.showAula() : this.showData(localStorage.getItem(NICKNAME_KEY) ?? '')));
    // Lo seguro (volver) es lo que recibe el foco.
    this.root.replaceChildren(text('panel-title', t('adultsConfirmTitle', locale)), text('panel-feedback', t(aula() ? 'adultsAulaConfirmText' : 'adultsConfirmText', locale)), feedback, yes, no);
    no.focus();
  }

  private async download(feedback: HTMLElement): Promise<void> {
    const b = appBackend();
    if (!b || this.busy) return;
    this.busy = true;
    try {
      const json = await exportChildData(b);
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'kalku-datos.json';
      a.click();
      URL.revokeObjectURL(url);
      feedback.textContent = t('adultsDownloaded', this.locale);
      feedback.dataset.kind = 'good';
    } catch {
      feedback.textContent = t('adultsDownloadFailed', this.locale);
      feedback.dataset.kind = 'bad';
    } finally {
      this.busy = false;
    }
  }

  private async remove(yes: HTMLButtonElement, feedback: HTMLElement): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    yes.disabled = true;
    feedback.textContent = t('adultsDeleting', this.locale);
    try {
      if (aula()) {
        // `localStorage` es aquí solo el cajón de la clase: lo de casa no se toca. Se recarga para no pedir apodo.
        localStorage.clear();
        window.location.reload();
        return;
      }
      const b = appBackend();
      if (b) await deleteChildData(b, localStorage);
      else for (const key of Object.keys(localStorage).filter((k) => k.startsWith('kalku:'))) localStorage.removeItem(key);
      this.callbacks.onDeleted();
    } catch {
      // El servidor no confirmó: no se toca nada y se dice.
      this.busy = false;
      this.showConfirm(t('adultsDeleteFailed', this.locale));
    }
  }
}
