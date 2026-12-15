import { Part, rng, vGrad, darken, lighten, mix } from './svg';
import { ScenePalette } from './palette';

export const W = 1600, H = 900;
export const LAYERS = {
  far:    { bottom: 575, h: 300 },
  mid:    { bottom: 650, h: 300 },
  near:   { bottom: 745, h: 280 },
  ground: { top: 690, h: 210 },
  blades: { top: 790, h: 110 }
};
/** Ligne de sol sur laquelle galopent les poneys. */
export const GROUND_Y = 770;

/** Courbe qui se raccorde parfaitement quand l'image est répétée (nombres entiers de vagues). */
function ridge(base: number, waves: [number, number, number][], step = 16): number[] {
  const ys: number[] = [];
  for (let x = 0; x <= W; x += step) {
    let y = base;
    for (const [k, a, ph] of waves) y += a * Math.sin((2 * Math.PI * k * x) / W + ph);
    ys.push(y);
  }
  return ys;
}
const poly = (ys: number[], bottom: number, step = 16) =>
  'M 0,' + bottom + ' ' + ys.map((y, i) => `L ${i * step},${y.toFixed(1)}`).join(' ') + ` L ${W},${bottom} Z`;
const rim = (ys: number[], step = 16) => ys.map((y, i) => `${i ? 'L' : 'M'} ${i * step},${y.toFixed(1)}`).join(' ');
const yAt = (ys: number[], x: number, step = 16) => {
  const i = Math.min(ys.length - 2, Math.max(0, Math.floor(x / step)));
  const t = (x - i * step) / step;
  return ys[i] + (ys[i + 1] - ys[i]) * t;
};
/** Répète un dessin de part et d'autre pour qu'il boucle. */
const wrap = (x: number, m: number, draw: (dx: number) => string) =>
  draw(0) + (x < m ? draw(W) : '') + (x > W - m ? draw(-W) : '');

export function skyPart(P: ScenePalette): Part {
  return {
    x: 0, y: 0, w: W, h: H,
    defs: `<linearGradient id="s" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="500">${P.sky.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>
      <radialGradient id="gl" cx="${P.sunX / W}" cy="${P.sunY / H}" r="0.55" gradientUnits="objectBoundingBox">
        <stop offset="0" stop-color="${P.glow}" stop-opacity=".95"/><stop offset=".35" stop-color="${P.glow}" stop-opacity=".45"/><stop offset="1" stop-color="${P.glow}" stop-opacity="0"/></radialGradient>`,
    body: `<rect width="${W}" height="${H}" fill="url(#s)"/>
      <rect width="${W}" height="${H}" fill="url(#gl)"/>
      ${P.sun ? `<circle cx="${P.sunX}" cy="${P.sunY}" r="70" fill="${P.sun}" opacity=".95"/><circle cx="${P.sunX}" cy="${P.sunY}" r="105" fill="${P.sun}" opacity=".25"/>` : ''}`
  };
}

