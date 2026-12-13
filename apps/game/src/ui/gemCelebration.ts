import type { Locale, SkillDefinition } from '@kalku/exercises';
import { sfx } from '../audio/sound';
import { tr } from '../i18n';
import { gemCanvas } from './gemCanvas';
import { celebrate } from './celebrations';

/** Cuánto dura la animación de la gema (ms). Solo es visual: no suma ni quita nada. */
const DURATION_MS = 2400;

/** Gema grande que aparece, gira y brilla con el nombre de la habilidad. No bloquea el juego. */
export function showGemCelebration(skill: SkillDefinition, locale: Locale): void {
  // Va en fila con las demás (una cosa a la vez) y sobre el juego, nunca encima del teclado.
  celebrate(
    () => {
      const host = document.getElementById('game') ?? document.getElementById('ui');
      if (!host) return 0;
      const overlay = document.createElement('div');
      overlay.className = 'gem-celebration';
      overlay.setAttribute('role', 'status');
      const glow = document.createElement('div');
      glow.className = 'gem-glow';
      const title = document.createElement('p');
      title.className = 'gem-celebration-title';
      title.textContent = tr('gem', locale);
      const name = document.createElement('p');
      name.className = 'gem-celebration-name';
      name.textContent = skill.name[locale];
      overlay.append(glow, gemCanvas(skill, true, 'gem-big'), title, name);
      host.append(overlay);
      sfx('levelUp');
      window.setTimeout(() => overlay.remove(), DURATION_MS);
      return DURATION_MS;
    },
    'big',
  );
}
