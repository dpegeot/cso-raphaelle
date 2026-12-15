import Phaser from 'phaser';
import { World } from '../game/World';
import { HorseRig } from '../game/HorseRig';
import { GROUND_Y } from '../art/scenery';
import { loadSave, writeSave, activeHorse, SaveData } from '../save';
import { button, label, panel, FONT, toast } from '../game/ui';
import { sfx } from '../game/audio';
import { ORIGINS } from '../art/svg';
import { form, Care } from '../game/horses';

type Mode = 'brush' | 'feed' | 'hooves';
const SCALE = 1.35;
const PX = 885, PW = 665;
const BODY = new Phaser.Geom.Rectangle(215, 400, 500, 300);   // zone du corps où l'on brosse
const HOOFS: [number, number][] = [[298, 760], [332, 764], [538, 764], [574, 760]];
const MOUTH: [number, number] = [700, 480];
const INFO: Record<Mode, { icon: string; title: string; help: string }> = {
  brush: { icon: '🧽', title: 'Brosser', help: 'Passe le doigt sur le poney, comme avec une brosse !' },
  feed: { icon: '🥕', title: 'Nourrir', help: 'Touche un aliment pour le donner au poney.' },
  hooves: { icon: '🔧', title: 'Sabots', help: 'Touche chaque sabot sale pour le nettoyer.' }
};

/** Les soins : brosser, nourrir, curer les sabots. Un poney bien soigné saute mieux. */
export class CareScene extends Phaser.Scene {
  private world!: World;
  private rig!: HorseRig;
  private save!: SaveData;
  private care!: Care;
  private mode: Mode = 'brush';
  private ui: Phaser.GameObjects.GameObject[] = [];
  private stage: Phaser.GameObjects.GameObject[] = [];
  private bars: Partial<Record<Mode, { g: Phaser.GameObjects.Graphics; t: Phaser.GameObjects.Text }>> = {};
  private formTxt!: Phaser.GameObjects.Text;
  private brushObj?: Phaser.GameObjects.Text;
  private last?: Phaser.Math.Vector2;
  private acc = 0;
  private dirty: boolean[] = [true, true, true, true];
  private rewarded: Partial<Record<Mode, boolean>> = {};
  private coinTxt!: Phaser.GameObjects.Text;
  private spark!: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor() { super('Care'); }

