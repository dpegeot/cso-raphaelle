import Phaser from 'phaser';
import { World } from '../game/World';
import { CustomCourse, FenceDef, FenceType, TYPE_INFO, GAP_DEFAULT, GAP_MAX, GAP_MIN, MAX_FENCES, MIN_FENCES } from '../game/courses';
import { loadSave, writeSave, SaveData } from '../save';
import { button, label, FONT, toast } from '../game/ui';
import { sfx } from '../game/audio';
import { askName } from '../game/nameDialog';
import { drawGlyph } from '../game/glyph';
import { PALETTES, TimeId } from '../art/palette';

const ALL_TIMES: TimeId[] = ['morning', 'day', 'sunset', 'foret', 'riviere'];
const TYPES = Object.keys(TYPE_INFO) as FenceType[];
const S = 0.2;                       // pixels d'écran par pixel de jeu, sur la frise
const TRACK_Y = 305, TOK = 104;
const CROSS = new Set<FenceType>(['log', 'hedge', 'ditch', 'water', 'bank']);

/** L'éditeur : on pose des obstacles le long d'une frise, on règle leur taille et la distance entre eux. */
export class EditorScene extends Phaser.Scene {
  private world!: World;
  private save!: SaveData;
  private cc!: CustomCourse;
  private sel = 0;
  private scroll = 0;
  private track!: Phaser.GameObjects.Container;
  private ctrl: Phaser.GameObjects.GameObject[] = [];
  private plate?: Phaser.GameObjects.Container;
  private decorTxt!: Phaser.GameObjects.Text;
  private drag?: { i: number; px: number; gap: number } | { bg: true; px: number; scroll: number };
  private busy = false;

  constructor() { super('Editor'); }

  init(d: { payload?: { id?: string } }) { this.id0 = d?.payload?.id ?? ''; }
  private id0 = '';

  create() {
    this.save = loadSave();
    const c = this.save.custom.find((x) => x.id === this.id0);
    if (!c) { this.scene.start('Mine'); return; }
    this.cc = c; this.sel = 0; this.scroll = 0;
    this.world = new World(this, c.time).build();
    this.add.rectangle(800, 450, 1600, 900, 0x2a1d52, 0.4).setDepth(15);

    // zones
    const g = this.add.graphics().setDepth(20);
    g.fillStyle(0x2a1d52, 0.3).fillRoundedRect(40, 146, 1520, 354, 32).fillStyle(0xfff3d6, 0.96).fillRoundedRect(40, 138, 1520, 354, 32).lineStyle(5, 0x7a2f5a, 1).strokeRoundedRect(40, 138, 1520, 354, 32);
    g.fillStyle(0x2a1d52, 0.3).fillRoundedRect(40, 530, 1520, 352, 32).fillStyle(0xfff3d6, 0.97).fillRoundedRect(40, 522, 1520, 352, 32).lineStyle(5, 0x7a2f5a, 1).strokeRoundedRect(40, 522, 1520, 352, 32);

    button(this, { x: 105, y: 62, w: 130, h: 92, label: '◀', color: 0x8a5cd0, dark: 0x5a3a98, size: 54, onClick: () => { sfx.click(); this.scene.start('Mine'); } });
    this.buildPlate();
    const dec = button(this, { x: 1070, y: 62, w: 330, h: 84, label: '', color: 0x4a8fe0, dark: 0x2c5fa6, size: 32, onClick: () => void this.nextDecor() });
    this.decorTxt = dec.list[1] as Phaser.GameObjects.Text;
    this.decorTxt.setText('🌅 ' + PALETTES[this.cc.time].label);
    button(this, { x: 1400, y: 62, w: 270, h: 88, label: '▶ Essayer', color: 0x3aa675, dark: 0x1f7450, size: 44, onClick: () => this.tryIt() });

    // frise
    this.track = this.add.container(0, 0).setDepth(25);
    const mask = this.make.graphics({}); mask.fillRect(60, 150, 1480, 340);
    this.track.setMask(mask.createGeometryMask());
    const zone = this.add.zone(800, 320, 1480, 340).setDepth(24).setInteractive();
    zone.on('pointerdown', (p: Phaser.Input.Pointer) => { this.drag = { bg: true, px: p.x, scroll: this.scroll }; });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.onMove(p));
    this.input.on('pointerup', () => { this.drag = undefined; });
    button(this, { x: 100, y: 470, w: 80, h: 50, label: '◀', color: 0x8a5cd0, dark: 0x5a3a98, size: 30, onClick: () => this.scrollBy(-400) }).setDepth(30);
    button(this, { x: 1500, y: 470, w: 80, h: 50, label: '▶', color: 0x8a5cd0, dark: 0x5a3a98, size: 30, onClick: () => this.scrollBy(400) }).setDepth(30);
    label(this, 800, 466, '👆 Touche un obstacle pour le choisir · glisse-le pour changer la distance', 26, '#7a5a99', '700').setDepth(26);

