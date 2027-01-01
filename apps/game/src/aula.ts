/**
 * Partida de clase sin cuenta (`?aula=3`): cada alumno juega en su aparato y
 * nada sale de él. El número es el curso; sin número, lo elige el niño.
 *
 * - **No hay servidor:** `createSupabaseClient` devuelve `null` y el navegador
 *   corta cualquier otra conexión que no sea a la propia web.
 * - **La partida va aparte:** en su propio cajón del aparato, uno por curso
 *   (`AULA_PREFIX`). Si ya había una partida de casa con cuenta, ni se ve ni se
 *   toca, y lo jugado en clase no se sube al abrir el juego sin el enlace.
 * - **No se sale sin querer:** la pestaña recuerda la clase (muchos botones
 *   vuelven a `/`) y el aparato también, salvo que tenga una partida de casa.
 *
 * Este fichero no importa nada del juego: tiene que arrancar antes que todo.
 */

/** En los almacenes de verdad (el de la pestaña y el del aparato): aquí se juega con el enlace de clase. Vale el curso, o vacío. */
export const AULA_KEY = 'kalku:aula';
/** Delante de cada clave de la partida de clase, seguido del curso: `aula:3:`. */
export const AULA_PREFIX = 'aula:';
/** El apodo de una partida con cuenta (`NICKNAME_KEY` de `sync.ts`; un test comprueba que es la misma). */
export const HOME_NICKNAME_KEY = 'kalku:nickname';
/** Ese apodo es de un alumno que entró con tarjeta (`CLASS_DEVICE_KEY` de `classDevice.ts`): no es una partida de casa. */
export const CARD_DEVICE_KEY = 'kalku:class-device';

export interface Aula {
  /** Curso que pone el enlace (0 = Infantil 5 años, 1–6 = Primaria), o `null` si lo elige el niño. */
  readonly grade: number | null;
}

/** El curso de `?aula=`. Uno que no existe no apaga el modo: sería peor abrir una cuenta por una errata. */
function parseGrade(raw: string | null): number | null {
  return raw !== null && /^[0-6]$/.test(raw.trim()) ? Number(raw) : null;
}

type Reader = Pick<Storage, 'getItem'> | undefined;

/** ¿Hay en el aparato una partida de casa, con su apodo? */
function hasHomeGame(local: Reader): boolean {
  return Boolean(local?.getItem(HOME_NICKNAME_KEY)) && local?.getItem(CARD_DEVICE_KEY) !== '1';
}

/** ¿Toca la partida de clase? Manda lo que diga la dirección; luego, lo que recuerde la pestaña; luego, el aparato. */
export function readAula(search: string, hash: string, local: Reader, session: Reader): Aula | null {
  const params = new URLSearchParams(search);
  if (params.has('aula')) return { grade: parseGrade(params.get('aula')) };
  // La tarjeta de clase, la pizarra y el enlace del correo del adulto (`#access_token`) necesitan el juego de siempre.
  if (params.has('clase') || params.has('pizarra') || hash.length > 1) return null;
  const kept = session?.getItem(AULA_KEY) ?? (hasHomeGame(local) ? null : local?.getItem(AULA_KEY)) ?? null;
  return kept === null ? null : { grade: parseGrade(kept) };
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
let real: { local?: Storage; session?: Storage } = {};

/** La partida de clase en marcha, o `null` en el juego de siempre. */
export function aula(): Aula | null {
  return current;
}

/** Lo que toca de `window` (en los tests, uno falso). */
export type AulaWindow = Pick<Window, 'location' | 'history' | 'localStorage' | 'sessionStorage' | 'document'>;

function storageOf(win: AulaWindow, name: 'localStorage' | 'sessionStorage'): Storage | undefined {
  try {
    return win[name];
  } catch {
    return undefined;
  }
}

/** Mira si toca la partida de clase y la prepara. Va lo primero de todo (`aulaStart.ts`). */
export function startAula(win: AulaWindow): Aula | null {
  const { search, hash, pathname } = win.location;
  real = { local: storageOf(win, 'localStorage'), session: storageOf(win, 'sessionStorage') };
  current = readAula(search, hash, real.local, real.session);
  const params = new URLSearchParams(search);
  if (!current) {
    // Entrar con la tarjeta de clase cambia el aparato a las cuentas de clase.
    if (params.has('clase')) leaveAula();
    return null;
  }
  const grade = String(current.grade ?? '');
  try {
    real.session?.setItem(AULA_KEY, grade);
    // Un aparato con partida de casa no se queda marcado: al cerrar la pestaña vuelve a ser el de siempre.
    if (!hasHomeGame(real.local)) real.local?.setItem(AULA_KEY, grade);
  } catch {
    // Sin sitio o en modo privado: vale mientras siga la dirección.
  }
  for (const [name, store] of [['localStorage', real.local], ['sessionStorage', real.session]] as const) {
    if (store) Object.defineProperty(win, name, { configurable: true, value: scopedStorage(store, `${AULA_PREFIX}${grade}:`) });
  }
  // La dirección lo dice siempre, y sin la ficha de la app (que abriría `/`): así, quien guarde el juego en la pantalla de
  // inicio guarda el enlace de clase. Importa en el iPad, donde lo guardado ahí no ve lo que recuerda Safari.
  if (!params.has('aula')) {
    params.set('aula', grade);
    win.history.replaceState(null, '', `${pathname}?${params}`);
  }
  win.document.querySelector('link[rel="manifest"]')?.remove();
  // Segundo cierre, del navegador: aunque algo del juego intentara salir, no puede.
  const policy = win.document.createElement('meta');
  policy.httpEquiv = 'Content-Security-Policy';
  policy.content = "connect-src 'self'";
  win.document.head.append(policy);
  return current;
}

/** La pestaña y el aparato dejan de acordarse de la clase. La partida se queda: se vuelve a ella con el enlace. */
export function leaveAula(): void {
  real.session?.removeItem(AULA_KEY);
  real.local?.removeItem(AULA_KEY);
}
