import { regionStory } from '@kalku/content';
import { getSkill } from '@kalku/exercises';
import { activeClassId } from './classDevice';
import { fetchMySession, fetchMyWeek, ITEMS_OPEN_LAST_MS, readMySession, sessionChange, writeMySession, writeMyWeek, type SessionChange } from './classSession';
import { tr, trf } from './i18n';
import { loadProgress, saveProgress } from './progress';
import { applyClassOwnPace, fetchClassOwnPace } from './ownPace';
import { getSupabase } from './supabase';

/** Cada cuánto pregunta el aparato del alumno si hay un rato de clase (no hace falta tiempo real). */
const POLL_MS = 30_000;

let started = false;
let endTimer: ReturnType<typeof setTimeout> | undefined;
let openTimer: ReturnType<typeof setTimeout> | undefined;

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

/** «A mi ritmo» del docente (#262): se mira al arrancar y en cada pregunta de clase. */
async function refreshOwnPace(): Promise<void> {
  const value = await fetchClassOwnPace(getSupabase());
  const progress = loadProgress();
  if (applyClassOwnPace(progress, value)) saveProgress(progress);
}

async function tick(): Promise<void> {
  // Solo en un aparato de clase con un alumno dentro (#53).
  if (activeClassId(window.sessionStorage) === null) return;
  void refreshOwnPace();
  // Lo de esta semana: sin red se deja lo que hubiera.
  void fetchMyWeek().then((week) => {
    if (week !== undefined) writeMyWeek(week);
  });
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
  if (openTimer) clearTimeout(openTimer);
  const current = readMySession();
  // Modo aula: a 5 minutos del final se abren la tienda, el armario y la casa.
  if (current && current.endsAt - now > ITEMS_OPEN_LAST_MS) {
    openTimer = setTimeout(() => toast(tr('classItemsOpen', loadProgress().locale)), current.endsAt - ITEMS_OPEN_LAST_MS - now);
  }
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
  setTimeout(() => void refreshOwnPace(), 4000);
  setTimeout(() => void tick(), 3000);
  setInterval(() => void tick(), POLL_MS);
}
