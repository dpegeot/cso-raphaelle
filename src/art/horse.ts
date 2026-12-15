import { Part, darken, lighten, mix } from './svg';

export type RobeId = 'alezan' | 'bai' | 'palomino' | 'gris' | 'pie';
export type FaceMark = 'none' | 'etoile' | 'liste' | 'balzane_face';

export interface Robe {
  id: RobeId; label: string;
  body: string; light: string; shade: string;
  mane: string;            // crinière et queue
  legLower?: string;       // bas des membres (ex. bai : noir)
  dapples?: boolean;       // pommelé
  patches?: string;        // pie : couleur des taches
  hoof: string;
  defaultFace: FaceMark;
  defaultSocks: [boolean, boolean, boolean, boolean]; // AG, AD, PG, PD ... voir socks()
}

export const ROBES: Record<RobeId, Robe> = {
  alezan:   { id: 'alezan', label: 'Alezan', body: '#c4682f', light: '#e38f4c', shade: '#8f4521', mane: '#f0c97c', hoof: '#5b4036', defaultFace: 'liste', defaultSocks: [false, true, false, true] },
  bai:      { id: 'bai', label: 'Bai', body: '#9a572b', light: '#bd7740', shade: '#68361a', mane: '#2a1b18', legLower: '#2a1b18', hoof: '#2a1d1a', defaultFace: 'etoile', defaultSocks: [false, false, false, false] },
  palomino: { id: 'palomino', label: 'Palomino', body: '#e9b55f', light: '#f9d58a', shade: '#bd8a42', mane: '#fff4da', hoof: '#6b5446', defaultFace: 'etoile', defaultSocks: [true, false, false, true] },
  gris:     { id: 'gris', label: 'Gris pommelé', body: '#c6ccd8', light: '#e8ecf3', shade: '#8f98ab', mane: '#7a8298', dapples: true, hoof: '#4a4650', defaultFace: 'none', defaultSocks: [false, false, false, false] },
  pie:      { id: 'pie', label: 'Pie', body: '#f6f0e8', light: '#ffffff', shade: '#cdbfb2', mane: '#7a3f20', patches: '#b8602b', hoof: '#8a7468', defaultFace: 'liste', defaultSocks: [true, true, true, true] }
};
export const ROBE_IDS = Object.keys(ROBES) as RobeId[];

export interface Tack { saddle: string; pad: string; padTrim: string; bridle: string; metal: string }
export type ManeStyle = 'libre' | 'tressee' | 'courte';
export type TailStyle = 'libre' | 'tressee';
export type PadPattern = 'uni' | 'pois' | 'rayures' | 'etoiles';
export type BonnetStyle = 'aucun' | 'uni' | 'pompon';
export interface Bonnet { style: BonnetStyle; color: string; trim: string }
export interface HorseLook {
  robe: RobeId;
  face: FaceMark;
  socks: [boolean, boolean, boolean, boolean]; // [avant proche, avant loin, arrière proche, arrière loin]
  maneColor: string | null;   // null = couleur naturelle de la robe
  tailColor: string | null;
  maneStyle: ManeStyle;
  tailStyle: TailStyle;
  ribbon: string;             // rubans des tresses
  bonnet: Bonnet;
  padPattern: PadPattern;
  wraps: string | null;       // guêtres (null = aucune)
  tack: Tack;
}
export const DEFAULT_TACK: Tack = { saddle: '#7b4a2c', pad: '#fff8ec', padTrim: '#2f78c4', bridle: '#5a301c', metal: '#e0bd55' };

export function defaultLook(robe: RobeId): HorseLook {
  const r = ROBES[robe];
  return {
    robe, face: r.defaultFace, socks: [...r.defaultSocks] as HorseLook['socks'],
    maneColor: null, tailColor: null, maneStyle: 'libre', tailStyle: 'libre', ribbon: '#d9433b',
    bonnet: { style: 'aucun', color: '#2f6ea3', trim: '#ffffff' }, padPattern: 'uni', wraps: null,
    tack: { ...DEFAULT_TACK }
  };
}

/** Complète un look enregistré (par exemple par une ancienne version du jeu) avec les valeurs par défaut. */
export function normalizeLook(raw: Partial<HorseLook> | undefined): HorseLook {
  const robe = raw?.robe && ROBES[raw.robe] ? raw.robe : 'alezan';
  const d = defaultLook(robe);
  return {
    ...d, ...raw, robe,
    socks: Array.isArray(raw?.socks) && raw!.socks!.length === 4 ? (raw!.socks as HorseLook['socks']) : d.socks,
    bonnet: { ...d.bonnet, ...(raw?.bonnet ?? {}) },
    tack: { ...d.tack, ...(raw?.tack ?? {}) }
  };
}

const WHITE = '#fff9f0';
const f = (v: number) => (Math.round(v * 10) / 10).toString();
const outline = (r: Robe) => darken(r.shade, 0.58);
const ST = (c: string, w = 2.2) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
type Stop = [number, string, number?];
const stopsSvg = (s: Stop[]) => s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('');
/** Dégradé exprimé dans le repère du dessin : deux morceaux voisins se raccordent sans couture. */
const lin = (id: string, x1: number, y1: number, x2: number, y2: number, s: Stop[]) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stopsSvg(s)}</linearGradient>`;
const rad = (id: string, cx: number, cy: number, r: number, s: Stop[], tf = '') =>
  `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}"${tf ? ` gradientTransform="${tf}"` : ''}>${stopsSvg(s)}</radialGradient>`;
/** Tache douce (ombre ou reflet) : une ellipse dont le bord s'efface. */
const soft = (id: string, cx: number, cy: number, rx: number, ry: number, rot: number, color: string, a: number) =>
  ({ def: rad(id, 0, 0, 1, [[0, color, a], [0.55, color, a * 0.6], [1, color, 0]]), use: `<ellipse cx="0" cy="0" rx="1" ry="1" fill="url(#${id})" transform="translate(${cx},${cy}) rotate(${rot}) scale(${rx},${ry})"/>` });

// ---------- robe : couleurs ----------
const COAT_Y0 = -150, COAT_Y1 = 60;
const coatStops = (r: Robe, far = 0): [number, string][] => [[0, darken(r.light, far)], [0.34, darken(mix(r.light, r.body, 0.55), far)], [0.6, darken(r.body, far)], [1, darken(mix(r.body, r.shade, 0.85), far)]];
function coatAt(r: Robe, y: number, far = 0): string {
  const t = Math.max(0, Math.min(1, (y - COAT_Y0) / (COAT_Y1 - COAT_Y0)));
  const s = coatStops(r, far);
  for (let i = 1; i < s.length; i++) if (t <= s[i][0]) return mix(s[i - 1][1], s[i][1], (t - s[i - 1][0]) / (s[i][0] - s[i - 1][0]));
  return s[s.length - 1][1];
}
const coatGrad = (r: Robe, id: string, far = 0) => lin(id, 0, COAT_Y0, 0, COAT_Y1, coatStops(r, far));

