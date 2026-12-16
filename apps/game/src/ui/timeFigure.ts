import { digitalTime, MONTHS, WEEKDAYS, type ClockTime, type ExerciseFigure, type Locale, type TimeFigure } from '@kalku/exercises';
import './time.css';

/**
 * Los dibujos de la hora (Torre del Reloj, debate de cuatro del 15 dic). Reloj de agujas en SVG
 * nítido e imprimible: esfera crema con contorno oscuro, los doce números rectos en letra redonda,
 * rayitas de minuto (las de cada 5, más largas), la aguja corta gruesa y teja y la larga fina y azul
 * noche con punta; cambian de forma y de largo, no solo de color. La corta avanza de verdad (a las
 * 8:30 está entre el 8 y el 9). El eje es dorado: el sitio del Cero. El digital, en letra redonda,
 * nunca en siete segmentos. El calendario es una tira de tarjetas con hoy rodeado.
 */
const SVG = 'http://www.w3.org/2000/svg';

export function isTimeFigure(figure: ExerciseFigure): figure is TimeFigure {
  return figure.kind === 'clock' || figure.kind === 'clocks' || figure.kind === 'week' || figure.kind === 'months';
}

export function timeFigure(figure: TimeFigure, locale: Locale): HTMLElement {
  const box = document.createElement('div');
  box.className = `time-figure time-${figure.kind}`;
  box.setAttribute('aria-hidden', 'true');
  switch (figure.kind) {
    case 'clock':
      box.append(figure.digital ? digital([figure.hour, figure.minute]) : clock([figure.hour, figure.minute], 180));
      break;
    case 'clocks': {
      const pair = document.createElement('div');
      pair.className = 'time-pair';
      const arrow = el('span', 'time-arrow', '→');
      pair.append(labelled(clock(figure.from, 128), digitalTime(...figure.from)), arrow, labelled(clock(figure.to, 128), digitalTime(...figure.to)));
      box.append(pair);
      break;
    }
    case 'week':
      box.append(...(figure.weeks ? Array.from({ length: figure.weeks }, () => strip(WEEKDAYS, locale, -1)) : [strip(WEEKDAYS, locale, figure.today, figure.mark)]));
      break;
    case 'months':
      box.append(strip(MONTHS, locale, figure.today, figure.mark));
      break;
  }
  return box;
}

function el(tag: string, className: string, text = ''): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function labelled(node: Element, text: string): HTMLElement {
  const wrap = el('div', 'time-labelled');
  wrap.append(node, el('span', 'time-digital-small', text));
  return wrap;
}

/** Un reloj de agujas de `size` px. */
export function clock([hour, minute]: ClockTime, size: number): SVGSVGElement {
  const svg = svgEl('svg', { viewBox: '0 0 100 100', width: size, height: size, class: 'time-clock' });
  svg.append(svgEl('circle', { cx: 50, cy: 50, r: 47, class: 'time-face' }));
  for (let i = 0; i < 60; i++) {
    const big = i % 5 === 0;
    const a = (i * 6 * Math.PI) / 180;
    const r1 = big ? 39 : 42;
    const r2 = 45;
    svg.append(
      svgEl('line', {
        x1: 50 + r1 * Math.sin(a),
        y1: 50 - r1 * Math.cos(a),
        x2: 50 + r2 * Math.sin(a),
        y2: 50 - r2 * Math.cos(a),
        class: big ? 'time-tick time-tick-big' : 'time-tick',
      }),
    );
  }
  const hourAngle = ((hour % 12) + minute / 60) * 30;
  const minuteAngle = minute * 6;
  // La corta: gruesa, corta y teja. La larga: fina, larga, azul noche y con punta.
  svg.append(svgEl('line', { x1: 50, y1: 50, x2: 50, y2: 27, class: 'time-hand-hour', transform: `rotate(${hourAngle} 50 50)` }));
  const long = svgEl('g', { transform: `rotate(${minuteAngle} 50 50)` });
  long.append(svgEl('line', { x1: 50, y1: 54, x2: 50, y2: 16, class: 'time-hand-minute' }), svgEl('path', { d: 'M46 18 L50 9 L54 18 Z', class: 'time-hand-tip' }));
  svg.append(long);
  // Los números van encima de las agujas, con un halo del color de la esfera: siempre se leen.
  for (let n = 1; n <= 12; n++) {
    const a = (n * 30 * Math.PI) / 180;
    const text = svgEl('text', { x: 50 + 31 * Math.sin(a), y: 50 - 31 * Math.cos(a), class: 'time-number', 'text-anchor': 'middle', 'dominant-baseline': 'central' });
    text.textContent = String(n);
    svg.append(text);
  }
  svg.append(svgEl('circle', { cx: 50, cy: 50, r: 4, class: 'time-axle' }));
  return svg;
}

/** Un reloj digital de 12 horas, en letra redonda. */
function digital([hour, minute]: ClockTime): HTMLElement {
  const node = el('div', 'time-digital');
  node.append(el('span', 'time-digital-text', digitalTime(hour, minute)));
  return node;
}

/** Los días abreviados como en los calendarios de la escuela (en catalán, dl, dt, dc…). */
const DAY_SHORT: Readonly<Record<Locale, readonly string[]>> = {
  es: ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'],
  ca: ['dl', 'dt', 'dc', 'dj', 'dv', 'ds', 'dg'],
};

/** La tira de días o de meses: hoy rodeado y el marcado con borde de color. */
function strip(names: readonly { es: string; ca: string }[], locale: Locale, today: number, mark?: number): HTMLElement {
  const row = el('div', names.length === 7 ? 'time-strip time-strip-week' : 'time-strip time-strip-months');
  names.forEach((name, i) => {
    const word = name[locale];
    const short = names.length === 7 ? (DAY_SHORT[locale][i] ?? word) : word.slice(0, 3);
    const card = el('span', `time-card${i === today ? ' time-today' : ''}${i === mark ? ' time-mark' : ''}`, short);
    card.title = word;
    row.append(card);
  });
  return row;
}
