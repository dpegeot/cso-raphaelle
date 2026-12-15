/** Sons fabriqués en direct par le navigateur (WebAudio) : aucun fichier, aucun droit d'auteur à gérer. */
class Sfx {
  private ctx: AudioContext | null = null;
  private _master: GainNode | null = null;
  private get master() { return this._master; }
  private set master(g: GainNode | null) { this._master = g; }
  get context() { return this.ctx; }
  get masterNode() { return this._master; }
  muted = false;

  constructor() { try { this.muted = localStorage.getItem('cso-muted') === '1'; } catch { /* ignore */ } }

  /** À appeler lors d'un toucher : les navigateurs interdisent le son avant. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.7;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }
  setMuted(m: boolean) {
    this.muted = m;
    try { localStorage.setItem('cso-muted', m ? '1' : '0'); } catch { /* ignore */ }
    if (this.master) this.master.gain.value = m ? 0 : 0.7;
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, t0 = 0, slideTo?: number) {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + t0;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  private noise(dur: number, vol: number, freq: number, q = 1, t0 = 0, type: BiquadFilterType = 'lowpass') {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + t0, n = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = buf; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t);
  }

  /** Un sabot sur l'herbe. */
  hoof(strong = 1) { this.noise(0.09, 0.28 * strong, 420, 2); this.tone(110, 0.07, 'sine', 0.2 * strong, 0, 70); }
  jump() { this.noise(0.28, 0.12, 900, 0.7, 0, 'bandpass'); this.tone(300, 0.2, 'triangle', 0.1, 0, 520); }
  land() { this.noise(0.16, 0.4, 300, 1); this.tone(90, 0.16, 'sine', 0.35, 0, 55); }
  knock() { for (let i = 0; i < 3; i++) { this.noise(0.07, 0.4, 1800 - i * 300, 4, i * 0.09, 'bandpass'); this.tone(420 - i * 60, 0.08, 'square', 0.12, i * 0.09); } }
  clear() { this.tone(660, 0.12, 'triangle', 0.16); this.tone(880, 0.18, 'triangle', 0.16, 0.08); }
  refusal() { // hennissement
    this.tone(520, 0.5, 'sawtooth', 0.1, 0, 300); this.tone(780, 0.45, 'triangle', 0.08, 0.04, 420); this.noise(0.4, 0.06, 2500, 1, 0, 'highpass');
  }
  tick() { this.tone(880, 0.09, 'sine', 0.18); }
  go() { this.tone(1175, 0.35, 'triangle', 0.22); }
  click() { this.tone(520, 0.07, 'triangle', 0.14, 0, 700); }
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.2, i * 0.14)); this.tone(1047, 0.7, 'triangle', 0.2, 0.6); }
  sad() { [392, 349, 330].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.16, i * 0.22)); }
  coin() { this.tone(988, 0.08, 'square', 0.1); this.tone(1319, 0.22, 'square', 0.1, 0.07); }
}
export const sfx = new Sfx();
