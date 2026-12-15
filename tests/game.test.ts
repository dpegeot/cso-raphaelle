import { describe, it, expect, beforeEach } from 'vitest';
import { encode, decode, compare, courseOf } from '../src/game/challenge';
import { COURSES, GAP_MIN, GAP_MAX, MAX_FENCES, MIN_FENCES } from '../src/game/courses';
import { KINDS as HORSES } from '../src/game/horses';

// petit localStorage de test
const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };

describe('codes de défi', () => {
  it('aller-retour pour un parcours du jeu', () => {
    const c = { pseudo: 'Léa', mode: 'real' as const, score: { faults: 4, time: 17.8 }, std: COURSES[1].id };
    expect(decode(encode(c))).toEqual(c);
  });
  it('aller-retour pour chaque parcours du jeu', () => {
    for (const c of COURSES) {
      const ch = { pseudo: 'Test', mode: 'easy' as const, score: { faults: 0, time: 9.9 }, std: c.id };
      expect(decode(encode(ch))?.std).toBe(c.id);
    }
  });
  it('aller-retour pour un parcours personnel', () => {
    const c = { pseudo: 'Zoé', mode: 'easy' as const, score: { faults: 0, time: 22.3 }, custom: { name: 'Mon test', time: 'day' as const, fences: [{ type: 'vertical' as const, cm: 80 }, { type: 'oxer' as const, cm: 90, gap: 700 }, { type: 'log' as const, cm: 60 }] } };
    const back = decode(encode(c));
    expect(back?.custom?.fences.length).toBe(3);
    expect(back?.pseudo).toBe('Zoé');
    expect(courseOf(back!, 'ABC').temp).toBe(true);
  });
  it('refuse les codes faux ou abîmés', () => {
    const code = encode({ pseudo: 'Léa', mode: 'easy', score: { faults: 1, time: 10 }, std: COURSES[0].id });
    expect(decode('n’importe quoi')).toBeNull();
    expect(decode('')).toBeNull();
    const bad = code.slice(0, -1) + (code.endsWith('A') ? 'B' : 'A');
    expect(decode(bad)).toBeNull();
  });
  it('accepte minuscules et espaces', () => {
    const code = encode({ pseudo: 'Léa', mode: 'easy', score: { faults: 1, time: 10 }, std: COURSES[0].id });
    expect(decode(' ' + code.toLowerCase() + ' ')).not.toBeNull();
  });
});

describe('comparaison', () => {
  it('moins de fautes gagne, puis plus rapide', () => {
    expect(compare({ faults: 0, time: 30 }, { faults: 4, time: 10 })).toBe('win');
    expect(compare({ faults: 4, time: 9 }, { faults: 4, time: 10 })).toBe('win');
    expect(compare({ faults: 4, time: 11 }, { faults: 4, time: 10 })).toBe('lose');
    expect(compare({ faults: 4, time: 10 }, { faults: 4, time: 10 })).toBe('draw');
    expect(compare(null, { faults: 99, time: 99 })).toBe('lose');
  });
});

describe('parcours et poneys', () => {
  it('chaque parcours est valide', () => {
    for (const c of COURSES) {
      expect(c.fences.length).toBeGreaterThanOrEqual(MIN_FENCES);
      expect(c.fences.length).toBeLessThanOrEqual(MAX_FENCES);
      for (const f of c.fences) if (f.gap) { expect(f.gap).toBeGreaterThanOrEqual(GAP_MIN); expect(f.gap).toBeLessThanOrEqual(GAP_MAX); }
      if (c.requires) expect(COURSES.some((o) => o.id === c.requires)).toBe(true);
    }
  });
  it('identifiants uniques', () => {
    expect(new Set(COURSES.map((c) => c.id)).size).toBe(COURSES.length);
    expect(new Set(HORSES.map((h) => h.id)).size).toBe(HORSES.length);
  });
  it('le premier poney est gratuit', () => { expect(HORSES[0].price).toBe(0); });
});

describe('sauvegarde', () => {
  beforeEach(() => store.clear());
  it('repart à neuf si le stockage est abîmé', async () => {
    const { loadSave } = await import('../src/save');
    store.set('cso-raphaelle-save', '{pas du json');
    const s = loadSave();
    expect(s.coins).toBe(0);
    expect(s.horses.length).toBe(1);
  });
  it('relit une ancienne sauvegarde (une seule robe)', async () => {
    const { loadSave } = await import('../src/save');
    store.set('cso-raphaelle-save', JSON.stringify({ v: 2, coins: 40, robe: 'gris' }));
    const s = loadSave();
    expect(s.coins).toBe(40);
    expect(s.horses[0].look.robe).toBe('gris');
  });
});
