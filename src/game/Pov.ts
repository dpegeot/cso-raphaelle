import Phaser from 'phaser';
import { PALETTES, TimeId } from '../art/palette';
import { ROBES, HorseLook } from '../art/horse';
import * as F from '../art/fences';
import { Fence } from './Fence';
import { Track } from './track';

/**
 * Vue « cavalier » : on voit le parcours depuis le dos du poney, en 3D simulée (comme les anciens jeux de course).
 * Rien ne change dans les règles : c'est seulement une autre façon de dessiner la même course.
 */
const W = 1600, H = 900;
const HOR = 330;       // ligne d'horizon (y à l'écran)
const EYE = 215;       // hauteur des yeux de la cavalière (px du jeu)
const FOC = 640;       // « zoom » de la caméra
const Z0 = 70;         // distance de la caméra à l'écran
const LANE = 150;      // largeur d'une voie (px du jeu)

export interface PovState {
  dist: number; off: number; h: number; speed: number; phase: number; pitch: number; endX: number; halfLanes: number;
  fences: Fence[]; track: Track; ideal: number | null; stand: number; yaw: number;
}

type G = Phaser.GameObjects.Graphics;
type PX = (z: number, l: number) => number;
type PY = (z: number, y: number) => number;
type Lat = (d: number, k?: number) => number;

const hex = (c: string) => Phaser.Display.Color.HexStringToColor(c).color;
const mixc = (a: string, b: string, t: number) => { const A = Phaser.Display.Color.HexStringToColor(a), B = Phaser.Display.Color.HexStringToColor(b); return Phaser.Display.Color.GetColor(A.red + (B.red - A.red) * t, A.green + (B.green - A.green) * t, A.blue + (B.blue - A.blue) * t); };

export class PovView {
  private g: G;
  private arrive: Phaser.GameObjects.Text;
  private P: typeof PALETTES[TimeId];
  private coat: string; private mane: string;
  private nums: Phaser.GameObjects.Text[] = [];
  private numUsed = 0;
  private yawS = 0;
  constructor(private scene: Phaser.Scene, time: TimeId, look: HorseLook) {
    this.g = scene.add.graphics().setDepth(20);
    this.P = PALETTES[time];
    const r = ROBES[look.robe];
    this.coat = r.body; this.mane = look.maneColor ?? r.mane;
    this.arrive = scene.add.text(0, 0, 'ARRIVÉE', { fontFamily: '"Baloo 2", sans-serif', fontSize: '60px', fontStyle: '800', color: '#ffffff' }).setOrigin(0.5).setDepth(21).setStroke('#b02a2a', 10).setVisible(false);
  }
  destroy() { this.g.destroy(); this.arrive.destroy(); this.nums.forEach((n) => n.destroy()); }

