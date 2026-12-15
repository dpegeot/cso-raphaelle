import Phaser from 'phaser';
import { bakeParts, ORIGINS, Part } from '../art/svg';
import * as F from '../art/fences';
import { FenceDef, PX_PER_CM, Course } from './courses';

const S = 2;
type Img = Phaser.GameObjects.Image;

export interface Plane {
  dx: number;          // position dans le sens de la course (oxer : plan arrière)
  H: number;           // hauteur de la barre du haut (px)
  nextH: number;       // hauteur restante une fois la barre tombée
  top: Img;
  down: boolean;
  cleared: boolean;
  solid?: boolean;     // obstacle plein (tronc, haie, talus) : il ne tombe pas, il fait « mal »
  fall?: { y: number; x: number; vy: number; vx: number; r: number; vr: number; rest: boolean };
}

/** Largeur d'un fossé ou d'une mare, longueur d'un talus (px). */
export function fenceSpanPx(def: FenceDef, factor: number): number {
  return def.type === 'bank' ? Math.round(130 * PX_PER_CM * factor) : Math.round(def.cm * factor * PX_PER_CM);
}

export function fenceHeightPx(def: FenceDef, factor: number): number {
  // un oxer (deux barres) est un peu plus bas qu'un vertical : plus large, donc plus dur à franchir
  return Math.round(def.cm * factor * PX_PER_CM * (def.type === 'oxer' ? 0.9 : 1));
}

/** Dessine les textures nécessaires pour un parcours (une seule fois par hauteur / couleur). */
export async function bakeFences(scene: Phaser.Scene, course: Course, factor: number): Promise<void> {
  const parts: Record<string, Part> = {};
  const need = (key: string, make: () => Part) => { if (!scene.textures.exists('f_' + key) && !parts[key]) parts[key] = make(); };
  need('flowers', F.flowersPart);
  need('finishBack', F.finishBackPart);
  need('finishFront', F.finishFrontPart);
  course.fences.forEach((d, i) => {
    const sc = d.scheme ?? i % F.SCHEMES.length, s = F.SCHEMES[sc], H = fenceHeightPx(d, factor);
    need(`sign${sc}`, () => F.signPart(s));
    if (d.type === 'log') { need(`log${H}`, () => F.logPart(H)); return; }
    if (d.type === 'hedge') { need(`hedge${H}`, () => F.hedgePart(H)); return; }
    if (d.type === 'ditch') { const W = fenceSpanPx(d, factor); need(`ditch${W}`, () => F.ditchPart(W)); return; }
    if (d.type === 'water') { const W = fenceSpanPx(d, factor); need(`water${W}`, () => F.waterPart(W)); return; }
    if (d.type === 'bank') { const L = fenceSpanPx(d, factor); need(`bank${H}_${L}`, () => F.bankPart(H, L)); return; }
    need(`rail${sc}`, () => F.railPart(s));
    need(`post${sc}_${H}`, () => F.postPart(s, H));
    if (d.type === 'oxer') need(`post${sc}_${H + 6}`, () => F.postPart(s, H + 6));
    if (d.type === 'planks') need(`planks${sc}_${Math.round(H * 0.42)}`, () => F.planksPart(s, Math.round(H * 0.42)));
  });
  if (Object.keys(parts).length) await bakeParts(scene, parts, S, 'f_');
}

