import Phaser from 'phaser';
import { World } from '../game/World';
import { HorseRig } from '../game/HorseRig';
import { ROBES, ROBE_IDS, HorseLook, defaultLook } from '../art/horse';
import { RiderLook, OUTFITS } from '../art/rider';
import { GROUND_Y } from '../art/scenery';
import { loadSave, writeSave, activeHorse, cleanName, SaveData } from '../save';
import { button, label, panel, FONT, toast } from '../game/ui';
import { sfx } from '../game/audio';
import { askName } from '../game/nameDialog';
import { ORIGINS } from '../art/svg';
import * as C from '../game/catalog';

type Tab = 'robe' | 'marques' | 'crins' | 'tapis' | 'bonnet' | 'tenue' | 'cav' | 'nom';
const TABS: { id: Tab; icon: string; title: string }[] = [
  { id: 'robe', icon: '🎨', title: 'La robe' }, { id: 'marques', icon: '⭐', title: 'Marques et guêtres' },
  { id: 'crins', icon: '🎀', title: 'Crinière et queue' }, { id: 'tapis', icon: '🧣', title: 'Tapis et selle' },
  { id: 'bonnet', icon: '🧢', title: 'Bonnet et bride' }, { id: 'tenue', icon: '👕', title: 'Tenue de la cavalière' },
  { id: 'cav', icon: '👧', title: 'Cavalier ou cavalière' }, { id: 'nom', icon: '✏️', title: 'Le nom du poney' }
];
const PX = 890, PW = 670, PY = 250; // zone des options (gauche, largeur, haut)
const HORSE_SCALE = 1.35;

export class StableScene extends Phaser.Scene {
  private world!: World;
  private rig!: HorseRig;
  private save!: SaveData;
  private tab: Tab = 'robe';
  private content: Phaser.GameObjects.GameObject[] = [];
  private tabBtns: Phaser.GameObjects.Container[] = [];
  private cy = 0;
  private baking = false; private again = false;
  private coinTxt!: Phaser.GameObjects.Text;
  private nameTxt!: Phaser.GameObjects.Text;
  private plate!: Phaser.GameObjects.Container;
  private modal: Phaser.GameObjects.GameObject[] = [];
  private gallop = false;

  constructor() { super('Stable'); }

  private get look(): HorseLook { return activeHorse(this.save).look; }
  private get rider(): RiderLook { return this.save.rider; }

  create() {
    this.save = loadSave();
    this.world = new World(this, this.save.time).build();
    this.add.rectangle(800, 450, 1600, 900, 0x2a1d52, 0.18).setDepth(15);

    this.rig = new HorseRig(this, 430, GROUND_Y - 168 * HORSE_SCALE, this.look, this.rider).setScale(HORSE_SCALE).setDepth(20);
    this.rig.stand = 1;
    const so = ORIGINS.get('i_shadow') ?? [0.5, 0.5];
    this.add.image(424, GROUND_Y + 8, 'i_shadow').setOrigin(so[0], so[1]).setScale(0.5 * 1.3).setDepth(19);

    // panneau des options
    panel(this, 1225, 497, 720, 570, 40);
    // en-tête
    button(this, { x: 105, y: 62, w: 130, h: 92, label: '◀', color: 0x8a5cd0, dark: 0x5a3a98, size: 54, onClick: () => { sfx.click(); this.scene.start('Box'); } });
    this.buildPlate();
    this.buildCoins();
    // tabs
    TABS.forEach((t, i) => {
      const b = button(this, { x: PX + 38 + i * 84, y: 190, w: 76, h: 76, label: t.icon, color: 0x8a5cd0, dark: 0x5a3a98, size: 40, onClick: () => { sfx.click(); this.tab = t.id; this.build(); } });
      b.setDepth(45); this.tabBtns.push(b);
    });
    // actions du bas
    button(this, { x: 250, y: 838, w: 300, h: 88, label: '▶ Galop', color: 0x3aa675, dark: 0x1f7450, size: 42, onClick: () => this.toggleGallop() }).setName('gallop');
    button(this, { x: 580, y: 838, w: 280, h: 88, label: '🎲 Surprise', color: 0x4a8fe0, dark: 0x2c5fa6, size: 40, onClick: () => this.surprise() });
    button(this, { x: 1390, y: 838, w: 330, h: 92, label: 'Terminé', color: 0xf2762e, dark: 0xb24a14, size: 52, onClick: () => { sfx.click(); this.scene.start('Box'); } });
    this.build();
  }