  create() {
    this.save = loadSave();
    const h = activeHorse(this.save);
    this.care = h.care;
    this.world = new World(this, this.save.time).build();
    this.add.rectangle(800, 450, 1600, 900, 0x2a1d52, 0.18).setDepth(15);
    this.rig = new HorseRig(this, 430, GROUND_Y - 168 * SCALE, h.look, this.save.rider).setScale(SCALE).setDepth(20);
    this.rig.stand = 1;
    const so = ORIGINS.get('i_shadow') ?? [0.5, 0.5];
    this.add.image(424, GROUND_Y + 8, 'i_shadow').setOrigin(so[0], so[1]).setScale(0.5 * 1.3).setDepth(19);

    this.spark = this.add.particles(0, 0, 'dust', { lifespan: 600, speed: { min: 40, max: 160 }, scale: { start: 0.25, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: [0xffe27a, 0xffffff, 0xffb3d9], emitting: false }).setDepth(40);

    panel(this, 1225, 497, 720, 570, 40);
    button(this, { x: 105, y: 62, w: 130, h: 92, label: '◀', color: 0x8a5cd0, dark: 0x5a3a98, size: 54, onClick: () => { sfx.click(); this.scene.start('Box'); } });
    this.add.text(190 + 0, 62, '', {}).destroy();
    label(this, 600, 62, `🐴 ${h.name}`, 52, '#fff6dc', '800').setStroke('#4a2d73', 11).setDepth(30);
    const g = this.add.graphics().setDepth(41).fillStyle(0x3b2a6b, 0.85).fillRoundedRect(1290, 36, 270, 70, 35).lineStyle(3, 0xffffff, 0.55).strokeRoundedRect(1290, 36, 270, 70, 35);
    void g;
    const [ox, oy] = ORIGINS.get('i_coin') ?? [0.5, 0.5];
    this.add.image(1334, 71, 'i_coin').setOrigin(ox, oy).setScale(0.55).setDepth(42);
    this.coinTxt = this.add.text(1522, 71, String(this.save.coins), { fontFamily: FONT, fontSize: '44px', fontStyle: '800', color: '#ffe27a' }).setOrigin(1, 0.5).setDepth(42);
    button(this, { x: 1390, y: 838, w: 330, h: 92, label: 'Terminé', color: 0xf2762e, dark: 0xb24a14, size: 52, onClick: () => { sfx.click(); this.scene.start('Box'); } });

    label(this, 1225, 190, 'Les soins', 56, '#fff6dc', '800').setStroke('#4a2d73', 12).setDepth(45);
    this.formTxt = label(this, 1225, 256, '', 34, '#7a2f5a', '800').setDepth(47);
    (['brush', 'feed', 'hooves'] as Mode[]).forEach((m, i) => this.tabRow(m, 336 + i * 98));
    this.setMode('brush');

    // gestes du doigt : brossage
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { this.last = new Phaser.Math.Vector2(p.x, p.y); });
    this.input.on('pointerup', () => { this.last = undefined; this.brushObj?.setAlpha(0.0); });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.onMove(p));
    this.refreshBars();
  }

  update(t: number, dt: number) { this.world.update(dt, 0, t); this.rig.update(dt); }

  // ---------- jauges ----------
  private tabRow(m: Mode, y: number) {
    const w = PW - 20, c = this.add.container(PX + PW / 2, y).setDepth(46).setSize(w, 84).setInteractive({ useHandCursor: true });
    c.setName('tab_' + m);
    const g = this.add.graphics();
    c.add(g);
    c.add(this.add.text(-w / 2 + 54, 0, INFO[m].icon, { fontSize: '46px' }).setOrigin(0.5));
    c.add(this.add.text(-w / 2 + 110, -16, INFO[m].title, { fontFamily: FONT, fontSize: '36px', fontStyle: '800', color: '#4a2d73' }).setOrigin(0, 0.5));
    const t = this.add.text(w / 2 - 20, 0, '', { fontFamily: FONT, fontSize: '32px', fontStyle: '800', color: '#7a2f5a' }).setOrigin(1, 0.5);
    c.add(t);
    const bar = this.add.graphics(); c.add(bar);
    this.bars[m] = { g: bar, t };
    c.on('pointerup', () => { sfx.click(); this.setMode(m); });
    this.ui.push(c);
    (c as unknown as { _bg: Phaser.GameObjects.Graphics })._bg = g;
  }

  private refreshBars() {
    (['brush', 'feed', 'hooves'] as Mode[]).forEach((m) => {
      const w = PW - 20, v = this.care[m], c = this.children.getByName('tab_' + m) as Phaser.GameObjects.Container;
      const bg = (c as unknown as { _bg: Phaser.GameObjects.Graphics })._bg, on = m === this.mode;
      bg.clear().fillStyle(0x2a1d52, 0.2).fillRoundedRect(-w / 2, -42 + 6, w, 84, 24).fillStyle(on ? 0xffe9b8 : 0xffffff, 1).fillRoundedRect(-w / 2, -42, w, 84, 24)
        .lineStyle(on ? 6 : 3, on ? 0xf2762e : 0x7a2f5a, on ? 1 : 0.4).strokeRoundedRect(-w / 2, -42, w, 84, 24);
      const b = this.bars[m]!;
      b.g.clear().fillStyle(0xd9cfe6, 1).fillRoundedRect(-w / 2 + 110, 14, 380, 16, 8)
        .fillStyle(v >= 80 ? 0x3aa675 : v >= 35 ? 0xf2a62e : 0xd1473f, 1).fillRoundedRect(-w / 2 + 110, 14, Math.max(0, 380 * v / 100), 16, 8);
      b.t.setText(Math.round(v) + ' %');
    });
    const f = form(this.care);
    this.formTxt.setText(f >= 0.8 ? '✨ Poney bien soigné : il saute mieux !' : f < 0.35 ? '🧽 Il a besoin de soins !' : `Forme : ${Math.round(f * 100)} %`);
  }

  private bump(m: Mode, amount: number) {
    const before = this.care[m];
    this.care[m] = Math.min(100, before + amount);
    this.refreshBars();
    if (this.care[m] >= 100 && before < 100 && !this.rewarded[m]) {
      this.rewarded[m] = true;
      this.save.coins += 5; this.coinTxt.setText(String(this.save.coins));
      sfx.coin(); toast(this, `${INFO[m].title} terminé ! +5 🪙`, 440);
      this.spark.explode(24, 430, 560);
    }
    activeHorse(this.save).care = this.care;
    writeSave(this.save);
  }

  // ---------- activités ----------
  private setMode(m: Mode) {
    this.mode = m;
    this.stage.forEach((o) => o.destroy()); this.stage = [];
    this.brushObj = undefined;
    const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => { this.stage.push(o); return o; };
    add(this.add.text(1225, 660, INFO[m].help, { fontFamily: FONT, fontSize: '28px', fontStyle: '700', color: '#7a5a99', align: 'center', wordWrap: { width: 620 } }).setOrigin(0.5).setDepth(47));
    if (m === 'brush') {
      this.brushObj = add(this.add.text(0, 0, '🧹', { fontSize: '90px' }).setOrigin(0.5).setDepth(50).setAlpha(0));
      add(this.add.text(430, 400, '👆 Frotte ici', { fontFamily: FONT, fontSize: '36px', fontStyle: '800', color: '#ffffff' }).setOrigin(0.5).setStroke('#4a2d73', 8).setDepth(30));
    } else if (m === 'feed') {
      const foods: [string, string, number][] = [['🥕', 'Carotte', 25], ['🍎', 'Pomme', 25], ['🌾', 'Foin', 35]];
      foods.forEach(([e, n, v], i) => {
        const x = PX + 130 + i * 200;
        add(button(this, { x, y: 740, w: 180, h: 100, label: e, color: 0x3aa675, dark: 0x1f7450, size: 62, onClick: () => this.feed(e, v) }).setDepth(47));
        add(this.add.text(x, 802, n, { fontFamily: FONT, fontSize: '22px', fontStyle: '700', color: '#7a2f5a' }).setOrigin(0.5).setDepth(47));
      });
    } else {
      this.dirty = this.dirty.map(() => this.care.hooves < 100);
      HOOFS.forEach(([x, y], i) => {
        if (!this.dirty[i]) return;
        const d = add(this.add.text(x, y - 6, '🟤', { fontSize: '34px' }).setOrigin(0.5).setDepth(35).setInteractive({ useHandCursor: true }));
        this.tweens.add({ targets: d, scale: 1.25, yoyo: true, repeat: -1, duration: 500 });
        d.on('pointerup', () => this.cleanHoof(i, d));
      });
    }
    this.refreshBars();
  }

  private onMove(p: Phaser.Input.Pointer) {
    if (this.mode !== 'brush' || !p.isDown) return;
    this.brushObj?.setPosition(p.x, p.y).setAlpha(1).setAngle(Math.sin(this.time.now / 60) * 15);
    if (!this.last) { this.last = new Phaser.Math.Vector2(p.x, p.y); return; }
    const d = Phaser.Math.Distance.Between(this.last.x, this.last.y, p.x, p.y);
    this.last.set(p.x, p.y);
    if (!BODY.contains(p.x, p.y)) return;
    this.acc += d;
    if (this.spark && Math.random() < 0.5) this.spark.explode(1, p.x, p.y);
    if (this.care.brush >= 100) { if (this.acc > 400) { this.acc = 0; toast(this, 'Il est tout propre !', 440); } return; }
    if (this.acc >= 160) { const n = Math.floor(this.acc / 160); this.acc -= n * 160; this.bump('brush', n * 5); if (Math.random() < 0.4) sfx.tick(); }
  }

  private feed(emoji: string, amount: number) {
    if (this.care.feed >= 100) { sfx.click(); toast(this, 'Il n’a plus faim !', 440); return; }
    sfx.click();
    const t = this.add.text(1225, 740, emoji, { fontSize: '70px' }).setOrigin(0.5).setDepth(50);
    this.tweens.add({ targets: t, x: MOUTH[0], y: MOUTH[1], scale: 0.7, duration: 450, ease: 'quad.out', onComplete: () => {
      t.destroy(); sfx.hoof(0.6);
      this.tweens.add({ targets: this.rig.root, y: this.rig.root.y + 8, yoyo: true, repeat: 2, duration: 110 });
      this.spark.explode(6, MOUTH[0], MOUTH[1]);
      this.bump('feed', amount);
    } });
  }

  private cleanHoof(i: number, d: Phaser.GameObjects.Text) {
    if (!this.dirty[i]) return;
    this.dirty[i] = false; sfx.knock();
    this.spark.explode(10, HOOFS[i][0], HOOFS[i][1]);
    this.tweens.add({ targets: d, alpha: 0, y: d.y - 24, duration: 300, onComplete: () => d.destroy() });
    this.bump('hooves', 25);
  }
}
void Phaser;
