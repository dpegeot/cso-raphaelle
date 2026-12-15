import { describe, it, expect } from 'vitest';
import { horseParts, defaultLook, ROBE_IDS, HorseLook } from '../src/art/horse';
import { riderParts, DEFAULT_RIDER, RiderLook } from '../src/art/rider';
import { Part } from '../src/art/svg';

const HORSE_KEYS = ['body', 'tail', 'foreUpperNear', 'foreUpperFar', 'hindUpperNear', 'hindUpperFar', 'foreLowerNear', 'foreLowerFar', 'hindLowerNear', 'hindLowerFar', 'head', 'eye', 'lid', 'earNear', 'earFar', 'forelock', 'bridle', 'mane', 'pad', 'saddle'];
const RIDER_KEYS = ['leg', 'torso', 'arm', 'head', 'braid'];

function clean(parts: Record<string, Part>) {
  for (const [k, p] of Object.entries(parts)) {
    const txt = p.body + (p.defs ?? '');
    expect(txt, k).not.toMatch(/NaN|undefined|Infinity/);
    expect(p.w > 0 && p.h > 0, k).toBe(true);
    // le pivot (0,0) doit rester dans l'image
    expect(p.x <= 0 && p.x + p.w >= 0 && p.y <= 0 && p.y + p.h >= 0, k).toBe(true);
  }
}

describe('dessins du poney et du cavalier', () => {
  it('toutes les robes et toutes les options donnent des dessins complets', () => {
    for (const robe of ROBE_IDS) {
      for (const maneStyle of ['libre', 'tressee', 'courte'] as const) {
        const look: HorseLook = { ...defaultLook(robe), maneStyle, tailStyle: maneStyle === 'courte' ? 'libre' : 'tressee', wraps: '#2f78c4', padPattern: 'etoiles', bonnet: { style: 'pompon', color: '#d9433b', trim: '#ffffff' }, face: 'balzane_face', socks: [true, false, true, false] };
        const parts = horseParts(look);
        expect(Object.keys(parts).sort()).toEqual([...HORSE_KEYS].sort());
        clean(parts);
      }
    }
  });
  it('cavalière et cavalier, toutes les coiffures', () => {
    for (const gender of ['fille', 'garcon'] as const) {
      for (const hairStyle of ['tresse', 'queue', 'chignon', 'courts'] as const) {
        const r: RiderLook = { ...DEFAULT_RIDER, gender, hairStyle };
        const parts = riderParts(r);
        expect(Object.keys(parts).sort()).toEqual([...RIDER_KEYS].sort());
        clean(parts);
      }
    }
  });
});