  update(t: number, dt: number) { this.world.update(dt, 0, t); this.rig.update(dt); }

  // =====================  en-tête  =====================
  private buildPlate() {
    const name = activeHorse(this.save).name;
    this.nameTxt?.destroy(); this.plate?.destroy();
    const t = this.add.text(0, -2, '🐴 ' + name + '  ✏️', { fontFamily: FONT, fontSize: '40px', fontStyle: '800', color: '#fff6dc' }).setOrigin(0.5).setStroke('#5a3322', 7);
    const w = Math.max(260, t.width + 56);
    const g = this.add.graphics().fillStyle(0x2a1d52, 0.3).fillRoundedRect(-w / 2, -30 + 8, w, 66, 20).fillStyle(0xb57a45, 1).fillRoundedRect(-w / 2, -30, w, 66, 20)
      .lineStyle(5, 0x6b4423, 1).strokeRoundedRect(-w / 2, -30, w, 66, 20).lineStyle(2, 0xe8b87a, 0.8).strokeRoundedRect(-w / 2 + 8, -22, w - 16, 50, 14);
    this.plate = this.add.container(190 + w / 2, 62, [g, t]).setDepth(30).setSize(w, 70).setInteractive({ useHandCursor: true });
    this.plate.on('pointerup', () => this.rename());
    this.nameTxt = t;
  }
  private buildCoins() {
    const g = this.add.graphics().setDepth(41).fillStyle(0x3b2a6b, 0.85).fillRoundedRect(1290, 36, 270, 70, 35).lineStyle(3, 0xffffff, 0.55).strokeRoundedRect(1290, 36, 270, 70, 35);
    const [ox, oy] = ORIGINS.get('i_coin') ?? [0.5, 0.5];
    this.add.image(1334, 71, 'i_coin').setOrigin(ox, oy).setScale(0.55).setDepth(42);
    this.coinTxt = this.add.text(1522, 71, String(this.save.coins), { fontFamily: FONT, fontSize: '44px', fontStyle: '800', color: '#ffe27a' }).setOrigin(1, 0.5).setDepth(42);
    void g;
  }

  // =====================  aperçu  =====================
  private persist() { writeSave(this.save); }
  private async refreshRig() {
    if (this.baking) { this.again = true; return; }
    this.baking = true;
    do { this.again = false; await this.rig.setLook(this.look, this.rider); } while (this.again);
    this.baking = false;
  }
  /** Modifie le poney ou la cavalière, enregistre, redessine l'aperçu et les options. */
  private edit(fn: (l: HorseLook, r: RiderLook) => void) {
    fn(this.look, this.rider);
    this.persist(); void this.refreshRig(); this.build();
    this.tweens.add({ targets: this.rig.root, y: this.rig.root.y - 12, yoyo: true, duration: 90 });
  }
  private toggleGallop() {
    this.gallop = !this.gallop; this.rig.stand = this.gallop ? 0 : 1; sfx.click();
    const b = this.children.getByName('gallop') as Phaser.GameObjects.Container;
    (b.list[1] as Phaser.GameObjects.Text).setText(this.gallop ? '⏸ Stop' : '▶ Galop');
  }
  private surprise() {
    sfx.click();
    const pickFree = <T,>(list: C.Choice<T>[]) => { const ok = list.filter((c) => C.isOwned(this.save, c.item)); return ok[Math.floor(Math.random() * ok.length)].value; };
    this.edit((l, r) => {
      l.robe = ROBE_IDS[Math.floor(Math.random() * ROBE_IDS.length)];
      l.face = C.FACES[Math.floor(Math.random() * 4)].id as HorseLook['face'];
      l.socks = [Math.random() < 0.4, Math.random() < 0.4, Math.random() < 0.4, Math.random() < 0.4];
      l.maneColor = pickFree(C.CRINS); l.tailColor = l.maneColor;
      l.tack.pad = pickFree(C.COLORS); l.tack.padTrim = pickFree(C.COLORS);
      const o = OUTFITS[Math.floor(Math.random() * OUTFITS.length)]; Object.assign(r, o.set);
    });
  }