// ---------- géométrie ----------
type P = [number, number];
const bez = (p: P[], t: number): P => {
  const u = 1 - t;
  return [u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0], u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1]];
};
const bezN = (p: P[], t: number): P => { // normale (vers l'extérieur / le haut-arrière)
  const a = bez(p, Math.max(0, t - 0.01)), b = bez(p, Math.min(1, t + 0.01));
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  return [dy / l, -dx / l];
};
/** Une mèche : deux racines, une pointe, une courbure. */
function lock(a: P, b: P, tip: P, bend: P): string {
  const c1: P = [(a[0] + tip[0]) / 2 + bend[0], (a[1] + tip[1]) / 2 + bend[1]];
  const c2: P = [(b[0] + tip[0]) / 2 + bend[0] * 0.75, (b[1] + tip[1]) / 2 + bend[1] * 0.75];
  return `M ${f(a[0])},${f(a[1])} Q ${f(c1[0])},${f(c1[1])} ${f(tip[0])},${f(tip[1])} Q ${f(c2[0])},${f(c2[1])} ${f(b[0])},${f(b[1])} Z`;
}
function strand(a: P, tip: P, bend: P, k = 0.78): string {
  const e: P = [a[0] + (tip[0] - a[0]) * k, a[1] + (tip[1] - a[1]) * k];
  return `M ${f(a[0])},${f(a[1])} Q ${f((a[0] + e[0]) / 2 + bend[0] * 0.8)},${f((a[1] + e[1]) / 2 + bend[1] * 0.8)} ${f(e[0])},${f(e[1])}`;
}

// ---------- dessins de base (repère : origine = centre du tronc, cheval tourné vers la droite) ----------
const BODY_D = 'M -124,-6 C -130,-36 -114,-62 -88,-66 C -62,-70 -32,-60 0,-58 C 22,-57 36,-60 50,-66 C 66,-90 92,-128 116,-142 C 124,-147 134,-146 140,-138 C 145,-124 143,-108 141,-96 C 139,-76 137,-56 139,-40 C 143,-22 142,2 132,18 C 124,30 112,40 100,45 C 76,52 30,56 -10,54 C -40,52 -60,46 -74,38 C -94,32 -118,18 -124,-6 Z';
const CREST: P[] = [[46, -63], [63, -91], [92, -132], [123, -146]];
// tête (repère : nuque = 0,0 ; le chanfrein descend vers l'avant-bas)
const HEAD_D = 'M 0,-4 C 8,-13 26,-14 38,-4 C 46,2 50,12 56,22 C 62,32 68,40 76,46 C 88,52 99,60 102,74 C 104,86 100,96 90,99 C 82,101 76,97 70,93 C 62,90 56,92 50,95 C 38,100 20,94 10,80 C 3,68 0,52 0,36 C 0,22 -2,10 0,-4 Z';

function dapples(r: Robe): string {
  if (!r.dapples) return '';
  let s = 7, out = '';
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const ring = mix(r.shade, r.body, 0.35), spot = lighten(r.light, 0.25);
  for (let i = 0; i < 70; i++) {
    const x = -116 + rnd() * 250, y = -66 + rnd() * 104;
    if (x > 60 && y < -40 + (x - 60) * -0.2) continue;
    const big = x < -20 ? 1.15 : 0.9, rr = (6 + rnd() * 6) * big;
    out += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rr + 1.6)}" fill="${ring}" opacity=".32"/><circle cx="${f(x - 0.8)}" cy="${f(y - 0.8)}" r="${f(rr - 1)}" fill="${spot}" opacity=".6"/>`;
  }
  // l'encolure et le bas du ventre plus foncés (typique du gris pommelé)
  return out;
}

function patches(r: Robe): string {
  if (!r.patches) return '';
  const c = r.patches, d = darken(c, 0.35);
  const one = (d0: string) => `<path d="${d0}" fill="${c}"/><path d="${d0}" fill="none" stroke="${d}" stroke-width="1.6" opacity=".55"/>`;
  return one('M -140,-80 L -36,-80 C -30,-66 -24,-52 -34,-42 C -44,-32 -56,-38 -66,-30 C -78,-22 -90,-30 -100,-24 C -112,-18 -124,-24 -140,-22 Z')
    + one('M 46,-160 L 170,-160 L 170,-10 C 156,-14 146,-6 134,-14 C 120,-24 124,-44 108,-50 C 92,-56 80,-44 68,-50 C 56,-56 52,-62 46,-70 Z')
    + one('M -30,6 C -24,-8 -6,-12 6,-4 C 16,4 12,20 2,28 C -8,36 -26,30 -30,6 Z');
}

