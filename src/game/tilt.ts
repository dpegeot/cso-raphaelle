import { prefs } from './prefs';

/**
 * Volant à l'inclinaison : on tient la tablette / le téléphone en paysage et on tourne l'appareil comme un volant.
 * On lit la gravité (capteur de mouvement) et on regarde de quel côté elle « penche » sur l'écran.
 * Sur iPhone / iPad, le navigateur demande d'abord une autorisation (à confirmer au toucher).
 */
type Perm = { requestPermission?: () => Promise<'granted' | 'denied'> };

export const tilt = {
  /** Direction demandée, de -1 (gauche) à +1 (droite). */
  value: 0,
  /** Vrai dès que l'appareil envoie vraiment des mesures. */
  active: false,
  started: false,

  async enable(): Promise<void> {
    if (prefs.tilt === 'off' || this.started || typeof window === 'undefined' || !('DeviceMotionEvent' in window)) return;
    const D = DeviceMotionEvent as unknown as Perm;
    const ios = typeof D.requestPermission === 'function';
    try { if (ios && (await D.requestPermission!()) !== 'granted') return; } catch { return; }
    this.started = true;
    window.addEventListener('devicemotion', (e) => {
      const a = e.accelerationIncludingGravity;
      if (!a || a.x == null || a.y == null) { return; }
      const ang = (screen.orientation?.angle ?? (window as unknown as { orientation?: number }).orientation ?? 90) % 360;
      // composantes de la gravité dans le repère de l'écran (droite, haut)
      let r: number, u: number;
      if (ang === 90) { r = -a.y; u = a.x; } else if (ang === 270 || ang === -90) { r = a.y; u = -a.x; } else if (ang === 180) { r = -a.x; u = -a.y; } else { r = a.x; u = a.y; }
      const n = Math.hypot(r, u);
      if (n < 4) { this.value = 0; return; }      // appareil posé à plat : on ignore
      this.active = true;
      // Android mesure la réaction (vers le haut), iOS l'inverse : on corrige, puis l'option « inverser » au besoin
      let t = (ios ? -1 : 1) * (r / n) * (prefs.tilt === 'inv' ? -1 : 1);
      const dz = 0.07, full = 0.42;                 // zone morte, et inclinaison (≈ 25°) pour tourner à fond
      t = Math.abs(t) < dz ? 0 : Math.sign(t) * Math.min(1, (Math.abs(t) - dz) / (full - dz));
      this.value = t;
    });
  }
};
