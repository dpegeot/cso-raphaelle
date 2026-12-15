import Phaser from 'phaser';
import { World } from '../game/World';
import { HorseRig } from '../game/HorseRig';
import { Fence } from '../game/Fence';
import { GROUND_Y } from '../art/scenery';
import { PALETTES } from '../art/palette';
import { courseById, Course } from '../game/courses';
import { Challenge, compare, encode, Score } from '../game/challenge';
import { prefs } from '../game/prefs';
import { askName } from '../game/nameDialog';
import { kindById, speedMult, jumpMult, fatigue, careMult, afterRace, form } from '../game/horses';
import { loadSave, writeSave, activeHorse, Mode, Rank, RANK_ORDER, SaveData } from '../save';
import { button, label, panel, pill, FONT } from '../game/ui';
import { sfx } from '../game/audio';
import { ORIGINS } from '../art/svg';
import { BootData } from './BootScene';

// ---- réglages du « toucher » du saut (tout est ici pour pouvoir ajuster facilement) ----
const HORSE_X = 470;        // position du poney à l'écran
const SCALE = 1.2;          // taille du poney
const V_EASY = 560;         // vitesse de galop en mode facile (pixels par seconde)
const V_REAL = 680;         // vitesse de galop en mode réaliste : plus rapide, donc plus exigeant
const ACC_START = 900;      // accélération au départ
const ACC_RECOVER = 330;    // accélération pour retrouver l'élan après un saut trop haut
const MAX_LOSS = 0.55;      // un saut au maximum de hauteur fait perdre jusqu'à 55 % de la vitesse à la réception
const RECOVER_FROM = 110;   // en dessous de cette hauteur (px), le saut ne fait rien perdre
const RECOVER_TO = 230;     // hauteur à partir de laquelle la perte est maximale
const JUMP_V = 820;         // force de l'impulsion
const GRAV = 2600;          // gravité normale
const GRAV_HOLD = 1100;     // gravité pendant qu'on maintient le doigt (saut plus haut)
const HOLD_MAX = 0.22;      // durée maximale utile du maintien (secondes)
const WIN_IN = 35;          // zone (px) autour d'un obstacle où les sabots doivent être au-dessus de la barre : avant…
const WIN_OUT = 50;         // … et après la barre
const BASE_Y = GROUND_Y - 168 * SCALE;
const LANE_DY = [-34, 0, 34];       // voies : au loin / au milieu / près de la caméra (décalage vertical)
const LANE_SC = [0.92, 1, 1.08];    // … et taille
const lerpLane = (a: number[], l: number) => { const i = Math.min(1, Math.floor(l)), t = l - i; return a[i] + (a[i + 1] - a[i]) * t; };
const PX = 1290, PW = 300, PY = 150, PH = 420; // vue du dessus (à droite)

type State = 'intro' | 'countdown' | 'run' | 'refused' | 'finish' | 'results' | 'paused';

export class GameScene extends Phaser.Scene {
  private course!: Course;
  private mode: Mode = 'easy';
  private save!: SaveData;
  private factor = 1;
  private world!: World;
  private rig!: HorseRig;
  private fences: Fence[] = [];
  private shadow!: Phaser.GameObjects.Image;
  private dust!: Phaser.GameObjects.Particles.ParticleEmitter;
  private arch!: Phaser.GameObjects.Image; private archFront!: Phaser.GameObjects.Image;
  private hint!: Phaser.GameObjects.Container;
  private state: State = 'intro';
  private prevState: State = 'run';
  private ready = false;
  private auto = false;

  // mouvement
  private dist = 0; private speed = 0;
  private h = 0; private vy = 0; private airborne = false;
  private held = false; private holdT = 0; private buffer = 0;
  private lastBeat = 0;
  private slack = 12; private jumpBoost = 1;
  private lane = 1; private laneT = 1; private steerAt = -9; private topView!: Phaser.GameObjects.Graphics;
  private pace = 1; private fat = 0; private jumpPtr = -1; private pacePtr = -1; private pX = 0; private pY = 0;
  private paceHud?: Phaser.GameObjects.Text; private paceName?: Phaser.GameObjects.Text;
  private expert = false; private perfectPx = 30;
  private streak = 0; private bestStreak = 0; private perfects = 0; private perfectCoins = 0;
  private tkFence = -1; private tkPerfect = false;
  private spookIdx = -1; private spooked = false;
  private floor = 0; private noPenalty = false; private splash!: Phaser.GameObjects.Particles.ParticleEmitter; private wetT = 0;
  private nominalV = V_EASY; private v0 = V_EASY; private tire = 0; private baseV = V_EASY; private recovering = false; private maxH = 0; private stopTarget = 0;

  // score
  private runTime = 0; private faults = 0; private refusals = 0; private clean = 0;
  private endX = 0; private allowed = 0; private refusedFence?: Fence;
  private finishT = 0; private needTap = false; private resuming = false;

  // affichage
  private hudObj!: { fence: Phaser.GameObjects.Text; time: Phaser.GameObjects.Text; faults: Phaser.GameObjects.Text };
  private overlay: Phaser.GameObjects.GameObject[] = [];
  private tapText?: Phaser.GameObjects.Text;
  private autoTimer = 0;
  private autoOff = 0;
  private autoHold = false; private autoHoldT = 0.25;

  private chal?: Challenge & { code: string };

  constructor() { super('Game'); }

