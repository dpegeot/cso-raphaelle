import Phaser from 'phaser';
import { World } from '../game/World';
import { loadSave, writeSave, HistoryEntry, SaveData } from '../save';
import { button, label, panel, FONT, toast } from '../game/ui';
import { sfx } from '../game/audio';
import { askName } from '../game/nameDialog';
import { Challenge, decode, courseOf, linkOf } from '../game/challenge';
import { copyText } from '../game/clip';
import { PALETTES, TimeId } from '../art/palette';

const fmt = (s: { faults: number; time: number } | null) => s ? `${s.faults} f · ${s.time.toFixed(1).replace('.', ',')} s` : '—';

/** Défis entre amis : un code à coller, un lien, l'historique. Rien ne passe par un serveur. */
export class ChallengesScene extends Phaser.Scene {
  private world!: World;
  private save!: SaveData;
  private dyn: Phaser.GameObjects.GameObject[] = [];
  private d: { code?: string; share?: string } = {};

  constructor() { super('Challenges'); }
  init(data: { payload?: { code?: string; share?: string } }) { this.d = data?.payload ?? {}; }

  create() {
    this.save = loadSave();
    this.world = new World(this, this.save.time).build();
    this.add.rectangle(800, 450, 1600, 900, 0x2a1d52, 0.45).setDepth(15);
    label(this, 800, 70, 'Défis entre amis', 70, '#fff6dc', '800').setStroke('#4a2d73', 14).setDepth(31);
    button(this, { x: 120, y: 80, w: 150, h: 96, label: '◀', color: 0x8a5cd0, dark: 0x5a3a98, size: 56, onClick: () => { sfx.click(); this.scene.start('Menu'); } });
    if (this.d.share) this.shareView(this.d.share);
    else if (this.d.code) this.acceptView(this.d.code);
    else this.hub();
  }

  update(t: number, dt: number) { this.world.update(dt, 40, t); }

  private clear() { this.dyn.forEach((o) => o.destroy()); this.dyn = []; }
  private A<T extends Phaser.GameObjects.GameObject>(o: T): T { this.dyn.push(o); return o; }

  // ---------- accueil des défis ----------
  private hub() {
    this.clear();
    const A = this.A.bind(this);
    A(button(this, { x: 380, y: 300, w: 560, h: 130, label: '📥 J’ai un code', color: 0xf2762e, dark: 0xb24a14, size: 54, onClick: () => void this.askCode() }).setDepth(33));
    A(this.add.text(380, 420, 'Ton ami t’a envoyé un code ou un lien ?\nColle le code ici (ou ouvre le lien).', { fontFamily: FONT, fontSize: '30px', fontStyle: '700', color: '#ffffff', align: 'center' }).setOrigin(0.5, 0).setStroke('#3b2a6b', 7).setDepth(33));
    A(this.add.text(380, 580, 'Pour lancer un défi :\nfinis un parcours, puis touche\n« 📨 Défier un ami ».', { fontFamily: FONT, fontSize: '30px', fontStyle: '700', color: '#fff6dc', align: 'center' }).setOrigin(0.5, 0).setStroke('#3b2a6b', 7).setDepth(33));
    A(this.add.text(380, 800, 'Aucun compte, aucun serveur :\nle code contient tout.', { fontFamily: FONT, fontSize: '24px', fontStyle: '600', color: '#d9cfe6', align: 'center' }).setOrigin(0.5, 0).setDepth(33));

    const pn = A(panel(this, 1090, 500, 860, 700, 32));
    void pn;
    A(label(this, 1090, 190, 'Mes derniers défis', 44, '#4a2d73', '800').setDepth(41));
    const list = this.save.history.slice(0, 5);
    if (!list.length) A(label(this, 1090, 480, 'Pas encore de défi.\nIls apparaîtront ici !', 38, '#7a5a99').setDepth(41).setAlign('center'));
    list.forEach((h, i) => this.row(h, 262 + i * 118));
  }