/** Nuages bien dessinés : ombre violette, corps coloré, bord éclairé. */
export function cloudsPart(P: ScenePalette): Part {
  const r = rng(5);
  const CH = 420;
  const cloud = (cx: number, cy: number, s: number, flat = 1) => {
    // gros cumulus à fond plat : cercles posés sur la ligne cy
    const bumps: [number, number, number][] = [];
    const n = 5 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const rad = (34 + Math.sin(t * Math.PI) * 44 + r() * 14) * s;
      bumps.push([cx + (t - 0.5) * 300 * s, cy - rad * 0.55 * flat, rad]);
    }
    const bottom = cy + 12 * s;
    const clip = `<clipPath id="k${Math.round(cx)}${Math.round(cy)}"><rect x="${cx - 400 * s}" y="${cy - 300 * s}" width="${800 * s}" height="${300 * s + 12 * s}"/></clipPath>`;
    const id = `k${Math.round(cx)}${Math.round(cy)}`;
    const c = (dx: number, dy: number, col: string, k = 1) =>
      bumps.map(([x, y, rr]) => `<circle cx="${(x + dx).toFixed(1)}" cy="${(y + dy).toFixed(1)}" r="${(rr * k).toFixed(1)}" fill="${col}"/>`).join('');
    const base = `<rect x="${cx - 175 * s}" y="${cy - 40 * s}" width="${350 * s}" height="${52 * s}" rx="${26 * s}" fill=`;
    return { clip, g: `<g clip-path="url(#${id})">
      ${c(0, 0, P.cloudShade)}${base}"${P.cloudShade}"/>
      ${c(4 * s, -7 * s, P.cloudMid, 0.93)}${base}"${P.cloudMid}" transform="translate(0,-5)"/>
      ${c(9 * s, -16 * s, P.cloudLit, 0.8)}
      </g><rect x="${cx - 190 * s}" y="${bottom - 2}" width="${380 * s}" height="3" fill="${darken(P.cloudShade, 0.15)}" opacity=".0"/>` };
  };
  let defs = '', body = '';
  const spec: [number, number, number][] = [[240, 250, 1.15], [760, 140, 0.8], [1210, 300, 1.3], [1480, 120, 0.6], [520, 345, 0.7]];
  for (const [x, y, s] of spec) {
    const c = cloud(x, y, s);
    defs += c.clip;
    body += wrap(x, 340 * s, (dx) => `<g transform="translate(${dx},0)">${c.g}</g>`);
  }
  // longues traînées chaudes dans le style des nuages de BD
  const streak = (x: number, y: number, w: number) =>
    wrap(x, w, (dx) => `<g transform="translate(${dx},0)"><path d="M ${x - w / 2},${y} C ${x - w / 4},${y - 22} ${x + w / 4},${y - 22} ${x + w / 2},${y} C ${x + w / 4},${y + 12} ${x - w / 4},${y + 12} ${x - w / 2},${y} Z" fill="${P.cloudLit}" opacity=".55"/></g>`);
  body += streak(980, 70, 420) + streak(120, 60, 300) + streak(1450, 210, 340);
  return { x: 0, y: 0, w: W, h: CH, defs, body };
}

export function farPart(P: ScenePalette): Part {
  const L = LAYERS.far;
  const ys = ridge(70, [[3, 34, 0.4], [7, 16, 1.3], [13, 7, 2.4]], 16);
  // sommets en dents pour une chaîne lointaine
  return {
    x: 0, y: 0, w: W, h: L.h,
    defs: vGrad('f', [[0, P.far[0]], [1, P.far[1]]]),
    body: `<path d="${poly(ys, L.h)}" fill="url(#f)"/><path d="${rim(ys)}" fill="none" stroke="${P.farRim}" stroke-width="2.5" opacity=".6"/>`
  };
}

export function midPart(P: ScenePalette): Part {
  const L = LAYERS.mid;
  const ys = ridge(175, [[2, 38, 1.0], [5, 16, 0.2], [11, 6, 2.0]], 16);
  const r = rng(21);
  let trees = '';
  for (let i = 0; i < 70; i++) {
    const x = r() * W, cluster = (Math.sin((x / W) * Math.PI * 4 + 0.5) + 1) / 2; // forêts par endroits
    if (r() > cluster * 0.9 + 0.1) continue;
    const y = yAt(ys, x) + 6, s = 0.7 + r() * 0.7;
    trees += wrap(x, 40, (dx) => {
      const X = x + dx;
      return `<g><rect x="${X - 2.5 * s}" y="${y - 8 * s}" width="${5 * s}" height="${14 * s}" fill="${darken(P.tree[0], 0.35)}"/>
        <ellipse cx="${X}" cy="${y - 30 * s}" rx="${19 * s}" ry="${28 * s}" fill="${P.tree[0]}"/>
        <ellipse cx="${X - 5 * s}" cy="${y - 36 * s}" rx="${12 * s}" ry="${20 * s}" fill="${P.tree[1]}" opacity=".85"/>
        <ellipse cx="${X + 4 * s}" cy="${y - 44 * s}" rx="${7 * s}" ry="${9 * s}" fill="${lighten(P.tree[1], 0.3)}" opacity=".7"/></g>`;
    });
  }
  return {
    x: 0, y: 0, w: W, h: L.h,
    defs: vGrad('m', [[0, P.mid[1]], [1, P.mid[0]]]),
    body: `<path d="${poly(ys, L.h)}" fill="url(#m)"/>${trees}<path d="${rim(ys)}" fill="none" stroke="${P.midRim}" stroke-width="3" opacity=".7"/>`
  };
}

