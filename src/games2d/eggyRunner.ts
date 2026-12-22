import Phaser from 'phaser';
import { createJuice } from '../arena/juice.ts';
import { computeArcadeResult } from '../games/adapter.ts';
import type {
  ArcadeController,
  ArcadeLaunchOptions,
  ArcadeQuestion,
} from '../games/types.ts';
import { getSkin } from '../storage/skins.ts';

const FONT_STACK =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif';

const LANE_COLORS = [0xf59e0b, 0x10b981, 0xe2e8f0];

function fitFontSize(text: string, maxWidth: number): number {
  const len = [...text].length;
  if (len <= 2) return Math.min(26, Math.floor(maxWidth * 0.34));
  if (len <= 4) return Math.min(21, Math.floor(maxWidth * 0.25));
  if (len <= 6) return Math.min(18, Math.floor(maxWidth * 0.2));
  if (len <= 10) return 15;
  return 13;
}

function drawChamferPlate(
  g: Phaser.GameObjects.Graphics,
  w: number,
  h: number,
  cut: number,
  fillColor: number,
  fillAlpha: number,
  strokeColor: number,
  strokeWidth: number
) {
  const hw = w / 2;
  const hh = h / 2;
  g.fillStyle(fillColor, fillAlpha);
  g.lineStyle(strokeWidth, strokeColor, 1);
  g.beginPath();
  g.moveTo(-hw + cut, -hh);
  g.lineTo(hw - cut, -hh);
  g.lineTo(hw, -hh + cut);
  g.lineTo(hw, hh - cut);
  g.lineTo(hw - cut, hh);
  g.lineTo(-hw + cut, hh);
  g.lineTo(-hw, hh - cut);
  g.lineTo(-hw, -hh + cut);
  g.closePath();
  g.fillPath();
  g.strokePath();
}