export function horseParts(look: HorseLook): Record<string, Part> {
  const r = ROBES[look.robe];
  const OL = outline(r);
  const o = ST(OL, 2.4);
  const parts: Record<string, Part> = {};
  const T = look.tack;
  const maneC = look.maneColor ?? r.mane;
  const tailC = look.tailColor ?? r.mane;
  const hairOL = (c: string) => darken(c, 0.55);
  const sh = darken(r.shade, 0.3);

  // --- corps + encolure ---
  const hiA = r.patches ? 0.35 : 1;
  const sCroup = soft('s1', -82, -48, 44, 20, -12, lighten(r.light, 0.35), 0.75 * hiA);
  const sBack = soft('s2', -10, -55, 70, 9, 0, lighten(r.light, 0.3), 0.45 * hiA);
  const sShoulder = soft('s3', 104, -36, 22, 38, 28, lighten(r.light, 0.3), 0.55 * hiA);
  const sCrest = soft('s4', 84, -104, 11, 36, 36, lighten(r.light, 0.3), 0.5 * hiA);
  const sBelly = soft('s5', 16, 62, 130, 30, 0, sh, 0.5);
  const sThroat = soft('s6', 150, -62, 12, 42, -10, sh, 0.3);
  const sFlank = soft('s7', -56, 10, 30, 34, 10, sh, 0.18);
  const sElbow = soft('s8', 104, 34, 24, 16, 0, sh, 0.35);
  parts.body = {
    x: -140, y: -160, w: 310, h: 228,
    defs: `${coatGrad(r, 'g')}<clipPath id="c"><path d="${BODY_D}"/></clipPath>${[sCroup, sBack, sShoulder, sCrest, sBelly, sThroat, sFlank, sElbow].map((s) => s.def).join('')}`,
    body: `<path d="${BODY_D}" fill="url(#g)"/>
      <g clip-path="url(#c)">
        ${patches(r)}${dapples(r)}
        ${sBelly.use}${sThroat.use}${sFlank.use}${sElbow.use}
        ${sCroup.use}${sBack.use}${sShoulder.use}${sCrest.use}
        <g fill="none" stroke="${sh}" stroke-linecap="round" opacity=".42">
          <path d="M 66,-52 C 72,-26 80,0 90,24" stroke-width="2.4"/>
          <path d="M 134,-34 C 126,-14 120,4 114,20" stroke-width="2"/>
          <path d="M 136,-86 C 128,-62 128,-42 138,-24" stroke-width="1.8" opacity=".7"/>
          <path d="M -46,-32 C -36,-2 -46,22 -64,34" stroke-width="2.2"/>
          <path d="M 10,40 C 30,46 50,46 70,40" stroke-width="1.8" opacity=".6"/>
        </g>
      </g>
      <path d="${BODY_D}" fill="none" ${o}/>`
  };

  // --- queue (pivot à la croupe) ---
  const ribbonBow = (x: number, y: number, k = 1, rot = 0) =>
    `<g transform="translate(${x},${y}) rotate(${rot}) scale(${k})"><path d="M 0,0 C -4,-6 -10,-8 -11,-4 C -12,0 -10,5 -4,4 Z M 0,0 C 4,-6 10,-8 11,-4 C 12,0 10,5 4,4 Z" fill="${look.ribbon}" stroke="${darken(look.ribbon, 0.5)}" stroke-width="1.4" stroke-linejoin="round"/><path d="M -1,1 L -5,10 M 1,1 L 5,10" stroke="${look.ribbon}" stroke-width="2.6" stroke-linecap="round"/><circle r="3" fill="${lighten(look.ribbon, 0.2)}" stroke="${darken(look.ribbon, 0.5)}" stroke-width="1.2"/></g>`;
  const plaitKnot = (x: number, y: number, rx: number, ry: number, rot: number, c: string) =>
    `<g transform="translate(${f(x)},${f(y)}) rotate(${f(rot)})"><ellipse rx="${f(rx)}" ry="${f(ry)}" fill="${c}" stroke="${hairOL(c)}" stroke-width="1.8"/><path d="M ${f(-rx * 0.55)},${f(-ry * 0.55)} Q 0,${f(-ry * 0.05)} ${f(rx * 0.55)},${f(-ry * 0.55)} M ${f(-rx * 0.6)},${f(ry * 0.05)} Q 0,${f(ry * 0.5)} ${f(rx * 0.6)},${f(ry * 0.05)}" stroke="${darken(c, 0.35)}" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".75"/><ellipse cx="${f(-rx * 0.25)}" cy="${f(-ry * 0.4)}" rx="${f(rx * 0.32)}" ry="${f(ry * 0.18)}" fill="#fff" opacity=".35"/></g>`;
  let tailBody: string;
  const tHi = lighten(tailC, 0.5), tOL = hairOL(tailC);
  if (look.tailStyle === 'tressee') {
    let plait = '';
    const pts: P[] = [[-8, 4], [-17, 20], [-24, 38], [-28, 57], [-31, 76], [-32, 95], [-32, 112]];
    pts.forEach(([x, y], i) => { const k = 1 - i * 0.055; plait += plaitKnot(x - (i % 2 ? 2.5 : -2), y, 9 * k, 11.5 * k, (i % 2 ? 22 : -22) + 10, tailC); });
    tailBody = `<path d="M 6,-8 C -6,-16 -22,-8 -22,8 C -16,14 -6,10 6,-8 Z" fill="${tailC}" ${ST(tOL, 2)}/>
      ${plait}
      ${['M -33,116 C -42,128 -46,142 -42,154 C -38,146 -34,140 -32,130 Z', 'M -31,116 C -30,130 -26,144 -20,152 C -22,140 -24,130 -26,118 Z'].map((d) => `<path d="${d}" fill="url(#t)" ${ST(tOL, 1.8)}/>`).join('')}
      ${ribbonBow(-32, 116, 1.15, 10)}${ribbonBow(-12, 14, 1, -40)}`;
  } else {
    const TAIL = 'M 6,-6 C -4,-16 -22,-18 -36,-10 C -62,4 -86,40 -96,84 C -100,104 -98,118 -94,132 C -90,124 -87,118 -84,113 C -84,127 -78,141 -69,151 C -67,139 -65,129 -61,121 C -57,131 -50,139 -41,144 C -46,128 -46,112 -42,97 C -36,74 -24,48 -10,26 C -2,14 6,4 6,-6 Z';
    tailBody = `<path d="M -20,-8 C -60,-2 -98,34 -112,98 C -106,90 -100,85 -93,82 C -86,52 -62,22 -20,6 Z" fill="url(#tb)" ${ST(tOL, 2)}/>
      <path d="M -34,40 C -40,70 -36,110 -22,138 C -32,124 -36,114 -38,104 C -44,84 -42,60 -34,40 Z" fill="url(#tb)" ${ST(tOL, 1.8)}/>
      <path d="${lock([-28, 34], [-18, 40], [-28, 142], [-10, 0])}" fill="url(#t)" ${ST(tOL, 1.8)}/>
      <path d="${lock([-44, 40], [-30, 30], [-108, 118], [-6, -12])}" fill="url(#t)" ${ST(tOL, 1.8)}/>
      <path d="${TAIL}" fill="url(#t)" ${ST(tOL, 2.2)}/>
      <g fill="none" stroke-linecap="round">
        <path d="M -22,-2 C -50,16 -72,54 -86,102 M -16,16 C -34,42 -48,80 -54,124" stroke="${darken(tailC, 0.3)}" stroke-width="1.8" opacity=".5"/>
        <path d="M -8,-6 C -40,2 -66,38 -80,88 M -14,6 C -38,28 -56,66 -64,114 M -10,22 C -26,48 -38,86 -44,128 M -16,44 C -22,70 -26,100 -28,126" stroke="${tHi}" stroke-width="2.2" opacity=".75"/>
      </g>
      <path d="M -2,-9 C -12,-12 -22,-11 -30,-6" fill="none" stroke="${tHi}" stroke-width="2.4" opacity=".7" stroke-linecap="round"/>`;
  }
  parts.tail = {
    x: -116, y: -30, w: 132, h: 192,
    defs: lin('t', 0, -20, 0, 150, [[0, lighten(tailC, 0.12)], [0.6, tailC], [1, darken(tailC, 0.3)]]) + lin('tb', 0, -20, 0, 150, [[0, darken(tailC, 0.15)], [1, darken(tailC, 0.4)]]),
    body: tailBody
  };

  // --- jambes : haut (pivot épaule/hanche) et bas (pivot genou/jarret) ---
  const FAR = 0.2;
  const lowTop = (far: boolean) => darken(r.legLower ?? mix(r.body, r.shade, 0.3), far ? FAR : 0);
  const lowBot = (far: boolean) => darken(r.legLower ? darken(r.legLower, 0.12) : mix(r.body, r.shade, 0.55), far ? FAR : 0);
  const cyl = (id: string, far: boolean) => lin(id, -16, 0, 18, 0, [[0, darken(r.shade, 0.5), 0.42], [0.38, r.shade, 0], [0.62, r.light, 0], [0.86, lighten(r.light, 0.4), far ? 0.12 : 0.32], [1, r.light, 0.1]]);
  const fade = (y0: number, y1: number) => `${lin('fg', 0, y0, 0, y1, [[0, '#fff', 0], [1, '#fff', 1]])}<mask id="fm" maskUnits="userSpaceOnUse" x="-80" y="-80" width="160" height="220"><rect x="-80" y="-80" width="160" height="220" fill="url(#fg)"/></mask>`;
  const FU = 'M -19,-26 L 17,-26 C 19,-8 21,8 18,22 C 15,36 11,48 9.5,58 C 9,64 5,69 0,69 C -5,69 -9,64 -9.5,58 C -11,46 -16,32 -19,18 C -22,6 -22,-10 -19,-26 Z';
  const HU = 'M -34,-42 L 20,-42 C 24,-24 24,-8 22,6 C 20,24 14,40 10,54 C 7,64 8.5,74 9.5,80 C 9,87 4,91 0,91 C -5,91 -9.5,87 -10,80 C -12,72 -14,64 -18,56 C -26,42 -36,24 -38,4 C -40,-14 -38,-28 -34,-42 Z';
  const foreUpper = (far: boolean): Part => {
    const top = coatAt(r, RIG.foreShoulder[1] - 10, far ? FAR : 0);
    return {
      x: -26, y: -30, w: 52, h: 104,
      defs: lin('lg', 0, -26, 0, 66, [[0, top], [0.55, mix(top, lowTop(far), 0.4)], [1, lowTop(far)]]) + cyl('cy', far) + (far ? '' : fade(-24, 2)),
      body: `<g ${far ? '' : 'mask="url(#fm)"'}><path d="${FU}" fill="url(#lg)"/><path d="${FU}" fill="url(#cy)"/>
        <path d="M -12,20 C -10,34 -6,46 -4,56" stroke="${sh}" stroke-width="2" fill="none" opacity=".35" stroke-linecap="round"/>
        <path d="M 10,4 C 12,18 10,32 7,44" stroke="${lighten(r.light, 0.4)}" stroke-width="2.4" fill="none" opacity="${far ? 0.15 : 0.4}" stroke-linecap="round"/>
        <path d="${FU}" fill="none" ${o}/></g>`
    };
  };
  const hindUpper = (far: boolean): Part => {
    const top = coatAt(r, RIG.hindHip[1] - 20, far ? FAR : 0);
    return {
      x: -46, y: -46, w: 76, h: 142,
      defs: lin('lg', 0, -42, 0, 86, [[0, top], [0.6, mix(top, lowTop(far), 0.35)], [1, lowTop(far)]]) + cyl('cy', far) + (far ? '' : fade(-40, -12)),
      body: `<g ${far ? '' : 'mask="url(#fm)"'}><path d="${HU}" fill="url(#lg)"/><path d="${HU}" fill="url(#cy)"/>
        <path d="M 14,8 C 12,24 6,36 2,48" stroke="${sh}" stroke-width="2.2" fill="none" opacity=".35" stroke-linecap="round"/>
        <path d="M -30,10 C -24,30 -16,44 -10,56" stroke="${sh}" stroke-width="2" fill="none" opacity=".3" stroke-linecap="round"/>
        <path d="M -20,-12 C -10,-14 0,-10 6,-2" stroke="${lighten(r.light, 0.4)}" stroke-width="3" fill="none" opacity="${far ? 0.12 : 0.35}" stroke-linecap="round"/>
        <path d="${HU}" fill="none" ${o}/></g>`
    };
  };
  const FL = 'M 8.5,4 C 9,10 8,13 7,17 L 6,49 C 6,54 8,58 7.5,62 C 8.5,67 10.5,71 12,75 L -8,76 C -10,73 -14,68 -13,62 C -12,56 -8,52 -7,46 L -7,17 C -8,12 -9,9 -9.5,4 Z';
  const HL = 'M 10,1 C 10,10 8,16 7,22 L 6,49 C 6,54 8,58 7.5,62 C 8.5,67 10.5,71 12,75 L -8,76 C -10,73 -14,68 -13,62 C -12,56 -8,52 -7,46 L -7,20 C -9,12 -13,5 -15,-1 C -16,-6 -13,-9 -8,-7 L 0,0 Z';
  const HOOF = 'M -8.5,75 C -2,73 6,73 12,74.5 L 17,87 C 17.5,89 16,90 14,90 L -9.5,90 C -11.5,90 -12,88 -11,86 Z';
  const lowerLeg = (idx: number, far: boolean, hind: boolean): Part => {
    const sock = look.socks[idx];
    const shape = hind ? HL : FL, cap = hind ? 11 : 10.5;
    const a0 = -80 * Math.PI / 180, a1 = (hind ? 32 : 24) * Math.PI / 180;
    const arc = `M ${f(cap * Math.cos(a0))},${f(cap * Math.sin(a0))} A ${cap} ${cap} 0 0 1 ${f(cap * Math.cos(a1))},${f(cap * Math.sin(a1))}`;
    const sockD = sock ? (hind ? 'M -20,34 L -12,40 L -6,33 L 1,39 L 7,32 L 13,38 L 20,33 L 20,80 L -20,80 Z' : 'M -20,38 L -12,43 L -6,36 L 1,42 L 7,35 L 13,41 L 20,36 L 20,80 L -20,80 Z') : '';
    const sockC = darken(WHITE, far ? FAR * 0.7 : 0);
    const hoofC = darken(r.hoof, far ? FAR * 0.6 : 0);
    const W = look.wraps;
    return {
      x: -22, y: -16, w: 44, h: 110,
      defs: `${lin('lg', 0, -8, 0, 76, [[0, lowTop(far)], [1, lowBot(far)]])}${cyl('cy', far)}<clipPath id="c"><path d="${shape}"/></clipPath>
        ${lin('hf', 0, 74, 0, 90, [[0, lighten(hoofC, 0.18)], [1, darken(hoofC, 0.2)]])}
        ${lin('sk', 0, 30, 0, 78, [[0, sockC], [1, mix(sockC, '#d9c9bd', 0.6)]])}`,
      body: `<path d="${shape}" fill="url(#lg)"/>
        <g clip-path="url(#c)">
          ${sock ? `<path d="${sockD}" fill="url(#sk)"/>` : ''}
          <rect x="-20" y="-12" width="40" height="92" fill="url(#cy)"/>
          <path d="M -3.5,${hind ? 22 : 20} L -3,46" stroke="${darken(sh, 0.2)}" stroke-width="1.6" opacity=".3" stroke-linecap="round"/>
          <ellipse cx="-8" cy="62" rx="5" ry="6" fill="${darken(sh, 0.3)}" opacity=".18"/>
        </g>
        <path d="${shape}" fill="none" ${o}/>
        <circle r="${cap}" fill="url(#lg)"/><circle r="${cap}" fill="url(#cy)" opacity=".8"/>
        <path d="${arc}" fill="none" ${o}/>
        <path d="${HOOF}" fill="url(#hf)" ${o}/>
        <path d="M -8,76.5 C -2,75 6,75 11.5,76.5" fill="none" stroke="${lighten(hoofC, 0.45)}" stroke-width="1.8" opacity=".7" stroke-linecap="round"/>
        <path d="M 12.5,79 L 15,86" stroke="${lighten(hoofC, 0.5)}" stroke-width="2" opacity=".55" stroke-linecap="round"/>
        ${W ? `<g><path d="M -10,16 L 9,16 C 10,30 9,44 9.5,58 C 7,64 -6,65 -13,61 C -12,46 -11,30 -10,16 Z" fill="${darken(W, far ? FAR : 0)}" ${ST(darken(W, 0.5), 2)}/><path d="M -10,25 L 9,25 M -10.5,35 L 9,35 M -11,45 L 9,45 M -12,54 L 9,54" stroke="#fff" stroke-width="1.8" opacity=".4"/><path d="M 5,18 L 5.5,58" stroke="${lighten(W, 0.5)}" stroke-width="2" opacity=".5" stroke-linecap="round"/></g>` : ''}`
    };
  };
  parts.foreUpperNear = foreUpper(false); parts.foreUpperFar = foreUpper(true);
  parts.hindUpperNear = hindUpper(false); parts.hindUpperFar = hindUpper(true);
  parts.foreLowerNear = lowerLeg(0, false, false); parts.foreLowerFar = lowerLeg(1, true, false);
  parts.hindLowerNear = lowerLeg(2, false, true); parts.hindLowerFar = lowerLeg(3, true, true);

  // --- tête (pivot : nuque) ---
  const hc = r.patches ? { ...r, body: r.patches, light: lighten(r.patches, 0.28), shade: darken(r.patches, 0.28) } : r;
  const faceMark = () => {
    switch (look.face) {
      case 'etoile': return `<path d="M 0,-11 L 3,-4 L 11,-3.5 L 5,1.5 L 7,9.5 L 0,5 L -7,9.5 L -5,1.5 L -11,-3.5 L -3,-4 Z" fill="${WHITE}" transform="translate(52,25) rotate(38)"/>`;
      case 'liste': return `<path d="M 16,-14 L 34,-10 C 44,0 62,22 80,44 C 88,54 96,64 104,76 L 106,86 C 100,88 94,84 90,78 C 82,66 72,54 62,44 C 50,32 38,22 28,14 C 24,10 22,6 22,2 C 21,-4 18,-8 16,-14 Z" fill="${WHITE}"/>`;
      case 'balzane_face': return `<path d="M 12,-14 L 34,-10 C 48,2 70,28 90,54 C 98,64 104,76 104,90 C 96,96 84,96 76,88 C 66,74 56,62 46,52 C 34,40 24,30 20,18 C 18,10 16,0 12,-14 Z" fill="${WHITE}"/>`;
      default: return '';
    }
  };
  const muzzleC = r.patches ? mix(hc.body, '#e9b9a0', 0.4) : mix(hc.body, look.face === 'none' ? darken(hc.shade, 0.25) : '#e6b29a', 0.45);
  const hMuz = soft('hm', 90, 82, 20, 15, 30, muzzleC, 0.95);
  const hCheek = soft('hc', 22, 54, 26, 24, 0, darken(hc.shade, 0.3), 0.35);
  const hFore = soft('hf', 42, 12, 22, 7, 40, lighten(hc.light, 0.4), 0.55);
  const hNose = soft('hn', 74, 46, 16, 5, 46, lighten(hc.light, 0.35), 0.45);
  const hJaw = soft('hj', 50, 82, 28, 8, 25, darken(hc.shade, 0.35), 0.35);
  const hOL = outline(hc);
  parts.head = {
    x: -16, y: -24, w: 128, h: 132,
    defs: `${lin('g', 64, 10, 30, 74, [[0, hc.light], [0.45, hc.body], [1, mix(hc.body, hc.shade, 0.85)]])}<clipPath id="c"><path d="${HEAD_D}"/></clipPath>${[hMuz, hCheek, hFore, hNose, hJaw].map((s) => s.def).join('')}`,
    body: `<path d="${HEAD_D}" fill="url(#g)"/>
      <g clip-path="url(#c)">
        ${hCheek.use}${hJaw.use}${hFore.use}${hNose.use}
        ${faceMark()}
        ${hMuz.use}
        <path d="M 6,32 C 8,52 20,64 40,70" fill="none" stroke="${darken(hc.shade, 0.3)}" stroke-width="2.2" opacity=".45" stroke-linecap="round"/>
        <path d="M 44,34 C 52,44 56,54 58,64" fill="none" stroke="${darken(hc.shade, 0.3)}" stroke-width="1.8" opacity=".25" stroke-linecap="round"/>
      </g>
      <path d="${HEAD_D}" fill="none" ${ST(hOL, 2.4)}/>
      
      <ellipse cx="92" cy="76" rx="3.6" ry="5.6" transform="rotate(-28 91 78)" fill="${darken(muzzleC, 0.65)}" stroke="${darken(hOL, 0.1)}" stroke-width="1.4"/>
      <path d="M 75,70 C 77,66 83,65 86,68" fill="none" stroke="${lighten(muzzleC, 0.4)}" stroke-width="1.6" opacity=".6" stroke-linecap="round"/>
      <path d="M 97,90 C 90,91 82,90 74,88" fill="none" stroke="${hOL}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M 80,97.5 C 76,97 72,95 70,92" fill="none" stroke="${hOL}" stroke-width="1.6" opacity=".5" stroke-linecap="round"/>
`
  };
  const lidC = mix(hc.light, hc.body, 0.62);
  parts.eye = {
    x: -18, y: -20, w: 36, h: 38,
    defs: `<radialGradient id="i" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#d08a45"/><stop offset=".55" stop-color="#7a4020"/><stop offset="1" stop-color="#2a130c"/></radialGradient>`,
    body: `<ellipse cx="0" cy="1" rx="12.5" ry="13.5" fill="${darken(hc.shade, 0.4)}" opacity=".22"/>
      <ellipse cx="0" cy="0.5" rx="10.2" ry="11.6" fill="#1c0e0a" transform="rotate(-8)"/>
      <ellipse cx="0.6" cy="1.2" rx="8.4" ry="9.8" fill="url(#i)" transform="rotate(-8)"/>
      <ellipse cx="1" cy="2" rx="4.2" ry="5.4" fill="#140806"/>
      <circle cx="-3.4" cy="-4" r="4.1" fill="#fff"/>
      <circle cx="4" cy="5.5" r="1.9" fill="#fff" opacity=".85"/>
      <circle cx="3.4" cy="-5.2" r="1.1" fill="#fff" opacity=".9"/>
      <path d="M -11.5,-3 C -8,-12.5 6,-14.5 11.5,-6" fill="none" stroke="#1c0e0a" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M -10.5,-6.5 Q -13.5,-8 -16,-6.5 M -7.5,-10 Q -10,-13.5 -13.5,-13.5" fill="none" stroke="#1c0e0a" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M -8,8.5 C -3,12.5 4,12.5 8.5,8" fill="none" stroke="${hOL}" stroke-width="1.4" opacity=".4" stroke-linecap="round"/>`
  };
  parts.lid = {
    x: -18, y: -20, w: 36, h: 38,
    body: `<ellipse cx="0" cy="0.5" rx="12.6" ry="13.6" fill="${lidC}"/><ellipse cx="-6" cy="-8" rx="11.5" ry="9" fill="${lidC}"/>
      <path d="M -11,1 C -5,7 5,7 11,1" fill="none" stroke="#1c0e0a" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M -9,3.5 L -13,7.5 M -5,5.5 L -7.5,10" stroke="#1c0e0a" stroke-width="1.8" stroke-linecap="round"/>`
  };
  const earShape = 'M -9,2 C -13,-14 -9,-34 2,-48 C 7,-43 14,-28 12,-12 C 11.5,-6 10.5,-2 9.5,2 Z';
  const ear = (far: boolean): Part => {
    const bn = look.bonnet;
    const dk = far ? 0.22 : 0;
    const cap = bn.style === 'aucun' ? '' : `<clipPath id="ec"><path d="${earShape}"/></clipPath>
      <g clip-path="url(#ec)"><rect x="-20" y="-52" width="40" height="56" fill="${darken(bn.color, dk)}"/>
        <path d="M -20,-36 L 20,-28 M -20,-24 L 20,-16" stroke="${darken(bn.color, 0.3)}" stroke-width="1.4" opacity=".5"/>
        <rect x="-20" y="-12" width="40" height="16" fill="${darken(bn.trim, dk)}"/>
        <path d="M 0,-40 C -2,-30 -2,-22 -1,-16" stroke="${lighten(bn.color, 0.45)}" stroke-width="2.4" fill="none" opacity=".7" stroke-linecap="round"/></g>
      <path d="${earShape}" fill="none" ${o}/>
      ${bn.style === 'pompon' ? `<circle cx="2.5" cy="-50" r="7.5" fill="${darken(bn.trim, dk)}" stroke="${darken(bn.trim, 0.5)}" stroke-width="1.8"/><circle cx="0.5" cy="-52" r="2.4" fill="#fff" opacity=".6"/>` : ''}`;
    return {
      x: -18, y: -62, w: 36, h: 68,
      defs: lin('g', 0, -48, 0, 2, [[0, darken(hc.light, dk)], [0.5, darken(hc.body, dk)], [1, darken(hc.shade, dk)]]),
      body: `<path d="${earShape}" fill="url(#g)" ${ST(hOL, 2.2)}/>
      <path d="M -3.5,-2 C -6,-14 -3,-28 2,-38 C 6,-28 8,-15 6,-2 Z" fill="${far ? darken(mix(hc.shade, '#d99a94', 0.5), 0.2) : mix(hc.shade, '#e8a6a0', 0.55)}"/>
      <path d="M 1,-30 C 0,-22 0,-14 1,-6 M 4,-26 C 4,-18 4,-12 3,-6" stroke="${lighten(hc.light, 0.4)}" stroke-width="1.2" fill="none" opacity=".6" stroke-linecap="round"/>${cap}`
    };
  };
  parts.earNear = ear(false); parts.earFar = ear(true);
  const mOL = hairOL(maneC), mHi = lighten(maneC, 0.55);
  const FLK: [P, P, P, P][] = [[[0, -13], [22, -6], [34, 14], [6, -5]], [[-10, -4], [12, -12], [18, 26], [-3, 1]]];
  parts.forelock = {
    x: -14, y: -24, w: 64, h: 54,
    defs: lin('m', 0, -12, 0, 20, [[0, lighten(maneC, 0.15)], [1, darken(maneC, 0.2)]]),
    body: FLK.map(([a, b, t, bd]) => `<path d="${lock(a, b, t, bd)}" fill="url(#m)" ${ST(mOL, 1.8)}/>`).join('')
      + `<g fill="none" stroke="${mHi}" stroke-width="1.6" stroke-linecap="round" opacity=".7">${FLK.map(([a, b, t, bd]) => `<path d="${strand([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 2], t, bd, 0.65)}"/>`).join('')}</g>`
  };
  // bride : montée sur la tête
  const bc = T.bridle, bHi = lighten(T.bridle, 0.35);
  const strap = (d: string, w: number) => `<path d="${d}" fill="none" stroke="${darken(bc, 0.45)}" stroke-width="${w + 2}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${bc}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  parts.bridle = {
    x: -16, y: -24, w: 128, h: 132,
    body: `${strap('M 3,-4 C 1,12 3,30 10,44', 2.6)}
      ${strap('M 3,-4 C 4,18 10,36 22,50 C 36,66 54,80 70,86', 3.6)}
      ${strap('M 0,-2 C 10,-6 20,-4 28,2', 3.4)}
      ${strap('M 76,48 C 72,62 62,74 50,80', 4.4)}
      <path d="M 75,52 C 71,63 62,73 52,78" fill="none" stroke="${bHi}" stroke-width="1.2" opacity=".6" stroke-linecap="round"/>
      <path d="M 6,6 C 7,22 12,36 22,48" fill="none" stroke="${bHi}" stroke-width="1.2" opacity=".55" stroke-linecap="round"/>
      <rect x="4" y="22" width="7" height="6" rx="1.2" fill="none" stroke="${T.metal}" stroke-width="1.8" transform="rotate(-75 7.5 25)"/>
      <circle cx="72" cy="87" r="5.6" fill="none" stroke="${darken(T.metal, 0.35)}" stroke-width="4.2"/>
      <circle cx="72" cy="87" r="5.6" fill="none" stroke="${T.metal}" stroke-width="2.6"/>
      <circle cx="70" cy="85" r="1.2" fill="#fff" opacity=".8"/>`
  };

  // --- crinière (pivot : nuque ; dessinée dans le repère du corps) ---
  const MP = RIG.manePivot, MS = 1.22;
  const crestBand = () => {
    const out: string[] = [], inn: string[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14, p = bez(CREST, t), n = bezN(CREST, t), up = 4 + 3 * Math.sin(Math.PI * t), dn = 11;
      out.push(`${f(p[0] + n[0] * up)},${f(p[1] + n[1] * up)}`);
      inn.unshift(`${f(p[0] - n[0] * dn)},${f(p[1] - n[1] * dn)}`);
    }
    return { d: `M ${out.join(' L ')} L ${inn.join(' L ')} Z`, top: `M ${out.join(' L ')}` };
  };
  const band = crestBand();
  let maneBody: string;
  if (look.maneStyle === 'tressee') {
    let knots = '', bows = '';
    for (let i = 0; i < 7; i++) {
      const t = 0.08 + i * 0.135, p = bez(CREST, t), n = bezN(CREST, t);
      const x = p[0] - n[0] * 4, y = p[1] - n[1] * 4;
      knots += plaitKnot(x, y + 4, 8, 11, -28 + i * 4, maneC) + plaitKnot(x - 3, y + 15, 6.5, 8.5, -20 + i * 4, maneC);
      bows += ribbonBow(x + 1, y - 4, 0.75, -35);
    }
    maneBody = `<path d="${band.d}" fill="url(#m)" ${ST(mOL, 2)}/>${knots}${bows}`;
  } else if (look.maneStyle === 'courte') {
    let spikes = '';
    for (let i = 0; i < 16; i++) {
      const t = 0.03 + i * 0.062, p = bez(CREST, t), n = bezN(CREST, t);
      spikes += `<path d="M ${f(p[0] - n[0] * 4 - n[1] * 4)},${f(p[1] - n[1] * 4 + n[0] * 4)} L ${f(p[0] + n[0] * 10 - n[1] * 1)},${f(p[1] + n[1] * 10 + n[0] * 1)} L ${f(p[0] - n[0] * 4 + n[1] * 4)},${f(p[1] - n[1] * 4 - n[0] * 4)} Z" fill="url(#m)" ${ST(mOL, 1.4)}/>`;
    }
    maneBody = `${spikes}<path d="${band.d}" fill="url(#m)" ${ST(mOL, 2)}/><path d="${strand(bez(CREST, 0.1), bez(CREST, 0.9), [-4, -2], 1)}" fill="none" stroke="${mHi}" stroke-width="2" opacity=".6" stroke-linecap="round"/>`;
  } else {
    /** Une nappe de mèches accrochée à la crête : bord du haut lisse, bord du bas en pointes souples. */
    const sheet = (N: number, shift: number, lenK: number, rot: number) => {
      const top: string[] = [], low: string[] = [], hi: string[] = [], dk: string[] = [];
      const dirAt = (k: number): P => { const ang = (rot + (k % 2 ? 5 : -5)) * Math.PI / 180, dx = 0.06, dy = 1; return [dx * Math.cos(ang) - dy * Math.sin(ang), dx * Math.sin(ang) + dy * Math.cos(ang)]; };
      for (let i = 0; i <= 16; i++) { const t = i / 16, p = bez(CREST, t), n = bezN(CREST, t), up = 4 + 4 * Math.sin(Math.PI * t); top.push(`${f(p[0] + n[0] * up)},${f(p[1] + n[1] * up)}`); }
      const tAt = (k: number) => Math.max(0, Math.min(1, (k + shift) / N));
      const valley = (k: number): P => { const t = tAt(k), p = bez(CREST, t), n = bezN(CREST, t), d = dirAt(k); const l = k <= 0 || k >= N ? 4 : 18 + 9 * Math.sin(Math.PI * t); return [p[0] - n[0] * 2 + d[0] * l, p[1] - n[1] * 2 + d[1] * l]; };
      let prev = valley(N);
      low.push(`L ${f(prev[0])},${f(prev[1])}`);
      for (let k = N - 1; k >= 0; k--) {
        const tt = (tAt(k) + tAt(k + 1)) / 2, p = bez(CREST, tt), n = bezN(CREST, tt), d = dirAt(k);
        const len = lenK * (36 + 18 * Math.sin(Math.PI * (0.1 + tt * 0.8))) - (tt > 0.85 ? 8 : 0);
        const tip: P = [p[0] + d[0] * len - n[0] * 2, p[1] + d[1] * len - n[1] * 2];
        const v = valley(k);
        // pointe en S : le bord avant se gonfle vers l'arrière, le bord arrière rentre
        const c1: P = [prev[0] + (tip[0] - prev[0]) * 0.5 - n[0] * 5, prev[1] + (tip[1] - prev[1]) * 0.5 - n[1] * 5];
        const c2: P = [v[0] + (tip[0] - v[0]) * 0.5 + n[0] * 6, v[1] + (tip[1] - v[1]) * 0.5 + n[1] * 6];
        low.push(`Q ${f(c1[0])},${f(c1[1])} ${f(tip[0])},${f(tip[1])} Q ${f(c2[0])},${f(c2[1])} ${f(v[0])},${f(v[1])}`);
        hi.push(strand([p[0] + n[0] * 3, p[1] + n[1] * 3], tip, [n[0] * 6, n[1] * 6], 0.82));
        if (k > 0) { const pv = bez(CREST, tAt(k)); dk.push(strand([pv[0], pv[1]], v, [n[0] * 2, n[1] * 2], 0.95)); }
        prev = v;
      }
      return { d: `M ${top.reverse().join(' L ')} ${low.join(' ')} Z`, hi, dk };
    };
    const back = sheet(6, 0.5, 1.1, 10), front = sheet(7, 0, 1, 0);
    maneBody = `<path d="${back.d}" fill="url(#md)" ${ST(mOL, 2)}/>
      <path d="${front.d}" fill="url(#m)" ${ST(mOL, 2)}/>
      <g fill="none" stroke-linecap="round"><g stroke="${darken(maneC, 0.32)}" stroke-width="1.6" opacity=".5">${front.dk.map((d) => `<path d="${d}"/>`).join('')}</g>
      <g stroke="${mHi}" stroke-width="2" opacity=".6">${front.hi.map((d) => `<path d="${d}"/>`).join('')}</g></g>`;
  }
  parts.mane = {
    x: -122, y: -34, w: 140, h: 136,
    defs: lin('m', 0, -150, 0, -30, [[0, lighten(maneC, 0.2)], [0.5, maneC], [1, darken(maneC, 0.2)]]) + lin('md', 0, -150, 0, -30, [[0, darken(maneC, 0.12)], [1, darken(maneC, 0.35)]]),
    body: `<g transform="scale(${f(1 / MS)}) translate(${-MP[0]},${-MP[1]})">${maneBody}</g>`
  };

  // --- tapis, selle, sangle ---
  const padD = 'M -60,-71 C -40,-64 0,-62 34,-66 C 42,-67 47,-66 49,-62 C 53,-36 51,-8 45,12 C 20,18 -30,18 -52,12 C -63,-12 -65,-44 -60,-71 Z';
  const padIn = 'M -53,-58 C -30,-54 10,-53 40,-56 C 44,-34 42,-12 38,5 C 16,10 -28,10 -46,5 C -55,-14 -57,-38 -53,-58 Z';
  let motif = '';
  if (look.padPattern === 'pois') for (let yy = -48; yy < 12; yy += 17) for (let xx = -52 + ((yy / 17) & 1 ? 9 : 0); xx < 46; xx += 18) motif += `<circle cx="${xx}" cy="${yy}" r="4.6" fill="${T.padTrim}" opacity=".85"/>`;
  if (look.padPattern === 'rayures') for (let xx = -56; xx < 46; xx += 16) motif += `<rect x="${xx}" y="-66" width="7" height="86" fill="${T.padTrim}" opacity=".8"/>`;
  if (look.padPattern === 'etoiles') for (let yy = -46; yy < 12; yy += 22) for (let xx = -50 + ((yy / 22) & 1 ? 12 : 0); xx < 46; xx += 24) motif += `<path d="M ${xx},${yy - 7} L ${xx + 2},${yy - 2} L ${xx + 7},${yy - 2} L ${xx + 3},${yy + 1.5} L ${xx + 4.5},${yy + 7} L ${xx},${yy + 3.5} L ${xx - 4.5},${yy + 7} L ${xx - 3},${yy + 1.5} L ${xx - 7},${yy - 2} L ${xx - 2},${yy - 2} Z" fill="${T.padTrim}" opacity=".9"/>`;
  const padOL = darken(T.pad, 0.6);
  parts.pad = {
    x: -76, y: -80, w: 136, h: 106,
    defs: `<clipPath id="pc"><path d="${padD}"/></clipPath>${lin('pg', 0, -70, 0, 16, [[0, lighten(T.pad, 0.15)], [1, darken(T.pad, 0.12)]])}`,
    body: `<path d="${padD}" fill="url(#pg)"/><g clip-path="url(#pc)">${motif}
        <path d="M -70,4 C -30,14 20,14 60,4 L 60,30 L -70,30 Z" fill="${darken(T.pad, 0.4)}" opacity=".18"/></g>
      <path d="${padIn}" fill="none" stroke="${T.padTrim}" stroke-width="5" stroke-linejoin="round"/>
      <path d="${padIn}" fill="none" stroke="${lighten(T.padTrim, 0.4)}" stroke-width="1.2" stroke-linejoin="round" opacity=".6" stroke-dasharray="3 3"/>
      <path d="${padD}" fill="none" ${ST(padOL, 2.2)}/>`
  };
  const sad = T.saddle, sOL = darken(sad, 0.6), sHi = lighten(sad, 0.35), girth = darken(sad, 0.25);
  parts.saddle = {
    x: -62, y: -94, w: 112, h: 154,
    defs: `${lin('s', 0, -84, 0, 6, [[0, lighten(sad, 0.25)], [0.5, sad], [1, darken(sad, 0.18)]])}${lin('st', 0, -84, 0, -58, [[0, lighten(sad, 0.12)], [1, darken(sad, 0.25)]])}${lin('gt', 22, 0, 40, 0, [[0, darken(girth, 0.2)], [0.6, girth], [1, lighten(girth, 0.15)]])}`,
    body: `<path d="M 22,-4 L 34,-4 L 41,53 C 36,55 31,55 27,54 Z" fill="url(#gt)" ${ST(sOL, 2)}/>
      <path d="M 24.5,14 L 36,14 M 26,28 L 38,28 M 27.5,42 L 39.5,42" stroke="${lighten(girth, 0.3)}" stroke-width="1.4" opacity=".5"/>
      <rect x="24" y="3" width="10" height="7" rx="1.5" fill="none" stroke="${T.metal}" stroke-width="2"/>
      <path d="M 24,-66 C 33,-50 40,-28 39,-6 C 30,4 8,7 -14,3 C -20,-20 -25,-44 -30,-62 Z" fill="url(#s)" ${ST(sOL, 2.2)}/>
      <path d="M 25,-60 C 32,-46 36,-28 35,-10" fill="none" stroke="${darken(sad, 0.3)}" stroke-width="7" stroke-linecap="round" opacity=".55"/>
      <path d="M 27,-58 C 33,-46 36,-30 36,-14" fill="none" stroke="${sHi}" stroke-width="2" stroke-linecap="round" opacity=".5"/>
      <path d="M 20,-62 C 28,-46 33,-28 33,-8 C 24,0 6,2 -10,0 C -15,-20 -19,-42 -24,-58" fill="none" stroke="${sHi}" stroke-width="1.2" stroke-dasharray="2.5 2.5" opacity=".7"/>
      <path d="M -46,-81 C -40,-72 -30,-67 -12,-67 C 4,-67 16,-69 26,-75 C 30,-78 35,-77 37,-72 L 35,-62 C 10,-58 -20,-58 -44,-62 C -50,-66 -52,-75 -46,-81 Z" fill="url(#st)" ${ST(sOL, 2.2)}/>
      <path d="M -40,-74 C -30,-69 -14,-69 4,-69 C 14,-70 22,-72 28,-75" fill="none" stroke="${sHi}" stroke-width="2" opacity=".6" stroke-linecap="round"/>
      <path d="M -4,-64 C 2,-58 10,-56 16,-58 L 14,-48 C 6,-48 0,-52 -4,-58 Z" fill="${darken(sad, 0.12)}" ${ST(sOL, 1.6)}/>`
  };
  return parts;
}

/** Position (dans le repère du cheval) des articulations. */
export const RIG = {
  headPivot: [128, -128] as [number, number],
  manePivot: [128, -128] as [number, number],
  tailPivot: [-116, -26] as [number, number],
  foreShoulder: [96, 12] as [number, number],
  hindHip: [-86, -6] as [number, number],
  foreLen: 66, hindLen: 84,
  hoofToGround: 168,           // distance du tronc au sol (jambes tendues)
  eyeOnHead: [36, 30] as [number, number],
  earNear: [10, -6] as [number, number],
  earFar: [-3, -8] as [number, number],
  bitOnHead: [72, 91] as [number, number]
};
