// Lo primero: decide si es la partida de clase sin cuenta (`?aula=3`), antes de que nadie lea lo guardado.
import './aulaStart';
import Phaser from 'phaser';
import { registerSW } from 'virtual:pwa-register';
import { BattleScene, GAME_HEIGHT, GAME_WIDTH } from './scenes/BattleScene';
import { ClassLoginScene } from './scenes/ClassLoginScene';
import { CollectionScene } from './scenes/CollectionScene';
import { BootScene } from './scenes/BootScene';
import { NicknameScene } from './scenes/NicknameScene';
import { PlacementScene } from './scenes/PlacementScene';
import { PizarraScene } from './scenes/PizarraScene';
import { PrologueScene } from './scenes/PrologueScene';
import { PuzzleScene } from './scenes/PuzzleScene';
import { PickScene } from './scenes/PickScene';
import { CastleScene } from './scenes/CastleScene';
import { CreateScene } from './scenes/CreateScene';
import { GradeScene } from './scenes/GradeScene';
import { RiddleScene } from './scenes/RiddleScene';
import { SurpriseScene } from './scenes/SurpriseScene';
import { RestScene } from './scenes/RestScene';
import { HomeScene } from './scenes/HomeScene';
import { PairScene } from './scenes/PairScene';
import { CorroScene } from './scenes/CorroScene';
import { TowerScene } from './scenes/TowerScene';
import { AtticScene } from './scenes/AtticScene';
import { FinaleScene } from './scenes/FinaleScene';
import { TitleScene } from './scenes/TitleScene';
import { WorldScene } from './scenes/WorldScene';
import { aula } from './aula';
import { readSyllabusParam } from './syllabus';
import { mountOfflineNotice } from './ui/OfflineNotice';
import { startClassSessionWatch } from './classSessionWatch';
import { installAudioUnlock, setAudioPrefs, sfx } from './audio/sound';
import { loadProgress } from './progress';
import { addPlayedMs, startPlayClock } from './session';
import { getAdultSupabase } from './supabase';
import { installTransitions } from './ui/transitions';
import './ui/styles.css';
import { installAppHeight } from './ui/appHeight';
import { installSpeed, requestedSpeed } from './dev/speed';

// El cliente del adulto lee el enlace de acceso del correo al abrir el juego (#47).
getAdultSupabase();

// El alto de verdad de la pantalla (app instalada en Android, 22 dic).
installAppHeight();
// Sin cuenta no hay nada que «se guardará al volver».
if (!aula()) mountOfflineNotice();
// El rato de juego de hoy, solo en memoria: para la campana de parar y las caritas de Uni (#263).
startPlayClock();
// Aparato de clase (#127): mira si el docente ha empezado un rato de clase.
startClassSessionWatch();

// Sonido generado por código: arranca con el primer toque; cada botón hace «clic».
setAudioPrefs(loadProgress().settings);
// «Menos movimiento» desde el primer fotograma (también la cortina del título).
document.documentElement.dataset.motion = loadProgress().settings.lessMotion ? 'less' : 'full';
installAudioUnlock();
readSyllabusParam();
document.addEventListener('click', (e) => {
  if (e.target instanceof Element && e.target.closest('button')) sfx('tap');
});

// Velocidad de prueba (x2, x4…) para pasarse el juego entero deprisa: solo en local, vistas previas o con ?prueba.
if (__DEV_TOOLS__ || new URLSearchParams(window.location.search).has('prueba')) installSpeed(requestedSpeed());

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#1b2a1f',
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, TitleScene, GradeScene, PrologueScene, CreateScene, ClassLoginScene, NicknameScene, PlacementScene, WorldScene, BattleScene, RiddleScene, SurpriseScene, RestScene, PuzzleScene, PickScene, CastleScene, HomeScene, CollectionScene, PizarraScene, PairScene, TowerScene, CorroScene, AtticScene, FinaleScene],
});
// Cortina entre escenas y ventanas que entran y salen deslizándose (ui/transitions.ts).
installTransitions(game);
// Para probar la historia entera con Playwright (en local y en la web con ?prueba). No da ventajas:
// las respuestas que cuentan las vuelve a comprobar el servidor.
if (import.meta.env.DEV || new URLSearchParams(window.location.search).has('prueba')) Object.assign(window, { kalkuGame: game, kalkuSession: { addPlayedMs } });

// Panel de desarrollo para Luis: solo en local y en las vistas previas, nunca en la web publicada.
if (__DEV_TOOLS__) {
  void import('./dev/devTools').then((m) => m.mountDevTools(game));
  // «Mi clase en directo» de prueba: `?clase-viva=demo`.
  // Con el enlace de clase sin cuenta no se entra en ninguna sala.
  if (!aula()) void import('./online/start').then((m) => m.autostart(game));
}

// Web instalable: el service worker guarda el juego para jugar sin conexión.
registerSW({ immediate: true });