  private row(h: HistoryEntry, y: number) {
    const A = this.A.bind(this), x0 = 700;
    const g = A(this.add.graphics().setDepth(41));
    g.fillStyle(h.res === 'win' ? 0xdff5e6 : h.res === 'lose' ? 0xfde3df : 0xffffff, 1).fillRoundedRect(x0, y - 48, 780, 100, 24).lineStyle(3, 0x7a2f5a, 0.4).strokeRoundedRect(x0, y - 48, 780, 100, 24);
    A(this.add.text(x0 + 24, y - 20, `${h.pseudo || 'Un ami'} · ${h.course}`, { fontFamily: FONT, fontSize: '32px', fontStyle: '800', color: '#4a2d73' }).setOrigin(0, 0.5).setDepth(42));
    A(this.add.text(x0 + 24, y + 22, `Lui ${fmt(h.theirs)}   Toi ${fmt(h.mine)}${h.mode === 'real' ? '  · réaliste' : ''}`, { fontFamily: FONT, fontSize: '26px', fontStyle: '600', color: '#7a5a99' }).setOrigin(0, 0.5).setDepth(42));
    const badge = h.res === 'win' ? '🏆 Gagné' : h.res === 'lose' ? 'Perdu' : h.res === 'draw' ? 'Égalité' : 'À jouer';
    A(this.add.text(x0 + 540, y, badge, { fontFamily: FONT, fontSize: '28px', fontStyle: '800', color: h.res === 'win' ? '#2a8a5a' : h.res === 'lose' ? '#d1473f' : '#7a5a99' }).setOrigin(0.5).setDepth(42));
    A(button(this, { x: x0 + 700, y, w: 90, h: 70, label: '▶', color: 0x3aa675, dark: 0x1f7450, size: 38, onClick: () => { sfx.click(); this.scene.restart({ payload: { code: h.code } }); } }).setDepth(43));
  }

  private async askCode() {
    sfx.click();
    const raw = await askName('', 'Colle le code de ton ami', { hint: 'Le code ressemble à ABCDE-FGHJK-…', raw: true, max: 200 });
    if (!raw) return;
    // on accepte aussi un lien entier
    const m = /d=([A-Za-z0-9-]+)/.exec(raw); const code = m ? m[1] : raw;
    if (!decode(code)) { sfx.refusal(); toast(this, 'Ce code ne marche pas. Vérifie qu’il est complet.', 780); return; }
    this.scene.restart({ payload: { code } });
  }

  // ---------- recevoir un défi ----------
  private acceptView(code: string) {
    this.clear();
    const A = this.A.bind(this), ch = decode(code);
    if (!ch) { this.d = {}; toast(this, 'Ce code ne marche pas.', 780); this.hub(); return; }
    const course = courseOf(ch, code);
    A(panel(this, 800, 500, 1100, 640, 40));
    A(label(this, 800, 250, `Défi de ${ch.pseudo || 'ton ami'} !`, 66, '#4a2d73', '800').setDepth(61));
    A(label(this, 800, 340, `${course.name} · mode ${ch.mode === 'real' ? 'réaliste' : 'facile'}`, 40, '#7a2f5a', '800').setDepth(61));
    A(label(this, 800, 396, `${course.fences.length} obstacles · ${PALETTES[course.time].label}`, 30, '#7a5a99').setDepth(61));
    if (ch.score) {
      A(label(this, 800, 490, 'À battre :', 38, '#4a2d73').setDepth(61));
      A(label(this, 800, 560, `${ch.score.faults} faute${ch.score.faults > 1 ? 's' : ''} · ${ch.score.time.toFixed(1).replace('.', ',')} s`, 72, '#d1473f', '800').setDepth(61));
      A(label(this, 800, 630, 'Le moins de fautes gagne. À égalité, le plus rapide !', 28, '#7a5a99').setDepth(61));
    } else A(label(this, 800, 540, 'Ton ami te propose son parcours. Bonne chance !', 40, '#4a2d73').setDepth(61));
    A(button(this, { x: 600, y: 730, w: 420, h: 100, label: '▶ Relever le défi', color: 0xf2762e, dark: 0xb24a14, size: 44, onClick: () => this.play(ch, code, course.id, course.time) }).setDepth(62));
    A(button(this, { x: 1040, y: 730, w: 300, h: 100, label: 'Non merci', color: 0x8a5cd0, dark: 0x5a3a98, size: 38, onClick: () => { sfx.click(); this.scene.restart({}); } }).setDepth(62));
  }

