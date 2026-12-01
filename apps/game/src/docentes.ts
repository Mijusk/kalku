import { pickPrivacyLocale, readStoredProgress } from './privacyLocale';
import { appClassBackend } from './classes';
import { appClassProgressBackend } from './classProgress';
import { appWeeklyBackend } from './weeklyChallenge';
import { appTeacherBackend } from './teacher';
import { appSchoolDataBackend } from './schoolData';
import { TeacherPanel } from './ui/TeacherPanel';
import './ui/styles.css';
import './docentes.css';

// Entrada propia (sin Phaser), como /privacidad. El cliente del adulto lee aquí el enlace de acceso del correo.
const root = document.getElementById('teacher');
if (root) {
  const locale = pickPrivacyLocale(location.search, readStoredProgress(), navigator.languages ?? []);
  document.documentElement.lang = locale;
  new TeacherPanel(root, locale, { backend: appTeacherBackend(), classBackend: appClassBackend(), progressBackend: appClassProgressBackend(), weeklyBackend: appWeeklyBackend(), dataBackend: appSchoolDataBackend(), onClose: () => location.assign('/') });
}
