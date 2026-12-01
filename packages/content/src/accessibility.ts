/**
 * Declaración de accesibilidad de Kalku (issue #154), con la estructura del
 * modelo del RD 1112/2018: situación de cumplimiento, contenido no accesible,
 * cómo se preparó, observaciones y contacto. Es lo que piden los centros
 * públicos y sus pliegos (UNE-EN 301549, WCAG 2.1 AA).
 *
 * Se revisa cada vez que cambia algo grande en las pantallas en HTML, y como
 * mínimo una vez al año.
 */
import { PENDING, type Localized } from './legal.js';

export const ACCESSIBILITY_DATE = '2026-12-01';

export interface AccessibilitySection {
  id: string;
  heading: Localized;
  paragraphs: Localized[];
  /** Lista de puntos debajo de los párrafos. */
  items?: Localized[];
}

export const ACCESSIBILITY_TEXT = {
  title: { es: 'Declaración de accesibilidad', ca: 'Declaració d’accessibilitat' },
  date: { es: 'Fecha de la declaración', ca: 'Data de la declaració' },
  back: { es: 'Volver al juego', ca: 'Tornar al joc' },
  privacy: { es: 'Política de privacidad', ca: 'Política de privacitat' },
  language: { es: 'Idioma', ca: 'Idioma' },
  link: { es: 'Accesibilidad', ca: 'Accessibilitat' },
} as const satisfies Record<string, Localized>;

