import Phaser from 'phaser';
import { World } from '../game/World';
import { takePendingCode } from '../game/pending';
import { HorseRig } from '../game/HorseRig';
import { PALETTES, TIMES } from '../art/palette';
import { GROUND_Y } from '../art/scenery';
import { loadSave, writeSave, activeHorse, SaveData } from '../save';
import { button, toast, FONT } from '../game/ui';
import { sfx } from '../game/audio';
import { ORIGINS } from '../art/svg';

const SPEED = 520; // vitesse du sol à l'écran

export class MenuScene extends Phaser.Scene {
  private world!: World;
  private rig!: HorseRig;
  private save!: SaveData;
  private busy = false;
  private dust!: Phaser.GameObjects.Particles.ParticleEmitter;
  private hint!: Phaser.GameObjects.Text;

  constructor() { super('Menu'); }

  create() {
    this.save = loadSave();
    this.world = new World(this, this.save.time).build();

    const scale = 1.2;
    this.rig = new HorseRig(this, 470, GROUND_Y - 168 * scale, activeHorse(this.save).look, this.save.rider).setScale(scale).setDepth(10);

    // poussière soulevée par les sabots (nuage doux comme dans une BD)
    this.dust = this.add.particles(0, 0, 'dust', {
      x: 360, y: GROUND_Y - 6, frequency: 55, lifespan: { min: 600, max: 1000 },
      speedX: { min: -380, max: -240 }, speedY: { min: -50, max: -8 },
      scale: { start: 0.55, end: 1.7 }, alpha: { start: 0.85, end: 0 },
      tint: PALETTES[this.save.time].dust, rotate: { min: 0, max: 360 }
    }).setDepth(9);

    this.title();
    this.buttons();
    this.corners();

    // toucher le poney : il saute de joie et hennit
    const zone = this.add.zone(470, 480, 520, 520).setInteractive().setDepth(11);
    zone.on('pointerup', () => this.cheer());
    this.namePlate();
    // lien de défi ouvert depuis un message : on va droit au défi
    const code = takePendingCode();
    if (code) this.time.delayedCall(300, () => this.scene.start('Challenges', { payload: { code } }));
  }

  update(t: number, dt: number) {
    this.world.update(dt, SPEED, t);
    this.rig.update(dt);
  }

  // ---------- éléments d'interface ----------
  private title() {
    const cx = 880;
    const a = this.add.text(cx, 118, 'CSO', { fontFamily: FONT, fontSize: '170px', fontStyle: '800', color: '#fff6dc' })
      .setOrigin(0.5).setStroke('#4a2d73', 22).setShadow(0, 10, '#2a1850', 0, true, true).setDepth(30);
    const b = this.add.text(cx, 236, 'Raphaelle', { fontFamily: FONT, fontSize: '104px', fontStyle: '800', color: '#ffc94a' })
      .setOrigin(0.5).setStroke('#7a2f5a', 16).setShadow(0, 8, '#2a1850', 0, true, true).setDepth(30);
    [a, b].forEach((t, i) => this.tweens.add({ targets: t, y: t.y + 6, yoyo: true, repeat: -1, duration: 1800, delay: i * 250, ease: 'sine.inOut' }));
    // bandeau
    const g = this.add.graphics().setDepth(30);
    g.fillStyle(0xd1473f, 1).fillRoundedRect(cx - 330, 318, 660, 58, 29).lineStyle(3, 0xffffff, 0.7).strokeRoundedRect(cx - 330, 318, 660, 58, 29);
    this.add.text(cx, 347, "Saut d'obstacles & cross country", { fontFamily: FONT, fontSize: '34px', fontStyle: '700', color: '#fff6dc' }).setOrigin(0.5).setDepth(31);
  }

