/** Réglages de confort, gardés sur l'appareil. */
const get = (k: string, d: boolean) => { try { const v = localStorage.getItem(k); return v === null ? d : v === '1'; } catch { return d; } };
const set = (k: string, v: boolean) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch { /* ignore */ } };

const getS = (k: string, d: string) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };

export const prefs = {
  /** Volant à l'inclinaison : off, on, inv (sens inversé). */
  tilt: (['off', 'on', 'inv'].includes(getS('cso-tilt', 'on')) ? getS('cso-tilt', 'on') : 'on') as 'off' | 'on' | 'inv',
  setTilt(v: 'off' | 'on' | 'inv') { this.tilt = v; try { localStorage.setItem('cso-tilt', v); } catch { /* ignore */ } },
  /** Musique de fond. */
  music: get('cso-music', true),
  /** Mouvements réduits : plus de secousses d'écran. Par défaut, suit le réglage de l'appareil. */
  reduced: get('cso-reduced', typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches),
  setMusic(v: boolean) { this.music = v; set('cso-music', v); },
  setReduced(v: boolean) { this.reduced = v; set('cso-reduced', v); }
};
