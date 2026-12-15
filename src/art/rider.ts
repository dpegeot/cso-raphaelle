import { Part, darken, lighten } from './svg';

export type HairStyle = 'tresse' | 'queue' | 'chignon' | 'courts';
export interface RiderLook {
  gender: 'fille' | 'garcon';
  hairStyle: HairStyle;
  skin: string; hair: string; helmet: string; helmetBand: string;
  jacket: string; jacketTrim: string; shirt: string; breeches: string; boots: string; gloves: string;
}
export const DEFAULT_RIDER: RiderLook = {
  gender: 'fille',
  hairStyle: 'tresse',
  skin: '#f4c9a6', hair: '#8a5230', helmet: '#262a58', helmetBand: '#e0bd55',
  jacket: '#2f6ea3', jacketTrim: '#ffffff', shirt: '#ffffff', breeches: '#f3e6c4', boots: '#2b2430', gloves: '#ffffff'
};

export function normalizeRider(raw: Partial<RiderLook> | undefined): RiderLook { return { ...DEFAULT_RIDER, ...(raw ?? {}) }; }

/** Tenues toutes prêtes : un toucher change veste, bombe, culotte, bottes… */
export interface Outfit { id: string; label: string; set: Partial<RiderLook>; swatch: string }
export const OUTFITS: Outfit[] = [
  { id: 'ciel', label: 'Ciel', swatch: '#2f6ea3', set: { jacket: '#2f6ea3', jacketTrim: '#ffffff', helmet: '#262a58', helmetBand: '#e0bd55', breeches: '#f3e6c4', shirt: '#ffffff', boots: '#2b2430', gloves: '#ffffff' } },
  { id: 'marine', label: 'Marine', swatch: '#1f2f6b', set: { jacket: '#1f2f6b', jacketTrim: '#e0bd55', helmet: '#1a1f45', helmetBand: '#e0bd55', breeches: '#ffffff', shirt: '#ffffff', boots: '#2b2430', gloves: '#ffffff' } },
  { id: 'rose', label: 'Rose', swatch: '#e0508b', set: { jacket: '#e0508b', jacketTrim: '#ffffff', helmet: '#3a2a4a', helmetBand: '#ff9fc6', breeches: '#f3e6c4', shirt: '#ffffff', boots: '#2b2430', gloves: '#ffffff' } },
  { id: 'rouge', label: 'Rouge', swatch: '#b52a35', set: { jacket: '#b52a35', jacketTrim: '#ffffff', helmet: '#262a30', helmetBand: '#ffd23f', breeches: '#ffffff', shirt: '#ffffff', boots: '#2b2430', gloves: '#ffffff' } },
  { id: 'vert', label: 'Forêt', swatch: '#2d7a4f', set: { jacket: '#2d7a4f', jacketTrim: '#f3e6c4', helmet: '#23382c', helmetBand: '#e0bd55', breeches: '#f3e6c4', shirt: '#ffffff', boots: '#5a3322', gloves: '#f3e6c4' } },
  { id: 'violet', label: 'Violet', swatch: '#6b46b8', set: { jacket: '#6b46b8', jacketTrim: '#ffd23f', helmet: '#2e2250', helmetBand: '#ffd23f', breeches: '#ffffff', shirt: '#ffffff', boots: '#2b2430', gloves: '#ffffff' } }
];

