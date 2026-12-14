import { dateKey, dayTimeFor, nextMerchantDay, madridHour, weatherFor, type DayTime, type Weather } from '@kalku/content';

/** Claves del tiempo y la hora forzados desde el panel de desarrollo (solo existen con __DEV_TOOLS__). */
export const DEV_WEATHER_KEY = 'kalku:dev-tiempo';
export const DEV_DAYTIME_KEY = 'kalku:dev-hora';
/** Día de visita de Bartola forzado desde el panel DEV (#180): `AAAA-MM-DD`. */
export const DEV_MERCHANT_KEY = 'kalku:dev-bartola';
/** Brinco forzado en la región actual desde el panel DEV (#180). */
export const DEV_BRINCO_KEY = 'kalku:dev-brinco';

/** Torre del día abierta sin haber ganado el Castillo de las Sumas (panel DEV, #181). */
export const DEV_TOWER_KEY = 'kalku:dev-torre';

/** ¿Ha forzado el panel DEV que se vea la Torre del día? */
export function towerForced(): boolean {
  return forced(DEV_TOWER_KEY) !== null;
}

/** ¿Ha forzado el panel DEV que Brinco esté en esta región? */
export function brincoForced(): boolean {
  return forced(DEV_BRINCO_KEY) !== null;
}

function forced(key: string): string | null {
  if (!__DEV_TOOLS__) return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** El tiempo de hoy en la región (o el que fuerce el panel DEV en local y vistas previas). */
export function currentWeather(regionId: string, now: Date = new Date()): Weather {
  return (forced(DEV_WEATHER_KEY) as Weather | null) ?? weatherFor(regionId, dateKey(now));
}

/** El momento del día en Madrid (o el que fuerce el panel DEV). */
export function currentDayTime(now: Date = new Date()): DayTime {
  return (forced(DEV_DAYTIME_KEY) as DayTime | null) ?? dayTimeFor(madridHour(now));
}

/** El día que mira Bartola: hoy, o con el panel DEV, el próximo día que viene (#180). */
export function merchantDay(now: Date = new Date()): string {
  const today = dateKey(now);
  if (forced(DEV_MERCHANT_KEY) === null) return today;
  const yesterday = dateKey(new Date(now.getTime() - 86_400_000));
  return nextMerchantDay(yesterday) ?? today;
}
