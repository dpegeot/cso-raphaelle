import { Part, darken, lighten } from './svg';

/** Les obstacles sont vus en 3/4 : le plan de l'obstacle va du bas-gauche (près) au haut-droite (loin). */
export const NEAR = { x: -42, y: 28 };
export const FAR = { x: 42, y: -28 };

export interface Scheme { a: string; b: string; wood: string }
export const SCHEMES: Scheme[] = [
  { a: '#d9433b', b: '#fff8ec', wood: '#b57a45' },
  { a: '#2f78c4', b: '#fff8ec', wood: '#b57a45' },
  { a: '#f2c230', b: '#3b8a4a', wood: '#a8703c' },
  { a: '#f2762e', b: '#6b46b8', wood: '#b57a45' }
];

/** Barre rayée, centrée sur son milieu (pivot = centre). */
export function railPart(s: Scheme): Part {
  const line = `M ${NEAR.x},${NEAR.y} L ${FAR.x},${FAR.y}`;
  return {
    x: -58, y: -46, w: 116, h: 92,
    body: `<path d="${line}" stroke="${darken(s.a, 0.55)}" stroke-width="19" stroke-linecap="round" fill="none"/>
      <path d="${line}" stroke="${s.b}" stroke-width="14" stroke-linecap="round" fill="none"/>
      <path d="${line}" stroke="${s.a}" stroke-width="14" fill="none" stroke-dasharray="14 14" stroke-dashoffset="2"/>
      <path d="M ${NEAR.x - 1},${NEAR.y - 3} L ${FAR.x - 1},${FAR.y - 3}" stroke="#fff" stroke-width="2" opacity=".5" fill="none" stroke-linecap="round"/>`
  };
}

/** Montant vertical rayé. Le pivot est le pied du montant. */
export function postPart(s: Scheme, H: number): Part {
  const h = H + 34;
  let stripes = '';
  for (let y = 0; y < h; y += 22) stripes += `<rect x="-9" y="${-y - 22}" width="18" height="22" fill="${(y / 22) % 2 ? s.b : s.a}"/>`;
  return {
    x: -16, y: -h - 16, w: 32, h: h + 24,
    defs: `<clipPath id="p"><rect x="-9" y="${-h}" width="18" height="${h}" rx="5"/></clipPath>`,
    body: `<g clip-path="url(#p)">${stripes}</g>
      <rect x="-9" y="${-h}" width="18" height="${h}" rx="5" fill="none" stroke="${darken(s.a, 0.55)}" stroke-width="2.2"/>
      <rect x="-4" y="${-h + 4}" width="4" height="${h - 8}" fill="#fff" opacity=".28"/>
      <circle cx="0" cy="${-h - 3}" r="11" fill="${s.a}" stroke="${darken(s.a, 0.55)}" stroke-width="2.2"/>
      <circle cx="-3" cy="${-h - 6}" r="3" fill="#fff" opacity=".55"/>
      <ellipse cx="0" cy="2" rx="14" ry="5" fill="#000" opacity=".18"/>`
  };
}

/** Planches peintes (obstacle plein). Pivot : milieu du bas de la planche. */
export function planksPart(s: Scheme, hgt: number): Part {
  const L = `${NEAR.x},${NEAR.y} ${FAR.x},${FAR.y} ${FAR.x},${FAR.y - hgt} ${NEAR.x},${NEAR.y - hgt}`;
  let bands = '';
  const n = 6;
  for (let i = 0; i < n; i++) {
    const x0 = NEAR.x + ((FAR.x - NEAR.x) * i) / n, x1 = NEAR.x + ((FAR.x - NEAR.x) * (i + 1)) / n;
    const y0 = NEAR.y + ((FAR.y - NEAR.y) * i) / n, y1 = NEAR.y + ((FAR.y - NEAR.y) * (i + 1)) / n;
    bands += `<polygon points="${x0},${y0} ${x1},${y1} ${x1},${y1 - hgt} ${x0},${y0 - hgt}" fill="${i % 2 ? s.b : s.a}"/>`;
  }
  return {
    x: -52, y: -hgt - 46, w: 104, h: hgt + 92,
    body: `${bands}<polygon points="${L}" fill="none" stroke="${darken(s.a, 0.55)}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M ${NEAR.x},${NEAR.y - hgt + 5} L ${FAR.x},${FAR.y - hgt + 5}" stroke="#fff" opacity=".35" stroke-width="3"/>`
  };
}

