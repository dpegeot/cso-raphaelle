import Phaser from 'phaser';
import { World } from '../game/World';
import { HorseRig } from '../game/HorseRig';
import { GROUND_Y } from '../art/scenery';
import { loadSave, writeSave, activeHorse, HorseSave, SaveData } from '../save';
import { button, label, panel, FONT, toast } from '../game/ui';
import { sfx } from '../game/audio';
import { ORIGINS } from '../art/svg';
import { ROBES } from '../art/horse';
import { KINDS, HorseKind, kindById, kindLook, START_CARE, form } from '../game/horses';

const SCALE = 1.35;
const PX = 885, PW = 665, RY = 232, RH = 104;

/** L'écurie : on voit tous les poneys, leurs qualités, on en achète et on choisit celui qu'on monte. */
export class BoxScene extends Phaser.Scene {
  private world!: World;
  private rig!: HorseRig;
  private save!: SaveData;
  private sel = 0;                       // poney regardé (index dans KINDS)
  private dyn: Phaser.GameObjects.GameObject[] = [];
  private coinTxt!: Phaser.GameObjects.Text;
  private baking = false; private again = false;

  constructor() { super('Box'); }

  private owned(k: HorseKind): HorseSave | undefined { return this.save.horses.find((h) => h.kind === k.id); }

  create() {
    this.save = loadSave();
    this.world = new World(this, this.save.time).build();
    this.add.rectangle(800, 450, 1600, 900, 0x2a1d52, 0.18).setDepth(15);
    this.sel = Math.max(0, KINDS.findIndex((k) => k.id === activeHorse(this.save).kind));

    const k = KINDS[this.sel];
    const h = this.owned(k);
    this.rig = new HorseRig(this, 430, GROUND_Y - 168 * SCALE, h?.look ?? kindLook(k), this.save.rider).setScale(SCALE).setDepth(20);
    this.rig.stand = 1;
    const so = ORIGINS.get('i_shadow') ?? [0.5, 0.5];
    this.add.image(424, GROUND_Y + 8, 'i_shadow').setOrigin(so[0], so[1]).setScale(0.5 * 1.3).setDepth(19);

    panel(this, 1225, 497, 720, 570, 40);
    label(this, 1225, 190, 'Mon écurie', 56, '#fff6dc', '800').setStroke('#4a2d73', 12).setDepth(45);
    button(this, { x: 105, y: 62, w: 130, h: 92, label: '◀', color: 0x8a5cd0, dark: 0x5a3a98, size: 54, onClick: () => { sfx.click(); this.scene.start('Menu'); } });
    const g = this.add.graphics().setDepth(41).fillStyle(0x3b2a6b, 0.85).fillRoundedRect(1290, 36, 270, 70, 35).lineStyle(3, 0xffffff, 0.55).strokeRoundedRect(1290, 36, 270, 70, 35);
    void g;
    const [ox, oy] = ORIGINS.get('i_coin') ?? [0.5, 0.5];
    this.add.image(1334, 71, 'i_coin').setOrigin(ox, oy).setScale(0.55).setDepth(42);
    this.coinTxt = this.add.text(1522, 71, String(this.save.coins), { fontFamily: FONT, fontSize: '44px', fontStyle: '800', color: '#ffe27a' }).setOrigin(1, 0.5).setDepth(42);
    button(this, { x: 1390, y: 838, w: 330, h: 92, label: 'Terminé', color: 0xf2762e, dark: 0xb24a14, size: 52, onClick: () => { sfx.click(); this.scene.start('Menu'); } });
    this.build();
  }

  update(t: number, dt: number) { this.world.update(dt, 0, t); this.rig.update(dt); }

  private async refreshRig() {
    if (this.baking) { this.again = true; return; }
    this.baking = true;
    do { this.again = false; const k = KINDS[this.sel]; await this.rig.setLook(this.owned(k)?.look ?? kindLook(k), this.save.rider); } while (this.again);
    this.baking = false;
  }

  private pips(x: number, y: number, n: number, color: number) {
    for (let i = 0; i < 5; i++) {
      this.dyn.push(this.add.circle(x + i * 19, y, 7, i < n ? color : 0xd9cfe6).setStrokeStyle(2, i < n ? 0x7a2f5a : 0xb9acd0).setDepth(47));
    }
  }

