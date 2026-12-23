import Phaser from 'phaser';
import { World } from '../game/World';
import { loadSave } from '../save';
import { button, label, panel, FONT } from '../game/ui';
import { sfx } from '../game/audio';
import { music } from '../game/music';
import { prefs } from '../game/prefs';
import { tilt } from '../game/tilt';

/** Réglages : musique, sons, mouvements réduits, et effacer la progression (avec double confirmation). */
export class SettingsScene extends Phaser.Scene {
  private world!: World;
  private armed = false;
  constructor() { super('Settings'); }

  create() {
    const save = loadSave();
    this.world = new World(this, save.time).build();
    this.add.rectangle(800, 450, 1600, 900, 0x2a1d52, 0.45).setDepth(15);
    label(this, 800, 70, 'Réglages', 70, '#fff6dc', '800').setStroke('#4a2d73', 14).setDepth(31);
    button(this, { x: 120, y: 80, w: 150, h: 96, label: '◀', color: 0x8a5cd0, dark: 0x5a3a98, size: 56, onClick: () => { sfx.click(); this.scene.start('Menu'); } });
    panel(this, 800, 490, 1200, 700, 32);

    const row = (y: number, text: string, hint: string, get: () => boolean, set: (v: boolean) => void) => {
      label(this, 330, y - 14, text, 44, '#4a2d73', '800').setOrigin(0, 0.5).setDepth(41);
      label(this, 330, y + 30, hint, 26, '#7a5a99', '600').setOrigin(0, 0.5).setDepth(41);
      const b = button(this, { x: 1240, y, w: 260, h: 90, label: '', color: 0x3aa675, dark: 0x1f7450, size: 44, onClick: () => { sfx.unlock(); set(!get()); paint(); sfx.click(); } }).setDepth(42);
      const t = b.list[1] as Phaser.GameObjects.Text;
      const g = b.list[0] as Phaser.GameObjects.Graphics;
      const paint = () => {
        t.setText(get() ? 'Oui' : 'Non');
        g.clear();
        const c = get() ? 0x3aa675 : 0xa58bb8, d = get() ? 0x1f7450 : 0x6e5a82;
        g.fillStyle(d, 1).fillRoundedRect(-130, -39, 260, 90, 38).fillStyle(c, 1).fillRoundedRect(-130, -45, 260, 90, 38).lineStyle(3, 0xffffff, 0.5).strokeRoundedRect(-130, -45, 260, 90, 38);
      };
      paint();
    };
    row(205, '🔊 Sons', 'Bruits de sabots, de barres, de victoire', () => !sfx.muted, (v) => { sfx.setMuted(!v); music.play(this.mood()); });
    row(300, '🎵 Musique', 'Une petite mélodie pendant le jeu', () => prefs.music, (v) => { prefs.setMusic(v); music.play(this.mood()); });
    row(395, '🌿 Mouvements réduits', 'Plus de secousses d’écran quand on touche une barre', () => prefs.reduced, (v) => prefs.setReduced(v));
    row(490, '📱 Volant (inclinaison)', 'Tourne la tablette comme un volant, en paysage', () => prefs.tilt !== 'off', (v) => { prefs.setTilt(v ? 'on' : 'off'); if (v) void tilt.enable(); });
    row(585, '🔁 Inverser le volant', 'Si le poney tourne du mauvais côté', () => prefs.tilt === 'inv', (v) => { prefs.setTilt(v ? 'inv' : 'on'); void tilt.enable(); });

    button(this, { x: 800, y: 672, w: 620, h: 80, label: '🔄 Vider le cache (mise à jour)', color: 0x4a8fe0, dark: 0x2c5fa6, size: 38, onClick: () => void this.refresh() }).setDepth(42);
    const reset = button(this, { x: 800, y: 765, w: 620, h: 80, label: '🗑️ Effacer ma progression', color: 0xd1473f, dark: 0x8f2a24, size: 40, onClick: () => {
      sfx.click();
      if (!this.armed) {
        this.armed = true;
        (reset.list[1] as Phaser.GameObjects.Text).setText('⚠️ Sûr ? Touche encore');
        this.time.delayedCall(4000, () => { this.armed = false; (reset.list[1] as Phaser.GameObjects.Text).setText('🗑️ Effacer ma progression'); });
        return;
      }
      try { localStorage.removeItem('cso-raphaelle-save'); } catch { /* ignore */ }
      this.scene.start('Boot', { next: 'Menu' });
    } }).setDepth(42);
    this.add.text(800, 822, 'Efface les pièces, les poneys et les parcours de cet appareil.', { fontFamily: FONT, fontSize: '24px', fontStyle: '600', color: '#7a5a99' }).setOrigin(0.5).setDepth(41);
  }
  /** Vide le cache de l'appli (anciennes versions) puis recharge. La progression n'est PAS effacée. */
  private async refresh() {
    sfx.click();
    this.add.text(800, 450, 'Mise à jour…', { fontFamily: FONT, fontSize: '70px', fontStyle: '800', color: '#ffffff' }).setOrigin(0.5).setDepth(90).setStroke('#3b2a6b', 12);
    try {
      const regs = await navigator.serviceWorker?.getRegistrations?.();
      await Promise.all((regs ?? []).map((r) => r.unregister()));
      const keys = await caches?.keys?.();
      await Promise.all((keys ?? []).map((k) => caches.delete(k)));
    } catch { /* on recharge quand même */ }
    location.reload();
  }
  private mood() { return 'calm' as const; }
  update(t: number, dt: number) { this.world.update(dt, 40, t); }
}
