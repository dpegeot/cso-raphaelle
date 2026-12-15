import Phaser from 'phaser';

export const FONT = '"Baloo 2", "Nunito", system-ui, sans-serif';

export interface BtnOpts { x: number; y: number; w: number; h: number; label: string; color: number; dark: number; size?: number; onClick: () => void }

/** Gros bouton arrondi, facile à toucher, avec un petit effet d'enfoncement. */
export function button(scene: Phaser.Scene, o: BtnOpts): Phaser.GameObjects.Container {
  const c = scene.add.container(o.x, o.y).setDepth(30);
  const g = scene.add.graphics();
  const r = Math.min(o.h / 2, 38);
  g.fillStyle(0x2a1d52, 0.35).fillRoundedRect(-o.w / 2, -o.h / 2 + 10, o.w, o.h, r);
  g.fillStyle(o.dark, 1).fillRoundedRect(-o.w / 2, -o.h / 2 + 6, o.w, o.h, r);
  g.fillStyle(o.color, 1).fillRoundedRect(-o.w / 2, -o.h / 2, o.w, o.h, r);
  g.fillStyle(0xffffff, 0.22).fillRoundedRect(-o.w / 2 + 10, -o.h / 2 + 7, o.w - 20, o.h * 0.36, r * 0.7);
  g.lineStyle(3, 0xffffff, 0.5).strokeRoundedRect(-o.w / 2, -o.h / 2, o.w, o.h, r);
  const t = scene.add.text(0, -2, o.label, { fontFamily: FONT, fontSize: (o.size ?? 46) + 'px', fontStyle: '800', color: '#ffffff' })
    .setOrigin(0.5).setStroke('#' + o.dark.toString(16).padStart(6, '0'), 7).setShadow(0, 3, '#00000044', 0, false, true);
  c.add([g, t]);
  c.setSize(o.w, o.h + 10).setInteractive({ useHandCursor: true });
  let down = false;
  const rest = () => { scene.tweens.add({ targets: c, scale: 1, duration: 90 }); down = false; };
  c.on('pointerdown', () => { down = true; scene.tweens.add({ targets: c, scale: 0.94, duration: 70 }); });
  c.on('pointerout', rest);
  c.on('pointerup', () => { if (down) { rest(); o.onClick(); } });
  return c;
}

/** Petit message qui apparaît puis disparaît. */
export function toast(scene: Phaser.Scene, text: string, y = 690): void {
  const { width: w } = scene.scale;
  const t = scene.add.text(0, 0, text, { fontFamily: FONT, fontSize: '40px', fontStyle: '700', color: '#ffffff' }).setOrigin(0.5);
  const bw = t.width + 80, bh = 76;
  const g = scene.add.graphics().fillStyle(0x3b2a6b, 0.92).fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 38).lineStyle(3, 0xffffff, 0.6).strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 38);
  const c = scene.add.container(w / 2, y + 30, [g, t]).setDepth(50).setAlpha(0);
  scene.tweens.add({ targets: c, alpha: 1, y, duration: 180, onComplete: () => scene.tweens.add({ targets: c, alpha: 0, delay: 1300, duration: 350, onComplete: () => c.destroy() }) });
}

/** Pastille arrondie semi-transparente (pour l'affichage du chrono, des fautes…). */
export function pill(scene: Phaser.Scene, x: number, y: number, w: number, h = 66, depth = 40): { c: Phaser.GameObjects.Container; text: Phaser.GameObjects.Text } {
  const g = scene.add.graphics().fillStyle(0x3b2a6b, 0.78).fillRoundedRect(-w / 2, -h / 2, w, h, h / 2).lineStyle(3, 0xffffff, 0.55).strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
  const text = scene.add.text(0, -1, '', { fontFamily: FONT, fontSize: '38px', fontStyle: '700', color: '#ffffff' }).setOrigin(0.5);
  const c = scene.add.container(x, y, [g, text]).setDepth(depth);
  return { c, text };
}

/** Grand panneau arrondi. */
export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, depth = 60): Phaser.GameObjects.Container {
  const g = scene.add.graphics();
  g.fillStyle(0x2a1d52, 0.35).fillRoundedRect(-w / 2, -h / 2 + 12, w, h, 44);
  g.fillStyle(0xfff3d6, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 44);
  g.lineStyle(8, 0x7a2f5a, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 44);
  g.lineStyle(3, 0xffffff, 0.9).strokeRoundedRect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24, 34);
  return scene.add.container(x, y, [g]).setDepth(depth);
}

export function label(scene: Phaser.Scene, x: number, y: number, text: string, size = 36, color = '#4a2d73', weight = '700'): Phaser.GameObjects.Text {
  return scene.add.text(x, y, text, { fontFamily: FONT, fontSize: size + 'px', fontStyle: weight, color }).setOrigin(0.5);
}

export function rankLabel(r?: string): string {
  return r === 'gold' ? 'Or' : r === 'silver' ? 'Argent' : r === 'bronze' ? 'Bronze' : '—';
}