/** Jardinière fleurie posée devant l'obstacle. Pivot : milieu du bas. */
export function flowersPart(): Part {
  let f = '';
  const cols = ['#ff7aa8', '#ffe45c', '#ffffff', '#c7a2ff', '#ff9a3c'];
  for (let i = 0; i < 9; i++) {
    const x = -30 + i * 7.5, y = -24 - (i % 3) * 5;
    f += `<path d="M ${x},-14 L ${x},${y}" stroke="#4f8a2e" stroke-width="2"/><circle cx="${x}" cy="${y}" r="5.4" fill="${cols[i % 5]}" stroke="#00000033" stroke-width="1"/><circle cx="${x}" cy="${y}" r="1.8" fill="#f3a21f"/>`;
  }
  return {
    x: -44, y: -50, w: 88, h: 58,
    body: `<ellipse cx="0" cy="-12" rx="40" ry="10" fill="#4f8a2e"/>${f}
      <path d="M -38,-14 L -34,4 L 34,4 L 38,-14 Z" fill="#b57a45" stroke="#6b4423" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M -36,-8 L 36,-8" stroke="#6b4423" stroke-width="1.6" opacity=".6"/>
      <ellipse cx="0" cy="6" rx="40" ry="5" fill="#000" opacity=".15"/>`
  };
}

/** Panneau numéroté (le numéro est écrit par-dessus avec du texte). */
export function signPart(s: Scheme): Part {
  return {
    x: -22, y: -22, w: 44, h: 44,
    body: `<circle r="19" fill="#fff8ec" stroke="${darken(s.a, 0.5)}" stroke-width="3.5"/><circle r="14" fill="none" stroke="${s.a}" stroke-width="2"/>`
  };
}

/** Portique d'arrivée en fausse 3D, comme les obstacles : un montant derrière le poney, un devant, et la poutre
 *  (avec panneau « ARRIVÉE » et fanions) qui les relie en profondeur. Pivot : centre du portique, au sol. */
export const GATE = { n: { x: -120, y: 78 }, f: { x: 120, y: -78 }, h: 420 };
const gateLerp = (t: number, up = 0) => ({ x: GATE.n.x + (GATE.f.x - GATE.n.x) * t, y: GATE.n.y + (GATE.f.y - GATE.n.y) * t - up });
function gatePost(p: { x: number; y: number }, w: number): string {
  const h = GATE.h;
  let bands = '';
  for (let y = 0; y < h; y += 60) bands += `<rect x="${p.x - w / 2}" y="${p.y - y - 30}" width="${w}" height="30" fill="#d9433b"/>`;
  return `<clipPath id="gp${Math.round(w)}"><rect x="${p.x - w / 2}" y="${p.y - h}" width="${w}" height="${h}" rx="6"/></clipPath>
    <rect x="${p.x - w / 2}" y="${p.y - h}" width="${w}" height="${h}" rx="6" fill="#fff8ec"/>
    <g clip-path="url(#gp${Math.round(w)})">${bands}</g>
    <rect x="${p.x - w / 2}" y="${p.y - h}" width="${w}" height="${h}" rx="6" fill="none" stroke="#6b4423" stroke-width="2.6"/>
    <rect x="${p.x - w / 2 + 4}" y="${p.y - h + 6}" width="${w * 0.22}" height="${h - 12}" fill="#fff" opacity=".28"/>
    <circle cx="${p.x}" cy="${p.y - h - 4}" r="${w * 0.7}" fill="#ffd23f" stroke="#6b4423" stroke-width="2.4"/>
    <ellipse cx="${p.x}" cy="${p.y + 3}" rx="${w * 1.2}" ry="${w * 0.4}" fill="#000" opacity=".2"/>`;
}
/** Partie derrière le poney : ligne au sol, montant du fond, poutre, panneau, fanions. */
export function finishBackPart(): Part {
  const { n, f, h } = GATE;
  let check = '';
  const seg = 10;
  for (let r = 0; r < 2; r++) for (let i = 0; i < seg; i++) {
    const a = gateLerp(i / seg), b = gateLerp((i + 1) / seg), x0 = r * 18 - 18;
    check += `<polygon points="${a.x + x0},${a.y} ${b.x + x0},${b.y} ${b.x + x0 + 18},${b.y} ${a.x + x0 + 18},${a.y}" fill="${(i + r) % 2 ? '#2b2b3a' : '#ffffff'}"/>`;
  }
  const t0 = gateLerp(0, h), t1 = gateLerp(1, h), th = 34;
  // fanions sous la poutre
  let flags = '';
  const cs = ['#d9433b', '#ffd23f', '#2f78c4', '#3aa675', '#f2762e'];
  [0.03, 0.08, 0.13, 0.18, 0.82, 0.87, 0.92, 0.97].forEach((t, i) => {
    const q = gateLerp(t, h - th);
    flags += `<polygon points="${q.x - 11},${q.y} ${q.x + 11},${q.y} ${q.x},${q.y + 34}" fill="${cs[i % 5]}" stroke="#00000033" stroke-width="1.4"/>`;
  });
  // panneau entre les montants (le texte suit la pente de la poutre)
  const q0 = gateLerp(0.2, h - th), q1 = gateLerp(0.8, h - th), bh = 60;
  const slope = (q1.y - q0.y) / (q1.x - q0.x);
  const mid = { x: (q0.x + q1.x) / 2, y: (q0.y + q1.y) / 2 + bh / 2 };
  return {
    x: -170, y: -h - 150, w: 360, h: h + 150 + 110,
    defs: `<linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ea5846"/><stop offset="1" stop-color="#b23a2e"/></linearGradient>`,
    body: `${check}
      ${gatePost(f, 20)}
      <polygon points="${t0.x},${t0.y} ${t1.x},${t1.y} ${t1.x},${t1.y + th} ${t0.x},${t0.y + th}" fill="url(#gb)" stroke="#6b4423" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M ${t0.x},${t0.y + 6} L ${t1.x},${t1.y + 6}" stroke="#fff" stroke-width="3" opacity=".35"/>
      ${flags}
      <polygon points="${q0.x},${q0.y + th - 2} ${q1.x},${q1.y + th - 2} ${q1.x},${q1.y + th - 2 + bh} ${q0.x},${q0.y + th - 2 + bh}" fill="#fff6dc" stroke="#6b4423" stroke-width="2.6" stroke-linejoin="round"/>
      <g transform="matrix(1 ${slope} 0 1 ${mid.x} ${mid.y + th - 2 - bh / 2 + 4})"><text x="0" y="0" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="27" fill="#b23a2e" text-anchor="middle" dominant-baseline="middle">ARRIVÉE</text></g>`
  };
}
/** Partie devant le poney : montant du premier plan (un peu plus gros). */
export function finishFrontPart(): Part {
  return { x: -170, y: -GATE.h - 150, w: 360, h: GATE.h + 150 + 110, body: gatePost(GATE.n, 26) };
}

