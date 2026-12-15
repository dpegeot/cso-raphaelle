import { TimeId } from '../art/palette';

export type FenceType = 'vertical' | 'planks' | 'oxer' | 'log' | 'hedge' | 'ditch' | 'water' | 'bank';
export interface FenceDef { type: FenceType; cm: number; scheme?: number; gap?: number; lane?: 0 | 1 | 2 }   // gap : distance (px) avec l'obstacle d'avant
export interface Course { id: string; name: string; level: string; kind: 'cso' | 'cross'; requires?: string; expert?: boolean; custom?: boolean; temp?: boolean; time: TimeId; gap: number; fences: FenceDef[] }

/** Échelle : un poney d'environ 1,40 m au garrot mesure ~270 px à l'écran. On grossit un peu les obstacles (2 px par cm) pour qu'ils se lisent bien. */
export const PX_PER_CM = 2.0;

export const COURSES: Course[] = [
  { id: 'premiers-pas', name: 'Premiers pas', level: 'Galop 3 · initiation', kind: 'cso', time: 'morning', gap: 880,
    fences: [{ type: 'vertical', cm: 50 }, { type: 'planks', cm: 55 }, { type: 'vertical', cm: 60 }, { type: 'planks', cm: 60 }, { type: 'vertical', cm: 65 }, { type: 'oxer', cm: 65 }] },
  { id: 'grand-pre', name: 'Le grand pré', level: 'Galop 3 · classique', kind: 'cso', requires: 'premiers-pas', time: 'day', gap: 840,
    fences: [{ type: 'vertical', cm: 60 }, { type: 'planks', cm: 65 }, { type: 'oxer', cm: 65 }, { type: 'vertical', cm: 70 }, { type: 'planks', cm: 75 }, { type: 'oxer', cm: 70 }, { type: 'vertical', cm: 80 }, { type: 'planks', cm: 80 }] },
  { id: 'soleil-couchant', name: 'Soleil couchant', level: 'Galop 3 · défi', kind: 'cso', requires: 'grand-pre', time: 'sunset', gap: 800,
    fences: [{ type: 'vertical', cm: 70 }, { type: 'planks', cm: 75 }, { type: 'oxer', cm: 75 }, { type: 'vertical', cm: 80 }, { type: 'planks', cm: 85 }, { type: 'oxer', cm: 80 }, { type: 'vertical', cm: 85 }, { type: 'oxer', cm: 85 }, { type: 'planks', cm: 90 }] },

  // ---- cross country : troncs, haies, fossés, eau, talus (cm : hauteur, ou largeur pour fossé et eau) ----
  { id: 'sous-bois', name: 'Sous-bois', level: 'Cross · initiation', kind: 'cross', requires: 'premiers-pas', time: 'foret', gap: 900,
    fences: [{ type: 'log', cm: 50 }, { type: 'log', cm: 55 }, { type: 'ditch', cm: 90 }, { type: 'hedge', cm: 60 }, { type: 'bank', cm: 50 }, { type: 'log', cm: 60 }, { type: 'water', cm: 110 }, { type: 'hedge', cm: 60 }, { type: 'log', cm: 65 }] },
  { id: 'riviere', name: 'Au bord de la rivière', level: 'Cross · classique', kind: 'cross', requires: 'sous-bois', time: 'riviere', gap: 860,
    fences: [{ type: 'log', cm: 60 }, { type: 'water', cm: 110 }, { type: 'hedge', cm: 65 }, { type: 'ditch', cm: 100 }, { type: 'bank', cm: 55 }, { type: 'log', cm: 65 }, { type: 'ditch', cm: 100 }, { type: 'bank', cm: 60 }, { type: 'hedge', cm: 70 }, { type: 'log', cm: 70 }, { type: 'water', cm: 120 }] },
  { id: 'grand-cross', name: 'Le grand cross', level: 'Cross · défi', kind: 'cross', requires: 'riviere', time: 'sunset', gap: 820,
    fences: [{ type: 'log', cm: 65 }, { type: 'hedge', cm: 70 }, { type: 'ditch', cm: 110 }, { type: 'bank', cm: 50 }, { type: 'log', cm: 70 }, { type: 'water', cm: 120 }, { type: 'hedge', cm: 75 }, { type: 'bank', cm: 65 }, { type: 'ditch', cm: 115 }, { type: 'log', cm: 75 }, { type: 'water', cm: 125 }, { type: 'hedge', cm: 80 }] },
  // ---- niveau EXPERT : plus vite, plus haut, combinaisons serrées, poney qui peut prendre peur ----
  { id: 'derby', name: 'Le derby', level: 'Galop 4 · expert', kind: 'cso', expert: true, requires: 'soleil-couchant', time: 'morning', gap: 780,
    fences: [{ type: 'vertical', cm: 75, lane: 1 }, { type: 'planks', cm: 80, lane: 0 }, { type: 'oxer', cm: 85, lane: 2 }, { type: 'vertical', cm: 85, gap: 640, lane: 1 }, { type: 'planks', cm: 90, lane: 1 }, { type: 'oxer', cm: 90, lane: 2 }, { type: 'vertical', cm: 95, lane: 0 }, { type: 'oxer', cm: 95, gap: 620, lane: 1 }, { type: 'planks', cm: 100, lane: 2 }, { type: 'oxer', cm: 100, lane: 0 }] },
  { id: 'grand-prix', name: 'Le grand prix', level: 'Galop 5 · expert', kind: 'cso', expert: true, requires: 'derby', time: 'sunset', gap: 760,
    fences: [{ type: 'vertical', cm: 85, lane: 1 }, { type: 'oxer', cm: 90, lane: 2 }, { type: 'planks', cm: 95, lane: 0 }, { type: 'vertical', cm: 95, gap: 620, lane: 0 }, { type: 'oxer', cm: 100, gap: 600, lane: 1 }, { type: 'planks', cm: 100, lane: 2 }, { type: 'vertical', cm: 100, lane: 1 }, { type: 'oxer', cm: 105, lane: 0 }, { type: 'planks', cm: 105, gap: 640, lane: 2 }, { type: 'vertical', cm: 105, lane: 2 }, { type: 'oxer', cm: 105, gap: 620, lane: 1 }, { type: 'oxer', cm: 108, lane: 0 }] },
  { id: 'cross-elite', name: 'Le cross élite', level: 'Cross · expert', kind: 'cross', expert: true, requires: 'grand-cross', time: 'foret', gap: 800,
    fences: [{ type: 'log', cm: 75, lane: 1 }, { type: 'ditch', cm: 120, lane: 0 }, { type: 'hedge', cm: 80, lane: 2 }, { type: 'water', cm: 130, lane: 1 }, { type: 'bank', cm: 65, lane: 1 }, { type: 'log', cm: 85, gap: 640, lane: 2 }, { type: 'ditch', cm: 125, lane: 0 }, { type: 'hedge', cm: 85, gap: 620, lane: 0 }, { type: 'bank', cm: 70, lane: 2 }, { type: 'water', cm: 135, lane: 1 }, { type: 'log', cm: 90, lane: 1 }, { type: 'hedge', cm: 90, lane: 0 }] }
];