  private async rename() {
    sfx.click();
    const n = await askName(activeHorse(this.save).name);
    if (n) { activeHorse(this.save).name = n; this.persist(); this.buildPlate(); this.build(); toast(this, 'Il s’appelle ' + n + ' !', 440); }
  }

  // =====================  panneau d'options  =====================
  private clear() { this.content.forEach((o) => o.destroy()); this.content = []; }
  private add_<T extends Phaser.GameObjects.GameObject>(o: T): T { this.content.push(o); return o; }

  private build() {
    this.clear();
    this.tabBtns.forEach((b, i) => { b.setAlpha(TABS[i].id === this.tab ? 1 : 0.6).setScale(TABS[i].id === this.tab ? 1.1 : 1); });
    const info = TABS.find((t) => t.id === this.tab)!;
    this.add_(label(this, PX + PW / 2, 252, info.title, 40, '#4a2d73', '800').setDepth(46));
    this.cy = 285;
    const L = this.look, R = this.rider;
    switch (this.tab) {
      case 'robe': this.tabRobe(L); break;
      case 'marques': this.tabMarques(L); break;
      case 'crins': this.tabCrins(L); break;
      case 'tapis': this.tabTapis(L); break;
      case 'bonnet': this.tabBonnet(L); break;
      case 'tenue': this.tabTenue(R); break;
      case 'cav': this.tabCav(R); break;
      case 'nom': this.tabNom(); break;
    }
  }

  private section(title: string) {
    this.add_(this.add.text(PX, this.cy, title, { fontFamily: FONT, fontSize: '28px', fontStyle: '700', color: '#7a2f5a' }).setOrigin(0, 0).setDepth(46));
    this.cy += 32;
  }

  /** Rangée de pastilles de couleur. `sel` dit laquelle est choisie, `pick` ce qui se passe au toucher. */
  private swatches<T>(list: C.Choice<T>[], sel: (c: C.Choice<T>) => boolean, pick: (c: C.Choice<T>) => void, size = 52, natColor?: string) {
    size = Math.min(size, 48);
    let x = PX, y = this.cy;
    for (const c of list) {
      if (x + size > PX + PW + 2) { x = PX; y += size + 12; }
      const owned = C.isOwned(this.save, c.item), on = sel(c);
      const cc = this.add.container(x + size / 2, y + size / 2).setDepth(47);
      const g = this.add.graphics();
      const col = c.swatch ? parseInt(c.swatch.slice(1), 16) : parseInt((natColor ?? '#cccccc').slice(1), 16);
      g.fillStyle(0x2a1d52, 0.25).fillCircle(0, 3, size / 2);
      g.fillStyle(col, 1).fillCircle(0, 0, size / 2 - 2);
      g.fillStyle(0xffffff, 0.28).fillEllipse(-size * 0.12, -size * 0.2, size * 0.5, size * 0.28);
      g.lineStyle(3, 0x4a2d73, 0.55).strokeCircle(0, 0, size / 2 - 2);
      if (!c.swatch) g.lineStyle(3, 0xffffff, 0.9).strokeCircle(0, 0, size / 2 - 9);
      cc.add(g);
      if (!c.swatch) cc.add(this.add.text(0, -1, '↺', { fontFamily: FONT, fontSize: Math.round(size * 0.55) + 'px', fontStyle: '800', color: '#ffffff' }).setOrigin(0.5).setStroke('#4a2d73', 4));
      if (on) { const r = this.add.graphics(); r.lineStyle(6, 0xf2762e, 1).strokeCircle(0, 0, size / 2 + 4); r.lineStyle(3, 0xffffff, 1).strokeCircle(0, 0, size / 2 - 1); cc.add(r); }
      if (!owned && c.item) {
        cc.add(this.add.graphics().fillStyle(0x2a1d52, 0.45).fillCircle(0, 0, size / 2 - 2));
        cc.add(this.add.text(0, -4, '🔒', { fontSize: Math.round(size * 0.42) + 'px' }).setOrigin(0.5));
        cc.add(this.add.text(0, size * 0.28, String(C.ITEM_PRICE[c.item]), { fontFamily: FONT, fontSize: '20px', fontStyle: '800', color: '#ffe27a' }).setOrigin(0.5).setStroke('#2a1d52', 5));
      }
      cc.setSize(size + 8, size + 8).setInteractive({ useHandCursor: true });
      cc.on('pointerup', () => void this.choose(c.item, () => pick(c)));
      this.add_(cc);
      x += size + 8;
    }
    this.cy = y + size + 10;
  }