export function mountEggyRunner(options: ArcadeLaunchOptions): ArcadeController {
  const { container, questions, subject, unitId, unitLabel, accessibility, callbacks } = options;
  const juice = createJuice(accessibility);
  const startedAt = performance.now();
  let destroyed = false;
  let paused = false;

  const width = Math.max(300, Math.floor(container.clientWidth || 412));
  const height = Math.max(320, Math.floor(container.clientHeight || 420));

  let activeScene: DeltaRunnerScene | null = null;

  class DeltaRunnerScene extends Phaser.Scene {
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
    private gateProgress = 0;
    private gateResolved = false;

    private bonusCrate: {
      obj: Phaser.GameObjects.Container;
      lane: 0 | 1 | 2;
      progress: number;
      collected: boolean;
    } | null = null;

    private swipeStartX = 0;
    private customSkinKey = 'custom_runner_skin';

    constructor() {
      super('DeltaRunnerScene');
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
      const norm = laneIdx - 1;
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
      this.trackGfx = this.add.graphics();
      this.createPlayer();
      this.mountCustomRunnerSkinIfSet();

      this.playerX = this.laneXAt(this.lane, 0.86);
      this.playerY = this.roadYAt(0.86);
      this.player.setPosition(this.playerX, this.playerY);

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

      this.emitHud('战术跑道已上线，切道撞破正确数据门', 'neutral');
      this.spawnWave();
    }

    private mountCustomRunnerSkinIfSet() {
      const dataUrl = getSkin('runner');
      if (!dataUrl || !dataUrl.startsWith('data:image/')) return;
      if (this.textures.exists(this.customSkinKey)) {
        this.textures.remove(this.customSkinKey);
      }
      this.textures.once(`addtexture-${this.customSkinKey}`, () => {
        if (destroyed || !this.player) return;
        const sprite = this.add.image(0, 0, this.customSkinKey);
        const maxDim = 54;
        const scale = Math.min(maxDim / Math.max(1, sprite.width), maxDim / Math.max(1, sprite.height));
        sprite.setScale(scale);
        this.player.add(sprite);
      });
      this.textures.addBase64(this.customSkinKey, dataUrl);
    }

    private createPlayer() {
      const c = this.add.container(0, 0);

      const shadow = this.add.ellipse(0, 24, 48, 14, 0x000000, 0.55);
      this.auraRing = this.add.circle(0, 2, 34, 0xf59e0b, 0).setStrokeStyle(2.5, 0xf59e0b, 0);
      this.shieldRing = this.add.circle(0, 2, 38, 0xef4444, 0).setStrokeStyle(3, 0xef4444, 0);

      this.flameLeft = this.add.triangle(-11, 22, -5, 0, 5, 0, 0, 20, 0xf59e0b, 0.9);
      this.flameRight = this.add.triangle(11, 22, -5, 0, 5, 0, 0, 20, 0x10b981, 0.9);

      // Armored Tactical Recon Pod (chamfered gunmetal chassis)
      const hull = this.add.graphics();
      hull.fillStyle(0x161d26, 1);
      hull.lineStyle(2.4, 0x94a3b8, 1);
      hull.beginPath();
      hull.moveTo(0, -28);
      hull.lineTo(18, -8);
      hull.lineTo(24, 16);
      hull.lineTo(12, 22);
      hull.lineTo(-12, 22);
      hull.lineTo(-24, 16);
      hull.lineTo(-18, -8);
      hull.closePath();
      hull.fillPath();
      hull.strokePath();

      // Tactical amber canopy & emerald wing tips
      const canopy = this.add.triangle(0, -8, -8, 10, 8, 10, 0, -14, 0xf59e0b, 0.92);
      const wingStripeL = this.add.rectangle(-16, 12, 10, 4, 0x10b981, 0.95);
      const wingStripeR = this.add.rectangle(16, 12, 10, 4, 0x10b981, 0.95);

      c.add([
        shadow,
        this.auraRing,
        this.flameLeft,
        this.flameRight,
        hull,
        canopy,
        wingStripeL,
        wingStripeR,
        this.shieldRing,
      ]);
      c.setDepth(20);
      this.player = c;
    }

    public setLane(nextLane: 0 | 1 | 2) {
      if (this.finishing || paused || destroyed) return;
      if (nextLane !== this.lane) {
        this.tilt = nextLane > this.lane ? 0.22 : -0.22;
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
        speedLabel: this.boostTimer > 0 ? 'OVERDRIVE ×2' : `${140 + this.combo * 20} km/h`,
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
      if (this.bonusCrate) {
        this.bonusCrate.obj.destroy(true);
        this.bonusCrate = null;
      }

      this.gateProgress = 0.04;
      this.gateResolved = false;
      this.waveLock = false;

      const cont = this.add.container(0, 0);
      cont.setDepth(12);

      for (let i = 0; i < 3; i++) {
        const g = this.add.container(0, 0);
        const col = LANE_COLORS[i];

        const frame = this.add.graphics();
        drawChamferPlate(frame, 108, 66, 10, 0x10151c, 0.96, col, 3);

        const topBar = this.add.rectangle(0, -29, 84, 5, col, 0.95);

        const labelText = q.choices[i] || '';
        const fs = fitFontSize(labelText, 92);
        const txt = this.add
          .text(0, 3, labelText, {
            fontFamily: FONT_STACK,
            fontSize: `${fs}px`,
            fontStyle: 'bold',
            color: '#F1F5F9',
            align: 'center',
            wordWrap: { width: 92, useAdvancedWrap: true },
          })
          .setOrigin(0.5);

        const laneTag = this.add
          .text(-42, -20, `0${i + 1}`, {
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#F59E0B',
          })
          .setOrigin(0.5);

        g.add([frame, topBar, laneTag, txt]);
        g.setData('lane', i);
        cont.add(g);
      }

      this.gateContainer = cont;

      // Supply crate pickup
      const crateLane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
      const crateCont = this.add.container(0, 0);
      const crateBox = this.add.rectangle(0, 0, 20, 20, 0x161d26, 1).setStrokeStyle(2, 0xf59e0b, 1);
      const crateCore = this.add.rectangle(0, 0, 8, 8, 0x10b981, 1);
      crateCont.add([crateBox, crateCore]);
      crateCont.setDepth(14);
      this.bonusCrate = { obj: crateCont, lane: crateLane, progress: -0.22, collected: false };

      this.emitHud(`第 ${this.qIndex + 1}/${questions.length} 关 · 突防正确装甲数据门`, 'neutral');
    }

    private spawnBurst(x: number, y: number, color: number, count: number) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const spd = 80 + Math.random() * 190;
        const size = 4 + Math.random() * 5;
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
          duration: 440 + Math.random() * 180,
          ease: 'Cubic.easeOut',
          onComplete: () => shard.destroy(),
        });
      }
    }

    private floatText(x: number, y: number, msg: string, color: string) {
      const t = this.add
        .text(x, y, msg, {
          fontFamily: FONT_STACK,
          fontSize: '18px',
          fontStyle: 'bold',
          color,
          stroke: '#080B0F',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(30);
      this.tweens.add({
        targets: t,
        y: y - 54,
        alpha: 0,
        scale: 1.2,
        duration: 680,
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

        this.spawnBurst(hitX, hitY, 0x10b981, 16);
        this.spawnBurst(hitX, hitY, 0xf59e0b, 10);
        this.floatText(hitX, hitY - 26, `+${pts} 突防!`, '#10B981');
        juice.trigger(this.combo >= 3 ? 'large' : 'medium');
        this.tweens.add({ targets: this.player, scaleX: 1.15, scaleY: 0.88, duration: 90, yoyo: true, ease: 'Back.easeOut' });
        callbacks.onSfx(this.combo >= 3 ? 'combo' : 'gate_ok', this.combo);
        callbacks.onSfx('boost');
        callbacks.onNpcReact(
          this.combo >= 3 ? 'hype' : 'proud',
          this.combo >= 3
            ? `${this.combo} 连击突防！涡轮推进全开！`
            : '装甲门已突破，加分锁定！',
          this.combo >= 3 ? `${this.combo}连击` : '突防成功'
        );
        this.emitHud(
          this.combo >= 3 ? `${this.combo}连击破门！+${pts}` : `突防命中！+${pts}`,
          this.combo >= 3 ? 'hype' : 'good'
        );
      } else {
        this.wrong += 1;
        this.combo = 0;
        this.shield = Math.max(1, this.shield - 1);
        this.hitFlashTimer = 0.45;

        this.spawnBurst(hitX, hitY, 0xef4444, 14);
        this.floatText(hitX, hitY - 26, `正解: ${q.answer}`, '#FCA5A5');
        juice.trigger('medium');
        this.tweens.add({ targets: this.player, scaleX: 0.88, scaleY: 1.12, duration: 110, yoyo: true, ease: 'Back.easeOut' });
        callbacks.onSfx('gate_bad');
        callbacks.onNpcReact(
          'shock',
          `装甲弹开！记住目标答案是「${q.answer}」！`,
          '护盾格挡'
        );
        this.emitHud(`已格挡 · 正确答案是「${q.answer}」`, 'bad');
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
        `突防撤离成功！${res.tier} 级战绩，${res.correct}/${res.total} 门突破！`,
        '任务结算'
      );
      callbacks.onComplete(res);
    }

    private drawTrack() {
      const g = this.trackGfx;
      const w = this.scale.width;
      const h = this.scale.height;
      const hy = this.horizonY();
      g.clear();

      // Tactical gunmetal night sky
      g.fillStyle(0x080b0f, 1);
      g.fillRect(0, 0, w, hy + 18);

      // Subtle radar scanline in upper sector
      const scanY = ((this.roadProgress * 18) % hy);
      g.lineStyle(1, 0x10b981, 0.2);
      g.lineBetween(0, scanY, w, scanY);

      // Horizon topographic line
      g.lineStyle(1.5, 0xf59e0b, 0.45);
      g.lineBetween(0, hy, w, hy);

      // Lower tactical tarmac apron
      g.fillStyle(0x0a0e14, 1);
      g.fillRect(0, hy, w, h - hy);

      // Runway trapezoid
      const tl = w * 0.5 - w * 0.17;
      const tr = w * 0.5 + w * 0.17;
      const bl = w * 0.5 - w * 0.44;
      const br = w * 0.5 + w * 0.44;
      g.fillStyle(0x10151c, 1);
      g.beginPath();
      g.moveTo(tl, hy);
      g.lineTo(tr, hy);
      g.lineTo(br, h);
      g.lineTo(bl, h);
      g.closePath();
      g.fillPath();

      // Crisp 1px moving distance ticks
      const stripes = 11;
      for (let i = 0; i < stripes; i++) {
        const p = (i / stripes + (this.roadProgress % 1) / stripes) % 1;
        const y = this.roadYAt(p);
        const half = Phaser.Math.Linear(w * 0.17, w * 0.44, p);
        g.lineStyle(1 + p * 0.8, this.boostTimer > 0 ? 0xf59e0b : 0x10b981, 0.16 + p * 0.28);
        g.lineBetween(w * 0.5 - half, y, w * 0.5 + half, y);
      }

      // Outer tactical curb rails
      g.lineStyle(2.5, 0xf59e0b, 0.85);
      g.lineBetween(tl, hy, bl, h);
      g.lineStyle(2.5, 0x10b981, 0.85);
      g.lineBetween(tr, hy, br, h);

      // Lane markers
      for (const div of [-0.33, 0.33]) {
        const tx = w * 0.5 + w * 0.17 * div;
        const bx = w * 0.5 + w * 0.44 * div;
        g.lineStyle(1.5, 0x94a3b8, 0.42);
        g.lineBetween(tx, hy, bx, h);
      }

      // Active lane highlight
      const halfTop = w * 0.17;
      const halfBot = w * 0.44;
      const laneLeftNorm = this.lane === 0 ? -1 : this.lane === 1 ? -0.33 : 0.33;
      const laneRightNorm = this.lane === 0 ? -0.33 : this.lane === 1 ? 0.33 : 1;
      g.fillStyle(LANE_COLORS[this.lane], 0.08);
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

      const targetX = this.laneXAt(this.lane, 0.86);
      this.playerX = Phaser.Math.Linear(this.playerX, targetX, Math.min(1, dt * 15));
      this.playerY = this.roadYAt(0.86) + Math.sin(this.roadProgress * 4.5) * 2;
      this.tilt = Phaser.Math.Linear(this.tilt, 0, Math.min(1, dt * 10));

      this.player.setPosition(this.playerX, this.playerY);
      this.player.setRotation(this.tilt);

      const flameScale = 0.85 + Math.sin(this.roadProgress * 18) * 0.25 + (this.boostTimer > 0 ? 0.9 : 0);
      this.flameLeft.setScale(1, flameScale);
      this.flameRight.setScale(1, flameScale);

      this.auraRing.setStrokeStyle(2.5, 0xf59e0b, this.combo >= 2 || this.boostTimer > 0 ? 0.85 : 0);
      this.shieldRing.setStrokeStyle(3.5, 0xef4444, this.hitFlashTimer > 0 ? this.hitFlashTimer * 2 : 0);

      if (this.bonusCrate && !this.bonusCrate.collected) {
        this.bonusCrate.progress += dt * 0.26 * speedMult;
        const sp = this.bonusCrate.progress;
        if (sp >= 0) {
          this.bonusCrate.obj.setVisible(true);
          const sx = this.laneXAt(this.bonusCrate.lane, Math.min(1, sp));
          const sy = this.roadYAt(Math.min(1, sp));
          this.bonusCrate.obj.setPosition(sx, sy);
          this.bonusCrate.obj.setScale(0.35 + sp * 0.78);
          this.bonusCrate.obj.setRotation(sp * 4);
          if (sp > 0.78 && sp < 0.95 && this.bonusCrate.lane === this.lane) {
            this.bonusCrate.collected = true;
            this.score += 30;
            callbacks.onSfx('crystal');
            this.spawnBurst(sx, sy, 0xf59e0b, 8);
            this.floatText(sx, sy - 18, '+30 补给', '#F59E0B');
            this.bonusCrate.obj.destroy(true);
            this.bonusCrate = null;
          } else if (sp >= 1.05) {
            this.bonusCrate.obj.destroy(true);
            this.bonusCrate = null;
          }
        } else {
          this.bonusCrate.obj.setVisible(false);
        }
      }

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
    backgroundColor: '#080b0f',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    render: {
      antialias: true,
      powerPreference: 'default',
    },
    scene: [DeltaRunnerScene],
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