export function rosettePart(color: string): Part {
  const d = darken(color, 0.35), l = lighten(color, 0.45);
  let pleats = '';
  for (let i = 0; i < 16; i++) pleats += `<ellipse cx="0" cy="-46" rx="11" ry="16" fill="${i % 2 ? color : l}" stroke="${d}" stroke-width="1.6" transform="rotate(${i * 22.5})"/>`;
  return {
    x: -70, y: -70, w: 140, h: 190,
    body: `<path d="M -22,10 L -40,110 L -22,96 L -8,116 L 4,20 Z" fill="${color}" stroke="${d}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M 22,10 L 40,110 L 22,96 L 8,116 L -4,20 Z" fill="${l}" stroke="${d}" stroke-width="2.4" stroke-linejoin="round"/>
      ${pleats}<circle r="34" fill="${color}" stroke="${d}" stroke-width="3"/><circle r="25" fill="none" stroke="${l}" stroke-width="3"/>
      <path d="M 0,-15 L 4.5,-4.5 L 16,-3.5 L 7.5,4 L 10,15 L 0,9 L -10,15 L -7.5,4 L -16,-3.5 L -4.5,-4.5 Z" fill="${l}" stroke="${d}" stroke-width="1.6" stroke-linejoin="round"/>`
  };
}
export const ROSETTES = { gold: '#f5c035', silver: '#c5cfdc', bronze: '#d58a45' } as const;

export function coinPart(): Part {
  return {
    x: -22, y: -22, w: 44, h: 44,
    body: `<circle r="20" fill="#f5c035" stroke="#a8711a" stroke-width="3"/><circle r="14.5" fill="none" stroke="#fde28a" stroke-width="2.5"/>
      <path d="M 0,-9 L 3,-3 L 9.5,-2.5 L 4.5,2 L 6,8.5 L 0,5 L -6,8.5 L -4.5,2 L -9.5,-2.5 L -3,-3 Z" fill="#fde28a" stroke="#a8711a" stroke-width="1.6" stroke-linejoin="round"/>`
  };
}

export function shadowPart(): Part {
  return { x: -150, y: -20, w: 300, h: 40, defs: `<radialGradient id="s"><stop offset="0" stop-color="#2a1228" stop-opacity=".55"/><stop offset="1" stop-color="#2a1228" stop-opacity="0"/></radialGradient>`, body: `<ellipse rx="148" ry="18" fill="url(#s)"/>` };
}

