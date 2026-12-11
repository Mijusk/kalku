import { drawScholarCard } from '@kalku/art';
import { characterName, meetScholar, scholarLines, type Band, type ScholarDefinition } from '@kalku/content';
import { sfx } from './audio/sound';
import { tr, trf } from './i18n';
import { loadProgress, saveProgress } from './progress';
import { nickname } from './storyFlow';
import { playLines, type SpokenLine } from './ui/DialogBox';
import { showItemGet } from './ui/itemToast';
import { scholarPortraitCanvas } from './ui/scholarCanvas';
import { portraitCanvas } from './ui/spriteCanvas';
import { voiceOn } from './ownPace';

/**
 * La visita al retrato de una sabia o un sabio del castillo (docs/SABIOS.md).
 * La primera vez se presenta sola al entrar y, al acabar (o al saltarla), su
 * cromo va al álbum. Después se puede volver a escuchar desde el plano, y
 * entonces también dice el truco para el Guardián. No da ventaja en el
 * combate ni suma dominio: es conocer a alguien.
 */

/** Los globos de la visita: los suyos con su retrato, los de Uni con el de Uni. Con `tip`, al final el truco. */
export function scholarSpeech(scholar: ScholarDefinition, band: Band, tip: boolean): SpokenLine[] {
  const me = { who: `scholar-${scholar.id}`, name: scholar.name, portrait: () => scholarPortraitCanvas(scholar.id, 'dialog-portrait') };
  const lines: SpokenLine[] = scholarLines(scholar, band).map((line) =>
    line.who === 'uni' ? { who: 'uni', name: characterName('uni'), portrait: () => portraitCanvas('uni', 'dialog-portrait'), text: line.text } : { ...me, text: line.text },
  );
  if (tip) lines.push({ ...me, text: { es: trf('scholarTipIntro', 'es', { tip: scholar.tip.es }), ca: trf('scholarTipIntro', 'ca', { tip: scholar.tip.ca }) } });
  return lines;
}

/**
 * Escucha al retrato. Si es la primera vez, apunta que ya la conoce, lo
 * guarda y enseña su cromo («¡Has conseguido…!»). Devuelve si el cromo es nuevo.
 */
export async function visitScholar(scholar: ScholarDefinition, options: { tip: boolean }): Promise<boolean> {
  const progress = loadProgress();
  await playLines(scholarSpeech(scholar, progress.band, options.tip), {
    locale: progress.locale,
    nickname: nickname(),
    voice: voiceOn(progress),
    skippable: true,
  });
  const now = loadProgress();
  if (now.scholars.includes(scholar.id)) return false;
  now.scholars = meetScholar(now.scholars, scholar.id);
  saveProgress(now);
  sfx('quest');
  await showItemGet([
    {
      name: { es: trf('scholarCardName', 'es', { name: scholar.short.es }), ca: trf('scholarCardName', 'ca', { name: scholar.short.ca }) },
      art: drawScholarCard(scholar.id, true),
      hint: 'scholarCardHint',
    },
  ]);
  return true;
}

/** Texto para lectores de pantalla del retrato: «Retrato de …». */
export function scholarLabel(scholar: ScholarDefinition, locale: 'es' | 'ca'): string {
  return `${trf('scholarPortrait', locale, { name: scholar.name[locale] })}. ${scholar.job[locale]}. ${tr('scholarListen', locale)}`;
}