const ST = (c: string, w = 2.2) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const lin = (id: string, x1: number, y1: number, x2: number, y2: number, s: [number, string, number?][]) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`;
const LEATHER = '#4a2e20';

/** Origine commune : la hanche de la cavalière, posée sur la selle. */
export function riderParts(L: RiderLook): Record<string, Part> {
  const ol = darken(L.jacket, 0.62);
  const olSkin = darken(L.skin, 0.55);
  const boy = L.gender === 'garcon';
  const p: Record<string, Part> = {};
  const brOL = darken(L.breeches, 0.5), btOL = darken(L.boots, 0.6);
  const metal = '#c9ced8', metalOL = '#5d6270';

  // --- jambe : étrivière, cuisse (culotte), botte haute, étrier. Talon bas, jambe sous le corps.
  const THIGH = 'M -16,-6 C -10,-13 2,-11 12,-4 C 22,3 33,13 41,23 C 45,28 45,36 40,40 C 35,43 29,41 23,36 C 12,28 -3,19 -13,12 C -20,8 -21,-1 -16,-6 Z';
  const BOOT = 'M 44,34 C 43,52 36,70 31,81 C 35,83 42,84 48,86 C 55,88 55,95 48,96 L 17,96.5 L 15,101 L 4,101 L 4,93 C 4,84 8,76 12,66 C 16,56 20,48 21,41 C 27,36 37,34 44,34 Z';
  p.leg = {
    x: -26, y: -22, w: 90, h: 130,
    defs: lin('br', 0, -14, 0, 46, [[0, lighten(L.breeches, 0.25)], [1, darken(L.breeches, 0.1)]])
      + lin('bt', 4, 0, 46, 0, [[0, darken(L.boots, 0.25)], [0.55, L.boots], [0.8, lighten(L.boots, 0.28)], [1, L.boots]]),
    body: `<path d="M 3,-2 L 29,82" stroke="${darken(LEATHER, 0.4)}" stroke-width="6.4" stroke-linecap="round"/><path d="M 3,-2 L 29,82" stroke="${LEATHER}" stroke-width="4" stroke-linecap="round"/>
      <path d="${BOOT}" fill="url(#bt)" ${ST(btOL, 2.2)}/>
      <path d="M 21,41 C 27,36 37,34 44,34 L 43.5,40 C 36,40 28,42 21.5,46 Z" fill="${darken(L.boots, 0.35)}"/>
      <path d="M 38,44 C 36,58 32,70 28,79" fill="none" stroke="${lighten(L.boots, 0.5)}" stroke-width="2.4" opacity=".55" stroke-linecap="round"/>
      <path d="M 31,81 C 30,86 26,90 18,92" fill="none" stroke="${btOL}" stroke-width="1.4" opacity=".6" stroke-linecap="round"/>
      <path d="M 18,96.5 L 47,96" stroke="${darken(L.boots, 0.5)}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M 19,99 C 19,88 24,82 30,82 C 36,82 42,88 42,99" fill="none" stroke="${metalOL}" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M 19,99 C 19,88 24,82 30,82 C 36,82 42,88 42,99" fill="none" stroke="${metal}" stroke-width="2.2" stroke-linecap="round"/>
      <rect x="16" y="97.5" width="29" height="4.5" rx="2" fill="${metal}" ${ST(metalOL, 1.6)}/>
      <path d="${THIGH}" fill="url(#br)" ${ST(brOL, 2.2)}/>
      <path d="M 24,22 C 30,22 38,25 42,31 C 41,36 38,39 33,39 C 28,34 24,28 24,22 Z" fill="${darken(L.breeches, 0.12)}" opacity=".5"/>
      <path d="M -8,-8 C 6,-6 22,4 36,18" fill="none" stroke="#fff" stroke-width="2.4" opacity=".45" stroke-linecap="round"/>
      <path d="M -12,6 C 0,12 10,22 18,32" fill="none" stroke="${darken(L.breeches, 0.25)}" stroke-width="1.6" opacity=".4" stroke-linecap="round"/>`
  };

  // --- buste : veste de concours (basques sur la selle), col, boutons
  const JACKET = 'M -18,7 C -23,-10 -17,-34 -7,-52 C -1,-64 7,-72 17,-75 L 32,-75 C 40,-69 44,-59 42,-47 C 40,-33 34,-19 31,-7 C 31,0 33,5 35,9 C 17,14 -3,13 -18,7 Z';
  p.torso = {
    x: -30, y: -90, w: 80, h: 106,
    defs: lin('j', -20, -70, 40, 0, [[0, darken(L.jacket, 0.18)], [0.45, L.jacket], [0.8, lighten(L.jacket, 0.2)], [1, L.jacket]]),
    body: `<path d="M -18,7 C -26,8 -30,2 -28,-6 C -24,-2 -20,0 -16,0 Z" fill="${darken(L.jacket, 0.2)}" ${ST(ol, 2)}/>
      <path d="${JACKET}" fill="url(#j)" ${ST(ol, 2.4)}/>
      <path d="M -10,-46 C -14,-30 -16,-14 -12,4" fill="none" stroke="${darken(L.jacket, 0.35)}" stroke-width="2" opacity=".45" stroke-linecap="round"/>
      <path d="M 8,-12 C 14,-8 22,-6 31,-8" fill="none" stroke="${darken(L.jacket, 0.4)}" stroke-width="1.6" opacity=".5" stroke-linecap="round"/>
      <path d="M 19,-75 L 32,-75 C 33,-66 33,-58 31,-50 C 26,-58 22,-66 19,-75 Z" fill="${L.shirt}" ${ST('#9aa0ae', 1.6)}/>
      <path d="M 17,-75 C 21,-64 26,-55 32,-48 L 36,-56" fill="none" stroke="${L.jacketTrim}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="35" cy="-38" r="2.6" fill="${L.helmetBand}" ${ST(darken(L.helmetBand, 0.5), 1)}/><circle cx="33" cy="-24" r="2.6" fill="${L.helmetBand}" ${ST(darken(L.helmetBand, 0.5), 1)}/>
      <path d="M 2,-64 C 10,-70 20,-72 28,-70" fill="none" stroke="${lighten(L.jacket, 0.45)}" stroke-width="2.4" opacity=".45" stroke-linecap="round"/>`
  };

  // --- bras : épaule (0,0), coude, main gantée basse qui tient les rênes (47,34)
  const SLEEVE = 'M -9,-6 C 0,-11 9,-6 12,3 C 15,12 17,20 18,27 C 25,26 32,26 39,27 L 41,40 C 31,41 19,42 8,40 C 1,38 -3,32 -5,24 C -8,14 -11,3 -9,-6 Z';
  p.arm = {
    x: -16, y: -16, w: 80, h: 70,
    defs: lin('a', 0, -8, 0, 42, [[0, lighten(L.jacket, 0.18)], [1, darken(L.jacket, 0.15)]]),
    body: `<path d="${SLEEVE}" fill="url(#a)" ${ST(ol, 2.2)}/>
      <path d="M -2,0 C 2,10 5,20 8,30" fill="none" stroke="${lighten(L.jacket, 0.4)}" stroke-width="2" opacity=".45" stroke-linecap="round"/>
      <path d="M 7,34 C 16,36 26,36 36,34" fill="none" stroke="${darken(L.jacket, 0.35)}" stroke-width="1.5" opacity=".5" stroke-linecap="round"/>
      <path d="M 36,26.5 L 38.5,40.5" stroke="${L.jacketTrim}" stroke-width="3" stroke-linecap="round" opacity=".9"/>
      <path d="M 39,27 C 44,24 52,25 55,30 C 57,35 55,41 49,42 C 44,43 40,41 39,38 Z" fill="${L.gloves}" ${ST('#7d8090', 1.8)}/>
      <path d="M 44,26 C 48,22 54,23 55,27" fill="none" stroke="#7d8090" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M 46,31 C 49,32 52,32 54,31" fill="none" stroke="#7d8090" stroke-width="1.2" opacity=".7" stroke-linecap="round"/>`
  };

  // --- tête : visage rond et doux, grands yeux, bombe avec visière et jugulaire
  const FACE = 'M -14,-40 C -16,-26 -8,-13 4,-11 C 10,-9 16,-9 22,-11 C 28,-13 31,-17 31.5,-22 C 32.5,-25 34.5,-27 36,-29.5 C 38.5,-31 38.5,-35 36,-36.5 C 36,-42 34,-48 30,-54 C 20,-66 -10,-62 -14,-40 Z';
  const hairD = darken(L.hair, 0.55);
  const lashes = boy ? '' : `<path d="M 15.6,-40.5 Q 13.6,-41.5 12,-43.5 M 17,-42.6 Q 15.6,-45.2 14.6,-47" fill="none" stroke="#2a1612" stroke-width="1.6" stroke-linecap="round"/>`;
  const fringe = boy
    ? `<path d="M 31,-54 C 31,-50 29.5,-48 27.5,-47.5 C 27.5,-49.5 26.5,-50.5 24.5,-51.5 C 23.5,-49.5 21.5,-48.5 18.5,-48.5 C 19.5,-50.5 19.5,-52.5 18.5,-54.5 Z" fill="url(#hr)" ${ST(hairD, 1.4)}/>
       <path d="M -10,-40 C -10,-34 -8,-30 -6,-28 C -4,-32 -4,-36 -4,-40 Z" fill="url(#hr)" ${ST(hairD, 1.4)}/>`
    : `<path d="M 33,-54 C 34,-48 32.5,-44.5 29.5,-43 C 29.5,-45.5 28.5,-47.5 26.5,-49 C 25.5,-46.5 23,-45 19.5,-45 C 21,-47.5 21,-50.5 20,-54.5 Z" fill="url(#hr)" ${ST(hairD, 1.4)}/>
       <path d="M -12,-42 C -14,-32 -12,-22 -8,-16 C -5,-22 -4,-30 -4,-42 Z" fill="url(#hr)" ${ST(hairD, 1.4)}/>`;
  p.head = {
    x: -34, y: -86, w: 96, h: 100,
    defs: `<radialGradient id="f" cx=".55" cy=".45" r=".7"><stop offset="0" stop-color="${lighten(L.skin, 0.35)}"/><stop offset=".7" stop-color="${L.skin}"/><stop offset="1" stop-color="${darken(L.skin, 0.12)}"/></radialGradient>
      <radialGradient id="h" cx=".4" cy=".25" r=".85"><stop offset="0" stop-color="${lighten(L.helmet, 0.35)}"/><stop offset=".6" stop-color="${L.helmet}"/><stop offset="1" stop-color="${darken(L.helmet, 0.25)}"/></radialGradient>
      ${lin('hr', 0, -56, 0, -16, [[0, lighten(L.hair, 0.15)], [1, darken(L.hair, 0.25)]])}`,
    body: `<path d="M -3,-14 L 12,-14 L 13,2 L -2,3 Z" fill="${darken(L.skin, 0.1)}"/>
      <path d="M -6,-7 C 0,-11 8,-11 15,-9 L 16,4 C 8,2 0,2 -5,5 Z" fill="${L.shirt}" ${ST('#9aa0ae', 1.8)}/>
      <path d="${FACE}" fill="url(#f)" ${ST(olSkin, 2.2)}/>
      <path d="M 4,-11 C 10,-9 16,-9 22,-11" fill="none" stroke="${darken(L.skin, 0.2)}" stroke-width="2" opacity=".35" stroke-linecap="round"/>
      ${fringe}
      <ellipse cx="-6" cy="-34" rx="4.6" ry="6.4" fill="${L.skin}" ${ST(olSkin, 1.8)}/>
      <path d="M -6.5,-38 C -4,-36 -4,-32 -6.5,-30" fill="none" stroke="${olSkin}" stroke-width="1.3" opacity=".6" stroke-linecap="round"/>
      <ellipse cx="21" cy="-35" rx="5.4" ry="7" fill="#2a1612"/>
      <ellipse cx="21.6" cy="-34" rx="4" ry="5.4" fill="${boy ? '#5a3a22' : '#6b3f22'}"/>
      <ellipse cx="22" cy="-33.5" rx="2.2" ry="3" fill="#1a0c08"/>
      <circle cx="19.4" cy="-37.6" r="2.1" fill="#fff"/><circle cx="23.4" cy="-31" r="1" fill="#fff" opacity=".9"/>
      <path d="M 15.4,-39 C 16.5,-43.8 25.5,-44.2 26.8,-39" fill="none" stroke="#2a1612" stroke-width="${boy ? 2 : 2.3}" stroke-linecap="round"/>
      ${lashes}
      <ellipse cx="33.4" cy="-36" rx="1.9" ry="4.6" fill="#2a1612"/><circle cx="33" cy="-37.6" r=".9" fill="#fff"/>
      ${boy ? `<path d="M 15.5,-45.5 C 19,-47.5 24,-47.5 27.5,-46" fill="none" stroke="${darken(L.hair, 0.35)}" stroke-width="2.4" stroke-linecap="round"/>` : ''}
      <ellipse cx="17" cy="-24" rx="5" ry="3" fill="#ff8a80" opacity="${boy ? 0.25 : 0.45}"/>
      <path d="M 37,-33 C 38.5,-31 37.5,-29.5 35.5,-29.5" fill="none" stroke="${olSkin}" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M 24,-21 C 27,-18.5 30,-19 31.5,-21.5" fill="none" stroke="#8a3a32" stroke-width="2" stroke-linecap="round"/>
      <path d="M -7,-42 C -6,-32 -2,-22 2,-18 C 8,-13 15,-11 20,-11" fill="none" stroke="${darken(L.helmet, 0.45)}" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M 8,-48 C 6,-36 4,-26 2,-18" fill="none" stroke="${darken(L.helmet, 0.45)}" stroke-width="1.8" stroke-linecap="round"/>
      <rect x="-0.5" y="-21" width="5" height="5" rx="1.2" fill="${L.helmetBand}" ${ST(darken(L.helmetBand, 0.5), 1)}/>
      <path d="M -21,-40 C -26,-64 -2,-84 22,-77 C 34,-73 41,-63 41,-52 C 26,-55 2,-50 -21,-40 Z" fill="url(#h)" ${ST(darken(L.helmet, 0.55), 2.4)}/>
      <path d="M 31,-55 C 42,-60 54,-58 59,-51 C 52,-47 41,-47 31,-49 Z" fill="${darken(L.helmet, 0.12)}" ${ST(darken(L.helmet, 0.55), 2.2)}/>
      <path d="M -20,-44 C 2,-54 22,-57 40,-54" fill="none" stroke="${L.helmetBand}" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M -6,-71 C 4,-77 16,-78 24,-74" fill="none" stroke="${lighten(L.helmet, 0.6)}" stroke-width="3" opacity=".5" stroke-linecap="round"/>
      <path d="M 8,-80 C 4,-70 2,-60 2,-52" fill="none" stroke="${darken(L.helmet, 0.4)}" stroke-width="1.6" opacity=".6" stroke-linecap="round"/>
      <circle cx="-14" cy="-52" r="2" fill="${darken(L.helmet, 0.45)}" opacity=".7"/>`
  };

  // --- cheveux qui dépassent derrière la bombe (pivot sous l'arrière du casque)
  const tie = `<rect x="-8" y="-8" width="10" height="9" rx="3" fill="${L.helmetBand}" stroke="${darken(L.helmetBand, 0.4)}" stroke-width="1.6" transform="rotate(-20 -3 -3)"/>`;
  const hi = lighten(L.hair, 0.4);
  let hairBody: string;
  if (L.hairStyle === 'queue') {
    hairBody = `<path d="M 4,-4 C -14,-10 -32,0 -38,20 C -44,42 -40,64 -30,80 C -28,70 -26,62 -22,56 C -20,64 -16,70 -10,72 C -14,60 -12,46 -8,36 C -4,24 0,14 6,4 Z" fill="url(#b)" ${ST(hairD, 2.2)}/>
      <path d="M -6,0 C -22,14 -28,38 -26,62 M -14,-2 C -32,18 -34,44 -30,66 M -6,14 C -14,30 -16,46 -14,62" stroke="${hi}" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/>${tie}`;
  } else if (L.hairStyle === 'chignon') {
    hairBody = `<path d="M 4,-6 C -4,-8 -12,-4 -12,2 L 2,6 Z" fill="url(#b)" ${ST(hairD, 1.8)}/>
      <circle cx="-14" cy="6" r="14" fill="url(#b)" ${ST(hairD, 2.2)}/>
      <path d="M -24,2 C -18,-6 -8,-4 -4,4 M -26,10 C -18,4 -8,8 -4,14 M -20,17 C -14,14 -8,16 -6,19" stroke="${hairD}" stroke-width="1.6" fill="none" opacity=".55" stroke-linecap="round"/>
      <path d="M -22,-2 C -18,-6 -12,-6 -8,-3" stroke="${hi}" stroke-width="2.4" fill="none" opacity=".6" stroke-linecap="round"/>${tie}`;
  } else if (L.hairStyle === 'courts') {
    hairBody = boy
      ? `<path d="M 8,-6 C 0,-8 -8,-4 -9,2 C -6,2 -5,4 -4,7 C -1,5 1,6 3,9 C 5,4 9,0 8,-6 Z" fill="url(#b)" ${ST(hairD, 1.8)}/>
      <path d="M 3,-4 C -1,-4 -4,-2 -6,1" stroke="${hi}" stroke-width="1.6" fill="none" opacity=".6" stroke-linecap="round"/>`
      : `<path d="M 8,-6 C -4,-9 -14,-2 -14,8 C -10,7 -8,9 -6,14 C -3,10 0,11 2,16 C 4,9 9,2 8,-6 Z" fill="url(#b)" ${ST(hairD, 2)}/>
      <path d="M 2,-4 C -4,-4 -9,0 -11,5" stroke="${hi}" stroke-width="1.8" fill="none" opacity=".6" stroke-linecap="round"/>`;
  } else {
    let knots = '';
    for (let i = 0; i < 5; i++) {
      const x = -10 - i * 4.4, y = 8 + i * 11.5, k = 1 - i * 0.07;
      knots += `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${i % 2 ? 18 : -18})"><ellipse rx="${(7.5 * k).toFixed(1)}" ry="${(7 * k).toFixed(1)}" fill="url(#b)" ${ST(hairD, 1.8)}/><path d="M ${(-4 * k).toFixed(1)},-2 Q 0,2 ${(4 * k).toFixed(1)},-2" stroke="${hairD}" stroke-width="1.3" fill="none" opacity=".6"/><ellipse cx="-2" cy="-3" rx="2.4" ry="1.4" fill="#fff" opacity=".3"/></g>`;
    }
    hairBody = `<path d="M 6,-4 C -2,-8 -10,-4 -12,4 L -4,10 Z" fill="url(#b)" ${ST(hairD, 1.8)}/>${knots}
      <path d="M -30,58 C -34,66 -34,74 -30,80 C -28,74 -24,70 -22,64 Z" fill="url(#b)" ${ST(hairD, 1.8)}/>
      <g transform="translate(-28,60)"><rect x="-5" y="-4" width="10" height="7" rx="3" fill="${L.helmetBand}" ${ST(darken(L.helmetBand, 0.4), 1.4)} transform="rotate(-20)"/></g>`;
  }
  p.braid = {
    x: -54, y: -16, w: 64, h: 102,
    defs: lin('b', 0, -10, 0, 80, [[0, lighten(L.hair, 0.15)], [1, darken(L.hair, 0.3)]]),
    body: hairBody
  };
  return p;
}