  /** Rangée de boutons-textes. */
  private chips<T extends { id: string; label: string; item?: string }>(list: readonly T[], sel: (c: T) => boolean, pick: (c: T) => void, w = 150, h = 74, font = 26) {
    let x = PX, y = this.cy;
    for (const c of list) {
      if (x + w > PX + PW + 2) { x = PX; y += h + 10; }
      const owned = C.isOwned(this.save, c.item), on = sel(c);
      const cc = this.add.container(x + w / 2, y + h / 2).setDepth(47);
      const g = this.add.graphics();
      g.fillStyle(0x2a1d52, 0.25).fillRoundedRect(-w / 2, -h / 2 + 5, w, h, 22);
      g.fillStyle(on ? 0xf2762e : owned ? 0xffffff : 0xd9cfe6, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 22);
      g.lineStyle(on ? 5 : 3, on ? 0xb24a14 : 0x7a2f5a, on ? 1 : 0.55).strokeRoundedRect(-w / 2, -h / 2, w, h, 22);
      cc.add(g);
      cc.add(this.add.text(0, owned ? 0 : -(h > 60 ? 9 : 10), c.label, { fontFamily: FONT, fontSize: font + 'px', fontStyle: '800', color: on ? '#ffffff' : '#4a2d73', align: 'center', wordWrap: { width: w - 14 } }).setOrigin(0.5));
      if (!owned && c.item) cc.add(this.add.text(0, h / 2 - 15, '🔒 ' + C.ITEM_PRICE[c.item], { fontFamily: FONT, fontSize: '22px', fontStyle: '800', color: '#b27a00' }).setOrigin(0.5));
      cc.setSize(w, h).setInteractive({ useHandCursor: true });
      cc.on('pointerup', () => void this.choose(c.item, () => pick(c)));
      this.add_(cc);
      x += w + 10;
    }
    this.cy = y + h + 10;
  }

  // ---- les huit onglets ----
  private tabRobe(L: HorseLook) {
    this.section('Choisis la robe de ton poney');
    const list = ROBE_IDS.map((id) => ({ id, label: ROBES[id].label, value: id, swatch: ROBES[id].patches ? ROBES[id].patches! : ROBES[id].body }));
    // grosses pastilles avec leur nom dessous
    let x = PX + 6;
    for (const c of list) {
      const on = L.robe === c.id, size = 96, cc = this.add.container(x + size / 2, this.cy + size / 2 + 6).setDepth(47);
      const r = ROBES[c.id];
      const g = this.add.graphics();
      g.fillStyle(0x2a1d52, 0.25).fillCircle(0, 4, size / 2);
      g.fillStyle(parseInt(r.body.slice(1), 16), 1).fillCircle(0, 0, size / 2 - 2);
      if (r.patches) g.fillStyle(parseInt(r.patches.slice(1), 16), 1).fillEllipse(-14, -10, 44, 34).fillEllipse(18, 16, 34, 28);
      if (r.dapples) { g.lineStyle(3, parseInt(r.shade.slice(1), 16), 0.7); [[-16, -14], [10, -20], [18, 6], [-8, 12], [-24, 8]].forEach(([dx, dy]) => g.strokeCircle(dx, dy, 8)); }
      g.fillStyle(0xffffff, 0.28).fillEllipse(-12, -22, 46, 24);
      g.lineStyle(on ? 6 : 3, on ? 0xf2762e : 0x4a2d73, on ? 1 : 0.55).strokeCircle(0, 0, size / 2 + (on ? 3 : -2));
      cc.add(g);
      cc.setSize(size + 10, size + 10).setInteractive({ useHandCursor: true });
      cc.on('pointerup', () => { sfx.click(); this.edit((l) => { l.robe = c.id; }); });
      this.add_(cc);
      this.add_(this.add.text(x + size / 2, this.cy + size + 22, c.label, { fontFamily: FONT, fontSize: '26px', fontStyle: '800', color: on ? '#d1473f' : '#4a2d73', align: 'center', wordWrap: { width: 130 } }).setOrigin(0.5, 0).setDepth(47));
      x += 132;
    }
    this.cy += 210;
    this.add_(this.add.text(PX, this.cy, 'Alezan, bai, palomino, gris pommelé ou pie : ce sont les vraies robes des chevaux !', { fontFamily: FONT, fontSize: '26px', fontStyle: '600', color: '#7a5a99', wordWrap: { width: PW } }).setDepth(46));
  }