export const ACCESSIBILITY_SECTIONS: readonly AccessibilitySection[] = [
  {
    id: 'compromiso',
    heading: { es: 'Compromiso', ca: 'Compromís' },
    paragraphs: [
      {
        es: 'Kalku quiere que cualquier niño o niña pueda jugar y aprender, y que cualquier docente o familia pueda usar sus paneles. Esta declaración se aplica a la web kalku-6ty.pages.dev y a sus páginas para familias y docentes.',
        ca: 'Kalku vol que qualsevol infant pugui jugar i aprendre, i que qualsevol docent o família pugui fer servir els seus panells. Aquesta declaració s’aplica al web kalku-6ty.pages.dev i a les seves pàgines per a famílies i docents.',
      },
    ],
  },
  {
    id: 'cumplimiento',
    heading: { es: 'Situación de cumplimiento', ca: 'Situació de compliment' },
    paragraphs: [
      {
        es: 'Kalku es parcialmente conforme con la norma UNE-EN 301549:2022 (que incluye las WCAG 2.1 de nivel AA), por las excepciones que se explican abajo.',
        ca: 'Kalku és parcialment conforme amb la norma UNE-EN 301549:2022 (que inclou les WCAG 2.1 de nivell AA), per les excepcions que s’expliquen a sota.',
      },
      {
        es: 'Todo lo que hay que leer o pulsar para aprender está en HTML, no dentro del dibujo: el ejercicio, el teclado de números, las pistas, la vida, los mensajes, los ajustes y los paneles de adultos. Esas pantallas se comprueban automáticamente en cada cambio.',
        ca: 'Tot el que cal llegir o prémer per aprendre és en HTML, no dins del dibuix: l’exercici, el teclat de números, les pistes, la vida, els missatges, els ajustos i els panells d’adults. Aquestes pantalles es comproven automàticament a cada canvi.',
      },
    ],
    items: [
      { es: 'Letra redonda y grande en números y textos, nunca letra pixelada.', ca: 'Lletra rodona i gran en números i textos, mai lletra pixelada.' },
      { es: 'Botones de al menos 48 píxeles y teclado de números en pantalla.', ca: 'Botons d’almenys 48 píxels i teclat de números a la pantalla.' },
      { es: 'Se puede responder con el teclado del ordenador (números, borrar e Intro).', ca: 'Es pot respondre amb el teclat de l’ordinador (números, esborrar i Retorn).' },
      { es: 'Lectura en voz alta del ejercicio con la voz del propio aparato.', ca: 'Lectura en veu alta de l’exercici amb la veu del mateix aparell.' },
      { es: 'Respeta el ajuste «reducir movimiento» del aparato, y no hay tiempo límite: ir despacio no resta.', ca: 'Respecta l’ajust «reduir el moviment» de l’aparell, i no hi ha temps límit: anar a poc a poc no resta.' },
      { es: 'Todo en castellano y en catalán.', ca: 'Tot en castellà i en català.' },
    ],
  },
  {
    id: 'no-accesible',
    heading: { es: 'Contenido no accesible', ca: 'Contingut no accessible' },
    paragraphs: [
      {
        es: 'Estas partes no cumplen del todo, porque son dibujo animado en un lienzo (canvas):',
        ca: 'Aquestes parts no compleixen del tot, perquè són dibuix animat en un llenç (canvas):',
      },
    ],
    items: [
      {
        es: 'Andar por el mapa necesita flechas, ratón o tocar la pantalla; un lector de pantalla no describe el mapa. El modo pizarra permite jugar los combates en clase sin andar por el mapa.',
        ca: 'Caminar pel mapa necessita fletxes, ratolí o tocar la pantalla; un lector de pantalla no descriu el mapa. El mode pissarra permet jugar els combats a classe sense caminar pel mapa.',
      },
      {
        es: 'Algunos puzles del mapa (puente, balanza, río y vagoneta) se resuelven mirando el dibujo. Ninguno es obligatorio para avanzar en las matemáticas: el progreso viene de los combates.',
        ca: 'Alguns trencaclosques del mapa (pont, balança, riu i vagoneta) es resolen mirant el dibuix. Cap no és obligatori per avançar en les matemàtiques: el progrés ve dels combats.',
      },
      {
        es: 'Las criaturas y los efectos del combate son decorativos; lo importante (la vida y el resultado) también se dice en texto.',
        ca: 'Les criatures i els efectes del combat són decoratius; el que és important (la vida i el resultat) també es diu en text.',
      },
    ],
  },
  {
    id: 'preparacion',
    heading: { es: 'Cómo se ha preparado', ca: 'Com s’ha preparat' },
    paragraphs: [
      {
        es: 'Autoevaluación del equipo de Kalku. Cada cambio pasa una prueba automática con axe (reglas WCAG 2.0 y 2.1 de niveles A y AA) en el título, el combate, el teclado, los ajustes, la zona de adultos, el panel de docentes, la pizarra y estas páginas, en castellano y en catalán. Una prueba con usuarios y lectores de pantalla queda pendiente para el piloto.',
        ca: 'Autoavaluació de l’equip de Kalku. Cada canvi passa una prova automàtica amb axe (regles WCAG 2.0 i 2.1 de nivells A i AA) al títol, el combat, el teclat, els ajustos, la zona d’adults, el panell de docents, la pissarra i aquestes pàgines, en castellà i en català. Una prova amb usuaris i lectors de pantalla queda pendent per al pilot.',
      },
    ],
  },
  {
    id: 'contacto',
    heading: { es: 'Observaciones y contacto', ca: 'Observacions i contacte' },
    paragraphs: [
      {
        es: 'Si algo no se puede usar, o necesitas la información de otra forma, escríbenos. Respondemos en un plazo máximo de 20 días hábiles.',
        ca: 'Si alguna cosa no es pot fer servir, o necessites la informació d’una altra manera, escriu-nos. Responem en un termini màxim de 20 dies hàbils.',
      },
      PENDING.controllerEmail,
      {
        es: 'Si la respuesta no te satisface, en un centro público puedes acudir a la unidad responsable de accesibilidad de tu administración educativa.',
        ca: 'Si la resposta no et satisfà, en un centre públic pots adreçar-te a la unitat responsable d’accessibilitat de la teva administració educativa.',
      },
    ],
  },
];
