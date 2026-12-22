import Phaser from 'phaser';
import { createJuice } from '../arena/juice.ts';
import { computeArcadeResult } from '../games/adapter.ts';
import type {
  ArcadeController,
  ArcadeLaunchOptions,
  ArcadeQuestion,
} from '../games/types.ts';
import { getCharacterPortraitUrl } from '../characters/squad.ts';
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
  const isBurst = options.mode === 'burst';
  const durationSec = Math.max(3, options.durationSec ?? 10);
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

    // Burst mode state (10-second free-play reward)
    private burstElapsed = 0;
    private burstLastHudAt = -1;
    private burstHits = 0;
    private burstSpawnTimer = 0.2;
    private burstItems: Array<{
      obj: Phaser.GameObjects.Container;
      lane: 0 | 1 | 2;
      progress: number;
      kind: 'core' | 'crate' | 'barrier';
      resolved: boolean;
    }> = [];

    private swipeStartX = 0;
    private customSkinKey = 'runner_portrait_skin';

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

      if (isBurst) {
        this.emitHud('能量突击开始！切道收集翡翠核心与琥珀补给箱', 'hype');
        this.spawnBurstItem(0.28);
        this.spawnBurstItem(0.05);
      } else {
        this.emitHud('战术跑道已上线，切道撞破正确数据门', 'neutral');
        this.spawnWave();
      }
    }

    private mountCustomRunnerSkinIfSet() {
      const customDataUrl = getSkin('runner');
      const portraitUrl = customDataUrl || getCharacterPortraitUrl('runner');
      if (!portraitUrl) return;
      if (this.textures.exists(this.customSkinKey)) {
        this.textures.remove(this.customSkinKey);
      }
      const applySprite = () => {
        if (destroyed || !this.player || !this.textures.exists(this.customSkinKey)) return;
        const size = 54;
        const texKey = `${this.customSkinKey}_circle`;
        if (!this.textures.exists(texKey)) {
          const srcImg = this.textures.get(this.customSkinKey).getSourceImage() as HTMLImageElement;
          const c = document.createElement('canvas');
          c.width = 128;
          c.height = 128;
          const cctx = c.getContext('2d');
          if (cctx && srcImg) {
            cctx.beginPath();
            cctx.arc(64, 64, 62, 0, Math.PI * 2);
            cctx.closePath();
            cctx.clip();
            const iw = srcImg.width || 128;
            const ih = srcImg.height || 128;
            const scale = Math.max(128 / iw, 128 / ih);
            const dw = iw * scale;
            const dh = ih * scale;
            cctx.drawImage(srcImg, (128 - dw) / 2, (128 - dh) / 2 * 0.6, dw, dh);
            this.textures.addCanvas(texKey, c);
          }
        }
        const badgeBg = this.add.circle(0, -4, size / 2 + 2.5, 0x0b1119, 1).setStrokeStyle(2.5, 0x10b981, 1);
        const sprite = this.add.image(0, -4, this.textures.exists(texKey) ? texKey : this.customSkinKey);
        sprite.setDisplaySize(size, size);
        const innerRing = this.add.circle(0, -4, size / 2, 0x000000, 0).setStrokeStyle(1.5, 0xf59e0b, 0.75);
        this.player.add([badgeBg, sprite, innerRing]);
      };
      if (portraitUrl.startsWith('data:image/')) {
        this.textures.once(`addtexture-${this.customSkinKey}`, applySprite);
        this.textures.addBase64(this.customSkinKey, portraitUrl);
      } else {
        this.load.image(this.customSkinKey, portraitUrl);
        this.load.once(`filecomplete-image-${this.customSkinKey}`, applySprite);
        this.load.start();
      }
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
      const timeLeftSec = isBurst ? Math.max(0, durationSec - this.burstElapsed) : undefined;
      callbacks.onHudUpdate({
        mode: isBurst ? 'burst' : 'quiz',
        timeLeftSec,
        durationSec: isBurst ? durationSec : undefined,
        hits: isBurst ? this.burstHits : undefined,
        index: isBurst ? this.burstHits : Math.min(this.qIndex + 1, questions.length),
        total: isBurst ? 0 : questions.length,
        score: this.score,
        combo: this.combo,
        maxCombo: this.maxCombo,
        correct: isBurst ? this.burstHits : this.correct,
        wrong: this.wrong,
        shield: this.shield,
        maxShield: this.maxShield,
        question: isBurst ? null : this.currentQuestion(),
        statusText,
        statusTone,
        speedLabel: this.boostTimer > 0 ? 'OVERDRIVE ×2' : `${160 + this.combo * 20} km/h`,
      });
    }

    private spawnBurstItem(initialProgress = 0.02) {
      const lane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
      const roll = Math.random();
      const kind: 'core' | 'crate' | 'barrier' = roll < 0.24 ? 'barrier' : roll < 0.56 ? 'crate' : 'core';
      const cont = this.add.container(0, 0);
      cont.setDepth(14);
      if (kind === 'barrier') {
        const plate = this.add.graphics();
        drawChamferPlate(plate, 64, 34, 6, 0x2b0d11, 0.96, 0xef4444, 3);
        const stripe = this.add.rectangle(0, 0, 48, 6, 0xef4444, 0.9);
        const lbl = this.add.text(0, -1, '障', { fontFamily: FONT_STACK, fontSize: '14px', fontStyle: 'bold', color: '#FEE2E2' }).setOrigin(0.5);
        cont.add([plate, stripe, lbl]);
      } else if (kind === 'crate') {
        const box = this.add.rectangle(0, 0, 34, 34, 0x161d26, 1).setStrokeStyle(3, 0xf59e0b, 1);
        const core = this.add.rectangle(0, 0, 14, 14, 0xfde68a, 1);
        const tag = this.add.text(0, -24, '+2', { fontFamily: '"JetBrains Mono", monospace', fontSize: '12px', fontStyle: 'bold', color: '#FDE68A' }).setOrigin(0.5);
        cont.add([box, core, tag]);
      } else {
        const outer = this.add.circle(0, 0, 17, 0x064e3b, 0.95).setStrokeStyle(3, 0x10b981, 1);
        const inner = this.add.circle(0, 0, 7, 0x6ee7b7, 1);
        const tag = this.add.text(0, -24, '+1', { fontFamily: '"JetBrains Mono", monospace', fontSize: '12px', fontStyle: 'bold', color: '#6EE7B7' }).setOrigin(0.5);
        cont.add([outer, inner, tag]);
      }
      this.burstItems.push({ obj: cont, lane, progress: initialProgress, kind, resolved: false });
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

    public finishGame() {
      if (this.finishing) return;
      this.finishing = true;
      callbacks.onSfx('finish');
      const res = computeArcadeResult({
        mode: isBurst ? 'burst' : 'quiz',
        hits: this.burstHits,
        gameId: 'eggy_runner',
        score: this.score,
        correct: isBurst ? this.burstHits : this.correct,
        wrong: this.wrong,
        total: isBurst ? Math.max(1, this.burstHits) : questions.length,
        maxCombo: this.maxCombo,
        durationSec: (performance.now() - startedAt) / 1000,
        subject,
        unitId,
        unitLabel,
      });
      callbacks.onNpcReact(
        res.accuracy >= 80 ? 'hype' : 'proud',
        isBurst
          ? `突防收获 +${res.coinsEarned} 金币！继续下一题吧！`
          : `突防撤离成功！${res.tier} 级战绩，${res.correct}/${res.total} 门突破！`,
        isBurst ? '奖励结算' : '任务结算'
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

      if (isBurst && !this.finishing) {
        this.burstElapsed += dt;
        const leftSec = Math.max(0, durationSec - this.burstElapsed);
        if (this.burstLastHudAt < 0 || this.burstElapsed - this.burstLastHudAt >= 0.1) {
          this.burstLastHudAt = this.burstElapsed;
          this.emitHud(`收集能量核心！剩余 ${Math.ceil(leftSec)} 秒`, 'neutral');
        }
        this.burstSpawnTimer -= dt;
        if (this.burstSpawnTimer <= 0) {
          this.spawnBurstItem(0.02);
          this.burstSpawnTimer = 0.56 + Math.random() * 0.24;
        }
        for (let i = this.burstItems.length - 1; i >= 0; i--) {
          const item = this.burstItems[i];
          if (item.resolved) continue;
          item.progress += dt * 0.44 * speedMult;
          const sp = Math.min(1.08, item.progress);
          const sx = this.laneXAt(item.lane, Math.min(1, sp));
          const sy = this.roadYAt(Math.min(1, sp));
          item.obj.setPosition(sx, sy);
          item.obj.setScale(0.42 + Math.min(1, sp) * 0.72);
          if (item.kind === 'crate') item.obj.setRotation(sp * 3.2);
          if (sp > 0.78 && sp < 0.94 && item.lane === this.lane) {
            item.resolved = true;
            if (item.kind === 'barrier') {
              this.combo = 0;
              this.hitFlashTimer = 0.35;
              juice.trigger('small');
              callbacks.onSfx('shield');
              this.spawnBurst(sx, sy, 0xef4444, 10);
              this.floatText(sx, sy - 20, '减速避障!', '#FCA5A5');
              this.emitHud('擦碰路障 · 继续躲避收集！', 'bad');
            } else {
              const gain = item.kind === 'crate' ? 2 : 1;
              this.burstHits += gain;
              this.combo += 1;
              this.maxCombo = Math.max(this.maxCombo, this.combo);
              this.score += gain * 50;
              this.boostTimer = Math.max(this.boostTimer, item.kind === 'crate' ? 0.55 : 0.22);
              juice.trigger(item.kind === 'crate' ? 'medium' : 'small');
              callbacks.onSfx('crystal');
              this.spawnBurst(sx, sy, item.kind === 'crate' ? 0xf59e0b : 0x10b981, 10);
              this.floatText(sx, sy - 20, item.kind === 'crate' ? '+2 补给' : '+1 能量', item.kind === 'crate' ? '#FDE68A' : '#6EE7B7');
              this.emitHud(`命中 +${gain} · 累计 ${this.burstHits}`, 'good');
            }
            item.obj.destroy(true);
            this.burstItems.splice(i, 1);
          } else if (sp >= 1.06) {
            item.obj.destroy(true);
            this.burstItems.splice(i, 1);
          }
        }
        if (this.burstElapsed >= durationSec) {
          this.finishGame();
        }
        return;
      }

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
    type: Phaser.CANVAS,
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
    fire() {
      activeScene?.finishGame();
    },
    finishNow() {
      activeScene?.finishGame();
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