export function nearPart(P: ScenePalette): Part {
  const L = LAYERS.near;
  const ys = ridge(135, [[1, 34, 2.2], [3, 20, 0.5], [6, 8, 1.1]], 16);
  const r = rng(33);
  let deco = '';
  // petits bouquets d'arbres et rochers sur la colline
  for (let i = 0; i < 8; i++) {
    const x = r() * W, y = yAt(ys, x) + 3, s = 0.9 + r() * 0.8;
    deco += wrap(x, 60, (dx) => `<g transform="translate(${x + dx},${y})"><ellipse cx="0" cy="${-22 * s}" rx="${24 * s}" ry="${30 * s}" fill="${darken(P.tree[0], 0.1)}"/><ellipse cx="${-6 * s}" cy="${-28 * s}" rx="${14 * s}" ry="${20 * s}" fill="${P.tree[1]}"/><rect x="-3" y="${-4 * s}" width="6" height="${10 * s}" fill="${darken(P.tree[0], 0.4)}"/></g>`);
  }
  // fleurs sur la colline
  for (let i = 0; i < 60; i++) {
    const x = r() * W, y = yAt(ys, x) + 10 + r() * 60;
    deco += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="2.2" fill="${['#fff', '#c9a6ff', '#ffe36a'][i % 3]}" opacity=".9"/>`;
  }
  return {
    x: 0, y: 0, w: W, h: L.h,
    defs: vGrad('n', [[0, P.near[1]], [1, P.near[0]]]),
    body: `<path d="${poly(ys, L.h)}" fill="url(#n)"/>${deco}<path d="${rim(ys)}" fill="none" stroke="${P.nearRim}" stroke-width="4" opacity=".8"/>`
  };
}

const FLOWERS = ['#ffffff', '#fff4a8', '#ffd23f', '#c7a2ff', '#ff9fc2'];
function daisy(x: number, y: number, s: number, c: string): string {
  let petals = '';
  for (let i = 0; i < 6; i++) petals += `<ellipse cx="0" cy="${-5.2 * s}" rx="${2.6 * s}" ry="${4.4 * s}" fill="${c}" transform="rotate(${i * 60})"/>`;
  return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><path d="M 0,0 L 0,${9 * s}" stroke="#5b8a2e" stroke-width="${1.6 * s}"/>${petals}<circle r="${2.8 * s}" fill="#f3a21f"/></g>`;
}
function lupin(x: number, y: number, s: number, c: string): string {
  let b = '';
  for (let i = 0; i < 7; i++) b += `<ellipse cx="${(i % 2 ? 2.6 : -2.6) * s}" cy="${(-i * 5.2) * s}" rx="${3.6 * s}" ry="${3 * s}" fill="${i > 4 ? lighten(c, 0.35) : c}"/>`;
  return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><path d="M 0,0 L 0,${-34 * s}" stroke="#5b8a2e" stroke-width="${2 * s}"/>${b}</g>`;
}
function blade(x: number, y: number, h: number, lean: number, c: string, w = 7): string {
  return `<path d="M ${x - w},${y} C ${x - w / 2},${y - h * 0.6} ${x + lean * 0.4},${y - h * 0.85} ${x + lean},${y - h} C ${x + lean * 0.5},${y - h * 0.7} ${x + w / 2},${y - h * 0.5} ${x + w},${y} Z" fill="${c}"/>`;
}

export function groundPart(P: ScenePalette): Part {
  const L = LAYERS.ground;
  const r = rng(77);
  const ys = ridge(14, [[4, 5, 0.3], [9, 3, 1.4]], 16);
  let deco = '';
  for (let i = 0; i < 260; i++) {
    const t = r(), y = 30 + t * (L.h - 40), x = r() * W, s = 0.5 + t * 1.2;
    const c = r() > 0.5 ? P.tuftDark : P.tuftLight;
    deco += wrap(x, 30, (dx) => blade(x + dx, y, 14 * s, (r() - 0.5) * 8, c, 2.2 * s) + blade(x + dx + 5 * s, y, 11 * s, (r() - 0.5) * 8, c, 2 * s));
  }
  const fl = rng(5);
  for (let i = 0; i < 70; i++) {
    const t = fl(), y = 36 + t * (L.h - 56), x = fl() * W, s = 0.55 + t * 0.95, c = FLOWERS[i % FLOWERS.length];
    deco += wrap(x, 30, (dx) => (i % 5 === 4 ? lupin(x + dx, y, s, '#8e6ad8') : daisy(x + dx, y, s, c)));
  }
  return {
    x: 0, y: 0, w: W, h: L.h,
    defs: vGrad('g', [[0, P.ground[0]], [0.3, P.ground[1]], [0.75, P.ground[2]]]),
    body: `<path d="${poly(ys, L.h)}" fill="url(#g)"/>${deco}<path d="${rim(ys)}" fill="none" stroke="${P.nearRim}" stroke-width="3" opacity=".55"/>`
  };
}

/** Grandes herbes et fleurs du tout premier plan, devant le poney. */
export function bladesPart(P: ScenePalette): Part {
  const L = LAYERS.blades;
  const r = rng(99);
  let b = '';
  for (let i = 0; i < 90; i++) {
    const x = r() * W, h = 30 + r() * 80, lean = (r() - 0.5) * 36;
    const c = mix(P.blades[0], P.blades[1], r());
    b += wrap(x, 40, (dx) => blade(x + dx, L.h + 4, h, lean, c, 6 + r() * 4));
  }
  const fr = rng(3);
  for (let i = 0; i < 10; i++) {
    const x = fr() * W;
    b += wrap(x, 40, (dx) => i % 2 ? lupin(x + dx, L.h + 4, 1.5, '#7b55cf') : daisy(x + dx, L.h - 36 - fr() * 20, 2.2, FLOWERS[i % FLOWERS.length]));
  }
  return { x: 0, y: 0, w: W, h: L.h, body: b };
}

export function dustPart(): Part {
  return {
    x: -40, y: -40, w: 80, h: 80,
    defs: `<radialGradient id="d"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".6" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`,
    body: `<circle r="38" fill="url(#d)"/>`
  };
}

export function butterflyPart(main: string, accent: string): Part {
  const wing = `<path d="M 0,-2 C -8,-26 -34,-28 -36,-12 C -38,2 -16,6 0,2 Z" fill="${main}" stroke="${darken(main, 0.5)}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M 0,3 C -8,14 -26,26 -22,12 C -20,4 -8,2 0,3 Z" fill="${accent}" stroke="${darken(main, 0.5)}" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="-22" cy="-12" r="4" fill="#fff" opacity=".7"/>`;
  return {
    x: -40, y: -32, w: 80, h: 60,
    body: `<g>${wing}</g><g transform="scale(-1,1)">${wing}</g><ellipse cx="0" cy="0" rx="3" ry="11" fill="#33223a"/><path d="M -1,-10 C -6,-22 -10,-24 -12,-26 M 1,-10 C 6,-22 10,-24 12,-26" stroke="#33223a" stroke-width="1.6" fill="none" stroke-linecap="round"/>`
  };
}