// ================= cross country =================
/** Tronc couché. Le pivot est le pied de l'obstacle (milieu). */
export function logPart(H: number): Part {
  const r = H / 2, cy = -r;
  const line = `M ${NEAR.x},${NEAR.y + cy} L ${FAR.x},${FAR.y + cy}`;
  let bark = '';
  for (let i = 0; i < 5; i++) { const t = 0.15 + i * 0.18; bark += `<path d="M ${NEAR.x + (FAR.x - NEAR.x) * t},${NEAR.y + (FAR.y - NEAR.y) * t + cy - r * 0.6} l 3,${r * 0.5}" stroke="#4a2c18" stroke-width="2" opacity=".5" stroke-linecap="round"/>`; }
  return {
    x: -66, y: -H - 40, w: 132, h: H + 90,
    body: `<ellipse cx="0" cy="6" rx="62" ry="12" fill="#000" opacity=".16"/>
      <path d="${line}" stroke="#4a2c18" stroke-width="${H + 4.5}" stroke-linecap="round" fill="none"/>
      <path d="${line}" stroke="#8a5a34" stroke-width="${H}" stroke-linecap="round" fill="none"/>
      <path d="M ${NEAR.x + 6},${NEAR.y + cy - r * 0.45} L ${FAR.x - 6},${FAR.y + cy - r * 0.45}" stroke="#b98250" stroke-width="${Math.max(5, H * 0.22)}" stroke-linecap="round" opacity=".7" fill="none"/>
      ${bark}
      <ellipse cx="${NEAR.x}" cy="${NEAR.y + cy}" rx="${r * 0.42}" ry="${r}" fill="#d9a96a" stroke="#4a2c18" stroke-width="2.6"/>
      <ellipse cx="${NEAR.x}" cy="${NEAR.y + cy}" rx="${r * 0.26}" ry="${r * 0.62}" fill="none" stroke="#a87a44" stroke-width="2"/>
      <ellipse cx="${NEAR.x}" cy="${NEAR.y + cy}" rx="${r * 0.1}" ry="${r * 0.25}" fill="none" stroke="#a87a44" stroke-width="2"/>
      <path d="M ${NEAR.x - 10},${NEAR.y + 4} q 10,10 24,2 M ${FAR.x - 8},${FAR.y + 4} q 10,8 22,0" stroke="#3f8a35" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>`
  };
}

/** Haie fleurie (obstacle plein). */
export function hedgePart(H: number): Part {
  const n = 9;
  let leaves = '', flowers = '';
  const cols = ['#ff7aa8', '#ffe45c', '#ffffff'];
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = NEAR.x + (FAR.x - NEAR.x) * t, y = NEAR.y + (FAR.y - NEAR.y) * t;
    leaves += `<circle cx="${x}" cy="${y - H + 6}" r="${H * 0.26}" fill="#3f8a3c" stroke="#245a2a" stroke-width="2.2"/>`;
    if (i % 2 === 0) flowers += `<circle cx="${x + 2}" cy="${y - H + 4}" r="3.6" fill="${cols[(i / 2) % 3]}" stroke="#00000033" stroke-width="1"/>`;
  }
  const poly = `${NEAR.x},${NEAR.y} ${FAR.x},${FAR.y} ${FAR.x},${FAR.y - H + 8} ${NEAR.x},${NEAR.y - H + 8}`;
  return {
    x: -66, y: -H - 40, w: 132, h: H + 80,
    body: `<ellipse cx="0" cy="6" rx="60" ry="11" fill="#000" opacity=".16"/>
      <polygon points="${poly}" fill="#2f7a34" stroke="#245a2a" stroke-width="2.4" stroke-linejoin="round"/>
      <polygon points="${poly}" fill="#4f9c44" opacity=".35"/>
      ${leaves}${flowers}
      <path d="M ${NEAR.x + 8},${NEAR.y - H * 0.5} l 12,-5 M ${NEAR.x + 28},${NEAR.y - H * 0.25} l 12,-5 M ${NEAR.x + 18},${NEAR.y - H * 0.75} l 10,-4" stroke="#8ccb52" stroke-width="3" opacity=".6" stroke-linecap="round"/>`
  };
}

