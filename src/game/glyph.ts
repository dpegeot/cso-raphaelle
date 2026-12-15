import Phaser from 'phaser';
import { FenceType } from './courses';

/** Petit pictogramme d'un obstacle (pour l'éditeur). Centré sur (0,0), environ 76 × 54. */
export function drawGlyph(g: Phaser.GameObjects.Graphics, type: FenceType, k = 1): void {
  const R = (x: number, y: number, w: number, h: number, c: number, r = 3) => g.fillStyle(c, 1).fillRoundedRect(x * k, y * k, w * k, h * k, r * k);
  const O = (x: number, y: number, w: number, h: number, c: number, a = 1, lw = 2) => g.lineStyle(lw * k, c, a).strokeRoundedRect(x * k, y * k, w * k, h * k, 3 * k);
  const post = (x: number) => { R(x, -26, 8, 52, 0xd9433b); R(x, -6, 8, 12, 0xfff8ec, 0); O(x, -26, 8, 52, 0x7a2f2a, 0.8, 1.6); };
  switch (type) {
    case 'vertical':
      post(-34); post(26); R(-28, -20, 56, 8, 0xd9433b); R(-28, -4, 56, 8, 0xfff8ec); R(-28, 12, 56, 8, 0xd9433b); break;
    case 'planks':
      post(-34); post(26); R(-28, -22, 56, 30, 0xd9433b); R(-28, -22, 14, 30, 0xfff8ec, 0); R(0, -22, 14, 30, 0xfff8ec, 0); O(-28, -22, 56, 30, 0x7a2f2a, 0.8, 1.8); break;
    case 'oxer':
      post(-38); post(-8); post(26); R(-34, -22, 30, 7, 0xd9433b); R(-34, 0, 30, 7, 0xfff8ec); R(-4, -26, 34, 7, 0xd9433b); R(-4, -4, 34, 7, 0xfff8ec); break;
    case 'log':
      R(-34, -16, 68, 32, 0x8a5a34, 16); R(-30, -12, 56, 7, 0xb98250, 3); g.fillStyle(0xd9a96a, 1).fillEllipse(-30 * k, 0, 14 * k, 30 * k); g.lineStyle(1.6 * k, 0x6b4423, 1).strokeEllipse(-30 * k, 0, 14 * k, 30 * k); g.strokeEllipse(-30 * k, 0, 6 * k, 14 * k); break;
    case 'hedge':
      R(-34, -6, 68, 26, 0x2f7a34, 8);
      [-24, -8, 8, 24].forEach((x, i) => { g.fillStyle(i % 2 ? 0x4f9c44 : 0x3f8a3c, 1).fillCircle(x * k, -10 * k, 14 * k); });
      [[-20, -14, 0xff7aa8], [2, -20, 0xffe45c], [20, -12, 0xffffff]].forEach(([x, y, c]) => g.fillStyle(c, 1).fillCircle(x * k, y * k, 3.4 * k)); break;
    case 'ditch':
      g.fillStyle(0x8a6a3a, 1).fillRoundedRect(-36 * k, -4 * k, 72 * k, 30 * k, 8 * k); g.fillStyle(0x3a2412, 1).fillRoundedRect(-30 * k, 0, 60 * k, 20 * k, 6 * k);
      g.lineStyle(3 * k, 0x4f9c44, 1).lineBetween(-34 * k, -5 * k, -20 * k, -5 * k).lineBetween(20 * k, -5 * k, 34 * k, -5 * k); break;
    case 'water':
      g.fillStyle(0xa98a56, 1).fillRoundedRect(-36 * k, -4 * k, 72 * k, 30 * k, 8 * k); g.fillStyle(0x4aa6e0, 1).fillRoundedRect(-30 * k, 0, 60 * k, 20 * k, 6 * k);
      g.lineStyle(2 * k, 0xffffff, 0.8).lineBetween(-22 * k, 6 * k, -8 * k, 6 * k).lineBetween(2 * k, 13 * k, 18 * k, 13 * k); break;
    case 'bank':
      R(-34, -6, 68, 30, 0x8a6236, 4); R(-36, -12, 72, 12, 0x5fb04c, 6); g.fillStyle(0xa8946e, 1).fillEllipse(-12 * k, 12 * k, 14 * k, 8 * k).fillEllipse(14 * k, 14 * k, 14 * k, 8 * k); break;
  }
}
