import Phaser from 'phaser';
import { bakeParts, pivotOrigin, Part, darken } from '../art/svg';
import { horseParts, HorseLook, RIG } from '../art/horse';
import { riderParts, RiderLook } from '../art/rider';

const S = 2; // les dessins sont faits en double définition : nets sur tablette
const D = Math.PI / 180;
type Box = Phaser.GameObjects.Container;
type Img = Phaser.GameObjects.Image;

function allParts(h: HorseLook, r: RiderLook): Record<string, Part> {
  const o: Record<string, Part> = {};
  const hp = horseParts(h), rp = riderParts(r);
  for (const k in hp) o['h_' + k] = hp[k];
  for (const k in rp) o['r_' + k] = rp[k];
  return o;
}

/** Le poney et sa cavalière, assemblés en calques. Un seul objet à placer et à animer. */
export class HorseRig {
  readonly root: Box;
  readonly reins: Phaser.GameObjects.Graphics;
  /** Vitesse du galop (1 = normal) */
  cadence = 1;
  private phase = 0;
  private origins: Record<string, [number, number]> = {};
  private imgs: Record<string, Img> = {};
  private b: Record<string, Box> = {};
  private blink = 2.5;
  private reinColor = 0x5a301c;
  private reinDark = 0x2a1208;

  constructor(private scene: Phaser.Scene, x: number, y: number, horse: HorseLook, rider: RiderLook) {
    const parts = allParts(horse, rider);
    for (const k in parts) this.origins[k] = pivotOrigin(parts[k]);
    this.setReinColor(horse.tack.bridle);
    this.root = scene.add.container(x, y);
    this.reins = scene.add.graphics();
    this.build();
  }

  /** Dessine (ou redessine) toutes les textures du poney et de la cavalière. */
  static async bake(scene: Phaser.Scene, horse: HorseLook, rider: RiderLook): Promise<void> {
    await bakeParts(scene, allParts(horse, rider), S, '');
  }

  async setLook(horse: HorseLook, rider: RiderLook): Promise<void> {
    await HorseRig.bake(this.scene, horse, rider);
    this.setReinColor(horse.tack.bridle);
    for (const k in this.imgs) this.imgs[k].setTexture(k);
  }

  private setReinColor(c: string) {
    this.reinColor = parseInt(c.slice(1), 16);
    this.reinDark = parseInt(darken(c, 0.5).slice(1), 16);
  }

  setDepth(d: number): this { this.root.setDepth(d); this.reins.setDepth(d + 0.1); return this; }
  setScale(s: number): this { this.root.setScale(s); return this; }
  get groundOffset(): number { return RIG.hoofToGround * this.root.scaleY; }

  // ---------- construction ----------
  private img(key: string, parent: Box): Img {
    const [ox, oy] = this.origins[key];
    const im = this.scene.add.image(0, 0, key).setOrigin(ox, oy).setScale(1 / S);
    this.imgs[key] = im; parent.add(im);
    return im;
  }
  private box(name: string, parent: Box, x: number, y: number): Box {
    const c = this.scene.add.container(x, y);
    this.b[name] = c; parent.add(c);
    return c;
  }
  private leg(name: string, up: string, low: string, parent: Box, at: [number, number], len: number) {
    const u = this.box(name, parent, at[0], at[1]);
    this.img(up, u);
    const l = this.box(name + 'L', u, 0, len);
    this.img(low, l);
  }

  private build() {
    const body = this.box('body', this.root, 0, 0);
    const tail = this.box('tail', body, ...RIG.tailPivot); this.img('h_tail', tail);
    this.leg('hindFar', 'h_hindUpperFar', 'h_hindLowerFar', body, RIG.hindHip, RIG.hindLen);
    this.leg('foreFar', 'h_foreUpperFar', 'h_foreLowerFar', body, RIG.foreShoulder, RIG.foreLen);
    this.img('h_body', body);
    this.img('h_pad', body);
    this.img('h_saddle', body);
    const mane = this.box('mane', body, ...RIG.manePivot); mane.setScale(1.22); this.img('h_mane', mane);
    const head = this.box('head', body, ...RIG.headPivot); head.setScale(1.06);
    const eF = this.box('earFar', head, ...RIG.earFar); this.img('h_earFar', eF); eF.setScale(0.9);
    this.img('h_head', head);
    const eye = this.box('eye', head, ...RIG.eyeOnHead); this.img('h_eye', eye); eye.setScale(0.85);
    const lid = this.box('lid', head, ...RIG.eyeOnHead); this.img('h_lid', lid); lid.setAlpha(0); lid.setScale(0.85);
    this.img('h_bridle', head);
    this.img('h_forelock', head);
    const eN = this.box('earNear', head, ...RIG.earNear); this.img('h_earNear', eN); eN.setScale(0.9);
    this.leg('hindNear', 'h_hindUpperNear', 'h_hindLowerNear', body, RIG.hindHip, RIG.hindLen);
    this.leg('foreNear', 'h_foreUpperNear', 'h_foreLowerNear', body, RIG.foreShoulder, RIG.foreLen);

    // cavalière : hanche posée sur la selle
    const rider = this.box('rider', body, -10, -62);
    const torso = this.box('torso', rider, 0, 0);
    this.img('r_torso', torso);
    const arm = this.box('arm', torso, 20, -58); this.img('r_arm', arm);
    const rh = this.box('rhead', torso, 24, -76);
    const braid = this.box('braid', rh, -17, -44); this.img('r_braid', braid);
    this.img('r_head', rh);
    this.img('r_leg', rider);
    this.root.add(this.reins); // les rênes vivent dans le même repère que le poney
  }

