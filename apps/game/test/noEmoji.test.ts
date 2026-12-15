import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ICONS } from '@kalku/art';
import { ICON_MARK, ICON_WORDS, plainText, splitIconText } from '../src/iconText';
import { STRINGS } from '../src/i18n';

/**
 * Regla de Luis (14 dic 2026): nada de emojis ni emoticonos; todo icono es
 * pixel art dibujado por código (`drawIcon` en `@kalku/art`). Este test busca
 * símbolos pictográficos en el código del juego, comentarios incluidos.
 * Los signos de las cuentas (+ − × ÷ = < > → ←) no son símbolos de este tipo y se quedan.
 */
const FORBIDDEN = /[\p{So}\p{Extended_Pictographic}]\u{FE0F}?|[\u{FE0F}\u{20E3}]/gu;
/** Permitidos: el hueco de la cuenta y las líneas de los separadores de comentarios. */
const ALLOWED = /[▢\u{2500}-\u{257F}]/u;

const ROOT = join(__dirname, '..', '..', '..');
const DIRS = ['apps/game/src', 'packages/content/src', 'packages/exercises/src', 'packages/art/src', 'packages/world/src', 'supabase/functions'];
const EXT = /\.(ts|css|html)$/;

/**
 * Lo que queda por cambiar, por fichero (se va quitando en tres entregas).
 * Solo puede bajar: si un fichero tiene menos, hay que bajar su número aquí;
 * un fichero nuevo o con más símbolos hace fallar el test.
 */
const PENDING: Record<string, number> = {
  'apps/game/src/dev/devTools.ts': 11,
  'apps/game/src/gadgetNews.ts': 2,
  'apps/game/src/i18n.ts': 139,
  'apps/game/src/papel.ts': 1,
  'apps/game/src/progress.ts': 4,
  'apps/game/src/scenes/BattleScene.ts': 74,
  'apps/game/src/scenes/CastleScene.ts': 14,
  'apps/game/src/scenes/CollectionScene.ts': 36,
  'apps/game/src/scenes/CreateScene.ts': 2,
  'apps/game/src/scenes/HomeScene.ts': 4,
  'apps/game/src/scenes/PairScene.ts': 10,
  'apps/game/src/scenes/PickScene.ts': 1,
  'apps/game/src/scenes/PrologueScene.ts': 3,
  'apps/game/src/scenes/PuzzleScene.ts': 2,
  'apps/game/src/scenes/RestScene.ts': 2,
  'apps/game/src/scenes/RiddleScene.ts': 1,
  'apps/game/src/scenes/SurpriseScene.ts': 1,
  'apps/game/src/scenes/TitleScene.ts': 1,
  'apps/game/src/scenes/TowerScene.ts': 6,
  'apps/game/src/scenes/WorldScene.ts': 4,
  'apps/game/src/scenes/worldGear.ts': 2,
  'apps/game/src/scenes/worldStory.ts': 3,
  'apps/game/src/towerText.ts': 11,
  'apps/game/src/ui/BackpackPanel.ts': 20,
  'apps/game/src/ui/ClassProgressPanel.ts': 2,
  'apps/game/src/ui/CountPanel.ts': 7,
  'apps/game/src/ui/DialogBox.ts': 1,
  'apps/game/src/ui/ExercisePanel.ts': 18,
  'apps/game/src/ui/FamilyPanel.ts': 1,
  'apps/game/src/ui/FavorPanel.ts': 8,
  'apps/game/src/ui/Hud.ts': 2,
  'apps/game/src/ui/LevelUp.ts': 2,
  'apps/game/src/ui/MissionsPanel.ts': 1,
  'apps/game/src/ui/PizarraPanel.ts': 6,
  'apps/game/src/ui/PostcardPanel.ts': 1,
  'apps/game/src/ui/PowersPanel.ts': 4,
  'apps/game/src/ui/PuzzlePanel.ts': 8,
  'apps/game/src/ui/UniCare.ts': 4,
  'apps/game/src/ui/WardrobePanel.ts': 14,
  'apps/game/src/ui/backpack.css': 1,
  'apps/game/src/ui/diplomaPrint.ts': 2,
  'apps/game/src/ui/mailStep.ts': 1,
  'apps/game/src/ui/paperSheets.ts': 2,
  'apps/game/src/ui/styles.css': 10,
  'packages/content/src/classCodes.ts': 6,
  'packages/content/src/classProgress.ts': 4,
  'packages/content/src/duel.ts': 6,
  'packages/content/src/duelGear.ts': 2,
  'packages/content/src/duelUpgrades.ts': 3,
  'packages/content/src/gadgets.ts': 3,
  'packages/content/src/guardianDuel.ts': 1,
  'packages/content/src/hearts.ts': 1,
  'packages/content/src/knowledge.ts': 1,
  'packages/content/src/manias.ts': 7,
  'packages/content/src/pizarra.ts': 12,
  'packages/content/src/stats.ts': 17,
  'packages/content/src/story/scenes.ts': 4,
  'packages/content/src/story/scenesOlder.ts': 4,
  'packages/content/src/story/story.ts': 1,
  'packages/content/src/tower.ts': 1,
};

