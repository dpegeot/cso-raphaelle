import Phaser from 'phaser';
import { World } from '../game/World';
import { HorseRig } from '../game/HorseRig';
import { bakeFences } from '../game/Fence';
import { bakeParts } from '../art/svg';
import * as F from '../art/fences';
import { loadSave, activeHorse, Mode } from '../save';
import { TimeId } from '../art/palette';
import { courseById } from '../game/courses';

export interface BootData { next?: string; time?: TimeId; courseId?: string; mode?: Mode; payload?: object }

/** Écran de chargement : prépare les dessins puis lance l'écran demandé. */
export class BootScene extends Phaser.Scene {
  private data0: BootData = {};
  constructor() { super('Boot'); }
  init(d: BootData) { this.data0 = d ?? {}; }

  create() {
    const { width: w, height: h } = this.scale;
    this.add.rectangle(w / 2, h / 2, w, h, 0x3b2a6b);
    const t = this.add.text(w / 2, h / 2, 'Je selle le poney…', { fontFamily: '"Baloo 2"', fontSize: '54px', fontStyle: '800', color: '#fff3d0' }).setOrigin(0.5);
    this.tweens.add({ targets: t, alpha: 0.5, yoyo: true, repeat: -1, duration: 600 });
    void this.prepare();
  }

  private async prepare() {
    const save = loadSave(), d = this.data0;
    try { await Promise.all([document.fonts.load('800 40px "Baloo 2"'), document.fonts.load('700 40px "Baloo 2"')]); } catch { /* police système */ }
    const jobs: Promise<void>[] = [
      World.bake(this, d.time ?? save.time),
      HorseRig.bake(this, activeHorse(save).look, save.rider)
    ];
    if (!this.textures.exists('dust')) {
      jobs.push(World.bakeSprites(this));
      jobs.push(bakeParts(this, {
        gold: F.rosettePart(F.ROSETTES.gold), silver: F.rosettePart(F.ROSETTES.silver), bronze: F.rosettePart(F.ROSETTES.bronze),
        coin: F.coinPart(), shadow: F.shadowPart()
      }, 2, 'i_'));
    }
    if (d.courseId) jobs.push(bakeFences(this, courseById(d.courseId), (d.mode ?? save.mode) === 'easy' ? 0.85 : 1));
    await Promise.all(jobs);
    this.scene.start(d.next ?? 'Menu', { courseId: d.courseId, mode: d.mode, time: d.time, payload: d.payload });
  }
}
