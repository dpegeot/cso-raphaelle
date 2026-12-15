import Phaser from 'phaser';
import { World } from '../game/World';
import { PALETTES } from '../art/palette';
import { COURSES, courseRange, courseById } from '../game/courses';
import { loadSave, writeSave, Mode, SaveData } from '../save';
import { button, label, toast, FONT } from '../game/ui';
import { sfx } from '../game/audio';
import { ORIGINS } from '../art/svg';

/** Choix du parcours et du mode (facile ou réaliste) avant la course. */
export class CourseScene extends Phaser.Scene {
  private world!: World;
  private selected = 0;
  private mode: Mode = 'easy';
  private cards: Phaser.GameObjects.Graphics[] = [];
  private modeBtns: { easy?: Phaser.GameObjects.Container; real?: Phaser.GameObjects.Container } = {};
  private modeInfo!: Phaser.GameObjects.Text;

  constructor() { super('Course'); }

  create() {
    const save = loadSave(); this.rec = save.courses;
    this.mode = save.mode;
    this.world = new World(this, save.time).build();
    this.add.rectangle(800, 450, 1600, 900, 0x2a1d52, 0.42).setDepth(15);

    label(this, 800, 74, 'Choisis ton parcours', 78, '#fff6dc', '800').setStroke('#4a2d73', 14).setDepth(31);
    button(this, { x: 120, y: 80, w: 150, h: 96, label: '◀', color: 0x8a5cd0, dark: 0x5a3a98, size: 56, onClick: () => { sfx.click(); this.leave('Menu'); } });

    this.tabBtns.push(
      button(this, { x: 410, y: 152, w: 380, h: 70, label: '🏇 Saut d’obstacles', color: 0x4a8fe0, dark: 0x2c5fa6, size: 34, onClick: () => this.setKind('cso') }),
      button(this, { x: 800, y: 152, w: 380, h: 70, label: '🌲 Cross', color: 0x3aa675, dark: 0x1f7450, size: 34, onClick: () => this.setKind('cross') }),
      button(this, { x: 1190, y: 152, w: 380, h: 70, label: '⭐ Expert', color: 0xd1473f, dark: 0x8f2a24, size: 34, onClick: () => this.setKind('expert') }));
    this.buildCards();
    this.modeInfo = label(this, 800, 700, '', 34, '#ffffff').setDepth(33).setStroke('#3b2a6b', 7);
    this.modeBtns.easy = button(this, { x: 520, y: 770, w: 420, h: 100, label: '🌿 Facile', color: 0x3aa675, dark: 0x1f7450, size: 50, onClick: () => this.setMode('easy') });
    this.modeBtns.real = button(this, { x: 960, y: 770, w: 420, h: 100, label: '🏆 Réaliste', color: 0x4a8fe0, dark: 0x2c5fa6, size: 50, onClick: () => this.setMode('real') });
    button(this, { x: 1390, y: 770, w: 330, h: 120, label: 'Partir !', color: 0xf2762e, dark: 0xb24a14, size: 60, onClick: () => this.start() });
    this.drawCards();
    this.setMode(this.mode, true);
  }

  update(_t: number, dt: number) { this.world.update(dt, 90, _t); }

  private dyn: Phaser.GameObjects.GameObject[] = [];
  private list = COURSES.filter((c) => c.kind === 'cso' && !c.expert);
  private kind: 'cso' | 'cross' | 'expert' = 'cso';
  private tabBtns: Phaser.GameObjects.Container[] = [];

  private setKind(k: 'cso' | 'cross' | 'expert') {
    if (k === this.kind) return;
    sfx.click(); this.kind = k; this.selected = 0; this.buildCards();
  }

