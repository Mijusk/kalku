/**
 * Retratos de la gente de los castillos (hito 11), 16×16 como los demás:
 * los cinco guardianes, Trufa, Nora y los Tachones. Contorno oscuro y luz
 * desde arriba a la izquierda.
 */
export type CastlePortraitId = 'aina' | 'quito' | 'decimon' | 'multina' | 'mitad' | 'molan' | 'romana' | 'prisma' | 'moda' | 'trufa' | 'nora' | 'tachon' | 'capitan-tachon';

interface PortraitSpec {
  rows: readonly string[];
  palette: Readonly<Record<string, string>>;
}

const OUTLINE = '#1b2a1f';

/** Guardián de cara: penacho (`o`), casco, cara (`s`) y armadura (`b`) con su gema (`e`). */
const GUARDIAN_ROWS: readonly string[] = [
  '......kook......',
  '.....kooook.....',
  '....kkkkkkkk....',
  '...kmwmmmmmmk...',
  '..kmwmmmmmmmdk..',
  '..kmmmmmmmmmdk..',
  '..kmkkkkkkkkdk..',
  '..kmssssssssmk..',
  '..kmskksskksmk..',
  '..kmskwsskwsmk..',
  '..kmssssssssmk..',
  '..kmssskksssmk..',
  '...kmmssssmmk...',
  '..kbbbkkkkbbbk..',
  '.kbwbbbeebbbbdk.',
  '.kbbbbeeeebbbdk.',
];

const GUARDIAN = { k: OUTLINE, m: '#c9d1d9', w: '#ffffff', d: '#6b7178' };

