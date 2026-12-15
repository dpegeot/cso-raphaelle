import Phaser from 'phaser';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import './style.css';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { CourseScene } from './scenes/CourseScene';
import { GameScene } from './scenes/GameScene';
import { BoxScene } from './scenes/BoxScene';
import { CareScene } from './scenes/CareScene';
import { MineScene } from './scenes/MineScene';
import { EditorScene } from './scenes/EditorScene';
import { ChallengesScene } from './scenes/ChallengesScene';
import { readLink } from './game/pending';
import { SettingsScene } from './scenes/SettingsScene';
import { sfx } from './game/audio';
import { music } from './game/music';
import { StableScene } from './scenes/StableScene';

readLink();
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 1600,
  height: 900,
  backgroundColor: '#3b2a6b',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 3 },
  render: { antialias: true, powerPreference: 'high-performance' },
  scene: [BootScene, MenuScene, CourseScene, GameScene, StableScene, BoxScene, CareScene, MineScene, EditorScene, ChallengesScene, SettingsScene]
});

// Le son ne peut démarrer qu'après un toucher ; la musique suit la scène en cours (galop en course, calme ailleurs)
window.addEventListener('pointerdown', () => sfx.unlock(), { capture: true });
let lastMood = '';
game.events.on('poststep', () => {
  const m = game.scene.isActive('Game') ? 'ride' : 'calm';
  if (m !== lastMood || !sfx.context) { music.play(m); lastMood = sfx.context ? m : ''; }
});
document.addEventListener('visibilitychange', () => music.hidden(document.hidden));

// Installation en appli (PWA) : uniquement en version publiée
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true })).catch(() => {});
}
