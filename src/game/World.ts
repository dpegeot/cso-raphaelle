import Phaser from 'phaser';
import { bakeParts, pivotOrigin, Part } from '../art/svg';
import { PALETTES, TimeId } from '../art/palette';
import * as SC from '../art/scenery';

const { W, H, LAYERS } = SC;
type Img = Phaser.GameObjects.Image;

class Strip {
  private a: Img; private b: Img;
  off = 0;
  constructor(scene: Phaser.Scene, key: string, y: number, originY: number, scale: number, depth: number) {
    this.a = scene.add.image(0, y, key).setOrigin(0, originY).setScale(scale).setDepth(depth);
    this.b = scene.add.image(W, y, key).setOrigin(0, originY).setScale(scale).setDepth(depth);
  }
  retex(key: string) { this.a.setTexture(key); this.b.setTexture(key); }
  scroll(dx: number) {
    this.off = (this.off + dx) % W;
    this.a.x = -this.off; this.b.x = -this.off + W - 0.5; // léger recouvrement : pas de fil blanc
  }
}

/** Le décor complet (ciel, collines, prairie, premier plan) qui défile en parallaxe. */
export class World {
  private sky!: Img;
  private strips: Record<string, Strip> = {};
  private butter: { im: Img; x: number; y: number; sp: number; ph: number; fl: number }[] = [];
  time: TimeId;

  constructor(private scene: Phaser.Scene, time: TimeId) { this.time = time; }

  static async bake(scene: Phaser.Scene, time: TimeId): Promise<void> {
    const P = PALETTES[time];
    const one = (parts: Record<string, Part>, s: number) => bakeParts(scene, parts, s, 'bg_');
    await Promise.all([
      one({ sky: SC.skyPart(P), clouds: SC.cloudsPart(P) }, 1),
      one({ far: SC.farPart(P), mid: SC.midPart(P), near: SC.nearPart(P), ground: SC.groundPart(P), blades: SC.bladesPart(P) }, 1.5)
    ]);
  }
  static async bakeSprites(scene: Phaser.Scene): Promise<void> {
    await bakeParts(scene, {
      dust: SC.dustPart(),
      bf1: SC.butterflyPart('#59a8ee', '#c9ecff'),
      bf2: SC.butterflyPart('#ff9a3c', '#ffe0a0'),
      bf3: SC.butterflyPart('#ffffff', '#ffd9ec')
    }, 1, '');
  }

  build(): this {
    const s = this.scene, p = (k: string) => 'bg_' + k;
    this.sky = s.add.image(0, 0, p('sky')).setOrigin(0, 0).setDepth(0);
    this.strips.clouds = new Strip(s, p('clouds'), 40, 0, 1, 1);
    this.strips.far = new Strip(s, p('far'), LAYERS.far.bottom, 1, 1 / 1.5, 2);
    this.strips.mid = new Strip(s, p('mid'), LAYERS.mid.bottom, 1, 1 / 1.5, 3);
    this.strips.near = new Strip(s, p('near'), LAYERS.near.bottom, 1, 1 / 1.5, 4);
    this.strips.ground = new Strip(s, p('ground'), LAYERS.ground.top, 0, 1 / 1.5, 5);
    this.strips.blades = new Strip(s, p('blades'), LAYERS.blades.top, 0, 1 / 1.5, 20);
    ['bf1', 'bf2', 'bf3'].forEach((k, i) => {
      const [ox, oy] = pivotOrigin(SC.butterflyPart('#000', '#000'));
      const im = s.add.image(0, 0, k).setOrigin(ox, oy).setDepth(8).setScale(0.8 + i * 0.12);
      this.butter.push({ im, x: 500 + i * 430, y: 400 + i * 70, sp: 0.6 + i * 0.25, ph: i * 2.1, fl: i * 1.3 });
    });
    return this;
  }

  async setTime(time: TimeId): Promise<void> {
    this.time = time;
    await World.bake(this.scene, time);
    this.sky.setTexture('bg_sky');
    for (const k in this.strips) this.strips[k].retex('bg_' + k);
  }

  /** speed : vitesse du sol en pixels/seconde */
  update(dtMs: number, speed: number, t: number): void {
    const dt = dtMs / 1000;
    const k = this.strips;
    k.clouds.scroll(dt * 6);
    k.far.scroll(dt * speed * 0.03);
    k.mid.scroll(dt * speed * 0.07);
    k.near.scroll(dt * speed * 0.16);
    k.ground.scroll(dt * speed);
    k.blades.scroll(dt * speed * 1.35);
    for (const b of this.butter) {
      b.x -= dt * (speed * 0.18 - 90 * b.sp);
      if (b.x < -80) b.x = W + 80;
      if (b.x > W + 120) b.x = -80;
      const y = b.y + Math.sin(t / 700 * b.sp + b.ph) * 46 + Math.sin(t / 230 + b.ph) * 6;
      b.im.setPosition(b.x, y);
      b.im.scaleX = Math.max(0.15, Math.abs(Math.sin(t / 75 + b.fl))) * (b.im.scaleY);
      b.im.rotation = Math.sin(t / 700 * b.sp + b.ph + 0.6) * 0.25;
    }
  }
}
export { H };