  private play(ch: Challenge, code: string, courseId: string, time: TimeId) {
    sfx.click();
    this.upsert({ code, pseudo: ch.pseudo, course: courseOf(ch, code).name, mode: ch.mode, theirs: ch.score ?? null });
    this.scene.start('Boot', { next: 'Game', courseId, mode: ch.mode, time, payload: { challenge: { ...ch, code } } });
  }
  private upsert(e: Omit<HistoryEntry, 'mine' | 'res'>) {
    const s = loadSave(), i = s.history.findIndex((h) => h.code === e.code);
    if (i >= 0) { const [old] = s.history.splice(i, 1); s.history.unshift({ ...old, ...e }); }
    else s.history.unshift({ ...e, mine: null, res: 'todo' });
    s.history = s.history.slice(0, 12); writeSave(s);
  }

  // ---------- envoyer un défi ----------
  private shareView(code: string) {
    this.clear();
    const A = this.A.bind(this), link = linkOf(code);
    A(panel(this, 800, 500, 1240, 680, 40));
    A(label(this, 800, 235, 'Ton défi est prêt !', 62, '#4a2d73', '800').setDepth(61));
    A(label(this, 800, 305, 'Envoie ce code à tes amis ou à ta famille :', 32, '#7a5a99').setDepth(61));
    A(this.add.text(800, 410, code, { fontFamily: FONT, fontSize: code.length > 40 ? '40px' : '70px', fontStyle: '800', color: '#d1473f', align: 'center', wordWrap: { width: 1100 } }).setOrigin(0.5).setDepth(61));
    const canShare = typeof navigator.share === 'function';
    const y = 560;
    A(button(this, { x: canShare ? 360 : 500, y, w: 360, h: 96, label: '📋 Copier le code', color: 0x3aa675, dark: 0x1f7450, size: 38, onClick: () => void this.copy(code, 'Code copié !') }).setDepth(62));
    A(button(this, { x: canShare ? 800 : 1100, y, w: 360, h: 96, label: '🔗 Copier le lien', color: 0x4a8fe0, dark: 0x2c5fa6, size: 38, onClick: () => void this.copy(link, 'Lien copié !') }).setDepth(62));
    if (canShare) A(button(this, { x: 1240, y, w: 360, h: 96, label: '📤 Partager', color: 0xf2762e, dark: 0xb24a14, size: 38, onClick: () => { sfx.click(); navigator.share({ title: 'Un défi CSO Raphaelle', text: 'Relève mon défi !', url: link }).catch(() => undefined); } }).setDepth(62));
    A(label(this, 800, 655, 'Ton ami ouvre le lien, ou touche « Défis » puis « J’ai un code ».', 28, '#7a5a99').setDepth(61));
    A(label(this, 800, 700, '🔒 Le code ne contient que ton pseudo et ton score. Ne le donne qu’à des gens que tu connais.', 24, '#7a5a99').setDepth(61));
    A(button(this, { x: 800, y: 790, w: 340, h: 84, label: 'Terminé', color: 0x8a5cd0, dark: 0x5a3a98, size: 44, onClick: () => { sfx.click(); this.scene.start('Menu'); } }).setDepth(62));
  }

  private async copy(text: string, ok: string) {
    sfx.click();
    if (await copyText(text)) toast(this, ok, 440);
    else toast(this, 'Impossible de copier : recopie-le à la main.', 440);
  }
}
void Phaser;