export const CASTLE_PORTRAITS: Readonly<Record<CastlePortraitId, PortraitSpec>> = {
  aina: { rows: GUARDIAN_ROWS, palette: { ...GUARDIAN, o: '#ffd84d', s: '#f2c79b', b: '#3b6fb6', e: '#ffd84d' } },
  decimon: { rows: GUARDIAN_ROWS, palette: { ...GUARDIAN, o: '#8a5a2b', s: '#c68a5a', b: '#4f9a5c', e: '#ffd84d' } },
  multina: { rows: GUARDIAN_ROWS, palette: { ...GUARDIAN, o: '#ffffff', s: '#8d5a3b', b: '#7a4fa3', e: '#ffd84d' } },
  mitad: { rows: GUARDIAN_ROWS, palette: { ...GUARDIAN, o: '#9fd8f7', s: '#f2c79b', b: '#2f9fb0', e: '#ffffff' } },
  prisma: { rows: GUARDIAN_ROWS, palette: { ...GUARDIAN, o: '#daf4ff', s: '#e8c6a0', b: '#53a8e4', e: '#ffffff' } },
  moda: { rows: GUARDIAN_ROWS, palette: { ...GUARDIAN, o: '#d8c8f6', s: '#e8b48c', b: '#7462b4', e: '#ffe470' } },
  romana: { rows: GUARDIAN_ROWS, palette: { ...GUARDIAN, o: '#e0b84a', s: '#c68a5a', b: '#7a4fa3', e: '#ffd84d' } },
  molan: { rows: GUARDIAN_ROWS, palette: { ...GUARDIAN, o: '#fbf3dc', s: '#e0a878', b: '#c98436', e: '#fbf3dc' } },
  // Quito: el casco de olla le tapa la cara; solo se le ven los ojos por la rendija.
  quito: {
    rows: [
      '................',
      '....kkkkkkkk....',
      '...kmmmmmmmmk...',
      '..kmwmmmmmmmdk..',
      '.kmwmmmmmmmmmdk.',
      '.kmmmmmmmmmmmdk.',
      '.kmmmmmmmmmmmdk.',
      '.kkkkkkkkkkkkkk.',
      '.kkyykkkkkkyykk.',
      '.kkkkkkkkkkkkkk.',
      '.kmmmmmmmmmmmdk.',
      '.kmmmmkmmkmmmdk.',
      '..kmmmmmmmmmdk..',
      '..kkrrrrrrrrkk..',
      '.krwrrrrrrrrrdk.',
      '.krrryyyyrrrrdk.',
    ],
    palette: { k: OUTLINE, m: '#c9d1d9', w: '#ffffff', d: '#6b7178', y: '#ffd84d', r: '#c8452f' },
  },
  trufa: {
    rows: [
      '................',
      '..kk........kk..',
      '.kbbk......kbbk.',
      '.kbbbkkkkkkbbbk.',
      '.kbbbbbbbbbbbbk.',
      'kbwbbbbbbbbbbbbk',
      'kbbbkkbbbbkkbbbk',
      'kbbbkwbbbbkwbbbk',
      'kbbbbbbbbbbbbbdk',
      'kbbbbppppppbbbdk',
      'kbbbppkppkppbbdk',
      'kbbbbppppppbbddk',
      '.kbbbbbbbbbbddk.',
      '..kbbbbbbbbddk..',
      '...kkkkkkkkkk...',
      '................',
    ],
    palette: { k: OUTLINE, b: '#a8763f', w: '#d9a86c', d: '#6e4527', p: '#f4a6b8' },
  },
  nora: {
    rows: [
      '.....kkkkkk.....',
      '...kkhhhhhhkk...',
      '..khhhhhhhhhhk..',
      '..khhhhhhhhhhk..',
      '.khhhsssssshhhk.',
      '.khhsssssssshhk.',
      '.khhskksskkshhk.',
      '.khhskwsskwshhk.',
      '.khhsssssssshhk.',
      '.khhspsssspshhk.',
      '.khhsssmmssshhk.',
      '.khhhsssssshhhk.',
      '.khvvvkkkkvvvhk.',
      'khvvvvvyyvvvvvhk',
      'kvvwvvvvvvvvvvdk',
      'kvvvvvvvvvvvvddk',
    ],
    palette: { k: OUTLINE, h: '#3b2a2a', s: '#c68a5a', w: '#ffffff', p: '#d9707a', m: '#8a3b3b', v: '#7a4fa3', y: '#ffd84d', d: '#5b3a7a' },
  },
  tachon: {
    rows: [
      '................',
      '..kkkkkkkkkkkk..',
      '.kpwwpppppppppk.',
      '.kpwppppppppppk.',
      '.kpppppppppppdk.',
      '.kppkkppppkkpdk.',
      '.kppppkppkpppdk.',
      '.kpppkkppkkppdk.',
      '.kpppppppppppdk.',
      '.kggggggggggggk.',
      '.kgwgggggggggGk.',
      '.kggggggggggGGk.',
      '.kpppkkkkkpppdk.',
      '.kpppppppppppdk.',
      '.kppppppppppddk.',
      '..kkkkkkkkkkkk..',
    ],
    palette: { k: OUTLINE, p: '#f4a6b8', w: '#ffe2ee', d: '#c4517e', g: '#4a7bd6', G: '#2f5aa8' },
  },
  'capitan-tachon': {
    rows: [
      '...kkkkkkkkkk...',
      '..knnnnnnnnnnk..',
      '.knnnnnyynnnnnk.',
      '.knnnnynnynnnnk.',
      'knnnnnnyynnnnnnk',
      'kkkkkkkkkkkkkkkk',
      '.kpwppppppppppk.',
      '.kppkkppppkkpdk.',
      '.kppppkppkpppdk.',
      '.kpppkkppkkppdk.',
      '.krrrrrrrrrrrrk.',
      '.krwrrrrrrrrRRk.',
      '.kpppkkkkkpppdk.',
      '.kpppppppppppdk.',
      '.kppppppppppddk.',
      '..kkkkkkkkkkkk..',
    ],
    palette: { k: OUTLINE, n: '#2b2440', y: '#ffd84d', p: '#f4a6b8', w: '#ffe2ee', d: '#c4517e', r: '#c8452f', R: '#8a2e22' },
  },
};
