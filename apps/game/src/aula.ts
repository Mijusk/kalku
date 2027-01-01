/**
 * Partida de clase sin cuenta (`?aula=3`): cada alumno juega en su aparato y
 * nada sale de él. El número es el curso; sin número, lo elige el niño.
 *
 * - **No hay servidor:** `createSupabaseClient` devuelve `null` y el navegador
 *   corta cualquier otra conexión que no sea a la propia web.
 * - **La partida va aparte:** en su propio cajón del aparato (`AULA_PREFIX`). Si
 *   ahí ya había una partida de casa con cuenta, ni se ve ni se toca, y lo
 *   jugado en clase no se sube cuando alguien abra el juego sin el enlace.
 * - **El aparato se acuerda:** si otro día se abre el juego sin el enlace (la app
 *   instalada abre `/`), sigue la partida de clase, salvo que haya una de casa.
 *
 * Este fichero no importa nada del juego: tiene que arrancar antes que todo.
 */

/** En el `localStorage` de verdad: en este aparato se juega con el enlace de clase. Vale el curso, o vacío. */
export const AULA_KEY = 'kalku:aula';
/** Delante de cada clave de la partida de clase. */
export const AULA_PREFIX = 'aula:';
/** El apodo de una partida con cuenta (`NICKNAME_KEY` de `sync.ts`; un test comprueba que es la misma). */
export const HOME_NICKNAME_KEY = 'kalku:nickname';

export interface Aula {
  /** Curso que pone el enlace (0 = Infantil 5 años, 1–6 = Primaria), o `null` si lo elige el niño. */
  readonly grade: number | null;
}

/** El curso de `?aula=`. Uno que no existe no apaga el modo: sería peor abrir una cuenta por una errata. */
function parseGrade(raw: string | null): number | null {
  return raw !== null && /^[0-6]$/.test(raw.trim()) ? Number(raw) : null;
}

/** ¿Toca la partida de clase? Lo que diga la dirección manda sobre lo que recuerde el aparato. */
export function readAula(search: string, hash: string, local: Pick<Storage, 'getItem'> | undefined): Aula | null {
  const params = new URLSearchParams(search);
  if (params.has('aula')) return { grade: parseGrade(params.get('aula')) };
  // La tarjeta de clase, la pizarra y el enlace del correo del adulto (`#access_token`) necesitan el juego de siempre.
  if (params.has('clase') || params.has('pizarra') || hash.length > 1) return null;
  const kept = local?.getItem(AULA_KEY) ?? null;
  if (kept === null || local?.getItem(HOME_NICKNAME_KEY)) return null;
  return { grade: parseGrade(kept) };
}

/** Un cajón dentro de `real`: las mismas claves de siempre, guardadas con `prefix` delante. */
export function scopedStorage(real: Storage, prefix: string): Storage {
  const own = (): string[] => Array.from({ length: real.length }, (_, i) => real.key(i) ?? '').filter((k) => k.startsWith(prefix));
  return {
    get length() {
      return own().length;
    },
    key: (i) => own()[i]?.slice(prefix.length) ?? null,
    getItem: (k) => real.getItem(prefix + k),
    setItem: (k, v) => real.setItem(prefix + k, v),
    removeItem: (k) => real.removeItem(prefix + k),
    clear: () => own().forEach((k) => real.removeItem(k)),
  };
}

let current: Aula | null = null;
let realLocal: Storage | undefined;

/** La partida de clase en marcha, o `null` en el juego de siempre. */
export function aula(): Aula | null {
  return current;
}

/** Lo que toca de `window` (en los tests, uno falso). */
export type AulaWindow = Pick<Window, 'location' | 'localStorage' | 'sessionStorage' | 'document'>;

function storageOf(win: AulaWindow, name: 'localStorage' | 'sessionStorage'): Storage | undefined {
  try {
    return win[name];
  } catch {
    return undefined;
  }
}

/** Mira si toca la partida de clase y la prepara. Va lo primero de todo (`aulaStart.ts`). */
export function startAula(win: AulaWindow): Aula | null {
  const { search, hash } = win.location;
  realLocal = storageOf(win, 'localStorage');
  current = readAula(search, hash, realLocal);
  const params = new URLSearchParams(search);
  try {
    if (params.has('aula')) realLocal?.setItem(AULA_KEY, String(current?.grade ?? ''));
    // Entrar con la tarjeta de clase cambia el aparato a las cuentas de clase.
    else if (params.has('clase')) realLocal?.removeItem(AULA_KEY);
  } catch {
    // Sin sitio o en modo privado: vale mientras siga la dirección.
  }
  if (!current) return null;
  for (const name of ['localStorage', 'sessionStorage'] as const) {
    const real = storageOf(win, name);
    if (real) Object.defineProperty(win, name, { configurable: true, value: scopedStorage(real, AULA_PREFIX) });
  }
  // Segundo cierre, del navegador: aunque algo del juego intentara salir, no puede.
  const policy = win.document.createElement('meta');
  policy.httpEquiv = 'Content-Security-Policy';
  policy.content = "connect-src 'self'";
  win.document.head.append(policy);
  return current;
}

/** El aparato deja de acordarse de la clase. La partida se queda: se vuelve a ella con el enlace. */
export function leaveAula(): void {
  realLocal?.removeItem(AULA_KEY);
}