  private coins() {
    const save = loadSave();
    const g = this.add.graphics().setDepth(30).fillStyle(0x3b2a6b, 0.8).fillRoundedRect(1290, 36, 270, 70, 35).lineStyle(3, 0xffffff, 0.55).strokeRoundedRect(1290, 36, 270, 70, 35);
    const [ox, oy] = ORIGINS.get('i_coin') ?? [0.5, 0.5];
    this.add.image(1334, 71, 'i_coin').setOrigin(ox, oy).setScale(0.5 * 1.1).setDepth(31);
    this.add.text(1522, 71, String(save.coins), { fontFamily: FONT, fontSize: '44px', fontStyle: '800', color: '#ffe27a' }).setOrigin(1, 0.5).setDepth(31);
    void g;
  }

  private buttons() {
    const X = 1330;
    button(this, { x: X, y: 430, w: 400, h: 120, label: '🏇 Jouer', color: 0xf2762e, dark: 0xb24a14, size: 62, onClick: () => { sfx.unlock(); sfx.click(); this.scene.start('Course'); } });
    button(this, { x: X, y: 545, w: 360, h: 86, label: '🐴 Écurie', color: 0x3aa675, dark: 0x1f7450, onClick: () => { sfx.unlock(); sfx.click(); this.scene.start('Box'); } });
    button(this, { x: X, y: 735, w: 360, h: 86, label: '⚔️ Défis', color: 0xd1473f, dark: 0x8f2a24, onClick: () => { sfx.unlock(); sfx.click(); this.scene.start('Challenges'); } });
    button(this, { x: X, y: 640, w: 360, h: 86, label: '🛠️ Parcours', color: 0x4a8fe0, dark: 0x2c5fa6, onClick: () => { sfx.unlock(); sfx.click(); this.scene.start('Mine'); } });
  }

  private corners() {
    this.coins();
    const round = (x: number, label: string, onClick: () => void) =>
      button(this, { x, y: 838, w: 100, h: 90, label, color: 0x8a5cd0, dark: 0x5a3a98, size: 54, onClick });
    round(1340, '🌅', () => this.nextTime());
    round(1450, '⚙️', () => { sfx.unlock(); sfx.click(); this.scene.start('Settings'); });
    // le plein écran n'existe pas partout (iPad dans Safari) : le bouton n'apparaît que s'il fonctionne
    if (this.scale.fullscreen.available) round(1560, '⛶', () => { if (this.scale.isFullscreen) this.scale.stopFullscreen(); else this.scale.startFullscreen(); });
  }

  // ---------- actions ----------
  private cheer() {
    if (this.busy) return;
    sfx.unlock(); sfx.refusal();
    this.tweens.add({ targets: this.rig.root, scaleX: 1.28, scaleY: 1.28, yoyo: true, duration: 140, onComplete: () => this.rig.setScale(1.2) });
    toast(this, activeHorse(this.save).name + ' !', 440);
  }

  /** Petite plaque en bois avec le nom du poney. */
  private namePlate() {
    const name = activeHorse(this.save).name;
    const t = this.add.text(0, -2, '🐴 ' + name, { fontFamily: FONT, fontSize: '40px', fontStyle: '800', color: '#fff6dc' }).setOrigin(0.5).setStroke('#5a3322', 7);
    const w = Math.max(220, t.width + 60);
    const g = this.add.graphics().fillStyle(0x2a1d52, 0.3).fillRoundedRect(-w / 2, -30 + 8, w, 66, 20).fillStyle(0xb57a45, 1).fillRoundedRect(-w / 2, -30, w, 66, 20)
      .lineStyle(5, 0x6b4423, 1).strokeRoundedRect(-w / 2, -30, w, 66, 20).lineStyle(2, 0xe8b87a, 0.8).strokeRoundedRect(-w / 2 + 8, -22, w - 16, 50, 14);
    this.add.container(w / 2 + 40, 60, [g, t]).setDepth(30);
  }

  private async nextTime() {
    if (this.busy) return;
    this.busy = true;
    const i = (TIMES.indexOf(this.save.time) + 1) % TIMES.length;
    this.save.time = TIMES[i]; writeSave(this.save);
    await this.world.setTime(this.save.time);
    this.dust.setParticleTint(PALETTES[this.save.time].dust);
    toast(this, PALETTES[this.save.time].label, 440);
    this.busy = false;
  }
}
