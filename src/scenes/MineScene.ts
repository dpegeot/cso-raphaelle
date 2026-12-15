import Phaser from 'phaser';
import { World } from '../game/World';
import { CustomCourse, FenceDef, GAP_DEFAULT, toCourse } from '../game/courses';
import { loadSave, writeSave, SaveData } from '../save';
import { button, label, FONT, toast } from '../game/ui';
import { sfx } from '../game/audio';
import { ORIGINS } from '../art/svg';
import { PALETTES } from '../art/palette';

const MAX = 6;
const ROW_H = 100, ROW_Y = 190;

/** Mes parcours : la liste des parcours créés par le joueur. */
export class MineScene extends Phaser.Scene {
  private world!: World;
  private save!: SaveData;
  private dyn: Phaser.GameObjects.GameObject[] = [];
  private armed = -1;           // ligne dont la corbeille attend une confirmation

  constructor() { super('Mine'); }

  create() {
    this.save = loadSave();
    this.world = new World(this, this.save.time).build();
    this.add.rectangle(800, 450, 1600, 900, 0x2a1d52, 0.42).setDepth(15);
    label(this, 800, 70, 'Mes parcours', 74, '#fff6dc', '800').setStroke('#4a2d73', 14).setDepth(31);
    button(this, { x: 120, y: 80, w: 150, h: 96, label: '◀', color: 0x8a5cd0, dark: 0x5a3a98, size: 56, onClick: () => { sfx.click(); this.scene.start('Menu'); } });
    button(this, { x: 1400, y: 80, w: 330, h: 90, label: '➕ Nouveau', color: 0xf2762e, dark: 0xb24a14, size: 46, onClick: () => this.create_() });
    this.build();
  }

  update(t: number, dt: number) { this.world.update(dt, 40, t); }

  private create_() {
    if (this.save.custom.length >= MAX) { sfx.refusal(); toast(this, `Tu as déjà ${MAX} parcours : supprime-en un d’abord.`, 440); return; }
    sfx.click();
    const fences: FenceDef[] = [{ type: 'vertical', cm: 60 }, { type: 'planks', cm: 65, gap: GAP_DEFAULT }, { type: 'oxer', cm: 65, gap: GAP_DEFAULT }, { type: 'vertical', cm: 70, gap: GAP_DEFAULT }];
    const n = this.save.custom.length + 1;
    const c: CustomCourse = { id: 'c' + Date.now().toString(36), name: 'Parcours ' + n, time: 'day', fences };
    this.save.custom.push(c); writeSave(this.save);
    this.scene.start('Boot', { next: 'Editor', time: c.time, payload: { id: c.id } });
  }

  private build() {
    this.dyn.forEach((o) => o.destroy()); this.dyn = [];
    const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => { this.dyn.push(o); return o; };
    const list = this.save.custom;
    if (!list.length) {
      add(label(this, 800, 420, 'Crée ton premier parcours !', 56, '#ffffff', '800').setStroke('#3b2a6b', 10).setDepth(33));
      add(label(this, 800, 500, 'Place des obstacles, règle leur hauteur et la distance entre eux.', 32, '#fff6dc').setStroke('#3b2a6b', 7).setDepth(33));
      return;
    }
    list.forEach((c, i) => {
      const y = ROW_Y + i * (ROW_H + 8) + ROW_H / 2, course = toCourse(c), rec = this.save.courses[c.id];
      const g = add(this.add.graphics().setDepth(32));
      g.fillStyle(0x2a1d52, 0.35).fillRoundedRect(100, y - ROW_H / 2 + 8, 1400, ROW_H, 28).fillStyle(0xfff3d6, 1).fillRoundedRect(100, y - ROW_H / 2, 1400, ROW_H, 28).lineStyle(4, 0x7a2f5a, 1).strokeRoundedRect(100, y - ROW_H / 2, 1400, ROW_H, 28);
      add(this.add.text(140, y - 18, c.name, { fontFamily: FONT, fontSize: '44px', fontStyle: '800', color: '#4a2d73' }).setOrigin(0, 0.5).setDepth(33));
      add(this.add.text(140, y + 26, `${c.fences.length} obstacles · ${PALETTES[c.time].label}${course.kind === 'cross' ? ' · cross' : ''}`, { fontFamily: FONT, fontSize: '26px', fontStyle: '600', color: '#7a5a99' }).setOrigin(0, 0.5).setDepth(33));
      const k = rec?.best ? 'i_' + rec.best : 'i_bronze';
      const [ox, oy] = ORIGINS.get(k) ?? [0.5, 0.5];
      const ros = add(this.add.image(700, y - 4, k).setOrigin(ox, oy).setScale(0.26).setDepth(33));
      if (!rec?.best) ros.setTint(0x6b5a8a).setAlpha(0.35);
      add(this.add.text(750, y, rec?.bestTime != null ? `Record ${rec.bestTime.toFixed(1)} s` : rec?.played ? `${rec.played} essai${rec.played > 1 ? 's' : ''}` : 'Pas encore essayé', { fontFamily: FONT, fontSize: '30px', fontStyle: '700', color: '#4a2d73' }).setOrigin(0, 0.5).setDepth(33));
      add(button(this, { x: 1130, y, w: 190, h: 78, label: '▶ Jouer', color: 0x3aa675, dark: 0x1f7450, size: 36, onClick: () => { sfx.click(); this.scene.start('Boot', { next: 'Game', courseId: c.id, mode: this.save.mode, time: c.time }); } }).setDepth(34));
      add(button(this, { x: 1310, y, w: 150, h: 78, label: '✏️', color: 0x4a8fe0, dark: 0x2c5fa6, size: 40, onClick: () => { sfx.click(); this.scene.start('Boot', { next: 'Editor', time: c.time, payload: { id: c.id } }); } }).setDepth(34));
      const del = add(button(this, { x: 1440, y, w: 100, h: 78, label: this.armed === i ? 'Sûr ?' : '🗑', color: 0xd1473f, dark: 0x8f2a24, size: this.armed === i ? 28 : 38, onClick: () => {
        if (this.armed === i) { this.save.custom.splice(i, 1); delete this.save.courses[c.id]; writeSave(this.save); this.armed = -1; sfx.click(); this.build(); }
        else { this.armed = i; sfx.click(); this.build(); this.time.delayedCall(3000, () => { if (this.armed === i) { this.armed = -1; this.build(); } }); }
      } }).setDepth(34));
      void del;
    });
  }
}
void Phaser;
