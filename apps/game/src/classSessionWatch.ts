import { regionStory } from '@kalku/content';
import { getSkill } from '@kalku/exercises';
import { activeClassId } from './classDevice';
import { fetchMySession, readMySession, sessionChange, writeMySession, type SessionChange } from './classSession';
import { tr, trf } from './i18n';
import { loadProgress } from './progress';

/** Cada cuánto pregunta el aparato del alumno si hay un rato de clase (no hace falta tiempo real). */
const POLL_MS = 30_000;

let started = false;
let endTimer: ReturnType<typeof setTimeout> | undefined;

/** Aviso arriba que no corta nada: ni la cuenta ni el combate. Se va solo. */
function toast(message: string): void {
  document.querySelector('.session-toast')?.remove();
  const el = document.createElement('div');
  el.className = 'session-toast';
  el.setAttribute('role', 'status');
  el.textContent = message;
  document.body.append(el);
  setTimeout(() => el.remove(), 7000);
}

function announce(change: SessionChange): void {
  const { locale } = loadProgress();
  if (change.kind === 'start' && change.session.exam) {
    toast(trf('classExamStart', locale, { region: regionStory(change.session.exam).name[locale] }));
  } else if (change.kind === 'start') toast(trf('sessionStart', locale, { skill: getSkill(change.session.skill).name[locale] }));
  else toast(tr('sessionEnd', locale));
}

async function tick(): Promise<void> {
  // Solo en un aparato de clase con un alumno dentro (#53).
  if (activeClassId(window.sessionStorage) === null) return;
  const now = Date.now();
  const before = readMySession();
  const after = await fetchMySession();
  const change = sessionChange(before, after, now);
  // Solo se guarda un rato que sigue en marcha según el reloj de este aparato.
  if (after !== undefined) writeMySession(after && after.endsAt > now ? after : null);
  else if (change?.kind === 'end') writeMySession(null);
  if (change) announce(change);
  // El final se avisa a su hora, sin esperar a la siguiente pregunta.
  if (endTimer) clearTimeout(endTimer);
  const current = readMySession();
  if (current && current.endsAt > now) {
    endTimer = setTimeout(() => {
      writeMySession(null);
      announce({ kind: 'end' });
    }, current.endsAt - now);
  }
}

/** Empieza a mirar (una vez) si la clase tiene un rato en marcha. */
export function startClassSessionWatch(): void {
  if (started || typeof window === 'undefined') return;
  started = true;
  setTimeout(() => void tick(), 3000);
  setInterval(() => void tick(), POLL_MS);
}
