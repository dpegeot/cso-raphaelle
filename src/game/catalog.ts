import { SaveData } from '../save';

/** Tout ce que la joueuse peut choisir. Un objet avec `item` coûte des pièces la première fois, puis reste à elle. */
export interface Choice<T> { id: string; label: string; value: T; swatch?: string; item?: string }

export const ITEM_PRICE: Record<string, number> = {
  'c:rose': 40, 'c:bleu': 40, 'c:violet': 40, 'c:vert': 40,
  'mane:tressee': 60, 'tail:tressee': 60,
  'pad:pois': 30, 'pad:rayures': 30, 'pad:etoiles': 50,
  'bonnet:uni': 30, 'bonnet:pompon': 50,
  'wraps': 40
};
export const itemName: Record<string, string> = {
  'c:rose': 'Couleur rose', 'c:bleu': 'Couleur bleue', 'c:violet': 'Couleur violette', 'c:vert': 'Couleur verte',
  'mane:tressee': 'Crinière tressée', 'tail:tressee': 'Queue tressée',
  'pad:pois': 'Tapis à pois', 'pad:rayures': 'Tapis rayé', 'pad:etoiles': 'Tapis étoilé',
  'bonnet:uni': 'Bonnet', 'bonnet:pompon': 'Bonnet à pompons', 'wraps': 'Guêtres'
};
export const isOwned = (s: SaveData, item?: string) => !item || !(item in ITEM_PRICE) || s.owned.includes(item);

const sw = <T>(id: string, label: string, value: T, swatch: string, item?: string): Choice<T> => ({ id, label, value, swatch, item });

/** Couleurs du quotidien (tapis, bonnet, tenue…) : toutes gratuites. */
export const COLORS: Choice<string>[] = [
  sw('rouge', 'Rouge', '#d9433b', '#d9433b'), sw('rose', 'Rose', '#ff7fb5', '#ff7fb5'), sw('orange', 'Orange', '#f2762e', '#f2762e'),
  sw('jaune', 'Jaune', '#f2c230', '#f2c230'), sw('vert', 'Vert', '#3aa675', '#3aa675'), sw('ciel', 'Ciel', '#9cd0ff', '#9cd0ff'),
  sw('bleu', 'Bleu', '#2f78c4', '#2f78c4'), sw('marine', 'Marine', '#1f2f6b', '#1f2f6b'), sw('violet', 'Violet', '#8a5cd0', '#8a5cd0'),
  sw('blanc', 'Blanc', '#fff8ec', '#fff8ec'), sw('noir', 'Noir', '#2b2430', '#2b2430')
];
/** Crinière et queue : couleurs naturelles gratuites, couleurs de fantaisie à acheter. */
export const CRINS: Choice<string | null>[] = [
  sw('nat', 'Naturelle', null, ''),
  sw('noir', 'Noir', '#2a1b18', '#2a1b18'), sw('brun', 'Brun', '#6b3a1e', '#6b3a1e'), sw('blond', 'Blond', '#f0c97c', '#f0c97c'),
  sw('blanc', 'Blanc', '#fff4da', '#fff4da'), sw('gris', 'Gris', '#8a92a6', '#8a92a6'),
  sw('rose', 'Rose', '#ff7fb5', '#ff7fb5', 'c:rose'), sw('bleu', 'Bleu', '#4aa3ff', '#4aa3ff', 'c:bleu'),
  sw('violet', 'Violet', '#9b6bff', '#9b6bff', 'c:violet'), sw('vert', 'Vert', '#3ddc97', '#3ddc97', 'c:vert')
];
export const HAIRS: Choice<string>[] = [
  sw('noir', 'Noir', '#2a1b18', '#2a1b18'), sw('brun', 'Brun', '#5a3322', '#5a3322'), sw('chatain', 'Châtain', '#8a5230', '#8a5230'),
  sw('roux', 'Roux', '#d9552b', '#d9552b'), sw('blond', 'Blond', '#f0c97c', '#f0c97c'),
  sw('rose', 'Rose', '#ff7fb5', '#ff7fb5', 'c:rose'), sw('bleu', 'Bleu', '#4aa3ff', '#4aa3ff', 'c:bleu'), sw('violet', 'Violet', '#9b6bff', '#9b6bff', 'c:violet')
];
export const SKINS: Choice<string>[] = [
  sw('s1', 'Très clair', '#f9d9c0', '#f9d9c0'), sw('s2', 'Clair', '#f4c9a6', '#f4c9a6'), sw('s3', 'Mat', '#e2a878', '#e2a878'),
  sw('s4', 'Hâlé', '#c98a5e', '#c98a5e'), sw('s5', 'Foncé', '#a8683f', '#a8683f'), sw('s6', 'Très foncé', '#7a4a2e', '#7a4a2e')
];
export const LEATHERS: Choice<string>[] = [
  sw('miel', 'Miel', '#c9954f', '#c9954f'), sw('clair', 'Marron clair', '#a8703c', '#a8703c'), sw('marron', 'Marron', '#7b4a2c', '#7b4a2c'),
  sw('rouge', 'Brun rouge', '#8c3a2a', '#8c3a2a'), sw('noir', 'Noir', '#2b2430', '#2b2430')
];
export const METALS: Choice<string>[] = [sw('or', 'Or', '#e0bd55', '#e0bd55'), sw('argent', 'Argent', '#d4dae6', '#d4dae6')];
export const BREECHES: Choice<string>[] = [sw('blanc', 'Blanc', '#ffffff', '#ffffff'), sw('creme', 'Crème', '#f3e6c4', '#f3e6c4'), sw('gris', 'Gris', '#c9cdd6', '#c9cdd6'), sw('beige', 'Beige', '#d9b98a', '#d9b98a')];
export const BOOTS: Choice<string>[] = [sw('noir', 'Noir', '#2b2430', '#2b2430'), sw('marron', 'Marron', '#5a3322', '#5a3322'), sw('marine', 'Marine', '#1f2f6b', '#1f2f6b')];

