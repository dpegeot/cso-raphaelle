import Phaser from 'phaser';

/** Un morceau de dessin : `body` est du SVG, dans un repère local dont (0,0) est le point de pivot. */
export interface Part { body: string; defs?: string; x: number; y: number; w: number; h: number }

export function partToUri(p: Part, scale: number): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${p.w * scale}" height="${p.h * scale}" viewBox="${p.x} ${p.y} ${p.w} ${p.h}"><defs>${p.defs ?? ''}</defs>${p.body}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function loadImage(uri: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('SVG illisible'));
    img.src = uri;
  });
}

/** Point de pivot (en proportion de l'image) de chaque texture dessinée, retrouvé par son nom. */
export const ORIGINS = new Map<string, [number, number]>();

/** Dessine tous les morceaux, puis remplace les textures d'un coup (pas de clignotement). */
export async function bakeParts(scene: Phaser.Scene, parts: Record<string, Part>, scale: number, prefix: string): Promise<void> {
  const keys = Object.keys(parts);
  const imgs = await Promise.all(keys.map((k) => loadImage(partToUri(parts[k], scale))));
  keys.forEach((k, i) => {
    const key = prefix + k;
    if (scene.textures.exists(key)) scene.textures.remove(key);
    scene.textures.addImage(key, imgs[i]);
    ORIGINS.set(key, pivotOrigin(parts[k]));
  });
}

/** Place un sprite pour que le pivot local (0,0) du dessin soit à la position du sprite. */
export function pivotOrigin(p: Part): [number, number] {
  return [-p.x / p.w, -p.y / p.h];
}

// ---------- couleurs ----------
export function hex(c: string): [number, number, number] {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function toHex(r: number, g: number, b: number): string {
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return '#' + f(r) + f(g) + f(b);
}
export function mix(a: string, b: string, t: number): string {
  const A = hex(a), B = hex(b);
  return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
export const darken = (c: string, t: number) => mix(c, '#2a1228', t);
export const lighten = (c: string, t: number) => mix(c, '#fff6dc', t);

export function vGrad(id: string, stops: [number, string][]): string {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
}

/** Petit générateur aléatoire reproductible (le décor est toujours le même). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