  draw(s: PovState) {
    const g = this.g; g.clear();
    this.numUsed = 0;
    const P = this.P;
    const eye = EYE + Math.max(0, s.h) * 0.8;
    const bob = Math.sin(s.phase * 3) * (s.speed > 80 && s.h < 2 ? 5 : 0);
    const hor = HOR + bob * 0.6;
    // le poney tourne : la caméra se tourne dans le sens où il va (le décor glisse de l'autre côté)
    const yw = Number.isFinite(s.yaw) ? Math.max(-0.0075, Math.min(0.0075, s.yaw)) : 0;
    this.yawS += (yw - this.yawS) * 0.12;
    const yk = this.yawS * LANE * 0.55;
    const camLat = (s.track(s.dist) + (Number.isFinite(s.off) ? s.off : 0)) * LANE;
    const latOf: Lat = (d, k = 0) => (s.track(d) + k) * LANE - camLat;
    const sc = (z: number) => FOC / (z + Z0);
    const X: PX = (z, lat) => W / 2 + (lat - yk * z) * sc(z);
    const Y: PY = (z, y) => hor + (eye - y) * sc(z);
    const poly = (col: number, a: number, pts: [number, number][]) => { g.fillStyle(col, a).fillPoints(pts.map(([x, y]) => ({ x, y })), true); };

    // ---- ciel ----
    const sky = P.sky;
    for (let i = 0; i < 18; i++) {
      const t = i / 17, y0 = (hor + 20) * (i / 18), y1 = (hor + 20) * ((i + 1) / 18) + 1;
      let k = 0; while (k < sky.length - 2 && t > sky[k + 1][0]) k++;
      const a = sky[k], b = sky[k + 1], u = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])));
      g.fillStyle(mixc(a[1], b[1], u), 1).fillRect(0, y0, W, y1 - y0);
    }
    if (P.sun) { const sy = Math.min(hor - 40, P.sunY - 120); g.fillStyle(hex(P.glow), 0.35).fillCircle(P.sunX, sy, 120).fillStyle(hex(P.sun), 1).fillCircle(P.sunX, sy, 62); }
    // collines lointaines (elles glissent doucement quand la piste tourne)
    const hill = (col: string, rim: string, base: number, amp: number, k: number, par: number) => {
      const pts: [number, number][] = [[0, hor + 4]];
      for (let x = 0; x <= W; x += 40) pts.push([x, hor - base - amp * (0.5 + 0.5 * Math.sin((x - camLat * par + yk * 700) * k + base)) - amp * 0.4 * Math.sin((x - camLat * par + yk * 700) * k * 2.3)]);
      pts.push([W, hor + 4]);
      poly(hex(col), 1, pts);
      g.lineStyle(3, hex(rim), 0.6);
      for (let i = 1; i < pts.length - 2; i++) g.lineBetween(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    };
    hill(P.far[0], P.farRim, 40, 70, 0.0042, 0.05);
    hill(P.mid[0], P.midRim, 12, 40, 0.0075, 0.12);

    // ---- sol : herbe rayée + piste de sable qui tourne ----
    g.fillStyle(hex(P.ground[1]), 1).fillRect(0, hor, W, H - hor);
    const hw = s.halfLanes * LANE;
    for (let y = hor + 3; y < H; y += y < hor + 60 ? 3 : 6) {
      const sy = (y - hor) / eye; if (sy <= 0.002) continue;
      const z = FOC / sy - Z0, d = s.dist + z, rh = y < hor + 60 ? 3 : 6;
      const stripe = Math.floor(d / 260) % 2 === 0;
      g.fillStyle(hex(stripe ? P.ground[0] : P.ground[2]), 1).fillRect(0, y, W, rh + 1);
      const cl = latOf(d) - yk * z, xl = W / 2 + (cl - hw) * sy, xr = W / 2 + (cl + hw) * sy, bw = 10 * sy;
      g.fillStyle(mixc('#d9b878', '#bf9a5a', stripe ? 0 : 0.35), 1).fillRect(xl, y, xr - xl, rh + 1);
      g.fillStyle(0xffffff, 0.95).fillRect(xl - bw, y, bw, rh + 1).fillRect(xr, y, bw, rh + 1);
    }

    // ---- éléments en profondeur : arbres, obstacles, arrivée ----
    type It = { z: number; fn: () => void };
    const items: It[] = [];
    const zMax = 2700;
    for (let d = Math.ceil((s.dist - 40) / 520) * 520; d < s.dist + zMax; d += 520) {
      const z = d - s.dist; if (z + Z0 < 40) continue;
      for (const side of [-1, 1]) {
        const k = side * (s.halfLanes + 1.5 + ((d / 520 + (side > 0 ? 3 : 0)) % 3) * 0.55);
        items.push({ z, fn: () => this.tree(g, X(z, latOf(d, 0) + k * LANE), Y(z, 0), sc(z), d) });
      }
    }
    for (const f of s.fences) {
      const z = f.x - s.dist; if (z + Z0 < 40 || z > zMax) continue;
      items.push({ z: z + (f.def.type === 'oxer' ? 90 : 0), fn: () => this.fence(g, f, z, s, latOf, X, Y, sc) });
    }
    const ze = s.endX - s.dist;
    if (ze + Z0 > 40 && ze < zMax) items.push({ z: ze, fn: () => this.gate(g, ze, s, latOf, X, Y, sc) });
    if (s.ideal !== null) {
      const z = s.ideal - s.dist;
      if (z > 40 && z < 1100) items.push({ z: z + 5, fn: () => {
        const l = latOf(s.dist + z), w = 0.9 * LANE, a = 0.35 + 0.15 * Math.sin(this.scene.time.now / 120);
        poly(0xffe27a, a, [[X(z, l - w), Y(z, 0)], [X(z, l + w), Y(z, 0)], [X(z + 40, l + w), Y(z + 40, 0)], [X(z + 40, l - w), Y(z + 40, 0)]]);
      } });
    }
    items.sort((a, b) => b.z - a.z);
    for (const it of items) it.fn();
    if (ze + Z0 > 40 && ze < zMax && sc(ze) > 0.2) this.arrive.setPosition(X(ze, latOf(s.endX)), Y(ze, 300) + 32 * sc(ze)).setScale(Math.min(1.6, sc(ze) * 0.9)).setVisible(true);
    else this.arrive.setVisible(false);
    for (let i = this.numUsed; i < this.nums.length; i++) this.nums[i].setVisible(false);

    // ---- premier plan : encolure, crinière, oreilles, mains ----
    this.foreground(g, s, bob);
  }

  private tree(g: G, x: number, y: number, k: number, d: number) {
    if (x < -300 || x > W + 300) return;
    const P = this.P, big = 0.85 + ((d / 520) % 3) * 0.18;
    g.fillStyle(0x5a3a22, 1).fillRect(x - 11 * k * big, y - 120 * k * big, 22 * k * big, 120 * k * big);
    g.fillStyle(hex(P.tree[0]), 1).fillEllipse(x, y - 190 * k * big, 170 * k * big, 150 * k * big);
    g.fillStyle(hex(P.tree[1]), 1).fillEllipse(x - 18 * k * big, y - 205 * k * big, 120 * k * big, 100 * k * big);
  }

  /** Barre rayée vue de face, par tranches de couleurs alternées. */
  private bar(g: G, z: number, l0: number, l1: number, hgt: number, thick: number, a: string, b: string, X: PX, Y: PY, k: number) {
    const n = Math.max(2, Math.round((l1 - l0) / 55));
    const yt = Y(z, hgt + thick / 2), yb = Y(z, hgt - thick / 2), hh = Math.max(2, yb - yt);
    for (let i = 0; i < n; i++) {
      const x0 = X(z, l0 + ((l1 - l0) * i) / n), x1 = X(z, l0 + ((l1 - l0) * (i + 1)) / n);
      g.fillStyle(hex(i % 2 ? b : a), 1).fillRect(x0, yt, x1 - x0 + 0.5, hh);
    }
    g.lineStyle(Math.max(1, 2 * k), 0x3b2a6b, 0.35).strokeRect(X(z, l0), yt, X(z, l1) - X(z, l0), hh);
  }

  private fence(g: G, f: Fence, z: number, s: PovState, latOf: Lat, X: PX, Y: PY, sc: (z: number) => number) {
    const def = f.def, t = def.type, scheme = F.SCHEMES[def.scheme ?? f.index % F.SCHEMES.length];
    const k = sc(z), wide = def.lane === undefined;
    const cl = latOf(f.x, wide ? 0 : def.lane! - 1);
    const hw = wide ? s.halfLanes * LANE - 14 : LANE * 0.46;
    const l0 = cl - hw, l1 = cl + hw;
    const quad = (col: number, a: number, za: number, zb: number, y: number) => { g.fillStyle(col, a).fillPoints([{ x: X(za, l0), y: Y(za, y) }, { x: X(za, l1), y: Y(za, y) }, { x: X(zb, l1), y: Y(zb, y) }, { x: X(zb, l0), y: Y(zb, y) }], true); };
    if (t === 'ditch') { quad(0x4b2f18, 1, z, z + f.span, 0); quad(0x2a180a, 1, z + f.span * 0.1, z + f.span * 0.9, 0); return; }
    if (t === 'water') { quad(0x4aa3e8, 1, z, z + f.span, 0); quad(0x9fdcff, 0.45, z + f.span * 0.2, z + f.span * 0.5, 0); return; }
    const Hh = f.planes[0] ? f.planes[0].H : 0;
    const rect = (col: number, za: number, y0: number, y1: number) => g.fillStyle(col, 1).fillRect(X(za, l0), Y(za, y1), X(za, l1) - X(za, l0), Y(za, y0) - Y(za, y1));
    if (t === 'bank') {
      const L = f.depth;
      quad(0x5fa050, 1, z, z + L, Hh);
      rect(0x9a6f33, z, 0, Hh); g.lineStyle(2, 0x5a3a18, 0.7).strokeRect(X(z, l0), Y(z, Hh), X(z, l1) - X(z, l0), Y(z, 0) - Y(z, Hh));
      return;
    }
    if (t === 'log') { rect(0x8a5a2b, z, 0, Hh); rect(0xb07a44, z, Hh * 0.62, Hh * 0.9); g.lineStyle(Math.max(1, 3 * k), 0x4e3016, 0.8).strokeRect(X(z, l0), Y(z, Hh), X(z, l1) - X(z, l0), Y(z, 0) - Y(z, Hh)); return; }
    if (t === 'hedge') {
      rect(0x2f7d32, z, 0, Hh); rect(0x4f9d45, z, Hh * 0.55, Hh);
      for (let i = 0; i < 9; i++) g.fillStyle(0x3f9040, 1).fillCircle(X(z, l0 + ((l1 - l0) * (i + 0.5)) / 9), Y(z, Hh), 32 * k);
      return;
    }
    // barres : montants + barres rayées (+ planches)
    for (const p of f.planes) {
      const zz = z + p.dx, hp = p.H, kk = sc(zz);
      for (const l of [l0, l1]) {
        g.fillStyle(hex(scheme.wood), 1).fillRect(X(zz, l) - 8 * kk, Y(zz, hp + 10), 16 * kk, Y(zz, 0) - Y(zz, hp + 10));
        g.fillStyle(0xffffff, 0.9).fillCircle(X(zz, l), Y(zz, hp + 12), 9 * kk);
      }
      const rails = t === 'planks' ? [hp] : t === 'oxer' ? [hp, hp * 0.62] : [hp, hp * 0.68, hp * 0.36];
      if (t === 'planks') {
        g.fillStyle(hex(scheme.a), 1).fillRect(X(zz, l0), Y(zz, hp * 0.51), X(zz, l1) - X(zz, l0), Y(zz, hp * 0.09) - Y(zz, hp * 0.51));
        g.fillStyle(hex(scheme.b), 1);
        for (let i = 0; i < 4; i++) g.fillRect(X(zz, l0 + ((l1 - l0) * (i + 0.5)) / 4) - 10 * kk, Y(zz, hp * 0.51), 20 * kk, Y(zz, hp * 0.09) - Y(zz, hp * 0.51));
      }
      rails.forEach((h, i) => {
        if (i === 0 && p.down) this.bar(g, zz - 12, l0 + 20, l1 - 20, 6, 14, scheme.a, scheme.b, X, Y, kk);
        else this.bar(g, zz, l0, l1, h, 16, scheme.a, scheme.b, X, Y, kk);
      });
    }
    // petit panneau numéroté à côté du montant de gauche
    const sx = X(z, l0 - 30), sy = Y(z, Hh * 0.6), r = 22 * k;
    g.fillStyle(0xffffff, 1).fillCircle(sx, sy, r).lineStyle(Math.max(2, 4 * k), 0x3b2a6b, 1).strokeCircle(sx, sy, r);
    let tx = this.nums[this.numUsed];
    if (!tx) { tx = this.scene.add.text(0, 0, '', { fontFamily: '"Baloo 2", sans-serif', fontSize: '32px', fontStyle: '800', color: '#3b2a6b' }).setOrigin(0.5).setDepth(20.5); this.nums.push(tx); }
    this.numUsed++;
    tx.setText(String(f.index + 1)).setPosition(sx, sy).setScale(Math.max(0.12, k * 0.8)).setVisible(true);
  }

  private gate(g: G, z: number, s: PovState, latOf: Lat, X: PX, Y: PY, sc: (z: number) => number) {
    const cl = latOf(s.endX), hw = s.halfLanes * LANE + 20, k = sc(z);
    for (const l of [cl - hw, cl + hw]) {
      g.fillStyle(0xffffff, 1).fillRect(X(z, l) - 12 * k, Y(z, 330), 24 * k, Y(z, 0) - Y(z, 330));
      g.fillStyle(0xd9433b, 1).fillRect(X(z, l) - 12 * k, Y(z, 250), 24 * k, 40 * k).fillRect(X(z, l) - 12 * k, Y(z, 120), 24 * k, 40 * k);
    }
    g.fillStyle(0xd9433b, 1).fillRect(X(z, cl - hw), Y(z, 330), X(z, cl + hw) - X(z, cl - hw), 70 * k);
    const n = 14, w = (hw * 2) / n;
    for (let i = 0; i < n; i++) g.fillStyle(i % 2 ? 0x222222 : 0xffffff, 1).fillRect(X(z, cl - hw + w * i), Y(z, 0) - 4 * k, w * k + 1, 8 * k);
  }

  private foreground(g: G, s: PovState, bob: number) {
    const coat = hex(this.coat), dark = mixc(this.coat, '#000000', 0.3), mane = hex(this.mane);
    const up = Math.max(0, s.h) * 0.25 + (s.stand > 0.5 ? 40 : 0);   // le poney relève la tête au saut
    const nod = bob * 1.5 - up * 0.5 + s.pitch * 1.2;
    const cy = 900 + nod;
    g.fillStyle(dark, 1).fillEllipse(800, cy + 120, 760, 480);
    g.fillStyle(coat, 1).fillEllipse(800, cy + 128, 740, 470);
    for (let i = 0; i < 9; i++) { const x = 650 + i * 37.5; g.fillStyle(mane, 1).fillEllipse(x, cy - 62 - 10 * Math.sin(i * 1.7 + s.phase * 4) - Math.abs(x - 800) * 0.05, 70, 64); }
    for (const sx of [-1, 1]) {
      const bx = 800 + sx * 78, by = cy - 70;
      g.fillStyle(dark, 1).fillTriangle(bx - 34, by + 18, bx + 34, by + 18, bx + sx * 12, by - 120);
      g.fillStyle(coat, 1).fillTriangle(bx - 28, by + 16, bx + 28, by + 16, bx + sx * 10, by - 105);
      g.fillStyle(0xf0a8a0, 0.8).fillTriangle(bx - 12, by + 12, bx + 12, by + 12, bx + sx * 8, by - 62);
    }
    const hy = 835 + nod * 0.4;
    g.lineStyle(7, 0x3b2a2a, 1);
    for (const x of [610, 990]) g.lineBetween(x, hy, 800 + (x < 800 ? -88 : 88), cy - 40);
    for (const x of [610, 990]) {
      g.fillStyle(0x2f6ea3, 1).fillRoundedRect(x - 36, hy + 6, 72, 120, 26);
      g.fillStyle(0xf3c9a5, 1).fillCircle(x, hy, 30);
      g.fillStyle(0xe0b48f, 1).fillCircle(x - 6, hy - 6, 7);
    }
  }
}