/** Fossé vu du dessus-côté : bande sombre dans le sol. Pivot : gauche, ligne du sol. */
export function ditchPart(W: number): Part {
  return {
    x: -22, y: -24, w: W + 44, h: 92,
    defs: `<linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b4a30"/><stop offset="1" stop-color="#2e1c10"/></linearGradient>`,
    body: `<path d="M -16,4 Q 0,-10 14,-4 L ${W - 14},-4 Q ${W},-10 ${W + 16},4 L ${W + 8},44 Q ${W / 2},66 -8,44 Z" fill="#8a6a3a" stroke="#4a3220" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M 6,2 L ${W - 6},2 L ${W - 14},40 Q ${W / 2},56 14,40 Z" fill="url(#d)"/>
      <path d="M 10,10 L ${W - 10},10" stroke="#000" stroke-width="10" opacity=".25" stroke-linecap="round"/>
      <path d="M 4,-4 q 6,-8 14,0 M ${W - 20},-4 q 6,-8 14,0" stroke="#4f9c44" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M 18,22 l 8,-4 M ${W / 2},28 l 10,-4 M ${W - 28},22 l 8,-4" stroke="#8a6a3a" stroke-width="3" opacity=".6" stroke-linecap="round"/>`
  };
}

/** Mare / gué. Pivot : gauche, ligne du sol. */
export function waterPart(W: number): Part {
  let lily = '', ripple = '';
  for (let i = 0; i < Math.floor(W / 90); i++) { const x = 40 + i * 90, y = 24 + (i % 2) * 8; lily += `<ellipse cx="${x}" cy="${y}" rx="14" ry="5" fill="#3f9c4a" stroke="#245a2a" stroke-width="1.6"/><circle cx="${x + 3}" cy="${y - 3}" r="3" fill="#ff9fcb"/>`; }
  for (let i = 0; i < Math.floor(W / 50); i++) { const x = 20 + i * 50; ripple += `<path d="M ${x},${16 + (i % 3) * 8} q 12,-5 26,0" stroke="#ffffff" stroke-width="2.4" fill="none" opacity=".55" stroke-linecap="round"/>`; }
  return {
    x: -24, y: -26, w: W + 48, h: 96,
    defs: `<linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd0f0"/><stop offset="1" stop-color="#2f7fc4"/></linearGradient>`,
    body: `<path d="M -18,6 Q 0,-12 16,-6 L ${W - 16},-6 Q ${W},-12 ${W + 18},6 L ${W + 10},46 Q ${W / 2},68 -10,46 Z" fill="#a98a56" stroke="#5a4426" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M 4,2 L ${W - 4},2 L ${W - 12},42 Q ${W / 2},58 12,42 Z" fill="url(#w)" stroke="#1f5a96" stroke-width="2"/>
      <path d="M 12,8 L ${W - 12},8" stroke="#ffffff" stroke-width="5" opacity=".35" stroke-linecap="round"/>
      ${ripple}${lily}
      <path d="M 2,-4 q 6,-10 14,0 M 14,-4 q 4,-8 10,0 M ${W - 24},-4 q 6,-10 14,0" stroke="#3f9c4a" stroke-width="4" fill="none" stroke-linecap="round"/>`
  };
}

/** Talus / banquette : un bloc herbeux. Pivot : bas à gauche de la face avant. */
export function bankPart(H: number, L: number): Part {
  let tufts = '', stones = '';
  for (let i = 0; i < Math.floor(L / 46); i++) tufts += `<path d="M ${24 + i * 46},${-H} q 3,-12 8,-2 q 3,-12 8,0" stroke="#4f9c44" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  for (let i = 0; i < Math.floor(L / 60); i++) stones += `<ellipse cx="${30 + i * 60}" cy="${-H * 0.4 + (i % 2) * 14}" rx="13" ry="8" fill="#a8946e" stroke="#6b5a3c" stroke-width="2"/>`;
  return {
    x: -22, y: -H - 40, w: L + 44, h: H + 58,
    defs: `<linearGradient id="k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a47a46"/><stop offset="1" stop-color="#6b4a2a"/></linearGradient>`,
    body: `<ellipse cx="${L / 2}" cy="8" rx="${L / 2 + 16}" ry="10" fill="#000" opacity=".16"/>
      <path d="M -12,2 L 0,${-H} L ${L},${-H} L ${L + 12},2 Z" fill="url(#k)" stroke="#4a3220" stroke-width="2.6" stroke-linejoin="round"/>
      ${stones}
      <path d="M -4,${-H + 2} L 0,${-H - 8} Q ${L / 2},${-H - 18} ${L},${-H - 8} L ${L + 4},${-H + 2} Q ${L / 2},${-H + 14} -4,${-H + 2} Z" fill="#5fb04c" stroke="#2f7a34" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M 10,${-H} Q ${L / 2},${-H - 6} ${L - 10},${-H}" stroke="#a6e07a" stroke-width="3" fill="none" opacity=".7" stroke-linecap="round"/>${tufts}`
  };
}
