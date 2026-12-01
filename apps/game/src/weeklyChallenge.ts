import type { SupabaseClient } from '@supabase/supabase-js';
import { parseWeeklyStatus, type WeeklyStatus } from '@kalku/content';
import { getAdultSupabase, getSupabase } from './supabase';
import { TeacherError, toTeacherError } from './teacher';

/**
 * Reto de clase de la semana (#128). El docente lo enciende para su clase en
 * «Mis clases»; el niño ve en sus encargos el total de golpes de su clase.
 * El servidor solo da totales: nunca quién ha acertado ni cuánto cada uno.
 */

/** Lo que «Mis clases» necesita del servidor (se sustituye por uno falso en los tests). */
export interface WeeklyBackend {
  status(classId: string): Promise<WeeklyStatus>;
  setOn(classId: string, on: boolean): Promise<void>;
}

export function supabaseWeeklyBackend(adult: SupabaseClient): WeeklyBackend {
  return {
    async status(classId) {
      const { data, error } = await adult.rpc('class_weekly_challenge', { p_class: classId });
      if (error) throw toTeacherError(error);
      const status = parseWeeklyStatus(data);
      if (!status) throw new TeacherError('network');
      return status;
    },
    async setOn(classId, on) {
      const { error } = await adult.rpc('set_weekly_challenge', { p_class: classId, p_on: on });
      if (error) throw toTeacherError(error);
    },
  };
}

let cached: WeeklyBackend | null | undefined;

/** Backend del reto para el docente (null sin variables de entorno). */
export function appWeeklyBackend(): WeeklyBackend | null {
  if (cached === undefined) {
    const adult = getAdultSupabase();
    cached = adult ? supabaseWeeklyBackend(adult) : null;
  }
  return cached;
}

/**
 * Para el niño: el reto de su clase si el docente lo ha encendido (`null` si no
 * hay o no está en una clase; `undefined` sin red o sin servidor).
 */
export async function fetchMyWeekly(client: SupabaseClient | null = getSupabase()): Promise<WeeklyStatus | null | undefined> {
  if (!client) return undefined;
  try {
    const { data, error } = await client.rpc('my_weekly_challenge');
    if (error) return undefined;
    const status = parseWeeklyStatus(data);
    return status && status.on ? status : null;
  } catch {
    return undefined;
  }
}