/** Parcours créés par le joueur (rangés dans la sauvegarde, ici seulement pour pouvoir les retrouver par leur identifiant). */
export interface CustomCourse { id: string; name: string; time: TimeId; fences: FenceDef[] }
let CUSTOM: Course[] = [];
const CROSS_TYPES: FenceType[] = ['log', 'hedge', 'ditch', 'water', 'bank'];
export const toCourse = (c: CustomCourse): Course => ({
  id: c.id, name: c.name, level: 'Mon parcours', custom: true, time: c.time, gap: 850, fences: c.fences,
  kind: c.fences.some((f) => CROSS_TYPES.includes(f.type)) ? 'cross' : 'cso'
});
export const setCustom = (list: CustomCourse[]) => { CUSTOM = list.map(toCourse); };
let TEMP: Course[] = [];
/** Parcours reçu d'un ami : il existe le temps de la partie, sans être rangé dans la sauvegarde. */
export const setTemp = (c: Course | null) => { TEMP = c ? [c] : []; };
export const courseById = (id: string) => COURSES.find((c) => c.id === id) ?? CUSTOM.find((c) => c.id === id) ?? TEMP.find((c) => c.id === id) ?? COURSES[0];

/** Réglages de l'éditeur : valeurs de départ, limites et pas, selon le type d'obstacle. */
export interface TypeInfo { label: string; cm: number; min: number; max: number; step: number; what: string }
export const TYPE_INFO: Record<FenceType, TypeInfo> = {
  vertical: { label: 'Vertical', cm: 70, min: 40, max: 130, step: 5, what: 'Hauteur' },
  planks: { label: 'Planches', cm: 70, min: 40, max: 130, step: 5, what: 'Hauteur' },
  oxer: { label: 'Oxer', cm: 70, min: 40, max: 120, step: 5, what: 'Hauteur' },
  log: { label: 'Tronc', cm: 60, min: 40, max: 90, step: 5, what: 'Hauteur' },
  hedge: { label: 'Haie', cm: 65, min: 40, max: 90, step: 5, what: 'Hauteur' },
  ditch: { label: 'Fossé', cm: 90, min: 60, max: 130, step: 5, what: 'Largeur' },
  water: { label: 'Eau', cm: 110, min: 70, max: 140, step: 5, what: 'Largeur' },
  bank: { label: 'Talus', cm: 55, min: 40, max: 70, step: 5, what: 'Hauteur' }
};
export const GAP_MIN = 600, GAP_MAX = 1400, GAP_DEFAULT = 850, MAX_FENCES = 14, MIN_FENCES = 3;
export const courseRange = (c: Course) => c.kind === 'cross' ? 'troncs, haies, fossés, eau, talus' : `${Math.min(...c.fences.map((f) => f.cm))}–${Math.max(...c.fences.map((f) => f.cm))} cm`;
