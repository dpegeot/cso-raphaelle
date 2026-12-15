export type TimeId = 'sunset' | 'morning' | 'day' | 'foret' | 'riviere';
export const TIMES: TimeId[] = ['sunset', 'morning', 'day'];

export interface ScenePalette {
  label: string;
  sky: [number, string][];
  glow: string; sun: string | null; sunX: number; sunY: number;
  cloudShade: string; cloudMid: string; cloudLit: string;
  far: [string, string]; farRim: string;
  mid: [string, string]; midRim: string; tree: [string, string];
  near: [string, string]; nearRim: string;
  ground: [string, string, string];
  tuftDark: string; tuftLight: string;
  blades: [string, string];
  dust: number;
}

export const PALETTES: Record<TimeId, ScenePalette> = {
  sunset: {
    label: 'Coucher de soleil',
    sky: [[0, '#4a3b9c'], [0.3, '#9a58b0'], [0.58, '#f0806c'], [0.8, '#ffb35c'], [1, '#ffdb8c']],
    glow: '#ffe08a', sun: '#fff2b8', sunX: 1150, sunY: 395,
    cloudShade: '#8f5aae', cloudMid: '#e8807a', cloudLit: '#ffc46e',
    far: ['#8c6cc0', '#c98ac0'], farRim: '#ffc1a0',
    mid: ['#5f7a6a', '#b99a52'], midRim: '#ffd58a', tree: ['#2e5a52', '#58845a'],
    near: ['#c9a63f', '#e6c35a'], nearRim: '#fff0a8',
    ground: ['#e9c556', '#c7b04a', '#8fa044'],
    tuftDark: '#9c8a35', tuftLight: '#fff0a0',
    blades: ['#6f8a35', '#b8c552'],
    dust: 0xf3d9a8
  },
  morning: {
    label: 'Matin',
    sky: [[0, '#6fa3e0'], [0.4, '#b6c8ee'], [0.7, '#f7cfd6'], [1, '#ffeab0']],
    glow: '#fff0c0', sun: '#fffbe0', sunX: 330, sunY: 400,
    cloudShade: '#b9a6d6', cloudMid: '#f6c4d0', cloudLit: '#fff4de',
    far: ['#9fb4dc', '#cdd2ec'], farRim: '#ffffff',
    mid: ['#6f9a7e', '#a7c27a'], midRim: '#f3ffd0', tree: ['#3f7a62', '#6fa36c'],
    near: ['#9cc65a', '#c4dc6c'], nearRim: '#f4ffb0',
    ground: ['#b8d868', '#8cbc52', '#5f9a48'],
    tuftDark: '#4d8a3c', tuftLight: '#e6ffa8',
    blades: ['#4f8c3a', '#9acb5a'],
    dust: 0xe8e0c8
  },
  day: {
    label: 'Plein jour',
    sky: [[0, '#3f93e0'], [0.5, '#7fc4f4'], [1, '#d8f1ff']],
    glow: '#ffffff', sun: null, sunX: 1250, sunY: 160,
    cloudShade: '#a9c0e0', cloudMid: '#e2eefb', cloudLit: '#ffffff',
    far: ['#7fa6d4', '#b3d0ec'], farRim: '#e8f4ff',
    mid: ['#5c9a68', '#8cc067'], midRim: '#ddffb0', tree: ['#2f7a4f', '#5eab5f'],
    near: ['#8fc44f', '#b4dc5f'], nearRim: '#eaffa0',
    ground: ['#a8d452', '#7cb847', '#559a3d'],
    tuftDark: '#46872f', tuftLight: '#e0ff9a',
    blades: ['#3f8a35', '#8fcb4a'],
    dust: 0xe6d8b6
  },
  foret: {
    label: 'Sous-bois',
    sky: [[0, '#2f6f78'], [0.5, '#7fb88c'], [1, '#eee9a4']],
    glow: '#fff4a8', sun: '#fff6c0', sunX: 1050, sunY: 330,
    cloudShade: '#8fb8a0', cloudMid: '#d4ead0', cloudLit: '#fffbe0',
    far: ['#4f8a84', '#8fc0a8'], farRim: '#e8ffd8',
    mid: ['#2f6a48', '#5f9a58'], midRim: '#d6f5a0', tree: ['#17503a', '#3a8050'],
    near: ['#6aa444', '#9ccb55'], nearRim: '#e4ff9a',
    ground: ['#8cbc48', '#5c963c', '#3e7634'],
    tuftDark: '#3a7a2e', tuftLight: '#d4f58a',
    blades: ['#357a2e', '#86c04a'],
    dust: 0xd8caa0
  },
  riviere: {
    label: 'Bord de rivière',
    sky: [[0, '#4f86d6'], [0.5, '#a4c8f0'], [1, '#fde6c0']],
    glow: '#fff0cc', sun: '#fffae0', sunX: 1300, sunY: 300,
    cloudShade: '#a8b8dc', cloudMid: '#f2d8e4', cloudLit: '#fffaf0',
    far: ['#7a9ccc', '#b6cde8'], farRim: '#ffffff',
    mid: ['#4f9478', '#8cc27c'], midRim: '#eaffc8', tree: ['#2a7a5c', '#5aab70'],
    near: ['#86c056', '#b0d864'], nearRim: '#f0ffb0',
    ground: ['#a2d058', '#78b448', '#559a42'],
    tuftDark: '#47873a', tuftLight: '#e6ffa8',
    blades: ['#3f8a3a', '#8ccb52'],
    dust: 0xe4d8b8
  }
};