  private build() {
    this.dyn.forEach((o) => o.destroy()); this.dyn = [];
    const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => { this.dyn.push(o); return o; };
    const active = activeHorse(this.save);

    KINDS.forEach((k, i) => {
      const y = RY + i * RH + RH / 2, own = this.owned(k), on = i === this.sel;
      const row = add(this.add.container(PX + PW / 2, y).setDepth(46));
      const g = this.add.graphics();
      g.fillStyle(0x2a1d52, 0.2).fillRoundedRect(-PW / 2, -RH / 2 + 8, PW, RH - 10, 24);
      g.fillStyle(on ? 0xffe9b8 : 0xffffff, 1).fillRoundedRect(-PW / 2, -RH / 2 + 4, PW, RH - 10, 24);
      g.lineStyle(on ? 6 : 3, on ? 0xf2762e : 0x7a2f5a, on ? 1 : 0.4).strokeRoundedRect(-PW / 2, -RH / 2 + 4, PW, RH - 10, 24);
      const r = ROBES[k.robe];
      g.fillStyle(parseInt(r.body.slice(1), 16), 1).fillCircle(-PW / 2 + 52, 0, 34);
      if (r.patches) g.fillStyle(parseInt(r.patches.slice(1), 16), 1).fillEllipse(-PW / 2 + 40, -8, 30, 22).fillEllipse(-PW / 2 + 62, 12, 22, 18);
      g.fillStyle(0xffffff, 0.28).fillEllipse(-PW / 2 + 44, -14, 32, 16);
      g.lineStyle(3, 0x4a2d73, 0.5).strokeCircle(-PW / 2 + 52, 0, 34);
      row.add(g);
      const nm = own?.name ?? k.name;
      row.add(this.add.text(-PW / 2 + 106, -16, nm, { fontFamily: FONT, fontSize: '36px', fontStyle: '800', color: '#4a2d73' }).setOrigin(0, 0.5));
      row.add(this.add.text(-PW / 2 + 106, 22, r.label, { fontFamily: FONT, fontSize: '24px', fontStyle: '600', color: '#7a5a99' }).setOrigin(0, 0.5));
      row.add(this.add.text(PW / 2 - 14, 0, own ? (own.id === active.id ? '✔ Monté' : 'Dans l’écurie') : '🔒 ' + k.price, { fontFamily: FONT, fontSize: own ? '24px' : '30px', fontStyle: '800', color: own ? (own.id === active.id ? '#2a8a5a' : '#7a5a99') : '#b27a00' }).setOrigin(1, 0.5));
      row.setSize(PW, RH - 10).setInteractive({ useHandCursor: true });
      row.on('pointerup', () => { if (this.sel === i) return; this.sel = i; sfx.click(); void this.refreshRig(); this.build(); });
      // qualités
      const sx = PX + 308;
      ([['Vitesse', k.stats.speed], ['Saut', k.stats.jump], ['Souffle', k.stats.stamina]] as const).forEach(([t, v], j) => {
        add(this.add.text(sx, y - 28 + j * 24, t, { fontFamily: FONT, fontSize: '20px', fontStyle: '700', color: '#7a2f5a' }).setOrigin(0, 0.5).setDepth(47));
        this.pips(sx + 90, y - 28 + j * 24, v, 0xf2a62e);
      });
    });

    // bas-gauche : nom, description et actions
    const k = KINDS[this.sel], own = this.owned(k);
    const tag = add(this.add.text(430, 140, own?.name ?? k.name, { fontFamily: FONT, fontSize: '56px', fontStyle: '800', color: '#fff6dc' }).setOrigin(0.5).setStroke('#4a2d73', 11).setDepth(30));
    void tag;
    add(this.add.text(430, 208, k.blurb, { fontFamily: FONT, fontSize: '26px', fontStyle: '700', color: '#ffffff', align: 'center', wordWrap: { width: 800 } }).setOrigin(0.5).setStroke('#4a2d73', 6).setDepth(30));
    const btnY = 838;
    if (own) {
      if (own.id !== this.save.active) add(button(this, { x: 430, y: 735, w: 380, h: 80, label: '🏇 Monter ce poney', color: 0x3aa675, dark: 0x1f7450, size: 38, onClick: () => { sfx.click(); this.save.active = own.id; writeSave(this.save); toast(this, own.name + ' est prêt !', 440); this.build(); } }));
      else add(this.add.text(430, 735, '✔ Tu montes ce poney', { fontFamily: FONT, fontSize: '32px', fontStyle: '800', color: '#ffffff' }).setOrigin(0.5).setStroke('#1f7450', 8).setDepth(30));
      add(this.add.text(430, 786, `Forme : ${Math.round(form(own.care) * 100)} %`, { fontFamily: FONT, fontSize: '26px', fontStyle: '800', color: '#fff6dc' }).setOrigin(0.5).setStroke('#4a2d73', 6).setDepth(30));
      add(button(this, { x: 250, y: btnY + 14, w: 380, h: 76, label: '🎨 Personnaliser', color: 0x4a8fe0, dark: 0x2c5fa6, size: 34, onClick: () => { sfx.click(); this.save.active = own.id; writeSave(this.save); this.scene.start('Stable'); } }));
      add(button(this, { x: 640, y: btnY + 14, w: 330, h: 76, label: '🧽 Soins', color: 0x3aa675, dark: 0x1f7450, size: 38, onClick: () => { sfx.click(); this.save.active = own.id; writeSave(this.save); this.scene.start('Care'); } }));
    } else {
      const enough = this.save.coins >= k.price;
      add(button(this, { x: 330, y: btnY, w: 460, h: 88, label: `Acheter · ${k.price} 🪙`, color: enough ? 0xf2762e : 0x9b8bb8, dark: enough ? 0xb24a14 : 0x6d5f8c, size: 42, onClick: () => this.buy(k) }));
    }
  }

  private buy(k: HorseKind) {
    if (this.save.coins < k.price) { sfx.refusal(); toast(this, `Il te manque ${k.price - this.save.coins} pièces : gagne-en en jouant !`, 440); return; }
    this.save.coins -= k.price;
    const nh: HorseSave = { id: 'h' + (Date.now() % 1e9), kind: k.id, name: k.name, look: kindLook(k), care: START_CARE() };
    this.save.horses.push(nh); this.save.active = nh.id;
    writeSave(this.save); sfx.coin();
    this.coinTxt.setText(String(this.save.coins));
    toast(this, k.name + ' arrive dans ton écurie !', 440);
    this.build();
  }
}
void kindById;