  private tabMarques(L: HorseLook) {
    this.section('Sur la tête');
    this.chips(C.FACES, (c) => L.face === c.id, (c) => { sfx.click(); this.edit((l) => { l.face = c.id as HorseLook['face']; }); }, 158, 64);
    this.section('Balzanes (les « chaussettes » blanches)');
    const legs = ['Avant\nproche', 'Avant\nloin', 'Arrière\nproche', 'Arrière\nloin'];
    this.chips(legs.map((t, i) => ({ id: String(i), label: t })), (c) => L.socks[+c.id], (c) => { sfx.click(); this.edit((l) => { l.socks[+c.id] = !l.socks[+c.id]; }); }, 158, 84, 25);
    this.section('Guêtres (protections des jambes)');
    const wraps = [{ id: 'none', label: 'Sans', value: null as string | null, item: undefined as string | undefined },
      ...[C.COLORS[0], C.COLORS[1], C.COLORS[6], C.COLORS[7], C.COLORS[4], C.COLORS[10]].map((c) => ({ ...c, item: 'wraps' as string | undefined }))];
    // « Sans » en bouton, puis couleurs
    this.chips([{ id: 'none', label: 'Sans' }], () => !L.wraps, () => { sfx.click(); this.edit((l) => { l.wraps = null; }); }, 110, 56, 24);
    this.cy -= 70;
    // les pastilles se placent à droite du bouton « Sans »
    const x0 = this.cy;
    void x0; void wraps;
    this.swatchesAt(PX + 124, this.cy, [C.COLORS[0], C.COLORS[1], C.COLORS[6], C.COLORS[7], C.COLORS[4], C.COLORS[10]].map((c) => ({ ...c, item: 'wraps' })), (c) => L.wraps === c.value, (c) => { sfx.click(); this.edit((l) => { l.wraps = c.value; }); });
  }
  private swatchesAt(x: number, y: number, list: C.Choice<string>[], sel: (c: C.Choice<string>) => boolean, pick: (c: C.Choice<string>) => void) {
    const saveCy = this.cy; this.cy = y;
    const before = PX; void before;
    // petite astuce : on dessine comme une rangée normale puis on décale
    const startCount = this.content.length;
    this.swatches(list, sel, pick, 52);
    for (let i = startCount; i < this.content.length; i++) (this.content[i] as unknown as Phaser.GameObjects.Container).x += x - PX;
    this.cy = Math.max(saveCy, y + 70);
  }

  private tabCrins(L: HorseLook) {
    const nat = ROBES[L.robe].mane;
    this.section('Crinière : couleur');
    this.swatches(C.CRINS, (c) => L.maneColor === c.value, (c) => { sfx.click(); this.edit((l) => { l.maneColor = c.value; }); }, 54, nat);
    this.section('Queue : couleur');
    this.swatches(C.CRINS, (c) => L.tailColor === c.value, (c) => { sfx.click(); this.edit((l) => { l.tailColor = c.value; }); }, 54, nat);
    this.section('Crinière : coiffure');
    this.chips(C.MANE_STYLES, (c) => L.maneStyle === c.id, (c) => { sfx.click(); this.edit((l) => { l.maneStyle = c.id; }); }, 150, 54, 24);
    this.section('Queue : coiffure');
    this.chips(C.TAIL_STYLES, (c) => L.tailStyle === c.id, (c) => { sfx.click(); this.edit((l) => { l.tailStyle = c.id; }); }, 150, 54, 24);
    this.section('Rubans des tresses');
    this.swatches(C.COLORS, (c) => L.ribbon === c.value, (c) => { sfx.click(); this.edit((l) => { l.ribbon = c.value; }); }, 52);
  }

