import { HorseLook, defaultLook, normalizeLook } from './art/horse';
import { RiderLook, DEFAULT_RIDER, normalizeRider } from './art/rider';
import { TimeId } from './art/palette';
import { CustomCourse, setCustom, FenceType } from './game/courses';
import { Care, START_CARE, cleanCare } from './game/horses';

export type Rank = 'gold' | 'silver' | 'bronze';
export type Mode = 'easy' | 'real';
export interface CourseRecord { best?: Rank; bestTime?: number; bestFaults?: number; played: number }
export interface HistoryEntry { code: string; pseudo: string; course: string; mode: Mode; theirs: { faults: number; time: number } | null; mine: { faults: number; time: number } | null; res: 'win' | 'lose' | 'draw' | 'todo' }
export interface HorseSave { id: string; kind: string; name: string; look: HorseLook; care: Care }

/** Tout reste dans l'appareil (localStorage) : aucun compte, aucun serveur. */
export interface SaveData {
  v: 3; time: TimeId; coins: number; mode: Mode;
  courses: Record<string, CourseRecord>;
  horses: HorseSave[]; active: string;   // les poneys de l'écurie (un seul pour l'instant) et celui qu'on monte
  rider: RiderLook;
  owned: string[];                        // accessoires achetés
  custom: CustomCourse[];                 // parcours créés dans l'éditeur
  pseudo: string;                         // pseudo libre pour les défis (jamais de vrai nom)
  history: HistoryEntry[];                // les derniers défis
}
const KEY = 'cso-raphaelle-save';

export function newHorse(): HorseSave { return { id: 'h1', kind: 'caramel', name: 'Caramel', look: defaultLook('alezan'), care: START_CARE() }; }

function fresh(): SaveData {
  const h = newHorse();
  return { v: 3, time: 'sunset', coins: 0, mode: 'easy', courses: {}, horses: [h], active: h.id, rider: { ...DEFAULT_RIDER }, owned: [], custom: [], pseudo: '', history: [] };
}

export function cleanName(raw: string): string {
  return raw.replace(/[^\p{L}\p{N} '’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
}

export function loadSave(): SaveData {
  const d = fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) { setCustom(d.custom); return d; }
    const o = JSON.parse(raw);
    d.time = o.time ?? d.time; d.coins = Number(o.coins) || 0; d.mode = o.mode === 'real' ? 'real' : 'easy';
    d.courses = { ...(o.courses ?? {}) };
    d.owned = Array.isArray(o.owned) ? o.owned.filter((x: unknown) => typeof x === 'string') : [];
    d.rider = normalizeRider(o.rider);
    d.pseudo = typeof o.pseudo === 'string' ? cleanName(o.pseudo) : '';
    if (Array.isArray(o.history)) d.history = o.history.filter((h: HistoryEntry) => h && typeof h.code === 'string').slice(0, 12);
    if (Array.isArray(o.custom)) d.custom = o.custom.filter((c: CustomCourse) => c && typeof c.id === 'string' && Array.isArray(c.fences)).slice(0, 8).map((c: CustomCourse) => ({
      id: c.id, name: cleanName(c.name ?? '') || 'Mon parcours', time: c.time ?? 'day',
      fences: c.fences.slice(0, 14).map((f) => ({ type: f.type as FenceType, cm: Number(f.cm) || 60, gap: Number(f.gap) || undefined }))
    }));
    if (Array.isArray(o.horses) && o.horses.length) {
      d.horses = o.horses.map((h: Partial<HorseSave>, i: number) => ({ id: h.id ?? 'h' + (i + 1), kind: h.kind ?? 'caramel', care: cleanCare(h.care), name: cleanName(h.name ?? '') || 'Caramel', look: normalizeLook(h.look) }));
      d.active = d.horses.some((h) => h.id === o.active) ? o.active : d.horses[0].id;
    } else {
      // sauvegardes des étapes 1 et 2 : une seule robe
      d.horses = [{ id: 'h1', kind: 'caramel', name: 'Caramel', look: normalizeLook({ robe: o.robe }), care: START_CARE() }];
      d.active = 'h1';
    }
  } catch { /* stockage indisponible ou abîmé : on repart d'une sauvegarde neuve */ }
  setCustom(d.custom);
  return d;
}
export function writeSave(d: SaveData): void {
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* ignore */ }
}
export const activeHorse = (s: SaveData): HorseSave => s.horses.find((h) => h.id === s.active) ?? s.horses[0];
export const RANK_ORDER: Rank[] = ['bronze', 'silver', 'gold'];
