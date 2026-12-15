import { RobeId, HorseLook, defaultLook } from '../art/horse';

/** Les poneys de l'écurie. Chacun a trois qualités notées de 1 à 5. */
export interface Stats { speed: number; jump: number; stamina: number }
export interface HorseKind { id: string; name: string; robe: RobeId; price: number; stats: Stats; blurb: string; tweak?: (l: HorseLook) => void }

export const KINDS: HorseKind[] = [
  { id: 'caramel', name: 'Caramel', robe: 'alezan', price: 0, stats: { speed: 2, jump: 2, stamina: 3 }, blurb: 'Gentil et courageux : parfait pour débuter.' },
  { id: 'nuage', name: 'Nuage', robe: 'gris', price: 150, stats: { speed: 2, jump: 3, stamina: 4 }, blurb: 'Léger comme un nuage, il ne se fatigue jamais.' },
  { id: 'reglisse', name: 'Réglisse', robe: 'bai', price: 300, stats: { speed: 4, jump: 3, stamina: 2 }, blurb: 'Un vrai sprinteur, mais il s’essouffle vite.' },
  { id: 'pepite', name: 'Pépite', robe: 'palomino', price: 450, stats: { speed: 3, jump: 4, stamina: 3 }, blurb: 'Il décolle comme une fusée au-dessus des barres.' },
  { id: 'tempete', name: 'Tempête', robe: 'pie', price: 700, stats: { speed: 4, jump: 5, stamina: 4 }, blurb: 'Le champion de l’écurie. Rapide et très haut !' }
];
export const kindById = (id: string): HorseKind => KINDS.find((k) => k.id === id) ?? KINDS[0];
export const kindLook = (k: HorseKind): HorseLook => { const l = defaultLook(k.robe); k.tweak?.(l); return l; };

/** Effets en course. 2 = poney moyen (valeur neutre). */
export const speedMult = (s: Stats) => 1 + 0.045 * (s.speed - 2);
export const jumpMult = (s: Stats) => 1 + 0.025 * (s.jump - 2);
/** Part de vitesse perdue entre le départ et l'arrivée (le poney fatigue). */
export const fatigue = (s: Stats) => 0.035 * (5 - s.stamina);

/** Soins : trois jauges de 0 à 100. Elles baissent un peu après chaque parcours. */
export interface Care { brush: number; feed: number; hooves: number }
export const START_CARE = (): Care => ({ brush: 60, feed: 60, hooves: 60 });
export const cleanCare = (raw: Partial<Care> | undefined): Care => {
  const f = (v: unknown, d: number) => (typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(100, v)) : d);
  return { brush: f(raw?.brush, 60), feed: f(raw?.feed, 60), hooves: f(raw?.hooves, 60) };
};
/** Forme de 0 à 1 (moyenne des trois soins). */
export const form = (c: Care) => (c.brush + c.feed + c.hooves) / 300;
/** Un poney bien soigné saute mieux (jusqu'à +4 %), un poney négligé moins bien (jusqu'à −6 %). */
export const careMult = (c: Care) => 1 + (form(c) - 0.6) * 0.1;
export const afterRace = (c: Care) => { c.brush = Math.max(0, c.brush - 25); c.feed = Math.max(0, c.feed - 35); c.hooves = Math.max(0, c.hooves - 25); };