  private tabTapis(L: HorseLook) {
    this.section('Tapis de selle : couleur');
    this.swatches(C.COLORS, (c) => L.tack.pad === c.value, (c) => { sfx.click(); this.edit((l) => { l.tack.pad = c.value; }); }, 52);
    this.section('Liseré et motifs');
    this.swatches(C.COLORS, (c) => L.tack.padTrim === c.value, (c) => { sfx.click(); this.edit((l) => { l.tack.padTrim = c.value; }); }, 52);
    this.section('Motif du tapis');
    this.chips(C.PAD_PATTERNS, (c) => L.padPattern === c.id, (c) => { sfx.click(); this.edit((l) => { l.padPattern = c.id; }); }, 158, 70);
    this.section('Selle (cuir)');
    this.swatches(C.LEATHERS, (c) => L.tack.saddle === c.value, (c) => { sfx.click(); this.edit((l) => { l.tack.saddle = c.value; }); }, 56);
  }

  private tabBonnet(L: HorseLook) {
    this.section('Bonnet pour les oreilles');
    this.chips(C.BONNETS, (c) => L.bonnet.style === c.id, (c) => { sfx.click(); this.edit((l) => { l.bonnet.style = c.id; }); }, 158, 70);
    this.section('Couleur du bonnet');
    this.swatches(C.COLORS, (c) => L.bonnet.color === c.value, (c) => { sfx.click(); this.edit((l) => { l.bonnet.color = c.value; if (l.bonnet.style === 'aucun' && C.isOwned(this.save, 'bonnet:uni')) l.bonnet.style = 'uni'; }); }, 52);
    this.section('Bordure et pompons');
    this.swatches(C.COLORS, (c) => L.bonnet.trim === c.value, (c) => { sfx.click(); this.edit((l) => { l.bonnet.trim = c.value; }); }, 52);
    this.section('Bride (cuir)');
    this.swatches(C.LEATHERS, (c) => L.tack.bridle === c.value, (c) => { sfx.click(); this.edit((l) => { l.tack.bridle = c.value; }); }, 52);
    this.section('Métal du mors');
    this.chips(C.METALS.map((m) => ({ id: m.id, label: m.label, value: m.value })), (c) => L.tack.metal === c.value, (c) => { sfx.click(); this.edit((l) => { l.tack.metal = c.value; }); }, 150, 56, 26);
  }

  private tabTenue(R: RiderLook) {
    this.section('Tenues toutes prêtes');
    this.swatches(OUTFITS.map((o) => ({ id: o.id, label: o.label, value: o.id, swatch: o.swatch })), (c) => R.jacket === OUTFITS.find((o) => o.id === c.id)!.set.jacket, (c) => { sfx.click(); this.edit((_l, r) => Object.assign(r, OUTFITS.find((o) => o.id === c.id)!.set)); }, 60);
    this.section('Veste');
    this.swatches(C.COLORS, (c) => R.jacket === c.value, (c) => { sfx.click(); this.edit((_l, r) => { r.jacket = c.value; }); }, 52);
    this.section('Bombe (casque)');
    this.swatches(C.COLORS, (c) => R.helmet === c.value, (c) => { sfx.click(); this.edit((_l, r) => { r.helmet = c.value; }); }, 52);
    this.section('Culotte');
    this.swatches(C.BREECHES, (c) => R.breeches === c.value, (c) => { sfx.click(); this.edit((_l, r) => { r.breeches = c.value; }); }, 56);
    this.section('Bottes');
    this.swatches(C.BOOTS, (c) => R.boots === c.value, (c) => { sfx.click(); this.edit((_l, r) => { r.boots = c.value; }); }, 56);
  }

  private tabCav(R: RiderLook) {
    this.section('Je suis…');
    this.chips(C.GENDERS, (c) => R.gender === c.id, (c) => { sfx.click(); this.edit((_l, r) => { r.gender = c.id; r.hairStyle = c.id === 'garcon' ? 'courts' : 'tresse'; }); }, 200, 60, 30);
    this.section('Couleur de peau');
    this.swatches(C.SKINS, (c) => R.skin === c.value, (c) => { sfx.click(); this.edit((_l, r) => { r.skin = c.value; }); }, 56);
    this.section('Couleur des cheveux');
    this.swatches(C.HAIRS, (c) => R.hair === c.value, (c) => { sfx.click(); this.edit((_l, r) => { r.hair = c.value; }); }, 56);
    this.section('Coiffure');
    this.chips(C.HAIR_STYLES.filter((h) => R.gender === 'fille' || h.id === 'courts' || h.id === 'queue'), (c) => R.hairStyle === c.id, (c) => { sfx.click(); this.edit((_l, r) => { r.hairStyle = c.id; }); }, 158, 76, 24);
    this.section('Liseré de la bombe');
    this.swatches(C.COLORS, (c) => R.helmetBand === c.value, (c) => { sfx.click(); this.edit((_l, r) => { r.helmetBand = c.value; }); }, 52);
  }