  private buildCards() {
    this.dyn.forEach((o) => o.destroy()); this.dyn = []; this.cards = [];
    this.list = COURSES.filter((c) => this.kind === 'expert' ? !!c.expert : c.kind === this.kind && !c.expert);
    this.tabBtns.forEach((b, i) => { const on = ['cso', 'cross', 'expert'][i] === this.kind; b.setAlpha(on ? 1 : 0.55).setScale(on ? 1.06 : 0.96); });
    const n0 = this.children.list.length;
    this.list.forEach((c, i) => {
      const cx = 290 + i * 510, cy = 405;
      const rec = this.rec[c.id];
      const g = this.add.graphics().setDepth(31);
      this.cards.push(g);
      const zone = this.add.zone(cx, cy, 460, 440).setDepth(33).setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => { this.selected = i; sfx.click(); this.drawCards(); });
      const P = PALETTES[c.time];
      const head = this.add.graphics().setDepth(32);
      head.fillGradientStyle(parseInt(P.sky[0][1].slice(1), 16), parseInt(P.sky[0][1].slice(1), 16), parseInt(P.sky[P.sky.length - 2][1].slice(1), 16), parseInt(P.sky[P.sky.length - 2][1].slice(1), 16), 1)
        .fillRoundedRect(cx - 210, cy - 200, 420, 130, { tl: 30, tr: 30, bl: 0, br: 0 });
      head.fillStyle(parseInt(P.near[0].slice(1), 16), 1).fillRoundedRect(cx - 210, cy - 118, 420, 48, 0);
      this.add.text(cx, cy - 138, P.label, { fontFamily: FONT, fontSize: '32px', fontStyle: '700', color: '#fff6dc' }).setOrigin(0.5).setStroke('#3b2a6b', 6).setDepth(33);
      label(this, cx, cy - 20, c.name, c.name.length > 14 ? 38 : 52, '#4a2d73', '800').setDepth(33);
      label(this, cx, cy + 34, c.level, 30, '#7a5a99').setDepth(33);
      label(this, cx, cy + 80, c.kind === 'cross' ? `${c.fences.length} obstacles` : `${c.fences.length} obstacles · ${courseRange(c)}`, 32, '#4a2d73').setDepth(33);
      if (c.kind === 'cross') label(this, cx, cy + 112, 'troncs · fossés · eau · talus', 24, '#7a5a99').setDepth(33);
      // rosette : meilleure obtenue
      const k = rec?.best ? 'i_' + rec.best : 'i_bronze';
      const [ox, oy] = ORIGINS.get(k) ?? [0.5, 0.5];
      const ros = this.add.image(cx - 110, cy + 160, k).setOrigin(ox, oy).setScale(0.3).setDepth(33);
      if (!rec?.best) ros.setTint(0x6b5a8a).setAlpha(0.35);
      const t = rec?.bestTime != null ? `Record ${rec.bestTime.toFixed(1)} s` : rec?.played ? `${rec.played} essai${rec.played > 1 ? 's' : ''}` : 'Pas encore essayé';
      label(this, cx + 40, cy + 160, t, 30, '#4a2d73').setDepth(33);
      if (this.locked(c)) {
        const gl = this.add.graphics().setDepth(34).fillStyle(0x4a3a78, 1).fillRoundedRect(cx - 210, cy - 200, 420, 440, 30);
        void gl;
        label(this, cx, cy - 50, '🔒', 100, '#ffffff').setDepth(35);
        label(this, cx, cy + 50, `Réussis « ${courseById(c.requires ?? '').name} »`, 32, '#fff6dc', '800').setDepth(35).setWordWrapWidth(380).setAlign('center');
        label(this, cx, cy + 110, 'avec une rosette', 30, '#ffe27a').setDepth(35);
      }
    });
    this.dyn = this.children.list.slice(n0);
    this.drawCards();
  }

  private drawCards() {
    this.list.forEach((_c, i) => {
      const cx = 290 + i * 510, cy = 405, on = i === this.selected, g = this.cards[i];
      g.clear();
      g.fillStyle(0x2a1d52, 0.35).fillRoundedRect(cx - 210, cy - 200 + 10, 420, 440, 30);
      g.fillStyle(0xfff3d6, 1).fillRoundedRect(cx - 210, cy - 200, 420, 440, 30);
      g.lineStyle(on ? 10 : 4, on ? 0xf2762e : 0x7a2f5a, 1).strokeRoundedRect(cx - 210, cy - 200, 420, 440, 30);
    });
  }

  private setMode(m: Mode, silent = false) {
    this.mode = m;
    if (!silent) sfx.click();
    const save = loadSave(); save.mode = m; writeSave(save);
    this.modeInfo.setText(m === 'easy' ? 'Obstacles plus bas, saut plus facile, pas de refus. Une aide montre où sauter.' : 'Hauteurs réelles. Un refus ou une barre tombée = 4 fautes. 3 refus et c’est l’élimination !');
    (['easy', 'real'] as const).forEach((k) => { const b = this.modeBtns[k]; if (b) b.setAlpha(k === m ? 1 : 0.55).setScale(k === m ? 1.06 : 0.96); });
  }

  private locked(c: { requires?: string }) { return !!c.requires && !this.rec[c.requires]?.best; }
  private rec: SaveData['courses'] = {};
  private start() {
    if (this.locked(this.list[this.selected])) { sfx.refusal(); toast(this, 'Réussis d’abord le parcours d’avant !', 640); return; }
    sfx.unlock(); sfx.click();
    this.leave('Game', { courseId: this.list[this.selected].id, mode: this.mode, time: this.list[this.selected].time });
  }
  private leave(next: string, d: object = {}) {
    this.scene.start('Boot', { next, ...d });
  }
}