  create(d: BootData) {
    this.save = loadSave();
    this.course = courseById(d.courseId ?? '');
    this.chal = (d.payload as { challenge?: Challenge & { code: string } } | undefined)?.challenge;
    this.mode = d.mode ?? this.save.mode;
    this.factor = this.mode === 'easy' ? 0.85 : 1;
    this.expert = !!this.course.expert;
    this.slack = this.mode === 'easy' ? (this.expert ? 24 : 36) : (this.expert ? 4 : 12);
    this.perfectPx = this.expert ? 26 : this.mode === 'easy' ? 46 : 34;
    this.streak = 0; this.bestStreak = 0; this.perfects = 0; this.perfectCoins = 0; this.tkFence = -1; this.tkPerfect = false; this.spooked = false; this.pace = Number(new URLSearchParams(location.search).get('pace') ?? 1); this.fat = 0; this.jumpPtr = -1; this.pacePtr = -1; this.lane = this.laneT = 1;
    const st = kindById(activeHorse(this.save).kind).stats;
    this.jumpBoost = (this.mode === 'easy' ? 1.07 : 1) * jumpMult(st) * careMult(activeHorse(this.save).care);
    this.nominalV = this.mode === 'easy' ? V_EASY : V_REAL; this.v0 = this.nominalV * speedMult(st) * (this.expert ? 1.1 : 1); this.tire = fatigue(st) * (this.course.kind === 'cross' ? 2.5 : 1); this.floor = 0; this.noPenalty = false; this.wetT = 0;
    this.baseV = this.v0; this.recovering = false; this.maxH = 0;
    const qs = new URLSearchParams(location.search);
    this.auto = qs.has('auto'); this.autoOff = Number(qs.get('off') ?? 0); this.autoHoldT = Number(qs.get('hold') ?? 0.25);
    this.state = 'intro'; this.dist = 0; this.speed = 0; this.h = 0; this.vy = 0; this.airborne = false;
    this.runTime = 0; this.faults = 0; this.refusals = 0; this.clean = 0; this.needTap = false; this.resuming = false; this.fences = []; this.overlay = [];
    this.world = new World(this, this.course.time).build();

    // obstacles
    let x = 1150;
    this.course.fences.forEach((def, i) => {
      const f = new Fence(this, def, i, x, this.factor, GROUND_Y);
      this.fences.push(f);
      x += (this.course.fences[i + 1]?.gap ?? this.course.gap) + f.depth;
    });
    this.endX = this.fences[this.fences.length - 1].x + 90 + 780;
    this.allowed = (this.endX / this.nominalV) * (this.mode === 'easy' ? 1.5 : 1.22) * (this.course.kind === 'cross' ? 1.4 : 1) * (this.expert ? 0.93 : 1);
    const n = this.fences.length;
    this.spookIdx = this.expert || (this.mode === 'real' && form(activeHorse(this.save).care) < 0.35) ? Phaser.Math.Between(Math.min(2, n - 1), n - 1) : -1;
    const ab = ORIGINS.get('f_finishBack') ?? [0, 0], af = ORIGINS.get('f_finishFront') ?? [0, 0];
    this.arch = this.add.image(0, GROUND_Y, 'f_finishBack').setOrigin(ab[0], ab[1]).setScale(0.5).setDepth(8);
    this.archFront = this.add.image(0, GROUND_Y, 'f_finishFront').setOrigin(af[0], af[1]).setScale(0.5).setDepth(12);

    // poney
    const hs = activeHorse(this.save);
    this.rig = new HorseRig(this, HORSE_X, BASE_Y, hs.look, this.save.rider).setScale(SCALE).setDepth(10);
    this.rig.stand = 1;
    const so = ORIGINS.get('i_shadow') ?? [0.5, 0.5];
    this.shadow = this.add.image(HORSE_X - 6, GROUND_Y + 8, 'i_shadow').setOrigin(so[0], so[1]).setScale(0.5 * 0.95).setDepth(9.5);
    this.dust = this.add.particles(0, 0, 'dust', {
      x: HORSE_X - 120, y: GROUND_Y - 4, frequency: 60, lifespan: { min: 500, max: 900 },
      speedX: { min: -320, max: -200 }, speedY: { min: -50, max: -8 },
      scale: { start: 0.45, end: 1.4 }, alpha: { start: 0.75, end: 0 }, tint: PALETTES[this.course.time].dust, rotate: { min: 0, max: 360 }
    }).setDepth(9);
    this.splash = this.add.particles(0, 0, 'dust', { lifespan: { min: 350, max: 700 }, speedX: { min: -120, max: 260 }, speedY: { min: -420, max: -160 }, gravityY: 1400, scale: { start: 0.35, end: 0.05 }, alpha: { start: 0.9, end: 0 }, tint: [0xbfe6ff, 0xffffff, 0x8fd0f0], emitting: false }).setDepth(11);
    this.dust.stop();

    this.buildHud();
    this.buildHint();
    this.buildPaceHud();

    // contrôles : un toucher n'importe où, ou la barre d'espace
    // côté gauche : saut (garder appuyé = plus haut) · côté droit : glisser le doigt pour changer d'allure
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, over: unknown[]) => {
      if (over.length) return;
      if (this.state === 'run' && p.x >= 800) { if (this.pacePtr < 0) { this.pacePtr = p.id; this.pX = p.x; this.pY = p.y; } return; }
      if (this.jumpPtr < 0) { this.jumpPtr = p.id; this.press(); }
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.id !== this.pacePtr || this.state !== 'run') return;
      const dx = p.x - this.pX, dy = p.y - this.pY;
      if (Math.abs(dx) < 50 && Math.abs(dy) < 50) return;
      if (Math.abs(dx) > Math.abs(dy)) this.steer(Math.sign(dx)); else this.setPace(this.pace - Math.sign(dy));
      this.pX = p.x; this.pY = p.y;
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.id === this.pacePtr) this.pacePtr = -1;
      if (p.id === this.jumpPtr) { this.jumpPtr = -1; this.release(); }
    });
    this.input.keyboard?.on('keydown-RIGHT', () => this.steer(1));
    this.input.keyboard?.on('keydown-LEFT', () => this.steer(-1));
    this.input.keyboard?.on('keydown-UP', () => this.setPace(this.pace + 1));
    this.input.keyboard?.on('keydown-DOWN', () => this.setPace(this.pace - 1));
    this.input.keyboard?.on('keydown-SPACE', () => this.press());
    this.input.keyboard?.on('keyup-SPACE', () => this.release());
    const hide = () => { if (this.state === 'run' || this.state === 'countdown') this.pause(); };
    this.game.events.on('hidden', hide);
    this.events.once('shutdown', () => this.game.events.off('hidden', hide));

    this.showIntro();
    this.ready = true;
    this.cameras.main.fadeIn(250);
  }

  // =====================  affichage  =====================
  private buildHud() {
    const a = pill(this, 250, 54, 400), b = pill(this, 800, 54, 280), c = pill(this, 1290, 54, 380);
    this.hudObj = { fence: a.text, time: b.text, faults: c.text };
    button(this, { x: 1520, y: 62, w: 100, h: 90, label: '⏸', color: 0x8a5cd0, dark: 0x5a3a98, size: 48, onClick: () => { sfx.click(); this.pause(); } }).setDepth(41);
    this.refreshHud();
  }
  private refreshHud() {
    const total = this.fences.length;
    const next = this.fences.findIndex((f) => !f.resolved);
    this.hudObj.fence.setText(`Obstacle ${Math.min(total, (next < 0 ? total : next + 1))}/${total}`);
    this.hudObj.time.setText(`⏱ ${this.runTime.toFixed(1)} / ${Math.round(this.allowed)} s`);
    this.hudObj.faults.setText(`Fautes : ${this.faults}`).setColor(this.faults ? '#ffb3a8' : '#ffffff');
  }
  private buildHint() {
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.45).fillEllipse(0, 0, 150, 30).lineStyle(4, 0xffffff, 0.9).strokeEllipse(0, 0, 150, 30);
    const t = this.add.text(0, -62, 'Saute ici !', { fontFamily: FONT, fontSize: '34px', fontStyle: '800', color: '#ffffff' }).setOrigin(0.5).setStroke('#3b2a6b', 7);
    const arrow = this.add.text(0, -26, '▼', { fontFamily: FONT, fontSize: '30px', color: '#ffffff' }).setOrigin(0.5).setStroke('#3b2a6b', 6);
    this.hint = this.add.container(0, GROUND_Y + 8, [g, t, arrow]).setDepth(9.2).setVisible(false);
    this.tweens.add({ targets: arrow, y: -14, yoyo: true, repeat: -1, duration: 380 });
  }
  /** Rappel des deux zones de jeu : gauche = saut, droite = allure. */
  private paceUi: Phaser.GameObjects.GameObject[] = [];
  private buildPaceHud() {
    const n0 = this.children.list.length;
    this.topView = this.add.graphics().setDepth(40);
    const mk = (x: number, y: number, lab: string, fn: () => void, c: number, dk: number) => button(this, { x, y, w: 104, h: 92, label: lab, color: c, dark: dk, size: 46, onClick: fn }).setDepth(41).setAlpha(0.94);
    const t = (x: number, y: number, txt: string, size = 22) => this.add.text(x, y, txt, { fontFamily: FONT, fontSize: size + 'px', fontStyle: '800', color: '#ffffff' }).setOrigin(0.5).setDepth(41).setStroke('#3b2a6b', 6);
    t(PX + PW / 2, PY - 24, 'Vue du dessus', 24);
    t(PX + PW / 2, 612, 'Direction', 22);
    mk(PX + 58, 672, '◀', () => this.steer(-1), 0x3aa675, 0x1f7450);
    mk(PX + PW - 58, 672, '▶', () => this.steer(1), 0x3aa675, 0x1f7450);
    t(PX + PW / 2, 744, 'Allure', 22);
    mk(PX + 58, 804, '▼', () => this.setPace(this.pace - 1), 0x4a8fe0, 0x2c5fa6);
    mk(PX + PW - 58, 804, '▲', () => this.setPace(this.pace + 1), 0xf2762e, 0xb24a14);
    this.paceHud = this.add.text(PX + PW / 2, 790, '››', { fontFamily: FONT, fontSize: '46px', fontStyle: '800', color: '#ffffff' }).setOrigin(0.5).setDepth(41).setStroke('#3b2a6b', 8);
    this.paceName = t(PX + PW / 2, 828, 'galop', 20);
    const jl = this.add.text(150, 850, '👆 saut', { fontFamily: FONT, fontSize: '30px', fontStyle: '800', color: '#ffffff' }).setOrigin(0.5).setDepth(41).setStroke('#3b2a6b', 7);
    this.tweens.add({ targets: jl, alpha: 0.25, delay: 6000, duration: 1500 });
    this.drawPace();
    this.paceUi = this.children.list.slice(n0);
  }

  /** Vue du dessus : la piste en 3 voies, le poney en bas, les obstacles qui arrivent. */
  private drawTop() {
    const g = this.topView; g.clear();
    g.fillStyle(0x2a1d52, 0.55).fillRoundedRect(PX - 10, PY - 10, PW + 20, PH + 20, 26).lineStyle(3, 0xffffff, 0.35).strokeRoundedRect(PX - 10, PY - 10, PW + 20, PH + 20, 26);
    const lw = (PW - 20) / 3, x0 = PX + 10;
    g.fillStyle(0x6fae45, 1).fillRect(x0, PY, lw * 3, PH);
    [0, 1, 2].forEach((i) => g.fillStyle(i % 2 ? 0x78b84c : 0x6aa940, 1).fillRect(x0 + i * lw, PY, lw, PH));
    g.lineStyle(2, 0xffffff, 0.45);
    for (let y = PY; y < PY + PH; y += 26) { g.lineBetween(x0 + lw, y, x0 + lw, y + 12); g.lineBetween(x0 + 2 * lw, y, x0 + 2 * lw, y + 12); }
    const K = (PH - 70) / 1500, yPony = PY + PH - 60;
    const yOf = (x: number) => yPony - (x - this.dist) * K;
    const laneX = (l: number) => x0 + lw * (l + 0.5);
    // arrivée
    const ye = yOf(this.endX);
    if (ye > PY && ye < PY + PH) { for (let i = 0; i < 12; i++) g.fillStyle(i % 2 ? 0x222222 : 0xffffff, 1).fillRect(x0 + (lw * 3 / 12) * i, ye - 6, lw * 3 / 12, 12); }
    const next = this.fences.find((x) => !x.resolved);
    for (const f of this.fences) {
      const y = yOf(f.x);
      if (y < PY - 12 || y > PY + PH + 12) continue;
      const wide = f.def.lane === undefined, xa = wide ? x0 + 4 : laneX(f.def.lane!) - lw / 2 + 5, w = wide ? lw * 3 - 8 : lw - 10;
      const t = f.def.type, col = t === 'water' ? 0x4aa3e8 : t === 'ditch' ? 0x6b4423 : t === 'hedge' ? 0x2f7d32 : t === 'log' ? 0x8a5a2b : t === 'bank' ? 0xc9a063 : 0xd9433b;
      const th = t === 'water' || t === 'ditch' || t === 'bank' ? 14 : 8;
      g.fillStyle(0x000000, 0.25).fillRect(xa + 2, y - th / 2 + 3, w, th);
      g.fillStyle(col, 1).fillRect(xa, y - th / 2, w, th);
      if (t === 'vertical' || t === 'planks' || t === 'oxer') { g.fillStyle(0xffffff, 1); for (let i = 0; i < w; i += 16) g.fillRect(xa + i, y - th / 2, 8, th); }
      if (f === next && !wide) g.lineStyle(3, 0xffe27a, 1).strokeRect(xa - 2, y - th / 2 - 3, w + 4, th + 6);
    }
    // poney vu du dessus
    const px = x0 + lw * (this.lane + 0.5);
    g.fillStyle(0x000000, 0.25).fillEllipse(px + 3, yPony + 5, 34, 70);
    g.fillStyle(0xb5651d, 1).fillEllipse(px, yPony + 2, 32, 66).fillEllipse(px, yPony - 38, 18, 30);
    g.fillStyle(0x7a3f12, 1).fillEllipse(px - 7, yPony - 50, 5, 12).fillEllipse(px + 7, yPony - 50, 5, 12);
    g.fillStyle(0xf3c98b, 1).fillRect(px - 2.5, yPony - 42, 5, 30);
    g.fillStyle(0x2f78c4, 1).fillCircle(px, yPony + 4, 13).fillStyle(0xf3c9a5, 1).fillCircle(px - 10, yPony + 4, 3.5).fillCircle(px + 10, yPony + 4, 3.5);
    g.fillStyle(0x16255a, 1).fillCircle(px, yPony + 1, 8);
  }
  private pop(text: string, x: number, y: number, color = '#ffffff') {
    const t = this.add.text(x, y, text, { fontFamily: FONT, fontSize: '52px', fontStyle: '800', color }).setOrigin(0.5).setStroke('#3b2a6b', 10).setDepth(45).setScale(0.6);
    this.tweens.add({ targets: t, scale: 1, duration: 140, ease: 'back.out' });
    this.tweens.add({ targets: t, y: y - 90, alpha: 0, delay: 500, duration: 650, onComplete: () => t.destroy() });
  }
  private clearOverlay() { this.overlay.forEach((o) => o.destroy()); this.overlay = []; }

  private showIntro() {
    const p = panel(this, 800, 470, 980, 520);
    const rows: Phaser.GameObjects.GameObject[] = [
      label(this, 800, 290, this.course.name, 76, '#4a2d73', '800').setDepth(61),
      label(this, 800, 358, `${activeHorse(this.save).name} · ${this.course.level} · ${this.fences.length} obstacles · mode ${this.mode === 'easy' ? 'facile' : 'réaliste'}`, 32, '#7a5a99').setDepth(61),
      label(this, 800, 398, this.formMsg(), 30, form(activeHorse(this.save).care) < 0.35 ? '#d1473f' : '#2a8a5a', '800').setDepth(61),
      label(this, 800, 440, '👆  À gauche : touche pour sauter', 46, '#4a2d73').setDepth(61),
      label(this, 800, 500, '✋  Garde le doigt appuyé : saut plus haut', 38, '#4a2d73').setDepth(61),
      label(this, 800, 562, '👉  À droite : ◀ ▶ direction · ▲ ▼ allure', 38, '#4a2d73').setDepth(61),
      label(this, 800, 618, this.course.fences.some((x) => x.lane !== undefined) ? 'Parcours expert : place-toi dans la bonne voie (cadre jaune sur la vue du dessus) avant chaque obstacle, sinon le poney contourne !' : this.course.kind === 'cross' ? 'Fossé : saute loin. Eau : saute, sinon tu ralentis ! Talus : monte dessus, puis redescends. Garde ton souffle !' : this.mode === 'easy' ? 'Un rond blanc te montre où sauter. Saute juste assez haut : un saut trop haut fait perdre du temps !' : 'Un refus coûte 4 fautes. Saute juste assez haut : un saut trop haut fait perdre du temps !', 24, '#7a5a99').setDepth(61).setWordWrapWidth(900).setAlign('center')
    ];
    this.tapText = label(this, 800, 690, 'Touche pour commencer', 46, '#d1473f', '800').setDepth(61);
    this.tweens.add({ targets: this.tapText, scale: 1.08, yoyo: true, repeat: -1, duration: 600 });
    this.overlay.push(p, ...rows, this.tapText);
  }

  // =====================  entrées  =====================
  private press() {
    sfx.unlock();
    if (!this.ready) return;
    if (this.state === 'intro') { this.startCountdown(); return; }
    if (this.state === 'refused' && this.needTap) { this.resumeAfterRefusal(); return; }
    if (this.state === 'run') { this.held = true; this.buffer = 0.14; }
  }
  private release() { this.held = false; }

  /** Direction : 0 voie gauche (loin), 1 centre, 2 voie droite (près). Vue du dessus : gauche = haut de l'écran de profil. */
  private steer(d: number) {
    if (this.state !== 'run') return;
    const n = Phaser.Math.Clamp(this.laneT + d, 0, 2);
    if (n === this.laneT) return;
    this.laneT = n; this.steerAt = this.runTime; sfx.click();
  }

  /** Allure : 0 petit galop, 1 galop, 2 grand galop. Plus vite = gagne du temps mais le poney se fatigue plus. */
  private setPace(n: number) {
    n = Phaser.Math.Clamp(n, 0, 2);
    if (n === this.pace || this.state !== 'run') return;
    this.pace = n; sfx.click();
    this.drawPace();
    this.pop(['🐢 Petit galop', '🐎 Galop', '⚡ Grand galop'][n], HORSE_X + 230, 330, ['#bfe3ff', '#ffffff', '#ffd98a'][n]);
  }
  /** Après une faute, le poney perd son allure (sans que le joueur l'ait demandée). */
  private dropPace(to: number) {
    if (this.pace <= to) return;
    this.pace = to; this.drawPace();
    if (this.state === 'run') this.time.delayedCall(350, () => this.pop(['🐢 Petit galop', '🐎 Galop'][to], HORSE_X + 230, 330, '#bfe3ff'));
  }
  private drawPace() {
    if (!this.paceHud) return;
    this.paceHud.setText(['›', '››', '›››'][this.pace]).setColor(['#9fd0ff', '#ffffff', '#ffd24a'][this.pace]);
    this.paceName?.setText(['petit galop', 'galop', 'grand galop'][this.pace]);
  }

  private startCountdown() {
    this.clearOverlay();
    this.state = 'countdown';
    ['3', '2', '1', 'Partez !'].forEach((s, i) => this.time.delayedCall(i * 650, () => {
      if (this.state !== 'countdown') return;
      const t = this.add.text(800, 380, s, { fontFamily: FONT, fontSize: i === 3 ? '150px' : '230px', fontStyle: '800', color: i === 3 ? '#ffd24a' : '#ffffff' })
        .setOrigin(0.5).setStroke('#4a2d73', 22).setDepth(60).setScale(0.4);
      this.tweens.add({ targets: t, scale: 1, duration: 220, ease: 'back.out' });
      this.tweens.add({ targets: t, alpha: 0, delay: 380, duration: 240, onComplete: () => t.destroy() });
      if (i < 3) sfx.tick(); else { sfx.go(); this.state = 'run'; this.rig.stand = 0; this.runTime = 0; }
    }));
  }

  private pause() {
    if (this.state === 'paused' || this.state === 'results' || this.state === 'intro') return;
    this.prevState = this.state;
    this.state = 'paused';
    const p = panel(this, 800, 450, 700, 560, 80);
    const t = label(this, 800, 300, 'Pause', 90, '#4a2d73', '800').setDepth(81);
    const b1 = button(this, { x: 800, y: 420, w: 480, h: 100, label: '▶ Continuer', color: 0x3aa675, dark: 0x1f7450, size: 52, onClick: () => this.unpause() }).setDepth(82);
    const b2 = button(this, { x: 800, y: 540, w: 480, h: 100, label: '↻ Recommencer', color: 0x4a8fe0, dark: 0x2c5fa6, size: 52, onClick: () => this.restart() }).setDepth(82);
    const b3 = button(this, { x: 800, y: 660, w: 480, h: 100, label: '✕ Quitter', color: 0xd1473f, dark: 0x8f2a24, size: 52, onClick: () => this.quit(this.chal ? 'Challenges' : this.course.custom ? 'Mine' : 'Course') }).setDepth(82);
    this.overlay.push(p, t, b1, b2, b3);
  }
  private unpause() { sfx.click(); this.clearOverlay(); this.state = this.prevState; }
  private restart() { sfx.click(); this.scene.restart({ courseId: this.course.id, mode: this.mode, payload: this.chal ? { challenge: this.chal } : undefined }); }
  private quit(next: string) { sfx.click(); this.scene.start('Boot', { next }); }

  // =====================  boucle de jeu  =====================
  update(_t: number, dtMs: number) {
    if (!this.ready) return;
    const dt = Math.min(dtMs, 50) / 1000;
    const st = this.state;

    if (st === 'paused') return;
    if (st === 'intro' || st === 'countdown') {
      this.world.update(dtMs, 0, _t); this.rig.update(dtMs);
      this.layoutFences();
      if (this.auto && st === 'intro') { this.autoTimer += dt; if (this.autoTimer > 0.4) this.press(); }
      return;
    }

    if (st === 'run') {
      this.fat = Math.min(1.5, this.fat + (this.speed * dt / this.endX) * [0.6, 1, 1.7][this.pace]);
      this.baseV = this.v0 * [0.8, 1, 1.2][this.pace] * Math.max(0.3, 1 - this.tire * this.fat);
      if (!this.airborne) this.speed = this.speed < this.baseV ? Math.min(this.baseV, this.speed + (this.recovering ? ACC_RECOVER : ACC_START) * dt) : Math.max(this.baseV, this.speed - 700 * dt);
      if (this.speed >= this.baseV) this.recovering = false;
      this.rig.cadence = Phaser.Math.Clamp(this.speed / V_EASY, 0.6, 1.3);
      this.runTime += dt;
      const sf = this.fences[this.spookIdx];
      if (sf && !this.spooked && !this.airborne && this.dist > sf.x - 760) {
        this.spooked = true; this.speed *= 0.55; this.recovering = true;
        this.pop('😨 Il a peur !', HORSE_X + 230, 330, '#ffb0a6'); sfx.refusal();
      }
      if (this.auto) this.autoPlay();
    } else if (st === 'refused') {
      this.speed = Math.max(0, this.speed - 3600 * dt);
      // le poney s'arrête toujours AVANT l'obstacle : s'il l'a un peu dépassé, il recule d'un petit pas
      if (this.dist > this.stopTarget) this.dist += (this.stopTarget - this.dist) * Math.min(1, dt * 14);
      if (this.speed === 0 && !this.needTap && !this.resuming && this.refusals < 3) {
        this.needTap = true; this.rig.stand = 1;
        this.tapText = label(this, 800, 150, 'Touche pour reprendre', 56, '#ffffff', '800').setStroke('#3b2a6b', 12).setDepth(60);
        this.tweens.add({ targets: this.tapText, scale: 1.08, yoyo: true, repeat: -1, duration: 600 });
        if (this.auto) this.time.delayedCall(500, () => this.press());
      }
    } else if (st === 'finish') {
      this.finishT += dt;
      this.speed = Math.max(0, this.speed - (this.finishT > 0.5 ? 240 : 0) * dt);
      this.rig.cadence = Math.max(0.5, this.speed / V_EASY);
      if (this.speed === 0) this.rig.stand = 1;
      if (this.finishT > 3.2) this.showResults(false);
    }

    this.dist += this.speed * dt;
    const f0 = this.floor;
    this.floor = this.floorAt(this.dist);
    if (f0 !== this.floor && location.search.includes('debug')) console.log('KNOCK floor', f0, '->', this.floor, 'h', Math.round(this.h), 'air', this.airborne);
    if (!this.airborne && this.h < this.floor) this.h = this.floor;                    // on monte sur le talus
    else if (!this.airborne && this.h > this.floor) { this.airborne = true; this.vy = 0; this.noPenalty = true; this.rig.jump = 1; this.rig.stand = 0; this.maxH = 0; }   // on en descend
    if (st === 'run' || st === 'refused') this.stepJump(dt);
    this.world.update(dtMs, this.speed, _t);
    this.rig.update(dtMs);
    // voie : glissement doux, puis décalage / taille du poney pour donner de la profondeur
    this.lane += Phaser.Math.Clamp(this.laneT - this.lane, -4.5 * dt, 4.5 * dt);
    const ldy = lerpLane(LANE_DY, this.lane), lsc = lerpLane(LANE_SC, this.lane);
    this.rig.setScale(SCALE * lsc);
    this.rig.root.y = GROUND_Y + ldy - 168 * SCALE * lsc - this.h;
    this.rig.reins.y = 0;
    this.layoutFences();
    for (const f of this.fences) f.update(dt);

    // sabots
    const grounded = !this.airborne && this.speed > 80 && this.rig.stand < 0.5;
    if (grounded) {
      const beat = Math.floor(this.rig.gallopPhase / ((2 * Math.PI) / 3));
      if (beat !== this.lastBeat) { this.lastBeat = beat; sfx.hoof(0.55 + Math.random() * 0.3); }
    }
    if (grounded && !this.dust.emitting) this.dust.start(); else if (!grounded && this.dust.emitting) this.dust.stop();

    // ombre
    const hh = Math.max(0, this.h - this.floor), sc = 0.95 / (1 + hh / 260);
    this.shadow.y = GROUND_Y + 8 + ldy - this.floor;
    this.shadow.setScale(0.5 * sc * lsc).setAlpha(Math.max(0.35, 1 - hh / 350));
    this.dust.y = -this.floor + ldy;

    if (st === 'run') {
      this.checkFences();
      if (this.dist >= this.endX) this.finish();
    }
    this.updateHint();
    this.refreshHud();
  }

  private layoutFences() {
    for (const f of this.fences) {
      const sx = HORSE_X + f.x - this.dist;
      const vis = sx > -400 && sx < 2000;
      f.back.setVisible(vis); f.front.setVisible(vis);
      f.setScreenX(sx);
      const l = f.def.lane;
      f.setDepthLane(l === undefined ? lerpLane(LANE_DY, this.lane) : LANE_DY[l], l === undefined ? lerpLane(LANE_SC, this.lane) : LANE_SC[l], GROUND_Y);
    }
    this.drawTop();
    this.arch.x = this.archFront.x = HORSE_X + this.endX - this.dist;
    this.arch.setVisible(this.arch.x < 2000); this.archFront.setVisible(this.arch.x < 2000);
  }

  // ---- le saut ----
  private stepJump(dt: number) {
    if (this.buffer > 0) this.buffer -= dt;
    if (!this.airborne && this.buffer > 0 && this.state === 'run') {
      this.airborne = true; this.vy = JUMP_V * this.jumpBoost; this.holdT = 0; this.buffer = 0;
      const tf = this.fences.find((x) => !x.resolved);
      if (tf && location.search.includes('debug')) console.log('KNOCK tk', tf.index, Math.round(this.dist - (tf.x + tf.aim - this.speed * 0.43)), this.perfectPx);
      if (tf) { this.tkFence = tf.index; this.tkPerfect = Math.abs(this.dist - (tf.x + tf.aim - this.speed * 0.43)) < this.perfectPx; }
      sfx.jump(); this.rig.jump = 1; this.rig.stand = 0;
      this.dust.explode(5, HORSE_X - 90, GROUND_Y - 6);
    }
    if (this.airborne) {
      const g = this.held && this.holdT < HOLD_MAX && this.vy > 0 ? GRAV_HOLD : GRAV;
      this.holdT += dt;
      if (this.autoHold && this.holdT >= this.autoHoldT) { this.autoHold = false; this.held = false; }
      this.vy -= g * dt;
      this.h += this.vy * dt;
      if (this.h > this.maxH) this.maxH = this.h;
      this.rig.pitch = -12 * Phaser.Math.Clamp(this.vy / 800, -1, 1);
      if (this.h <= this.floor) {
        this.h = this.floor; this.vy = 0; this.airborne = false; this.rig.jump = 0; this.rig.pitch = 0;
        sfx.land(); this.dust.explode(9, HORSE_X - 40, GROUND_Y - 6 - this.floor);
        // un saut inutilement haut fait perdre de l'élan : sauter « juste assez » fait gagner du temps
        const q = this.noPenalty ? 0 : Phaser.Math.Clamp((this.maxH - this.floor * 0.8 - RECOVER_FROM) / (RECOVER_TO - RECOVER_FROM), 0, 1);
        this.noPenalty = false;
        if (q > 0) { this.speed = Math.min(this.speed, this.baseV * (1 - MAX_LOSS * q)); this.recovering = true; }
        if (q > 0.6 && this.state === 'run') this.pop('Un peu haut ! ⏱', HORSE_X + 210, 250, '#ffcf8a');
        this.maxH = 0;
        prefs.reduced || this.cameras.main.shake(90, 0.0025);
      }
    }
  }

  private autoPlay() {
    // pilote automatique (test) : ?auto dans l'adresse
    const f = this.fences.find((x) => !x.resolved);
    if (!f || this.airborne) return;
    const ideal = f.x + f.aim - this.speed * 0.43 + this.autoOff;
    if (f.def.lane !== undefined && this.dist > f.x - 1000) this.laneT = f.def.lane;
    if (this.dist >= ideal) { if (location.search.includes('debug')) console.log('KNOCK press', f.index, 'rel', Math.round(this.dist - f.x), 'air', this.airborne, 'h', Math.round(this.h)); this.press(); this.autoHold = true; }
  }

  // ---- obstacles ----
  private checkFences() {
    for (const f of this.fences) {
      if (f.resolved) continue;
      const L = f.def.lane;
      if (L !== undefined && !f.laneOk) {
        const rel = this.dist - f.x;
        // mode facile : le poney est guidé vers la bonne voie
        if (this.mode === 'easy' && rel > -900 && this.laneT !== L && this.runTime - this.steerAt > 1.2) { this.laneT = L; if (!f.guided) { f.guided = true; this.pop('↔ Je te guide !', HORSE_X + 230, 330, '#bfe3ff'); } }
        if (rel > -170) {
          if (Math.abs(this.lane - L) <= 0.55) f.laneOk = true;
          else if (this.mode === 'real') { f.laneOk = true; this.pop('Il a contourné !', HORSE_X + 230, 330, '#ff9d92'); this.refuse(f); return; }
          else { this.lane = this.laneT = L; f.laneOk = true; }
        }
      }
      if (f.span) { if (this.checkSpan(f)) return; break; }
      for (const p of f.planes) {
        if (p.cleared) continue;
        const dx = this.dist - (f.x + p.dx);
        if (dx > WIN_OUT) { p.cleared = true; continue; }
        // en réaliste : arriver au sol devant l'obstacle sans avoir sauté = refus, AVANT de le traverser
        if (this.mode === 'real' && p === f.planes[0] && !this.airborne && this.buffer <= 0 && dx >= -135) { this.refuse(f); return; }
        if (dx < -WIN_IN || p.down) continue;
        if (this.h < f.planeH(p) - this.slack) {
          if (this.mode === 'real' && this.h < f.planeH(p) * 0.5) { this.refuse(f); return; }
          this.knock(f, p);
        }
      }
      if (f.planes.every((p) => p.cleared)) {
        f.resolved = true;
        if (f.planes.every((p) => !p.down)) {
          this.cleanJump(f);
        }
      }
      break; // on ne s'occupe que de l'obstacle en cours
    }
  }
  /** Fossé ou eau : il faut être en l'air au-dessus. Renvoie vrai si on vient de refuser. */
  /** Saut sans faute. Si l'appel était bien placé : « Parfait ! » et une série qui rapporte des pièces. */
  private cleanJump(f: Fence) {
    this.clean++; sfx.clear();
    if (this.tkFence === f.index && this.tkPerfect) {
      this.streak++; this.perfects++; this.bestStreak = Math.max(this.bestStreak, this.streak);
      this.perfectCoins += Math.min(this.streak, 5);
      this.pop(this.streak > 1 ? `PARFAIT ! ×${this.streak}` : 'PARFAIT !', HORSE_X + 230, 250, '#ffd24a');
      sfx.coin();
    } else {
      this.streak = 0;
      this.pop(['Bien !', 'Joli saut !', 'Sans faute'][f.index % 3], HORSE_X + 210, 250, '#ffe97a');
    }
  }

  private checkSpan(f: Fence): boolean {
    const rel = this.dist - f.x, ditch = f.def.type === 'ditch';
    if (ditch && this.mode === 'real' && !this.airborne && this.buffer <= 0 && rel >= -30 && rel < 0) { this.refuse(f); return true; }
    if (rel > f.span + WIN_OUT) {
      f.resolved = true;
      if (!f.hit) { this.cleanJump(f); }
      return false;
    }
    if (rel >= 0 && rel <= f.span) {
      const need = this.mode === 'real' ? 28 : 12;
      if (this.h < need) {
        if (!f.hit) {
          f.hit = true; prefs.reduced || this.cameras.main.shake(140, 0.005);
          if (ditch) { this.faults += 4; this.dropPace(0); sfx.knock(); this.pop('Dans le fossé ! +4', HORSE_X + 200, 250, '#ff9d92'); this.speed *= 0.45; }
          else { sfx.land(); this.pop('Splash ! 💦', HORSE_X + 200, 250, '#9fdcff'); }
        }
        if (!ditch) {
          this.speed = Math.min(this.speed, this.baseV * 0.55); this.recovering = true;
          this.wetT += this.game.loop.delta / 1000;
          if (this.wetT > 0.05) { this.wetT = 0; this.splash.explode(3, HORSE_X - 30, GROUND_Y + 12); }
        }
      }
    }
    return false;
  }

  private floorAt(dist: number): number {
    for (const f of this.fences) if (f.floorH && dist >= f.x && dist <= f.x + f.depth) return f.floorH;
    return 0;
  }

  private knock(f: Fence, p: typeof f.planes[number]) {
    if (location.search.includes('debug')) console.log('KNOCK', f.index, f.def.type, 'dx', Math.round(this.dist - (f.x + p.dx)), 'h', Math.round(this.h), 'H', f.planeH(p), 'vy', Math.round(this.vy), 'air', this.airborne);
    f.knock(p);
    this.faults += 4;
    sfx.knock();
    prefs.reduced || this.cameras.main.shake(140, 0.005);
    this.streak = 0;
    this.dropPace(p.solid ? 0 : this.pace - 1);
    this.pop(p.solid ? 'Aïe ! +4' : '+4 fautes', HORSE_X + 200, 250, '#ff9d92');
    if ((this.mode === 'easy' || p.solid) && this.h < f.planeH(p) * 0.5) this.speed *= 0.6; // petit accroc, sans refus
  }
  private refuse(f: Fence) {
    if (location.search.includes('debug')) console.log('KNOCK refus', f.index, 'v', Math.round(this.speed), 'buf', this.buffer.toFixed(2), 'aim', f.aim, 'h', Math.round(this.h), 'H', f.planes[0] ? f.planeH(f.planes[0]) : 0, 'dist-x', Math.round(this.dist - f.x), 'air', this.airborne);
    this.refusals++; this.faults += 4; this.streak = 0;
    this.pace = 0; this.drawPace();
    this.stopTarget = f.x - 205;
    this.state = 'refused'; this.refusedFence = f; this.needTap = false;
    sfx.refusal();
    prefs.reduced || this.cameras.main.shake(200, 0.007);
    this.pop(this.refusals >= 3 ? 'Troisième refus !' : 'Refus !  +4', HORSE_X + 220, 250, '#ff9d92');
    this.rig.jump = 0;
    if (this.refusals >= 3) this.time.delayedCall(1400, () => this.showResults(true));
  }
  private resumeAfterRefusal() {
    if (!this.refusedFence) return;
    this.needTap = false; this.resuming = true; this.tapText?.destroy(); this.tapText = undefined;
    const f = this.refusedFence;
    const cam = this.cameras.main;
    cam.fadeOut(160, 59, 42, 107);
    cam.once('camerafadeoutcomplete', () => {
      this.dist = f.x - 520; this.speed = 0; this.h = 0; this.floor = 0; this.noPenalty = false; this.vy = 0; this.airborne = false;
      this.rig.stand = 0; this.rig.jump = 0; this.rig.pitch = 0; this.state = 'run'; this.held = false; this.buffer = 0; this.resuming = false;
      cam.fadeIn(160, 59, 42, 107);
    });
  }

  private updateHint() {
    const f = this.fences.find((x) => !x.resolved);
    const show = this.mode === 'easy' && this.state === 'run' && !this.airborne && !!f;
    if (!show || !f) { this.hint.setVisible(false); return; }
    const ideal = f.x + f.aim - this.speed * 0.43;
    const sx = HORSE_X + ideal - this.dist;
    this.hint.setVisible(sx > HORSE_X - 40 && sx < 1300).setX(sx);
  }

  // =====================  arrivée et résultats  =====================
  private finish() {
    this.state = 'finish'; this.finishT = 0;
    this.hint.setVisible(false);
    sfx.fanfare();
    this.confetti();
  }
  private confetti() {
    const cols = [0xff5a5a, 0xffd23f, 0x4aa3ff, 0x3ddc97, 0xff8fc8, 0xffffff];
    for (let i = 0; i < 70; i++) {
      const r = this.add.rectangle(Phaser.Math.Between(150, 1450), Phaser.Math.Between(-300, -20), 16, 9, cols[i % cols.length]).setDepth(70).setRotation(Math.random() * 6);
      this.tweens.add({ targets: r, y: 960, rotation: r.rotation + Phaser.Math.Between(4, 12), x: r.x + Phaser.Math.Between(-120, 120), delay: Math.random() * 700, duration: Phaser.Math.Between(1800, 3000), onComplete: () => r.destroy() });
    }
  }

  /** Crée un code de défi avec le score qu'on vient de faire. */
  private async challengeFriend(score: Score) {
    sfx.click();
    if (!this.save.pseudo) {
      const n = await askName('', 'Ton pseudo pour le défi', { hint: 'Invente un pseudo : pas ton vrai nom ! 14 lettres au maximum.' });
      if (!n) return;
      this.save.pseudo = n; writeSave(this.save);
    }
    const c = this.course;
    const ch: Challenge = { pseudo: this.save.pseudo, mode: this.mode, score, ...(c.custom || c.temp ? { custom: { name: c.name, time: c.time, fences: c.fences } } : { std: c.id }) };
    this.scene.start('Boot', { next: 'Challenges', payload: { share: encode(ch) } });
  }

  private formMsg(): string {
    const f = form(activeHorse(this.save).care);
    return f >= 0.8 ? '✨ Poney bien soigné : il saute mieux !' : f < 0.35 ? '🧽 Il a besoin de soins avant la course…' : 'Forme ' + Math.round(f * 100) + ' %';
  }

  private showResults(eliminated: boolean) {
    if (this.state === 'results') return;
    this.state = 'results';
    this.paceUi.forEach((o) => (o as unknown as { setVisible(v: boolean): void }).setVisible(false));
    this.dust.stop();
    this.clearOverlay();

    const over = Math.max(0, this.runTime - this.allowed);
    const timeFaults = eliminated ? 0 : Math.ceil(over);
    const total = this.faults + timeFaults;
    const rank: Rank | undefined = eliminated ? undefined : total === 0 ? 'gold' : total <= 4 ? 'silver' : total <= 8 ? 'bronze' : undefined;
    const base = rank === 'gold' ? 100 : rank === 'silver' ? 60 : rank === 'bronze' ? 35 : 10;
    // prime de vitesse : chaque seconde gagnée sur le temps accordé rapporte des pièces
    const speedBonus = eliminated ? 0 : Math.round(Math.max(0, this.allowed - this.runTime) * (this.mode === 'real' ? 6 : 3));
    const coins = Math.round((base + this.clean * 5 + speedBonus + this.perfectCoins) * (this.mode === 'real' ? 1.5 : 1) * (this.expert ? 1.3 : 1));

    // sauvegarde
    const rec = this.save.courses[this.course.id] ?? { played: 0 };
    rec.played++;
    let newRecord = false;
    if (rank && (!rec.best || RANK_ORDER.indexOf(rank) > RANK_ORDER.indexOf(rec.best))) rec.best = rank;
    if (!eliminated && total === 0 && (rec.bestTime == null || this.runTime < rec.bestTime)) { newRecord = rec.bestTime != null; rec.bestTime = Math.round(this.runTime * 10) / 10; }
    if (!eliminated && (rec.bestFaults == null || total < rec.bestFaults)) rec.bestFaults = total;
    if (!this.course.temp) this.save.courses[this.course.id] = rec;
    // défi d'un ami : qui gagne ?
    const mineScore: Score | null = eliminated ? null : { faults: total, time: Math.round(this.runTime * 10) / 10 };
    let chalMsg = '', chalCol = '#7a5a99', chalBonus = 0;
    if (this.chal?.score) {
      const r = compare(mineScore, this.chal.score), who = this.chal.pseudo || 'ton ami';
      const e = this.save.history.find((h) => h.code === this.chal!.code);
      if (e) {
        if (mineScore && (!e.mine || compare(mineScore, e.mine) === 'win')) e.mine = mineScore;
        if (r === 'win' && e.res !== 'win') chalBonus = 25;
        e.res = r === 'win' || e.res === 'win' ? 'win' : r;
      }
      chalMsg = r === 'win' ? `🏆 Tu bats ${who} !${chalBonus ? ' +25 🪙' : ''}` : r === 'draw' ? `Égalité parfaite avec ${who} !` : `${who} gagne cette fois… revanche ?`;
      chalCol = r === 'win' ? '#2a8a5a' : r === 'draw' ? '#b27a00' : '#d1473f';
    }
    this.save.coins += coins + chalBonus;
    afterRace(activeHorse(this.save).care);
    writeSave(this.save);

    const title = eliminated ? 'Élimination (3 refus)' : rank === 'gold' ? 'Sans faute, bravo !' : rank === 'silver' ? 'Très joli parcours !' : rank === 'bronze' ? 'Bien joué !' : 'Parcours terminé';
    eliminated ? sfx.sad() : (rank ? sfx.coin() : null);

    const p = panel(this, 800, 450, 1160, 740, 80);
    const t = label(this, 800, 150, title, 76, '#4a2d73', '800').setDepth(81);
    const objs: Phaser.GameObjects.GameObject[] = [p, t];

    if (rank) {
      const [ox, oy] = ORIGINS.get('i_' + rank) ?? [0.5, 0.5];
      const ros = this.add.image(480, 400, 'i_' + rank).setOrigin(ox, oy).setScale(0.1).setDepth(81);
      this.tweens.add({ targets: ros, scale: 0.62, duration: 600, ease: 'back.out', delay: 250 });
      this.tweens.add({ targets: ros, angle: { from: -4, to: 4 }, yoyo: true, repeat: -1, duration: 1100, ease: 'sine.inOut' });
      objs.push(ros, label(this, 480, 600, rank === 'gold' ? 'Rosette d’or' : rank === 'silver' ? 'Rosette d’argent' : 'Rosette de bronze', 40, '#7a2f5a', '800').setDepth(81));
    } else {
      objs.push(label(this, 480, 410, eliminated ? '😢' : '🐴', 190).setDepth(81), label(this, 480, 590, eliminated ? 'Ce sera pour la prochaine !' : 'Il faut moins de fautes\npour une rosette', 30, '#7a5a99').setDepth(81));
    }
    if (chalMsg) objs.push(label(this, 800, 218, chalMsg, 38, chalCol, '800').setDepth(81));
    const rows: [string, string][] = [
      ['Fautes d’obstacles', String(this.faults)],
      ['Fautes de temps', String(timeFaults)],
      ['Temps', `${this.runTime.toFixed(1)} s`],
      ['Obstacles sans faute', `${this.clean}/${this.fences.length}`]
    ];
    rows.forEach(([k, v], i) => {
      const y = 270 + i * 66;
      objs.push(this.add.text(820, y, k, { fontFamily: FONT, fontSize: '38px', fontStyle: '700', color: '#4a2d73' }).setOrigin(0, 0.5).setDepth(81));
      objs.push(this.add.text(1290, y, v, { fontFamily: FONT, fontSize: '42px', fontStyle: '800', color: '#d1473f' }).setOrigin(1, 0.5).setDepth(81));
    });
    const coinTxt = this.add.text(1055, 565, '+0', { fontFamily: FONT, fontSize: '60px', fontStyle: '800', color: '#b27a00' }).setOrigin(0.5).setDepth(81);
    const [cx, cy] = ORIGINS.get('i_coin') ?? [0.5, 0.5];
    objs.push(coinTxt, this.add.image(900, 566, 'i_coin').setOrigin(cx, cy).setScale(0.5 * 1.3).setDepth(81));
    this.tweens.addCounter({ from: 0, to: coins + chalBonus, duration: 900, delay: 500, onUpdate: (tw) => coinTxt.setText('+' + Math.round(tw.getValue() ?? 0)) });
    if (newRecord) objs.push(label(this, 1055, 632, '🏅 Nouveau record !', 36, '#2f8a5a', '800').setDepth(81));
    const ky = newRecord ? 678 : 636;
    objs.push(label(this, 1055, ky, `dont vitesse +${speedBonus} · parfaits ×${this.perfects} (+${this.perfectCoins})`, 28, '#7a5a99').setDepth(81));
    if (this.mode === 'real' || this.expert) objs.push(label(this, 1055, ky + 34, `${this.mode === 'real' ? 'réaliste ×1,5' : ''}${this.mode === 'real' && this.expert ? ' · ' : ''}${this.expert ? 'expert ×1,3' : ''}`, 26, '#7a5a99').setDepth(81));

    const bw = eliminated ? 310 : 262, n = eliminated ? 3 : 4, x0 = 800 - ((n - 1) * (bw + 18)) / 2;
    const bt: [string, number, number, () => void][] = [['↻ Rejouer', 0xf2762e, 0xb24a14, () => this.restart()], ['Parcours', 0x4a8fe0, 0x2c5fa6, () => this.quit(this.chal ? 'Challenges' : this.course.custom ? 'Mine' : 'Course')]];
    if (!eliminated) bt.push(['📨 Défier', 0xd1473f, 0x8f2a24, () => void this.challengeFriend(mineScore!)]);
    bt.push(['🏠 Accueil', 0x3aa675, 0x1f7450, () => this.quit('Menu')]);
    bt.forEach(([lab, c, dk, fn], i) => objs.push(button(this, { x: x0 + i * (bw + 18), y: 745, w: bw, h: 96, label: lab, color: c, dark: dk, size: eliminated ? 46 : 38, onClick: fn }).setDepth(82)));
    this.overlay.push(...objs);
    if (rank === 'gold') this.confetti();
  }
}