/** Un obstacle complet : une ou deux « plans » (oxer), avec leurs montants, barres, planches et fleurs. */
export class Fence {
  readonly back: Phaser.GameObjects.Container;
  readonly front: Phaser.GameObjects.Container;
  readonly planes: Plane[] = [];
  readonly depth: number;
  readonly span: number;      // fossé / eau : largeur à survoler (px)
  readonly floorH: number;    // talus : hauteur du dessus (px)
  readonly aim: number;       // où le saut doit culminer, par rapport au début de l'obstacle
  laneOk = false; guided = false;
  hit = false;                // fossé : déjà puni
  resolved = false;
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene, readonly def: FenceDef, readonly index: number, readonly x: number, factor: number, groundY: number) {
    this.scene = scene;
    const sc = def.scheme ?? index % F.SCHEMES.length;
    const H = fenceHeightPx(def, factor);
    this.back = scene.add.container(0, groundY).setDepth(8);
    this.front = scene.add.container(0, groundY).setDepth(12);
    const cross = def.type === 'log' || def.type === 'hedge' || def.type === 'ditch' || def.type === 'water' || def.type === 'bank';
    this.span = def.type === 'ditch' || def.type === 'water' ? fenceSpanPx(def, factor) : 0;
    this.floorH = def.type === 'bank' ? H : 0;
    this.depth = def.type === 'oxer' ? 90 : def.type === 'bank' ? fenceSpanPx(def, factor) : this.span;
    this.aim = def.type === 'bank' ? -15 : this.span ? this.span / 2 : this.depth / 2 + 8;

    const add = (parent: Phaser.GameObjects.Container, key: string, x: number, y: number) => {
      const k = 'f_' + key;
      const [ox, oy] = ORIGINS.get(k) ?? [0.5, 0.5];
      const im = scene.add.image(x, y, k).setOrigin(ox, oy).setScale(1 / S);
      parent.add(im);
      return im;
    };

    if (cross) { this.buildCross(def, sc, H, add); return; }
    const dxs = def.type === 'oxer' ? [0, this.depth] : [0];
    dxs.forEach((dx, pi) => {
      const Hp = def.type === 'oxer' && pi === 1 ? H + 6 : H;
      // montants : loin derrière le cheval, près devant
      add(this.back, `post${sc}_${Hp}`, F.FAR.x + dx, F.FAR.y);
      add(this.front, `post${sc}_${Hp}`, F.NEAR.x + dx, F.NEAR.y);
      let rails: number[];
      let nextH: number;
      if (def.type === 'planks') {
        const ph = Math.round(H * 0.42);
        add(this.back, `planks${sc}_${ph}`, dx, -Math.round(H * 0.3));
        rails = [Hp];
        nextH = Math.round(H * 0.72);
      } else if (def.type === 'oxer') {
        rails = [Hp, Math.round(Hp * 0.62)];
        nextH = Math.round(Hp * 0.62);
      } else {
        rails = [Hp, Math.round(Hp * 0.68), Math.round(Hp * 0.36)];
        nextH = Math.round(Hp * 0.68);
      }
      let top!: Img;
      rails.forEach((h, i) => { const r = add(this.back, `rail${sc}`, dx, -h); if (i === 0) top = r; });
      this.planes.push({ dx, H: Hp, nextH, top, down: false, cleared: false });
    });
    add(this.front, 'flowers', -4 + (def.type === 'oxer' ? this.depth / 2 : 0), 40).setScale(1.25 / S);
    // panneau numéroté sur le montant
    const sign = add(this.front, `sign${sc}`, F.NEAR.x, F.NEAR.y - Math.round(H * 0.5));
    sign.setScale(1.1 / S);
    this.front.add(scene.add.text(F.NEAR.x, F.NEAR.y - Math.round(H * 0.5) + 1, String(index + 1), { fontFamily: '"Baloo 2", sans-serif', fontSize: '30px', fontStyle: '800', color: '#3b2a6b' }).setOrigin(0.5));
  }

  private buildCross(def: FenceDef, sc: number, H: number, add: (p: Phaser.GameObjects.Container, key: string, x: number, y: number) => Img) {
    const sg = this.scene.add.graphics(); this.front.add(sg);
    const sign = (x: number, y: number) => {
      add(this.front, `sign${sc}`, x, y).setScale(1.1 / S);
      this.front.add(this.scene.add.text(x, y + 1, String(this.index + 1), { fontFamily: '"Baloo 2", sans-serif', fontSize: '30px', fontStyle: '800', color: '#3b2a6b' }).setOrigin(0.5));
    };
    const pole = (x: number, y: number, h: number) => { sg.lineStyle(6, 0x6b4423, 1).lineBetween(x, y, x, y - h); sg.lineStyle(2, 0xd9a96a, 0.8).lineBetween(x - 1, y, x - 1, y - h); };
    if (def.type === 'log' || def.type === 'hedge') {
      add(this.back, `${def.type}${H}`, 0, 0);
      this.planes.push({ dx: 0, H, nextH: H, top: this.back.list[0] as Img, down: false, cleared: false, solid: true });
      pole(F.NEAR.x - 22, F.NEAR.y + 6, 70); sign(F.NEAR.x - 22, F.NEAR.y - 66);
      add(this.front, 'flowers', -4, 40).setScale(1.25 / S);
    } else if (def.type === 'bank') {
      const L = this.depth;
      add(this.back, `bank${H}_${L}`, 0, 8);
      this.planes.push({ dx: 0, H, nextH: H, top: this.back.list[0] as Img, down: false, cleared: false, solid: true });
      pole(-34, 30, 80); sign(-34, -52);
    } else {
      add(this.back, `${def.type}${this.span}`, 0, 8);
      pole(-30, 24, 74); sign(-30, -52);
    }
  }

  /** Secoue un obstacle plein qu'on a heurté. */
  bump(p: Plane): void {
    if (p.down) return;
    p.down = true;
    this.scene.tweens.add({ targets: this.back, angle: { from: 0, to: -1.5 }, yoyo: true, duration: 80, repeat: 1 });
  }

  /** Hauteur à franchir pour un plan (0 si plus rien à franchir). */
  planeH(p: Plane): number { return p.down ? p.nextH : p.H; }

  knock(p: Plane): void {
    if (p.solid) { this.bump(p); return; }
    if (p.down) return;
    p.down = true;
    p.fall = { y: p.top.y, x: p.top.x, vy: -240, vx: 160, r: 0, vr: 2.4, rest: false };
  }

  setScreenX(sx: number): void { this.back.x = sx; this.front.x = sx; }
  /** Profondeur : décale et grossit l'obstacle selon sa voie (loin / milieu / près de la caméra). */
  setDepthLane(dy: number, sc: number, groundY: number): void { this.back.y = this.front.y = groundY + dy; this.back.setScale(sc); this.front.setScale(sc); }

  update(dt: number): void {
    for (const p of this.planes) {
      const f = p.fall; if (!f || f.rest) continue;
      f.vy += 2400 * dt; f.y += f.vy * dt; f.x += f.vx * dt; f.r += f.vr * dt;
      f.vx *= 0.985;
      if (f.y >= -5) {
        f.y = -5;
        if (Math.abs(f.vy) > 260) { f.vy *= -0.32; f.vr *= 0.5; } else { f.rest = true; f.vy = 0; f.vr = 0; f.r = Math.round(f.r / 3.14) * 3.14; }
      }
      p.top.setPosition(f.x, f.y).setRotation(f.r);
    }
  }

  destroy(): void { this.back.destroy(); this.front.destroy(); }
}