function files(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...files(path));
    else if (EXT.test(name)) out.push(path);
  }
  return out;
}

function offending(text: string): { line: number; ch: string }[] {
  const out: { line: number; ch: string }[] = [];
  text.split('\n').forEach((line, i) => {
    for (const m of line.matchAll(FORBIDDEN)) if (!ALLOWED.test(m[0])) out.push({ line: i + 1, ch: m[0] });
  });
  return out;
}

describe('sin emojis en el juego', () => {
  const all = [...DIRS.flatMap((d) => files(join(ROOT, d))), ...readdirSync(join(ROOT, 'apps/game')).filter((n) => n.endsWith('.html')).map((n) => join(ROOT, 'apps/game', n))];
  const found = new Map<string, { line: number; ch: string }[]>();
  for (const f of all) {
    const hits = offending(readFileSync(f, 'utf8'));
    if (hits.length > 0) found.set(relative(ROOT, f), hits);
  }

  it('ningún fichero tiene más símbolos que los que le quedan por cambiar', () => {
    const extra = [...found].filter(([f, hits]) => hits.length > (PENDING[f] ?? 0)).map(([f, hits]) => `${f}: ${hits.length} (máx. ${PENDING[f] ?? 0}) · ${hits.slice(0, 5).map((h) => `${h.line} ${h.ch}`).join(', ')}`);
    expect(extra, 'Usa un icono de @kalku/art (drawIcon / icon()) en vez de un emoji').toEqual([]);
  });

  it('la lista de pendientes no se queda vieja: cuando un fichero baja, se baja su número', () => {
    const stale = Object.entries(PENDING).filter(([f, n]) => (found.get(f)?.length ?? 0) < n).map(([f, n]) => `${f}: quedan ${found.get(f)?.length ?? 0}, pone ${n}`);
    expect(stale).toEqual([]);
  });

  it('la regla distingue emojis de signos de las cuentas', () => {
    expect(offending('♥ ⚡ 🛡️ ✓ ★ ●').length).toBe(6);
    expect(offending('3 + 4 − 1 × 2 ÷ 5 = 8 → ← < > ▢ ─── «hola» · …')).toEqual([]);
  });
});

describe('iconos dentro de una frase', () => {
  it('cada icono tiene su palabra para la voz, en es y ca', () => {
    for (const id of ICONS) {
      expect(ICON_WORDS[id].es.length, id).toBeGreaterThan(0);
      expect(ICON_WORDS[id].ca.length, id).toBeGreaterThan(0);
    }
  });

  it('parte el texto en trozos y lee la palabra', () => {
    expect(splitIconText('−1 {icon:heart} y {icon:nada}')).toEqual([{ text: '−1 ' }, { icon: 'heart' }, { text: ' y {icon:nada}' }]);
    expect(plainText('Te quedan 3 {icon:heart}', 'ca')).toBe('Te quedan 3 cor');
  });

  it('las marcas de los textos usan iconos que existen', () => {
    for (const [key, value] of Object.entries(STRINGS)) {
      for (const text of [value.es, value.ca]) for (const m of text.matchAll(ICON_MARK)) expect((ICONS as readonly string[]).includes(m[1] ?? ''), `${key}: ${m[0]}`).toBe(true);
    }
  });
});
