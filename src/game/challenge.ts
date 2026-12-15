import { COURSES, Course, FenceDef, FenceType, TYPE_INFO, GAP_DEFAULT, GAP_MIN, toCourse, setTemp, courseById, CustomCourse } from './courses';
import { TimeId } from '../art/palette';
import { Mode } from '../save';

/**
 * Un défi tient dans un court code : le parcours (un des parcours du jeu, ou un parcours créé par un ami),
 * le mode, et le score de celui qui lance le défi. Pas de compte, pas de serveur : le code contient tout.
 */
export interface Score { faults: number; time: number }
export interface Challenge {
  pseudo: string; mode: Mode; score?: Score;
  std?: string;                                          // identifiant d'un parcours du jeu
  custom?: { name: string; time: TimeId; fences: FenceDef[] };
}

const TIMES: TimeId[] = ['sunset', 'morning', 'day', 'foret', 'riviere'];
const TYPES = Object.keys(TYPE_INFO) as FenceType[];
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // pas de I, O, 0, 1 : on ne les confond pas
const VERSION = 2;

class Bits {
  bits: number[] = [];
  put(v: number, n: number) { for (let i = n - 1; i >= 0; i--) this.bits.push((v >> i) & 1); }
  bytes(b: Uint8Array) { b.forEach((x) => this.put(x, 8)); }
}
class Reader {
  i = 0; constructor(private b: number[]) {}
  get(n: number): number { let v = 0; for (let k = 0; k < n; k++) { if (this.i >= this.b.length) throw new Error('court'); v = (v << 1) | this.b[this.i++]; } return v; }
  bytes(n: number): Uint8Array { const o = new Uint8Array(n); for (let k = 0; k < n; k++) o[k] = this.get(8); return o; }
}
const enc = new TextEncoder(), dec = new TextDecoder();
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const sum = (bits: number[]) => { let s = 0; for (let i = 0; i < bits.length; i++) s = (s * 31 + bits[i] * (i % 7 + 1) + i) & 255; return s; };

export function encode(c: Challenge): string {
  const w = new Bits();
  w.put(VERSION, 3); w.put(c.mode === 'real' ? 1 : 0, 1); w.put(c.score ? 1 : 0, 1); w.put(c.custom ? 1 : 0, 1);
  if (c.custom) {
    const cu = c.custom, name = enc.encode(cu.name).slice(0, 30);
    w.put(Math.max(0, TIMES.indexOf(cu.time)), 3); w.put(cu.fences.length - 1, 4);
    w.put(name.length, 5); w.bytes(name);
    cu.fences.forEach((f) => { w.put(TYPES.indexOf(f.type), 3); w.put(clamp(f.cm, 0, 255), 8); w.put(clamp(Math.round(((f.gap ?? GAP_DEFAULT) - GAP_MIN) / 50), 0, 31), 5); });
  } else {
    w.put(Math.max(0, COURSES.findIndex((x) => x.id === c.std)), 4);
  }
  if (c.score) { w.put(clamp(Math.round(c.score.faults), 0, 127), 7); w.put(clamp(Math.round(c.score.time * 10), 0, 4095), 12); }
  const ps = enc.encode(c.pseudo).slice(0, 28); w.put(ps.length, 5); w.bytes(ps);
  w.put(sum(w.bits), 8);
  while (w.bits.length % 5) w.bits.push(0);
  let out = '';
  for (let i = 0; i < w.bits.length; i += 5) out += ALPHA[(w.bits[i] << 4) | (w.bits[i + 1] << 3) | (w.bits[i + 2] << 2) | (w.bits[i + 3] << 1) | w.bits[i + 4]];
  return out.match(/.{1,5}/g)!.join('-');
}

/** Lit un code (tapé, collé ou venu d'un lien). Renvoie null si le code est faux. */
export function decode(raw: string): Challenge | null {
  try {
    const txt = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (txt.length < 8) return null;
    const bits: number[] = [];
    for (const ch of txt) { const v = ALPHA.indexOf(ch); if (v < 0) return null; for (let i = 4; i >= 0; i--) bits.push((v >> i) & 1); }
    const r = new Reader(bits);
    if (r.get(3) !== VERSION) return null;
    const mode: Mode = r.get(1) ? 'real' : 'easy', hasScore = r.get(1), isCustom = r.get(1);
    const c: Challenge = { pseudo: '', mode };
    if (isCustom) {
      const time = TIMES[r.get(3)] ?? 'day', n = r.get(4) + 1, nl = r.get(5), name = dec.decode(r.bytes(nl));
      const fences: FenceDef[] = [];
      for (let i = 0; i < n; i++) {
        const t = TYPES[r.get(3)], cm = r.get(8), g = GAP_MIN + r.get(5) * 50;
        if (!t) return null;
        const info = TYPE_INFO[t];
        fences.push({ type: t, cm: clamp(cm, info.min, info.max), ...(i ? { gap: g } : {}) });
      }
      c.custom = { name: name || 'Parcours', time, fences };
    } else {
      const id = COURSES[r.get(4)]?.id; if (!id) return null; c.std = id;
    }
    if (hasScore) { const f = r.get(7), t = r.get(12) / 10; c.score = { faults: f, time: t }; }
    const pl = r.get(5); c.pseudo = dec.decode(r.bytes(pl)).replace(/[^\p{L}\p{N} '’-]/gu, '').slice(0, 14);
    const body = bits.slice(0, r.i), chk = r.get(8);
    if (sum(body) !== chk) return null;
    return c;
  } catch { return null; }
}

/** Le parcours du défi, prêt à jouer. Un parcours d'ami est enregistré comme parcours temporaire. */
export function courseOf(c: Challenge, code: string): Course {
  if (c.custom) {
    const cc: CustomCourse = { id: 'x' + code.replace(/[^A-Z0-9]/gi, '').slice(0, 12), name: c.custom.name, time: c.custom.time, fences: c.custom.fences };
    const course = { ...toCourse(cc), level: 'Parcours d’un ami', temp: true };
    setTemp(course); return course;
  }
  setTemp(null);
  return courseById(c.std ?? '');
}

/** Qui gagne ? Le moins de fautes, puis le plus rapide. */
export function compare(mine: Score | null, theirs: Score): 'win' | 'lose' | 'draw' {
  if (!mine) return 'lose';
  if (mine.faults !== theirs.faults) return mine.faults < theirs.faults ? 'win' : 'lose';
  if (Math.abs(mine.time - theirs.time) < 0.05) return 'draw';
  return mine.time < theirs.time ? 'win' : 'lose';
}

export const linkOf = (code: string) => `${location.origin}${location.pathname}#d=${code}`;
export const codeFromUrl = (): string | null => {
  const m = /[#?&]d=([A-Za-z0-9-]+)/.exec(location.hash + location.search);
  return m ? m[1] : null;
};
