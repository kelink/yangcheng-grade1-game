import Phaser from 'phaser';
import { createJuice } from '../arena/juice.ts';
import { computeArcadeResult } from '../games/adapter.ts';
import type {
  ArcadeController,
  ArcadeLaunchOptions,
  ArcadeQuestion,
} from '../games/types.ts';

const FONT_STACK =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif';

const LANE_COLORS = [0x38bdf8, 0xf472b6, 0xfacc15];

function fitFontSize(text: string, maxWidth: number): number {
  const len = [...text].length;
  if (len <= 2) return Math.min(28, Math.floor(maxWidth * 0.34));
  if (len <= 4) return Math.min(22, Math.floor(maxWidth * 0.25));
  if (len <= 6) return Math.min(18, Math.floor(maxWidth * 0.2));
  if (len <= 10) return 15;
  return 13;
}

export function mountEggyRunner(options: ArcadeLaunchOptions): ArcadeController {
  const { container, questions, subject, unitId, unitLabel, accessibility, callbacks } = options;
  const juice = createJuice(accessibility);
  const startedAt = performance.now();
  let destroyed = false;
  let paused = false;

  const width = Math.max(300, Math.floor(container.clientWidth || 412));
  const height = Math.max(320, Math.floor(container.clientHeight || 420));

  let activeScene: EggyRunnerScene | null = null;

  class EggyRunnerScene extends Phaser.Scene {
    private qIndex = 0;
    private score = 0;
    private combo = 0;
    private maxCombo = 0;
    private correct = 0;
    private wrong = 0;
    private shield = 3;
    private readonly maxShield = 3;

    private lane: 0 | 1 | 2 = 1;
    private playerX = 0;
    private playerY = 0;
    private tilt = 0;
    private boostTimer = 0;
    private hitFlashTimer = 0;
    private waveLock = false;
    private finishing = false;

    private roadProgress = 0;
    private trackGfx!: Phaser.GameObjects.Graphics;
    private player!: Phaser.GameObjects.Container;
    private flameLeft!: Phaser.GameObjects.Triangle;
    private flameRight!: Phaser.GameObjects.Triangle;
    private shieldRing!: Phaser.GameObjects.Arc;
    private auraRing!: Phaser.GameObjects.Arc;

    private gateContainer: Phaser.GameObjects.Container | null = null;
    private gateProgress = 0; // 0 = horizon, 1 = player collision line
    private gateResolved = false;

    private bonusStar: {
      obj: Phaser.GameObjects.Container;
      lane: 0 | 1 | 2;
      progress: number;
      collected: boolean;
    } | null = null;

    private starsBg: Array<{ x: number; y: number; r: number; a: number }> = [];
    private swipeStartX = 0;

    constructor() {
      super('EggyRunnerScene');
    }

    private horizonY() {
      return this.scale.height * 0.14;
    }

    private laneXAt(laneIdx: number, p: number) {
      const w = this.scale.width;
      const center = w * 0.5;
      const halfTop = w * 0.17;
      const halfBot = w * 0.44;
      const half = Phaser.Math.Linear(halfTop, halfBot, p);
      const norm = laneIdx - 1; // -1, 0, 1
      return center + norm * half * 0.66;
    }

    private roadYAt(p: number) {
      const top = this.horizonY();
      const bot = this.scale.height * 0.96;
      const eased = Math.pow(Math.max(0, p), 1.45);
      return Phaser.Math.Linear(top, bot, eased);
    }

    create() {
      activeScene = this;
      const w = this.scale.width;
      const h = this.scale.height;

      for (let i = 0; i < 42; i++) {
        this.starsBg.push({
          x: Math.random() * w,
          y: Math.random() * h * 0.35,
          r: 1 + Math.random() * 1.8,
          a: 0.3 + Math.random() * 0.65,
        });
      }

      this.trackGfx = this.add.graphics();
      this.createPlayer();

      this.playerX = this.laneXAt(this.lane, 0.86);
      this.playerY = this.roadYAt(0.86);
      this.player.setPosition(this.playerX, this.playerY);

      // Input: tap lane or swipe
      this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        this.swipeStartX = pointer.x;
      });
      this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
        const dx = pointer.x - this.swipeStartX;
        if (Math.abs(dx) > 30) {
          this.moveLane(dx > 0 ? 1 : -1);
          return;
        }
        const third = this.scale.width / 3;
        const target = pointer.x < third ? 0 : pointer.x > third * 2 ? 2 : 1;
        this.setLane(target as 0 | 1 | 2);
      });

      this.input.keyboard?.on('keydown-LEFT', () => this.moveLane(-1));
      this.input.keyboard?.on('keydown-RIGHT', () => this.moveLane(1));
      this.input.keyboard?.on('keydown-A', () => this.moveLane(-1));
      this.input.keyboard?.on('keydown-D', () => this.moveLane(1));

      this.emitHud('看准题目，切车道撞对发光门！', 'neutral');
      this.spawnWave();
    }

    private createPlayer() {
      const c = this.add.container(0, 0);

      const shadow = this.add.ellipse(0, 22, 48, 16, 0x000000, 0.45);
      this.auraRing = this.add.circle(0, 2, 34, 0xfacc15, 0).setStrokeStyle(3, 0xfde047, 0);
      this.shieldRing = this.add.circle(0, 2, 38, 0xfb7185, 0).setStrokeStyle(3.5, 0xfb7185, 0);

      this.flameLeft = this.add.triangle(-12, 22, -6, 0, 6, 0, 0, 24, 0x38bdf8, 0.9);
      this.flameRight = this.add.triangle(12, 22, -6, 0, 6, 0, 0, 24, 0xf472b6, 0.9);

      // Glossy metallic-vinyl neon Eggy racer body
      const bodyOuter = this.add.ellipse(0, 2, 46, 52, 0xfde047);
      bodyOuter.setStrokeStyle(3.5, 0xf472b6, 1);

      const bodyHighlight = this.add.ellipse(-9, -10, 14, 20, 0xffffff, 0.45);
      bodyHighlight.setRotation(-0.35);

      const visor = this.add.ellipse(0, -4, 34, 15, 0x0f172a, 0.95);
      visor.setStrokeStyle(2, 0x38bdf8, 1);

      const visorGlowL = this.add.ellipse(-8, -4, 8, 5, 0x38bdf8, 0.95);
      const visorGlowR = this.add.ellipse(8, -4, 8, 5, 0x38bdf8, 0.95);

      const fin = this.add.triangle(0, -21, -8, 6, 8, 6, 0, -9, 0xf472b6);
      fin.setStrokeStyle(2, 0xffffff, 0.85);

      const wheelL = this.add.ellipse(-22, 16, 10, 18, 0x0ea5e9).setStrokeStyle(2, 0xe0f2fe);
      const wheelR = this.add.ellipse(22, 16, 10, 18, 0x0ea5e9).setStrokeStyle(2, 0xe0f2fe);

      c.add([
        shadow,
        this.auraRing,
        this.flameLeft,
        this.flameRight,
        wheelL,
        wheelR,
        bodyOuter,
        bodyHighlight,
        fin,
        visor,
        visorGlowL,
        visorGlowR,
        this.shieldRing,
      ]);
      c.setDepth(20);
      this.player = c;
    }

    public setLane(nextLane: 0 | 1 | 2) {
      if (this.finishing || paused || destroyed) return;
      if (nextLane !== this.lane) {
        this.tilt = nextLane > this.lane ? 0.24 : -0.24;
        this.lane = nextLane;
        callbacks.onSfx('lane');
      }
    }

    public moveLane(delta: -1 | 1) {
      const target = Phaser.Math.Clamp(this.lane + delta, 0, 2) as 0 | 1 | 2;
      this.setLane(target);
    }

    private currentQuestion(): ArcadeQuestion | null {
      return questions[this.qIndex] || null;
    }

    private emitHud(
      statusText: string,
      statusTone: 'neutral' | 'good' | 'bad' | 'hype'
    ) {
      callbacks.onHudUpdate({
        index: Math.min(this.qIndex + 1, questions.length),
        total: questions.length,
        score: this.score,
        combo: this.combo,
        maxCombo: this.maxCombo,
        correct: this.correct,
        wrong: this.wrong,
        shield: this.shield,
        maxShield: this.maxShield,
        question: this.currentQuestion(),
        statusText,
        statusTone,
        speedLabel: this.boostTimer > 0 ? 'TURBO ×2' : `${120 + this.combo * 18} km/h`,
      });
    }

    private spawnWave() {
      if (this.finishing || destroyed) return;
      const q = this.currentQuestion();
      if (!q) {
        this.finishGame();
        return;
      }

      if (this.gateContainer) {
        this.gateContainer.destroy(true);
        this.gateContainer = null;
      }
      if (this.bonusStar) {
        this.bonusStar.obj.destroy(true);
        this.bonusStar = null;
      }

      this.gateProgress = 0.04;
      this.gateResolved = false;
      this.waveLock = false;

      const cont = this.add.container(0, 0);
      cont.setDepth(12);

      // Build 3 glowing energy gates inside one normalized container updated per frame
      for (let i = 0; i < 3; i++) {
        const g = this.add.container(0, 0);
        const col = LANE_COLORS[i];
        const frame = this.add.rectangle(0, 0, 108, 66, 0x0b1224, 0.92);
        frame.setStrokeStyle(3.5, col, 1);

        const topGlow = this.add.rectangle(0, -30, 104, 7, col, 0.95);
        const pillarL = this.add.rectangle(-50, 0, 6, 68, col, 0.85);
        const pillarR = this.add.rectangle(50, 0, 6, 68, col, 0.85);

        const labelText = q.choices[i] || '';
        const fs = fitFontSize(labelText, 92);
        const txt = this.add
          .text(0, 2, labelText, {
            fontFamily: FONT_STACK,
            fontSize: `${fs}px`,
            fontStyle: 'bold',
            color: '#f8fafc',
            align: 'center',
            wordWrap: { width: 92, useAdvancedWrap: true },
          })
          .setOrigin(0.5);

        const laneTag = this.add
          .text(-42, -20, String(i + 1), {
            fontFamily: FONT_STACK,
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#fde047',
          })
          .setOrigin(0.5);

        g.add([frame, topGlow, pillarL, pillarR, laneTag, txt]);
        g.setData('lane', i);
        cont.add(g);
      }

      this.gateContainer = cont;

      // Spawn a collectible bonus star ahead of the gates
      const starLane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
      const starCont = this.add.container(0, 0);
      const starGlow = this.add.circle(0, 0, 16, 0xfde047, 0.25);
      const starPoly = this.add.star(0, 0, 5, 6, 12, 0xfacc15, 1);
      starPoly.setStrokeStyle(2, 0xffffff, 0.9);
      starCont.add([starGlow, starPoly]);
      starCont.setDepth(14);
      this.bonusStar = { obj: starCont, lane: starLane, progress: -0.22, collected: false };

      this.emitHud(`第 ${this.qIndex + 1}/${questions.length} 关 · 撞向正确答案门`, 'neutral');
    }

    private spawnBurst(x: number, y: number, color: number, count: number) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const spd = 80 + Math.random() * 190;
        const size = 4 + Math.random() * 6;
        const shard = this.add.rectangle(x, y, size, size, color, 1);
        shard.setRotation(Math.random() * Math.PI);
        shard.setDepth(25);
        this.tweens.add({
          targets: shard,
          x: x + Math.cos(ang) * spd,
          y: y + Math.sin(ang) * spd,
          alpha: 0,
          scale: 0.2,
          rotation: shard.rotation + 4,
          duration: 460 + Math.random() * 200,
          ease: 'Cubic.easeOut',
          onComplete: () => shard.destroy(),
        });
      }
    }

    private floatText(x: number, y: number, msg: string, color: string) {
      const t = this.add
        .text(x, y, msg, {
          fontFamily: FONT_STACK,
          fontSize: '20px',
          fontStyle: 'bold',
          color,
          stroke: '#020617',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(30);
      this.tweens.add({
        targets: t,
        y: y - 58,
        alpha: 0,
        scale: 1.25,
        duration: 720,
        ease: 'Cubic.easeOut',
        onComplete: () => t.destroy(),
      });
    }

    private resolveGateCollision() {
      if (this.gateResolved || this.waveLock) return;
      this.gateResolved = true;
      this.waveLock = true;

      const q = this.currentQuestion();
      if (!q) return;

      const hitX = this.laneXAt(this.lane, 0.86);
      const hitY = this.roadYAt(0.82);

      if (this.lane === q.correctIndex) {
        this.correct += 1;
        this.combo += 1;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        const pts = 120 + this.combo * 30;
        this.score += pts;
        this.boostTimer = 0.7;

        this.spawnBurst(hitX, hitY, 0x34d399, 18);
        this.spawnBurst(hitX, hitY, 0xfde047, 10);
        this.floatText(hitX, hitY - 26, `+${pts} 破门!`, '#6ee7b7');
        juice.trigger(this.combo >= 3 ? 'large' : 'medium');
        this.tweens.add({ targets: this.player, scaleX: 1.18, scaleY: 0.86, duration: 90, yoyo: true, ease: 'Back.easeOut' });
        callbacks.onSfx(this.combo >= 3 ? 'combo' : 'gate_ok', this.combo);
        callbacks.onSfx('boost');
        callbacks.onNpcReact(
          this.combo >= 3 ? 'hype' : 'proud',
          this.combo >= 3
            ? `${this.combo} 连撞破门！这波速度直接起飞！`
            : '稳准狠！正面撞碎正确门，加分拉满！',
          this.combo >= 3 ? `${this.combo}连击!` : '命中!'
        );
        this.emitHud(
          this.combo >= 3 ? `🔥 ${this.combo}连击极速破门！+${pts}` : `✅ 撞对啦！+${pts}`,
          this.combo >= 3 ? 'hype' : 'good'
        );
      } else {
        this.wrong += 1;
        this.combo = 0;
        this.shield = Math.max(1, this.shield - 1);
        this.hitFlashTimer = 0.48;

        this.spawnBurst(hitX, hitY, 0xfb7185, 14);
        this.floatText(hitX, hitY - 26, `正解: ${q.answer}`, '#fda4af');
        juice.trigger('medium');
        this.tweens.add({ targets: this.player, scaleX: 0.88, scaleY: 1.14, duration: 110, yoyo: true, ease: 'Back.easeOut' });
        callbacks.onSfx('gate_bad');
        callbacks.onNpcReact(
          'shock',
          `哎呀弹开了！记住答案是「${q.answer}」，下波必中！`,
          '护盾弹开'
        );
        this.emitHud(`弹开啦～正确答案是「${q.answer}」`, 'bad');
      }

      if (this.gateContainer) {
        this.gateContainer.destroy(true);
        this.gateContainer = null;
      }

      this.time.delayedCall(620, () => {
        if (destroyed || this.finishing) return;
        this.qIndex += 1;
        if (this.qIndex >= questions.length) {
          this.finishGame();
        } else {
          this.spawnWave();
        }
      });
    }

    private finishGame() {
      if (this.finishing) return;
      this.finishing = true;
      callbacks.onSfx('finish');
      const res = computeArcadeResult({
        gameId: 'eggy_runner',
        score: this.score,
        correct: this.correct,
        wrong: this.wrong,
        total: questions.length,
        maxCombo: this.maxCombo,
        durationSec: (performance.now() - startedAt) / 1000,
        subject,
        unitId,
        unitLabel,
      });
      callbacks.onNpcReact(
        res.accuracy >= 80 ? 'hype' : 'proud',
        `冲线！${res.tier} 级战绩，${res.correct}/${res.total} 门撞破，稳！`,
        '赛道结算'
      );
      callbacks.onComplete(res);
    }

    private drawTrack() {
      const g = this.trackGfx;
      const w = this.scale.width;
      const h = this.scale.height;
      const hy = this.horizonY();
      g.clear();

      // Sky gradient bands
      g.fillGradientStyle(0x0b0720, 0x0b0720, 0x261040, 0x160b2e, 1);
      g.fillRect(0, 0, w, hy + 18);

      // Stars
      for (const s of this.starsBg) {
        g.fillStyle(0xffffff, s.a);
        g.fillCircle(s.x, s.y, s.r);
      }

      // Synthwave sun glow
      g.fillStyle(0xf472b6, 0.22);
      g.fillCircle(w * 0.5, hy, 56);
      g.fillStyle(0xfde047, 0.28);
      g.fillCircle(w * 0.5, hy, 32);

      // Lower ground
      g.fillStyle(0x090418, 1);
      g.fillRect(0, hy, w, h - hy);

      // Road trapezoid
      const tl = w * 0.5 - w * 0.17;
      const tr = w * 0.5 + w * 0.17;
      const bl = w * 0.5 - w * 0.44;
      const br = w * 0.5 + w * 0.44;
      g.fillStyle(0x161233, 1);
      g.beginPath();
      g.moveTo(tl, hy);
      g.lineTo(tr, hy);
      g.lineTo(br, h);
      g.lineTo(bl, h);
      g.closePath();
      g.fillPath();

      // Moving perspective horizontal grid lines
      const stripes = 11;
      for (let i = 0; i < stripes; i++) {
        const p = (i / stripes + (this.roadProgress % 1) / stripes) % 1;
        const y = this.roadYAt(p);
        const half = Phaser.Math.Linear(w * 0.17, w * 0.44, p);
        g.lineStyle(1.5 + p * 1.4, this.boostTimer > 0 ? 0xfde047 : 0xf472b6, 0.18 + p * 0.32);
        g.lineBetween(w * 0.5 - half, y, w * 0.5 + half, y);
      }

      // Glowing outer neon rails
      g.lineStyle(4, 0xf472b6, 0.92);
      g.lineBetween(tl, hy, bl, h);
      g.lineStyle(4, 0x38bdf8, 0.92);
      g.lineBetween(tr, hy, br, h);

      // Lane divider dashes
      for (const div of [-0.33, 0.33]) {
        const tx = w * 0.5 + w * 0.17 * div;
        const bx = w * 0.5 + w * 0.44 * div;
        g.lineStyle(2.5, 0xa855f7, 0.58);
        g.lineBetween(tx, hy, bx, h);
      }

      // Highlight player's current lane floor tint
      const halfTop = w * 0.17;
      const halfBot = w * 0.44;
      const laneLeftNorm = this.lane === 0 ? -1 : this.lane === 1 ? -0.33 : 0.33;
      const laneRightNorm = this.lane === 0 ? -0.33 : this.lane === 1 ? 0.33 : 1;
      g.fillStyle(LANE_COLORS[this.lane], 0.12);
      g.beginPath();
      g.moveTo(w * 0.5 + halfTop * laneLeftNorm, hy);
      g.lineTo(w * 0.5 + halfTop * laneRightNorm, hy);
      g.lineTo(w * 0.5 + halfBot * laneRightNorm, h);
      g.lineTo(w * 0.5 + halfBot * laneLeftNorm, h);
      g.closePath();
      g.fillPath();
    }

    update(_time: number, deltaMs: number) {
      if (paused || destroyed) return;
      const dtReal = Math.min(0.05, deltaMs / 1000);
      const off = juice.step(dtReal, 9, 0.012);
      this.cameras.main.setScroll(off.x, off.y);
      this.cameras.main.setRotation(off.rot);
      if (juice.isFrozen()) return;
      const dt = dtReal;

      const speedMult = this.boostTimer > 0 ? 1.8 : 1 + Math.min(0.55, this.combo * 0.08);
      if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);
      if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);

      this.roadProgress += dt * 3.8 * speedMult;
      this.drawTrack();

      // Smoothly move player horizontally across lane
      const targetX = this.laneXAt(this.lane, 0.86);
      this.playerX = Phaser.Math.Linear(this.playerX, targetX, Math.min(1, dt * 15));
      this.playerY = this.roadYAt(0.86) + Math.sin(this.roadProgress * 4.5) * 2.5;
      this.tilt = Phaser.Math.Linear(this.tilt, 0, Math.min(1, dt * 10));

      this.player.setPosition(this.playerX, this.playerY);
      this.player.setRotation(this.tilt);

      const flameScale = 0.85 + Math.sin(this.roadProgress * 18) * 0.25 + (this.boostTimer > 0 ? 0.9 : 0);
      this.flameLeft.setScale(1, flameScale);
      this.flameRight.setScale(1, flameScale);

      this.auraRing.setStrokeStyle(3, 0xfde047, this.combo >= 2 || this.boostTimer > 0 ? 0.85 : 0);
      this.shieldRing.setStrokeStyle(4, 0xfb7185, this.hitFlashTimer > 0 ? this.hitFlashTimer * 2 : 0);

      // Update bonus star
      if (this.bonusStar && !this.bonusStar.collected) {
        this.bonusStar.progress += dt * 0.26 * speedMult;
        const sp = this.bonusStar.progress;
        if (sp >= 0) {
          this.bonusStar.obj.setVisible(true);
          const sx = this.laneXAt(this.bonusStar.lane, Math.min(1, sp));
          const sy = this.roadYAt(Math.min(1, sp));
          this.bonusStar.obj.setPosition(sx, sy);
          this.bonusStar.obj.setScale(0.35 + sp * 0.78);
          this.bonusStar.obj.setRotation(sp * 6);
          if (sp > 0.78 && sp < 0.95 && this.bonusStar.lane === this.lane) {
            this.bonusStar.collected = true;
            this.score += 30;
            callbacks.onSfx('crystal');
            this.spawnBurst(sx, sy, 0xfde047, 8);
            this.floatText(sx, sy - 18, '+30 ★', '#fde047');
            this.bonusStar.obj.destroy(true);
            this.bonusStar = null;
          } else if (sp >= 1.05) {
            this.bonusStar.obj.destroy(true);
            this.bonusStar = null;
          }
        } else {
          this.bonusStar.obj.setVisible(false);
        }
      }

      // Advance gates gently so Grade 1 kids have comfortable reading time (~6.2s per gate)
      if (this.gateContainer && !this.gateResolved) {
        this.gateProgress += dt * (0.155 + Math.min(0.05, this.qIndex * 0.004)) * (this.boostTimer > 0 ? 1.15 : 1);
        const p = Math.min(1, this.gateProgress);
        const y = this.roadYAt(p);
        const scale = 0.42 + p * 0.66;

        for (const child of this.gateContainer.list) {
          const gate = child as Phaser.GameObjects.Container;
          const laneIdx = gate.getData('lane') as number;
          gate.setPosition(this.laneXAt(laneIdx, p), y - 16 * scale);
          gate.setScale(scale);
        }

        if (this.gateProgress >= 0.85) {
          this.resolveGateCollision();
        }
      }
    }
  }

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    width,
    height,
    backgroundColor: '#090418',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    render: {
      antialias: true,
      powerPreference: 'default',
    },
    scene: [EggyRunnerScene],
  });

  return {
    setLane(lane) {
      activeScene?.setLane(lane);
    },
    moveLane(delta) {
      activeScene?.moveLane(delta);
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
    },
    destroy() {
      destroyed = true;
      juice.reset();
      activeScene = null;
      game.destroy(true);
    },
  };
}
