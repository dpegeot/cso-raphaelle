import { sfx } from './audio';
import { prefs } from './prefs';

/**
 * Petite musique originale, composée pour ce jeu et jouée en direct par le navigateur (WebAudio) :
 * aucun fichier audio, donc aucun droit d'auteur. Deux ambiances : calme (menus) et galop (en course).
 */
type Mood = 'calm' | 'ride';
interface Song { bpm: number; chords: number[][]; bass: number[]; melody: number[][]; vol: number }

const SONGS: Record<Mood, Song> = {
  calm: {
    bpm: 84, vol: 0.9,
    chords: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]],
    bass: [36, 33, 29, 31],
    melody: [[76, 0, 79, 0, 76, 74, 72, 0], [72, 0, 76, 0, 81, 79, 76, 0], [77, 0, 76, 74, 72, 0, 69, 0], [74, 0, 77, 0, 76, 74, 71, 0]]
  },
  ride: {
    bpm: 116, vol: 0.55,
    chords: [[55, 59, 62], [50, 54, 57], [52, 55, 59], [48, 52, 55]],
    bass: [31, 38, 28, 36],
    melody: [[79, 0, 83, 79, 86, 0, 83, 79], [78, 0, 81, 78, 86, 0, 81, 78], [76, 0, 79, 83, 79, 0, 76, 79], [79, 0, 76, 79, 84, 0, 79, 76]]
  }
};
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

class Music {
  private mood: Mood | null = null;
  private timer = 0;
  private bus: GainNode | null = null;
  private next = 0;
  private step = 0;

  /** Choisit l'ambiance. Ne fait rien tant que le son n'est pas débloqué par un toucher. */
  play(mood: Mood | null) {
    const ctx = sfx.context;
    if (!ctx || !sfx.masterNode) return;
    if (!prefs.music || sfx.muted) mood = null;
    if (mood === this.mood) return;
    this.mood = mood;
    if (!this.bus) { this.bus = ctx.createGain(); this.bus.gain.value = 0; this.bus.connect(sfx.masterNode); }
    const t = ctx.currentTime;
    this.bus.gain.cancelScheduledValues(t);
    this.bus.gain.setTargetAtTime(mood ? 0.32 * SONGS[mood].vol : 0, t, 0.4);
    if (mood && !this.timer) { this.next = t + 0.1; this.step = 0; this.timer = window.setInterval(() => this.tick(), 80); }
    if (!mood && this.timer) { window.clearInterval(this.timer); this.timer = 0; }
  }
  /** Quand l'onglet est caché ou l'appli en arrière-plan : on se tait. */
  hidden(h: boolean) {
    const ctx = sfx.context;
    if (!ctx) return;
    if (h) void ctx.suspend(); else void ctx.resume();
  }

  private tick() {
    const ctx = sfx.context;
    if (!ctx || !this.mood || !this.bus) return;
    const s = SONGS[this.mood], eighth = 60 / s.bpm / 2;
    if (this.next < ctx.currentTime - 0.5) this.next = ctx.currentTime + 0.05; // rattrape un retard
    while (this.next < ctx.currentTime + 0.35) {
      const bar = Math.floor(this.step / 8) % 4, i = this.step % 8, ch = s.chords[bar];
      this.note(hz(ch[i % 3] + 12), eighth * 1.6, 'triangle', 0.05, this.next);
      if (i === 0 || i === 4) this.note(hz(s.bass[bar]), eighth * 3.4, 'sine', 0.16, this.next);
      const m = s.melody[bar][i];
      if (m) this.note(hz(m), eighth * 2.2, 'sine', 0.11, this.next);
      this.next += eighth; this.step++;
    }
  }
  private note(f: number, dur: number, type: OscillatorType, vol: number, t: number) {
    const ctx = sfx.context;
    if (!ctx || !this.bus) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.bus); o.start(t); o.stop(t + dur + 0.05);
  }
}
export const music = new Music();