export const FACES = [
  { id: 'none', label: 'Aucune' }, { id: 'etoile', label: 'Étoile' }, { id: 'liste', label: 'Liste' }, { id: 'balzane_face', label: 'Belle face' }
] as const;
export const MANE_STYLES = [
  { id: 'libre', label: 'Libre' }, { id: 'tressee', label: 'Tressée', item: 'mane:tressee' }, { id: 'courte', label: 'Courte' }
] as const;
export const TAIL_STYLES = [{ id: 'libre', label: 'Libre' }, { id: 'tressee', label: 'Tressée', item: 'tail:tressee' }] as const;
export const PAD_PATTERNS = [
  { id: 'uni', label: 'Uni' }, { id: 'pois', label: 'Pois', item: 'pad:pois' }, { id: 'rayures', label: 'Rayures', item: 'pad:rayures' }, { id: 'etoiles', label: 'Étoiles', item: 'pad:etoiles' }
] as const;
export const BONNETS = [
  { id: 'aucun', label: 'Sans' }, { id: 'uni', label: 'Bonnet', item: 'bonnet:uni' }, { id: 'pompon', label: 'Pompons', item: 'bonnet:pompon' }
] as const;
export const GENDERS = [{ id: 'fille', label: '👧 Fille' }, { id: 'garcon', label: '👦 Garçon' }] as const;
export const HAIR_STYLES = [
  { id: 'tresse', label: 'Tresse' }, { id: 'queue', label: 'Queue de cheval' }, { id: 'chignon', label: 'Chignon' }, { id: 'courts', label: 'Courts' }
] as const;

/** Idées de noms (originaux) pour inspirer. */
export const NAME_IDEAS = ['Caramel', 'Praline', 'Nuage', 'Tempête', 'Réglisse', 'Noisette', 'Étoile', 'Cannelle', 'Galaxie', 'Pépite', 'Éclair', 'Tonnerre', 'Perle', 'Flocon', 'Mirage', 'Zéphyr', 'Câline', 'Ouragan', 'Vanille', 'Pivoine', 'Falbala', 'Sultan', 'Neige', 'Rubis', 'Saphir', 'Capucine', 'Bamboula', 'Pomme'];