  // ---------- animation ----------
  /** 0 = au galop, 1 = en plein saut (jambes repliées) */
  jump = 0;
  /** 0 = galop, 1 = à l'arrêt */
  stand = 0;
  /** inclinaison du corps en degrés (négatif = nez en haut) */
  pitch = 0;
  private J = 0; private S = 0; private clock = 0;

  /** Le temps d'un pas de galop (en phase). Utile pour synchroniser les bruits de sabots. */
  get gallopPhase(): number { return this.phase; }

  update(dtMs: number): void {
    const dt = dtMs / 1000;
    this.clock += dt;
    const k = Math.min(1, dt * 14);
    this.J += (this.jump - this.J) * k;
    this.S += (this.stand - this.S) * k;
    const th = (this.phase += dt * 2.7 * Math.PI * (1 - this.S) * this.cadence);
    const s = Math.sin, c = Math.cos, b = this.b;
    const J = this.J, S = this.S;
    const mix = (g: number, j: number, st: number) => { const v = g + (j - g) * J; return v + (st - v) * S; };

    b.body.y = mix(-7 * s(th + 2.2), -2, 1.2 * s(this.clock * 2.2));
    b.body.rotation = (mix(2.4 * s(th + 0.9), 0, 0) + this.pitch) * D;

    const swing = (name: string, ph: number, amp: number, off: number, fold: number, jUp: number, jLow: number, sUp: number) => {
      const a = th + ph;
      b[name].rotation = mix(off + amp * s(a), jUp, sUp) * D;
      b[name + 'L'].rotation = mix(4 + fold * Math.pow(Math.max(0, -c(a)), 1.2), jLow, 4) * D;
    };
    swing('hindNear', 0.0, 32, 6, 64, 26, 70, 2);
    swing('hindFar', 0.75, 32, 6, 64, 36, 80, -3);
    swing('foreFar', 3.0, 38, 0, 78, -44, 112, 4);
    swing('foreNear', 3.75, 38, 0, 78, -36, 100, -5);

    b.head.rotation = mix(-5 + 6 * s(th + 2.0), 6, -2 + 1.5 * s(this.clock * 1.3)) * D;
    b.mane.rotation = mix(1 + 3 * s(th + 2.6), 4, 0) * D;
    b.tail.rotation = mix(-3 + 8 * s(th - 0.9), 14, 1 + 2 * s(this.clock * 1.7)) * D;
    b.earNear.rotation = (-6 + 7 * s(2 * th + 0.3) * (1 - S) + 3 * S * s(this.clock * 0.9)) * D;
    b.earFar.rotation = (-14 + 7 * s(2 * th + 1.5) * (1 - S)) * D;
    b.torso.rotation = mix(-1 + 3 * s(th + 1.4), 15, 0) * D;
    b.rhead.rotation = mix(-2 + 2 * s(th + 2.0), -4, 0) * D;
    b.braid.rotation = mix(-6 + 14 * s(th - 0.5), -22, -2 + 3 * s(this.clock * 1.5)) * D;
    b.arm.rotation = mix(3 * s(th + 2.2), -8, 0) * D;
    b.rider.y = mix(-62 + 3 * s(2 * th + 0.5), -64, -62);

    this.blink -= dt;
    if (this.blink < 0) { b.lid.setAlpha(1); if (this.blink < -0.13) { b.lid.setAlpha(0); this.blink = 2.2 + Math.random() * 3; } }

    this.drawReins();
  }

  private drawReins() {
    const m = new Phaser.GameObjects.Components.TransformMatrix();
    const rootInv = this.root.getWorldTransformMatrix(m).invert();
    const pt = (box: Box, x: number, y: number) => {
      const p = box.getWorldTransformMatrix().transformPoint(x, y);
      return rootInv.transformPoint(p.x, p.y);
    };
    // la matrice `m` est réutilisée : on la recopie avant chaque usage
    const bit = pt(this.b.head, RIG.bitOnHead[0], RIG.bitOnHead[1]);
    const bx = bit.x, by = bit.y;
    const hand = pt(this.b.arm, 47, 34);
    const g = this.reins; g.clear();
    const mx = (bx + hand.x) / 2, my = (by + hand.y) / 2 + 14;
    const pts: [number, number][] = [[bx, by]];
    for (let i = 1; i <= 12; i++) {
      const t = i / 12, u = 1 - t;
      pts.push([u * u * bx + 2 * u * t * mx + t * t * hand.x, u * u * by + 2 * u * t * my + t * t * hand.y]);
    }
    // un fin contour foncé, puis le cuir : la rêne reste lisible sur toutes les robes
    for (const [w, c] of [[4.6, this.reinDark], [2.6, this.reinColor]] as const) {
      g.lineStyle(w, c, 1);
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.strokePath();
    }
  }
}


