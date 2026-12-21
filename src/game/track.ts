/**
 * Le tracé du parcours vu d'en haut : une piste qui serpente. Position latérale du centre de la piste (en « voies »)
 * selon la distance parcourue. Déterministe : un parcours a toujours le même tracé.
 */
export type Track = (d: number) => number;

export function makeTrack(seed: string, length: number, amp = 1, tight = 1): Track {
  let h = 2166136261;
  for (const ch of seed) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  const r = (n: number) => { h = Math.imul(h ^ (h >>> 15), 2246822519) + n; return ((h >>> 0) % 1000) / 1000; };
  const l1 = (2600 + r(1) * 900) / tight, l2 = (1500 + r(2) * 500) / tight, p1 = r(3) * 6.28, p2 = r(4) * 6.28;
  const smooth = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  return (d: number) => {
    const ramp = smooth((d - 900) / 1300) * smooth((length - d) / 900);   // droit au départ et à l'arrivée
    return amp * ramp * (1.15 * Math.sin((d / l1) * 6.283 + p1) + 0.35 * Math.sin((d / l2) * 6.283 + p2));
  };
}