  private tabNom() {
    const name = activeHorse(this.save).name;
    this.add_(label(this, PX + PW / 2, 400, name, 110, '#d1473f', '800').setDepth(46).setStroke('#ffffff', 10));
    this.add_(button(this, { x: PX + PW / 2, y: 540, w: 460, h: 96, label: '✏️ Changer le nom', color: 0x3aa675, dark: 0x1f7450, size: 44, onClick: () => this.rename() }).setDepth(47));
    this.add_(button(this, { x: PX + PW / 2, y: 660, w: 460, h: 96, label: '🎲 Une idée de nom', color: 0x4a8fe0, dark: 0x2c5fa6, size: 44, onClick: () => {
      sfx.click();
      const cur = activeHorse(this.save).name;
      const choices = C.NAME_IDEAS.filter((n) => n !== cur);
      activeHorse(this.save).name = cleanName(choices[Math.floor(Math.random() * choices.length)]);
      this.persist(); this.buildPlate(); this.build();
    } }).setDepth(47));
    this.add_(this.add.text(PX + PW / 2, 745, 'Le nom reste dans ton appareil.', { fontFamily: FONT, fontSize: '24px', fontStyle: '600', color: '#7a5a99' }).setOrigin(0.5).setDepth(46));
  }

  // =====================  achats  =====================
  private async choose(item: string | undefined, apply: () => void) {
    if (this.modal.length) return;
    if (!C.isOwned(this.save, item)) {
      const ok = await this.askBuy(item!);
      if (!ok) return;
    }
    apply();
  }

  private askBuy(item: string): Promise<boolean> {
    return new Promise((resolve) => {
      sfx.click();
      const price = C.ITEM_PRICE[item], enough = this.save.coins >= price;
      const close = (v: boolean) => { this.modal.forEach((o) => o.destroy()); this.modal = []; resolve(v); };
      const dim = this.add.rectangle(800, 450, 1600, 900, 0x2a1d52, 0.7).setDepth(100).setInteractive();
      const p = panel(this, 800, 450, 820, 470, 101);
      const t = label(this, 800, 300, C.itemName[item], 62, '#4a2d73', '800').setDepth(102);
      const [ox, oy] = ORIGINS.get('i_coin') ?? [0.5, 0.5];
      const coin = this.add.image(690, 400, 'i_coin').setOrigin(ox, oy).setScale(0.8).setDepth(102);
      const pr = label(this, 790, 400, `${price}`, 76, '#b27a00', '800').setDepth(102);
      const sub = label(this, 800, 468, enough ? `Tu as ${this.save.coins} pièces.` : `Il te manque ${price - this.save.coins} pièces : gagne-en en jouant !`, 32, enough ? '#7a5a99' : '#d1473f').setDepth(102);
      const objs: Phaser.GameObjects.GameObject[] = [dim, p, t, coin, pr, sub];
      if (enough) {
        objs.push(button(this, { x: 600, y: 570, w: 320, h: 96, label: 'Acheter', color: 0x3aa675, dark: 0x1f7450, size: 48, onClick: () => {
          this.save.coins -= price; this.save.owned.push(item); this.persist(); sfx.coin(); this.coinTxt.setText(String(this.save.coins)); close(true);
        } }).setDepth(103), button(this, { x: 1000, y: 570, w: 320, h: 96, label: 'Non merci', color: 0x8a5cd0, dark: 0x5a3a98, size: 40, onClick: () => close(false) }).setDepth(103));
      } else {
        objs.push(button(this, { x: 800, y: 570, w: 360, h: 96, label: 'OK', color: 0x8a5cd0, dark: 0x5a3a98, size: 48, onClick: () => close(false) }).setDepth(103));
      }
      this.modal = objs;
    });
  }
}
void defaultLook;