    // palette
    label(this, 330, 556, 'Ajouter un obstacle', 30, '#7a2f5a', '800').setDepth(26);
    TYPES.forEach((t, i) => this.paletteBtn(t, 140 + (i % 4) * 190, 630 + Math.floor(i / 4) * 118));
    this.drawTrack();
    this.drawControls();
    this.centerOn(0);
  }

  update(t: number, dt: number) { this.world.update(dt, 0, t); }

  // ---------- en-tête ----------
  private buildPlate() {
    this.plate?.destroy();
    const t = this.add.text(0, -2, '✏️ ' + this.cc.name, { fontFamily: FONT, fontSize: '38px', fontStyle: '800', color: '#fff6dc' }).setOrigin(0.5).setStroke('#5a3322', 7);
    const w = Math.max(260, t.width + 50);
    const g = this.add.graphics().fillStyle(0xb57a45, 1).fillRoundedRect(-w / 2, -30, w, 62, 20).lineStyle(5, 0x6b4423, 1).strokeRoundedRect(-w / 2, -30, w, 62, 20);
    this.plate = this.add.container(190 + w / 2, 62, [g, t]).setDepth(30).setSize(w, 66).setInteractive({ useHandCursor: true });
    this.plate.on('pointerup', async () => { sfx.click(); const n = await askName(this.cc.name, 'Comment s’appelle ton parcours ?'); if (n) { this.cc.name = n; writeSave(this.save); this.buildPlate(); } });
  }
  /** Après un changement d'obstacle, l'ancien record ne veut plus rien dire : on l'efface. */
  private persist() { delete this.save.courses[this.cc.id]; writeSave(this.save); }

  private async nextDecor() {
    if (this.busy) return;
    this.busy = true; sfx.click();
    this.cc.time = ALL_TIMES[(ALL_TIMES.indexOf(this.cc.time) + 1) % ALL_TIMES.length];
    writeSave(this.save);
    this.decorTxt.setText('🌅 ' + PALETTES[this.cc.time].label);
    await this.world.setTime(this.cc.time);
    this.busy = false;
  }

  private tryIt() {
    sfx.click(); writeSave(this.save);
    this.scene.start('Boot', { next: 'Game', courseId: this.cc.id, mode: this.save.mode, time: this.cc.time });
  }

  // ---------- frise ----------
  private pos(i: number): number {   // abscisse (sur la frise) de l'obstacle i
    let x = 170;
    for (let k = 1; k <= i; k++) x += (this.cc.fences[k].gap ?? GAP_DEFAULT) * S + 30;
    return x;
  }
  private total(): number { return this.pos(this.cc.fences.length - 1) + 260; }
  private clampScroll() { this.scroll = Phaser.Math.Clamp(this.scroll, 0, Math.max(0, this.total() - 1480)); }
  private scrollBy(d: number) { sfx.click(); this.scroll += d; this.clampScroll(); this.track.x = 60 - this.scroll; }
  private centerOn(i: number) { this.scroll = this.pos(i) - 740; this.clampScroll(); this.track.x = 60 - this.scroll; }

  private drawTrack() {
    this.track.removeAll(true);
    const T = this.track, F = this.cc.fences;
    const add = <O extends Phaser.GameObjects.GameObject>(o: O) => { T.add(o); return o; };
    const end = this.pos(F.length - 1) + 170;
    const line = add(this.add.graphics());
    line.lineStyle(3, 0xb9a0d0, 1).lineBetween(70, TRACK_Y, 70 + TOK / 2, TRACK_Y).lineBetween(end - 20, TRACK_Y, end + 60, TRACK_Y);
    add(this.add.text(70, TRACK_Y - 20, '🏁', { fontSize: '56px' }).setOrigin(0.5));
    add(this.add.text(70, TRACK_Y + 40, 'Départ', { fontFamily: FONT, fontSize: '24px', fontStyle: '800', color: '#7a2f5a' }).setOrigin(0.5));
    add(this.add.text(end + 60, TRACK_Y - 20, '🎉', { fontSize: '56px' }).setOrigin(0.5));
    add(this.add.text(end + 60, TRACK_Y + 40, 'Arrivée', { fontFamily: FONT, fontSize: '24px', fontStyle: '800', color: '#7a2f5a' }).setOrigin(0.5));
    F.forEach((f, i) => {
      const x = this.pos(i), on = i === this.sel, info = TYPE_INFO[f.type];
      if (i > 0) {
        const px = this.pos(i - 1);
        line.lineStyle(3, 0xb9a0d0, 1).lineBetween(px + TOK / 2 + 6, TRACK_Y, x - TOK / 2 - 6, TRACK_Y);
        add(this.add.text((px + x) / 2, TRACK_Y - 34, ((f.gap ?? GAP_DEFAULT) / 100).toFixed(1).replace('.', ',') + ' m', { fontFamily: FONT, fontSize: '26px', fontStyle: '800', color: '#7a2f5a' }).setOrigin(0.5));
      }
      const c = this.add.container(x, TRACK_Y).setSize(TOK + 10, TOK + 60);
      const bg = this.add.graphics();
      bg.fillStyle(0x2a1d52, 0.25).fillRoundedRect(-TOK / 2, -TOK / 2 + 6, TOK, TOK, 24);
      bg.fillStyle(on ? 0xffe9b8 : CROSS.has(f.type) ? 0xe3f3d6 : 0xffffff, 1).fillRoundedRect(-TOK / 2, -TOK / 2, TOK, TOK, 24);
      bg.lineStyle(on ? 7 : 3, on ? 0xf2762e : 0x7a2f5a, on ? 1 : 0.5).strokeRoundedRect(-TOK / 2, -TOK / 2, TOK, TOK, 24);
      const gl = this.add.graphics(); drawGlyph(gl, f.type, 1);
      c.add([bg, gl]);
      c.add(this.add.text(-TOK / 2 + 6, -TOK / 2 - 6, String(i + 1), { fontFamily: FONT, fontSize: '28px', fontStyle: '800', color: '#ffffff', backgroundColor: '#d1473f', padding: { x: 8, y: 0 } }).setOrigin(0.5));
      c.add(this.add.text(0, TOK / 2 + 24, f.cm + ' cm', { fontFamily: FONT, fontSize: '28px', fontStyle: '800', color: '#4a2d73' }).setOrigin(0.5));
      c.add(this.add.text(0, TOK / 2 + 52, info.label, { fontFamily: FONT, fontSize: '22px', fontStyle: '600', color: '#7a5a99' }).setOrigin(0.5));
      c.setInteractive({ useHandCursor: true });
      c.on('pointerdown', (p: Phaser.Input.Pointer) => {
        if (this.sel !== i) { this.sel = i; sfx.click(); this.drawTrack(); this.drawControls(); }
        this.drag = { i, px: p.x, gap: this.cc.fences[i].gap ?? GAP_DEFAULT };
      });
      add(c);
    });
  }

  private onMove(p: Phaser.Input.Pointer) {
    const d = this.drag; if (!d || !p.isDown) return;
    if ('bg' in d) { this.scroll = d.scroll - (p.x - d.px); this.clampScroll(); this.track.x = 60 - this.scroll; return; }
    if (d.i === 0) return;
    const g = Phaser.Math.Clamp(Math.round((d.gap + (p.x - d.px) / S) / 50) * 50, GAP_MIN, GAP_MAX);
    if (g !== (this.cc.fences[d.i].gap ?? GAP_DEFAULT)) { this.cc.fences[d.i].gap = g; this.persist(); this.drawTrack(); this.drawControls(); }
  }

  // ---------- boutons du bas ----------
  private paletteBtn(t: FenceType, x: number, y: number) {
    const c = this.add.container(x, y).setDepth(27).setSize(176, 106);
    const g = this.add.graphics();
    g.fillStyle(0x2a1d52, 0.22).fillRoundedRect(-88, -53 + 5, 176, 106, 22).fillStyle(CROSS.has(t) ? 0xe3f3d6 : 0xffffff, 1).fillRoundedRect(-88, -53, 176, 106, 22).lineStyle(3, 0x7a2f5a, 0.5).strokeRoundedRect(-88, -53, 176, 106, 22);
    const gl = this.add.graphics().setPosition(0, -10); drawGlyph(gl, t, 0.8);
    c.add([g, gl, this.add.text(0, 34, TYPE_INFO[t].label, { fontFamily: FONT, fontSize: '26px', fontStyle: '800', color: '#4a2d73' }).setOrigin(0.5)]);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerup', () => this.addFence(t));
  }

  private addFence(t: FenceType) {
    if (this.cc.fences.length >= MAX_FENCES) { sfx.refusal(); toast(this, `${MAX_FENCES} obstacles au maximum !`, 440); return; }
    sfx.click();
    const f: FenceDef = { type: t, cm: TYPE_INFO[t].cm, gap: GAP_DEFAULT };
    const prev = this.cc.fences[this.sel];
    if (prev && prev.type === t) f.cm = prev.cm;
    this.cc.fences.splice(this.sel + 1, 0, f);
    this.sel++;
    this.fixFirst(); this.persist(); this.drawTrack(); this.drawControls(); this.centerOn(this.sel);
  }
  private fixFirst() { delete this.cc.fences[0].gap; for (let i = 1; i < this.cc.fences.length; i++) this.cc.fences[i].gap ??= GAP_DEFAULT; }

  private stepper(x: number, y: number, title: string, value: string, minus: () => void, plus: () => void, disabled = false) {
    const A = <O extends Phaser.GameObjects.GameObject>(o: O) => { this.ctrl.push(o); return o; };
    A(this.add.text(x, y - 32, title, { fontFamily: FONT, fontSize: '26px', fontStyle: '700', color: '#7a2f5a' }).setOrigin(0, 0.5).setDepth(26));
    if (disabled) { A(this.add.text(x + 190, y + 10, value, { fontFamily: FONT, fontSize: '32px', fontStyle: '700', color: '#7a5a99' }).setOrigin(0.5).setDepth(26)); return; }
    A(button(this, { x: x + 40, y: y + 10, w: 84, h: 64, label: '−', color: 0xd1473f, dark: 0x8f2a24, size: 46, onClick: minus }).setDepth(27));
    A(this.add.text(x + 190, y + 10, value, { fontFamily: FONT, fontSize: '40px', fontStyle: '800', color: '#4a2d73' }).setOrigin(0.5).setDepth(26));
    A(button(this, { x: x + 340, y: y + 10, w: 84, h: 64, label: '+', color: 0x3aa675, dark: 0x1f7450, size: 46, onClick: plus }).setDepth(27));
  }

  private drawControls() {
    this.ctrl.forEach((o) => o.destroy()); this.ctrl = [];
    const A = <O extends Phaser.GameObjects.GameObject>(o: O) => { this.ctrl.push(o); return o; };
    const f = this.cc.fences[this.sel], info = TYPE_INFO[f.type], i = this.sel, n = this.cc.fences.length;
    A(this.add.text(900, 556, `Obstacle ${i + 1} : ${info.label}`, { fontFamily: FONT, fontSize: '34px', fontStyle: '800', color: '#4a2d73' }).setOrigin(0, 0.5).setDepth(26));
    this.stepper(900, 626, info.what, f.cm + ' cm',
      () => this.setCm(f, f.cm - info.step), () => this.setCm(f, f.cm + info.step));
    const g = f.gap ?? GAP_DEFAULT;
    this.stepper(900, 726, 'Distance avec le précédent', i === 0 ? 'Départ' : (g / 100).toFixed(1).replace('.', ',') + ' m',
      () => this.setGap(f, g - 50), () => this.setGap(f, g + 50), i === 0);
    const row = (x: number, lab: string, color: number, dark: number, fn: () => void, w = 150) => A(button(this, { x, y: 828, w, h: 66, label: lab, color, dark, size: 28, onClick: fn }).setDepth(27));
    row(970, '⬅ Avant', 0x8a5cd0, 0x5a3a98, () => this.move(-1));
    row(1130, 'Après ➡', 0x8a5cd0, 0x5a3a98, () => this.move(1));
    row(1290, '⧉ Copier', 0x4a8fe0, 0x2c5fa6, () => this.dup());
    row(1450, '🗑 Retirer', 0xd1473f, 0x8f2a24, () => this.remove(), 160);
    void n;
  }

  private setCm(f: FenceDef, v: number) { const info = TYPE_INFO[f.type]; const c = Phaser.Math.Clamp(v, info.min, info.max); if (c === f.cm) { sfx.refusal(); return; } sfx.click(); f.cm = c; this.persist(); this.drawTrack(); this.drawControls(); }
  private setGap(f: FenceDef, v: number) { const c = Phaser.Math.Clamp(v, GAP_MIN, GAP_MAX); if (c === (f.gap ?? GAP_DEFAULT)) { sfx.refusal(); return; } sfx.click(); f.gap = c; this.persist(); this.drawTrack(); this.drawControls(); }
  private move(d: number) {
    const j = this.sel + d, F = this.cc.fences;
    if (j < 0 || j >= F.length) { sfx.refusal(); return; }
    sfx.click(); [F[this.sel], F[j]] = [F[j], F[this.sel]]; this.sel = j;
    this.fixFirst(); this.persist(); this.drawTrack(); this.drawControls(); this.centerOn(j);
  }
  private dup() {
    if (this.cc.fences.length >= MAX_FENCES) { sfx.refusal(); toast(this, `${MAX_FENCES} obstacles au maximum !`, 440); return; }
    sfx.click(); const f = this.cc.fences[this.sel];
    this.cc.fences.splice(this.sel + 1, 0, { ...f, gap: GAP_DEFAULT }); this.sel++;
    this.fixFirst(); this.persist(); this.drawTrack(); this.drawControls(); this.centerOn(this.sel);
  }
  private remove() {
    if (this.cc.fences.length <= MIN_FENCES) { sfx.refusal(); toast(this, `Il faut au moins ${MIN_FENCES} obstacles.`, 440); return; }
    sfx.click(); this.cc.fences.splice(this.sel, 1); this.sel = Math.min(this.sel, this.cc.fences.length - 1);
    this.fixFirst(); this.persist(); this.drawTrack(); this.drawControls(); this.centerOn(this.sel);
  }
}
