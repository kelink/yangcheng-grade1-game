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

const POD_COLORS = [0x10b981, 0xf59e0b, 0xe2e8f0];

function fitPodFont(text: string): number {
  const len = [...text].length;
  if (len <= 2) return 21;
  if (len <= 4) return 18;
  if (len <= 7) return 15;
  return 13;
}

function drawChamferTarget(
  g: Phaser.GameObjects.Graphics,
  w: number,
  h: number,
  cut: number,
  fill: number,
  stroke: number
) {
  const hw = w / 2;
  const hh = h / 2;
  g.fillStyle(fill, 0.95);
  g.lineStyle(2.5, stroke, 1);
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

interface TargetPod {
  lane: 0 | 1 | 2;
  container: Phaser.GameObjects.Container;
  baseX: number;
  y: number;
  phase: number;
  hit: boolean;
}

export function mountPlantBlaster(options: ArcadeLaunchOptions): ArcadeController {
  const { container, questions, subject, unitId, unitLabel, accessibility, callbacks } = options;
  const isBurst = options.mode === 'burst';
  const durationSec = Math.max(3, options.durationSec ?? 10);
  const juice = createJuice(accessibility);
  const startedAt = performance.now();
  let destroyed = false;
  let paused = false;

  const width = Math.max(300, Math.floor(container.clientWidth || 412));
  const height = Math.max(320, Math.floor(container.clientHeight || 420));

  let activeScene: RadarBlasterScene | null = null;

  class RadarBlasterScene extends Phaser.Scene {
    private qIndex = 0;
    private score = 0;
    private combo = 0;
    private maxCombo = 0;
    private correct = 0;
    private wrong = 0;
    private shield = 3;
    private readonly maxShield = 3;

    private waveLock = false;
    private finishing = false;
    private elapsed = 0;
    private shieldFlash = 0;

    private radarGfx!: Phaser.GameObjects.Graphics;
    private turret!: Phaser.GameObjects.Container;
    private barrel!: Phaser.GameObjects.Rectangle;
    private beaconCore!: Phaser.GameObjects.Container;
    private pods: TargetPod[] = [];
    private activeLane: 0 | 1 | 2 = 1;
    private customTargetKey = 'target_portrait_skin';
    private customTargetReady = false;
    private burstElapsed = 0;
    private burstLastHudAt = -1;
    private burstHits = 0;
    private burstPodKinds: Array<'drone' | 'gold'> = ['drone', 'drone', 'drone'];

    constructor() {
      super('RadarBlasterScene');
    }

    private laneX(i: number) {
      const w = this.scale.width;
      return w * (0.18 + i * 0.32);
    }

    private turretPos() {
      return { x: this.scale.width * 0.5, y: this.scale.height - 46 };
    }

    private shieldLineY() {
      return this.scale.height - 100;
    }

    private relayoutActors() {
      if (this.beaconCore) this.beaconCore.setPosition(44, this.scale.height - 46);
      if (this.turret) {
        const tp = this.turretPos();
        this.turret.setPosition(tp.x, tp.y);
      }
      for (const pod of this.pods) {
        pod.baseX = this.laneX(pod.lane);
        pod.y = Math.min(pod.y, this.shieldLineY() - 52);
      }
    }

    create() {
      activeScene = this;
      this.radarGfx = this.add.graphics();
      this.createBeaconCore();
      this.createTurret();
      this.loadCustomTargetSkinIfSet();
      this.scale.on('resize', () => this.relayoutActors());

      this.input.keyboard?.on('keydown-ONE', () => this.fireAtLane(0));
      this.input.keyboard?.on('keydown-TWO', () => this.fireAtLane(1));
      this.input.keyboard?.on('keydown-THREE', () => this.fireAtLane(2));
      this.input.keyboard?.on('keydown-LEFT', () => this.aimLane(Math.max(0, this.activeLane - 1) as 0 | 1 | 2));
      this.input.keyboard?.on('keydown-RIGHT', () => this.aimLane(Math.min(2, this.activeLane + 1) as 0 | 1 | 2));
      this.input.keyboard?.on('keydown-SPACE', () => this.fireAtLane(this.activeLane));

      if (isBurst) {
        this.emitHud('自由拦截开始！点射铁隼靶机与黄金补给舱', 'hype');
        this.spawnBurstWave();
      } else {
        this.emitHud('点击正确雷达靶标，激光拦截阵开火', 'neutral');
        this.spawnWave();
      }
    }

    private loadCustomTargetSkinIfSet() {
      const customUrl = getSkin('target');
      const portraitUrl = customUrl || getCharacterPortraitUrl('target');
      if (!portraitUrl) return;
      if (this.textures.exists(this.customTargetKey)) {
        this.textures.remove(this.customTargetKey);
      }
      const ready = () => {
        if (destroyed || !this.textures.exists(this.customTargetKey)) return;
        this.customTargetReady = true;
        for (const pod of this.pods) {
          this.attachSkinToPod(pod.container);
        }
      };
      if (portraitUrl.startsWith('data:image/')) {
        this.textures.once(`addtexture-${this.customTargetKey}`, ready);
        this.textures.addBase64(this.customTargetKey, portraitUrl);
      } else {
        this.load.image(this.customTargetKey, portraitUrl);
        this.load.once(`filecomplete-image-${this.customTargetKey}`, ready);
        this.load.start();
      }
    }

    private attachSkinToPod(container: Phaser.GameObjects.Container) {
      if (!this.customTargetReady || container.getData('hasPortrait')) return;
      container.setData('hasPortrait', true);
      const targetSize = isBurst ? 46 : 36;
      const yOff = isBurst ? -36 : -38;
      const img = this.add.image(0, yOff, this.customTargetKey);
      const scale = Math.min(targetSize / Math.max(1, img.width), targetSize / Math.max(1, img.height));
      img.setScale(scale);
      const frame = this.add.rectangle(0, yOff, targetSize + 4, targetSize + 4, 0x0b1119, 0.35).setStrokeStyle(1.8, 0xf59e0b, 0.88);
      container.add([frame, img]);
    }

    private createBeaconCore() {
      const c = this.add.container(44, this.scale.height - 46);
      const ring = this.add.circle(0, 0, 20, 0x10b981, 0.14).setStrokeStyle(1.5, 0x10b981, 0.65);
      const core = this.add.circle(0, 0, 8, 0xf59e0b, 1);
      const lbl = this.add
        .text(0, 24, 'RADAR', { fontSize: '9px', color: '#10B981', fontFamily: '"JetBrains Mono", monospace' })
        .setOrigin(0.5);
      c.add([ring, core, lbl]);
      c.setDepth(10);
      this.beaconCore = c;
    }

    private createTurret() {
      const pos = this.turretPos();
      const c = this.add.container(pos.x, pos.y);

      const base = this.add.rectangle(0, 8, 54, 24, 0x161d26, 1).setStrokeStyle(2.5, 0x10b981, 1);
      this.barrel = this.add.rectangle(0, -18, 12, 36, 0x94a3b8, 1).setStrokeStyle(2, 0x10151c, 1);
      const muzzle = this.add.rectangle(0, -35, 16, 7, 0xf59e0b, 1);
      const optic = this.add.circle(0, 4, 7, 0x10b981, 1).setStrokeStyle(2, 0xfde68a, 1);

      c.add([this.barrel, muzzle, base, optic]);
      c.setDepth(20);
      this.turret = c;
    }

    private currentQuestion(): ArcadeQuestion | null {
      return questions[this.qIndex] || null;
    }

    private emitHud(
      statusText: string,
      statusTone: 'neutral' | 'good' | 'bad' | 'hype'
    ) {
      callbacks.onHudUpdate({
        mode: isBurst ? 'burst' : 'quiz',
        timeLeftSec: isBurst ? Math.max(0, durationSec - this.burstElapsed) : undefined,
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
        speedLabel: this.combo >= 3 ? 'LOCK ×2' : 'SCANNING',
      });
    }

    private spawnBurstPod(lane: 0 | 1 | 2) {
      const bx = this.laneX(lane);
      const by = 96 + Math.random() * 68;
      const isGold = Math.random() < 0.34;
      this.burstPodKinds[lane] = isGold ? 'gold' : 'drone';
      const c = this.add.container(bx, by);
      const col = isGold ? 0xf59e0b : 0x10b981;
      const podW = Math.min(96, Math.floor(this.scale.width * 0.24));
      const podH = 56;
      const body = this.add.graphics();
      drawChamferTarget(body, podW, podH, 10, isGold ? 0x261a08 : 0x10151c, col);
      const label = this.add.text(0, 2, isGold ? '补给 +2' : '铁隼 +1', {
        fontFamily: FONT_STACK,
        fontSize: '14px',
        fontStyle: 'bold',
        color: isGold ? '#FDE68A' : '#6EE7B7',
      }).setOrigin(0.5);
      c.add([body, label]);
      if (this.customTargetReady) this.attachSkinToPod(c);
      c.setSize(podW + 14, podH + 34);
      c.setInteractive({ useHandCursor: true });
      c.on('pointerdown', () => this.fireAtLane(lane));
      c.setDepth(14);
      c.setScale(0.35);
      this.tweens.add({ targets: c, scale: 1, duration: 220, ease: 'Back.easeOut' });
      const idx = this.pods.findIndex((p) => p.lane === lane);
      const pod: TargetPod = { lane, container: c, baseX: bx, y: by, phase: lane * 2.1 + Math.random(), hit: false };
      if (idx >= 0) {
        this.pods[idx].container.destroy(true);
        this.pods[idx] = pod;
      } else {
        this.pods.push(pod);
      }
    }

    private spawnBurstWave() {
      for (const p of this.pods) p.container.destroy(true);
      this.pods = [];
      for (const l of [0, 1, 2] as Array<0 | 1 | 2>) this.spawnBurstPod(l);
    }

    private spawnWave() {
      if (this.finishing || destroyed) return;
      const q = this.currentQuestion();
      if (!q) {
        this.finishGame();
        return;
      }

      for (const p of this.pods) p.container.destroy(true);
      this.pods = [];
      this.waveLock = false;

      for (let i = 0; i < 3; i++) {
        const lane = i as 0 | 1 | 2;
        const bx = this.laneX(i);
        const by = 104 + (i === 1 ? -8 : 10);

        const c = this.add.container(bx, by);
        const col = POD_COLORS[i];

        const podW = Math.min(112, Math.floor(this.scale.width * 0.24));
        const podH = 70;

        const body = this.add.graphics();
        drawChamferTarget(body, podW, podH, 10, 0x10151c, col);

        const capTop = this.add.rectangle(0, -podH / 2 + 5, podW - 22, 5, col, 0.92);
        const keyBadge = this.add
          .text(-podW / 2 + 14, -podH / 2 + 18, `0${i + 1}`, {
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#F59E0B',
          })
          .setOrigin(0.5);

        const labelText = q.choices[i] || '';
        const fs = fitPodFont(labelText);
        const txt = this.add
          .text(0, 6, labelText, {
            fontFamily: FONT_STACK,
            fontSize: `${fs}px`,
            fontStyle: 'bold',
            color: '#F1F5F9',
            align: 'center',
            wordWrap: { width: podW - 14, useAdvancedWrap: true },
          })
          .setOrigin(0.5);

        c.add([body, capTop, keyBadge, txt]);
        if (this.customTargetReady) {
          this.attachSkinToPod(c);
        }

        c.setSize(podW + 10, podH + 10);
        c.setInteractive({ useHandCursor: true });
        c.on('pointerdown', () => this.fireAtLane(lane));
        c.setDepth(14);

        c.setScale(0.35);
        this.tweens.add({
          targets: c,
          scale: 1,
          duration: 260,
          delay: i * 50,
          ease: 'Back.easeOut',
        });

        this.pods.push({
          lane,
          container: c,
          baseX: bx,
          y: by,
          phase: i * 2.1,
          hit: false,
        });
      }

      this.emitHud(`第 ${this.qIndex + 1}/${questions.length} 波 · 锁定正确雷达靶标拦截`, 'neutral');
    }

    public aimLane(lane: 0 | 1 | 2) {
      this.activeLane = lane;
      const pod = this.pods.find((p) => p.lane === lane);
      if (pod && this.turret) {
        const tp = this.turretPos();
        const angle = Math.atan2(pod.container.y - tp.y, pod.container.x - tp.x) + Math.PI / 2;
        this.turret.setRotation(angle);
      }
    }

    public fireAtLane(lane: 0 | 1 | 2) {
      if (this.finishing || paused || destroyed) return;
      if (!isBurst && this.waveLock) return;
      const pod = this.pods.find((p) => p.lane === lane && !p.hit);
      if (!pod) return;
      if (isBurst) {
        pod.hit = true;
        this.activeLane = lane;
        const tp = this.turretPos();
        const targetX = pod.container.x;
        const targetY = pod.container.y;
        const angle = Math.atan2(targetY - tp.y, targetX - tp.x) + Math.PI / 2;
        this.turret.setRotation(angle);
        this.tweens.add({ targets: this.barrel, y: -11, duration: 60, yoyo: true, ease: 'Quad.easeOut' });
        callbacks.onSfx('fire');
        const isGold = this.burstPodKinds[lane] === 'gold';
        const gain = isGold ? 2 : 1;
        this.burstHits += gain;
        this.combo += 1;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.score += gain * 60;
        const bolt = this.add.rectangle(tp.x, tp.y - 24, 6, 22, isGold ? 0xf59e0b : 0x10b981, 1).setRotation(angle).setDepth(19);
        this.tweens.add({
          targets: bolt, x: targetX, y: targetY, duration: 120, ease: 'Quad.easeIn',
          onComplete: () => {
            bolt.destroy();
            if (destroyed || this.finishing) return;
            this.spawnBurst(targetX, targetY, isGold ? 0xf59e0b : 0x10b981, 12);
            this.floatText(targetX, targetY - 12, isGold ? '+2 补给' : '+1 击落', isGold ? '#FDE68A' : '#6EE7B7');
            juice.trigger(isGold ? 'medium' : 'small');
            callbacks.onSfx('gate_ok', this.combo);
            this.tweens.add({ targets: pod.container, scale: 1.35, alpha: 0, duration: 140, onComplete: () => pod.container.destroy(true) });
            this.emitHud(`击落 +${gain} · 累计 ${this.burstHits}`, 'good');
            this.time.delayedCall(260, () => {
              if (!destroyed && !this.finishing) this.spawnBurstPod(lane);
            });
          },
        });
        return;
      }
      const q = this.currentQuestion();
      if (!q) return;

      this.waveLock = true;
      this.activeLane = lane;

      const tp = this.turretPos();
      const targetX = pod.container.x;
      const targetY = pod.container.y;
      const angle = Math.atan2(targetY - tp.y, targetX - tp.x) + Math.PI / 2;
      this.turret.setRotation(angle);

      this.tweens.add({
        targets: this.barrel,
        y: -11,
        duration: 70,
        yoyo: true,
        ease: 'Quad.easeOut',
      });

      callbacks.onSfx('fire');

      const bolt = this.add
        .rectangle(tp.x, tp.y - 24, 6, 22, this.combo >= 2 ? 0xf59e0b : 0x10b981, 1)
        .setRotation(angle)
        .setDepth(19);

      this.tweens.add({
        targets: bolt,
        x: targetX,
        y: targetY,
        duration: 190,
        ease: 'Quad.easeIn',
        onComplete: () => {
          bolt.destroy();
          this.handlePodHit(pod, q);
        },
      });
    }

    private spawnBurst(x: number, y: number, color: number, count: number) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const dist = 50 + Math.random() * 115;
        const p = this.add.rectangle(x, y, 6, 6, color, 1).setDepth(25);
        this.tweens.add({
          targets: p,
          x: x + Math.cos(ang) * dist,
          y: y + Math.sin(ang) * dist,
          alpha: 0,
          scale: 0.2,
          rotation: 3,
          duration: 400 + Math.random() * 160,
          ease: 'Cubic.easeOut',
          onComplete: () => p.destroy(),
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
          stroke: '#07120E',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(30);
      this.tweens.add({
        targets: t,
        y: y - 50,
        alpha: 0,
        duration: 680,
        ease: 'Cubic.easeOut',
        onComplete: () => t.destroy(),
      });
    }

    private handlePodHit(pod: TargetPod, q: ArcadeQuestion) {
      if (destroyed || this.finishing) return;
      const x = pod.container.x;
      const y = pod.container.y;

      if (pod.lane === q.correctIndex) {
        pod.hit = true;
        this.correct += 1;
        this.combo += 1;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        const pts = 110 + this.combo * 35;
        this.score += pts;

        const wave = this.add.circle(x, y, 16, 0x10b981, 0.14).setStrokeStyle(3, 0xf59e0b, 0.95).setDepth(22);
        this.tweens.add({
          targets: wave,
          scale: 5.5,
          alpha: 0,
          duration: 380,
          onComplete: () => wave.destroy(),
        });

        this.spawnBurst(x, y, 0x10b981, 14);
        this.spawnBurst(x, y, 0xf59e0b, 10);
        this.floatText(x, y - 16, `+${pts} 拦截`, '#10B981');
        juice.trigger(this.combo >= 3 ? 'large' : 'medium');
        this.tweens.add({ targets: this.turret, scaleX: 1.14, scaleY: 0.9, duration: 90, yoyo: true, ease: 'Back.easeOut' });

        this.tweens.add({
          targets: pod.container,
          scale: 1.35,
          alpha: 0,
          duration: 220,
          onComplete: () => pod.container.destroy(true),
        });

        callbacks.onSfx(this.combo >= 3 ? 'combo' : 'gate_ok', this.combo);
        callbacks.onNpcReact(
          this.combo >= 3 ? 'hype' : 'proud',
          this.combo >= 3
            ? `${this.combo} 连拦截成功！雷达扇区完全净空！`
            : '高精度拦截命中！目标已清除！',
          this.combo >= 3 ? `${this.combo}连击` : '拦截成功'
        );
        this.emitHud(
          this.combo >= 3 ? `${this.combo}连击拦截！+${pts}` : `精准拦截！+${pts}`,
          this.combo >= 3 ? 'hype' : 'good'
        );

        this.time.delayedCall(620, () => {
          if (destroyed || this.finishing) return;
          this.qIndex += 1;
          if (this.qIndex >= questions.length) this.finishGame();
          else this.spawnWave();
        });
      } else {
        this.wrong += 1;
        this.combo = 0;
        this.shield = Math.max(1, this.shield - 1);
        const fx = juice.trigger('small');
        this.shieldFlash = fx.allowFlash ? 0.42 : 0;
        this.spawnBurst(x, y, 0xef4444, 10);
        this.floatText(x, y - 16, `正解: ${q.answer}`, '#FCA5A5');
        this.tweens.add({
          targets: pod.container,
          x: pod.container.x + 10,
          yoyo: true,
          repeat: 3,
          duration: 50,
        });
        callbacks.onSfx('gate_bad');
        callbacks.onNpcReact(
          'shock',
          `护甲偏转！正确拦截靶标是「${q.answer}」！`,
          '重新锁定'
        );
        this.emitHud(`偏转 · 正确靶标是「${q.answer}」`, 'bad');

        this.time.delayedCall(820, () => {
          if (destroyed || this.finishing) return;
          this.qIndex += 1;
          if (this.qIndex >= questions.length) this.finishGame();
          else this.spawnWave();
        });
      }
    }

    public finishGame() {
      if (this.finishing) return;
      this.finishing = true;
      callbacks.onSfx('finish');
      const res = computeArcadeResult({
        mode: isBurst ? 'burst' : 'quiz',
        hits: this.burstHits,
        gameId: 'plant_blaster',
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
          ? `防空拦截收获 +${res.coinsEarned} 金币！继续下一题吧！`
          : `防空阵地防守完成！${res.tier} 级评价，${res.correct}/${res.total} 目标拦截！`,
        isBurst ? '奖励结算' : '雷达结算'
      );
      callbacks.onComplete(res);
    }

    private drawArena() {
      const g = this.radarGfx;
      const w = this.scale.width;
      const h = this.scale.height;
      const tp = this.turretPos();
      const sy = this.shieldLineY();
      g.clear();

      // Deep tactical radar backdrop
      g.fillStyle(0x07120e, 1);
      g.fillRect(0, 0, w, h);

      // 1px Tactical grid
      g.lineStyle(1, 0x10b981, 0.09);
      for (let x = 0; x < w; x += 36) g.lineBetween(x, 0, x, h);
      for (let y = 0; y < h; y += 36) g.lineBetween(0, y, w, y);

      // Concentric radar range rings centered at turret
      const maxR = Math.max(w, h) * 0.9;
      g.lineStyle(1.2, 0x10b981, 0.24);
      for (const f of [0.25, 0.5, 0.75, 1.0]) {
        g.strokeCircle(tp.x, tp.y, maxR * f);
      }

      // Sweeping green radar beam
      const sweep = -Math.PI + ((this.elapsed * 0.85) % 1) * Math.PI;
      g.fillStyle(0x10b981, 0.12);
      g.beginPath();
      g.moveTo(tp.x, tp.y);
      g.arc(tp.x, tp.y, maxR, sweep - 0.35, sweep);
      g.closePath();
      g.fillPath();
      g.lineStyle(2, 0x34d399, 0.7);
      g.lineBetween(tp.x, tp.y, tp.x + Math.cos(sweep) * maxR, tp.y + Math.sin(sweep) * maxR);

      // Live dashed targeting laser from turret toward active pod!
      const targetPod = this.pods.find((p) => p.lane === this.activeLane && !p.hit) || this.pods[0];
      if (targetPod) {
        const tx = targetPod.container.x;
        const ty = targetPod.container.y;
        const segs = 12;
        g.lineStyle(1.6, 0xf59e0b, 0.65);
        for (let s = 0; s < segs; s += 2) {
          const t0 = s / segs;
          const t1 = (s + 1) / segs;
          g.lineBetween(
            Phaser.Math.Linear(tp.x, tx, t0),
            Phaser.Math.Linear(tp.y - 20, ty, t0),
            Phaser.Math.Linear(tp.x, tx, t1),
            Phaser.Math.Linear(tp.y - 20, ty, t1)
          );
        }
      }

      // Alloy perimeter shield line
      g.lineStyle(3, this.shieldFlash > 0 ? 0xef4444 : 0x10b981, 0.85);
      g.lineBetween(14, sy, w - 14, sy);
      for (let x = 28; x < w - 20; x += 48) {
        g.fillStyle(this.shieldFlash > 0 ? 0xef4444 : 0x10b981, 0.7);
        g.fillRect(x - 10, sy - 4, 20, 8);
      }
    }

    update(_time: number, deltaMs: number) {
      if (paused || destroyed) return;
      const dtReal = Math.min(0.05, deltaMs / 1000);
      const off = juice.step(dtReal, 8, 0.01);
      this.cameras.main.setScroll(off.x, off.y);
      this.cameras.main.setRotation(off.rot);
      if (juice.isFrozen()) return;
      const dt = dtReal;
      this.elapsed += dt;
      if (this.shieldFlash > 0) this.shieldFlash = Math.max(0, this.shieldFlash - dt);

      this.drawArena();

      this.beaconCore.setScale(1 + Math.sin(this.elapsed * 3.2) * 0.06);

      if (isBurst && !this.finishing) {
        this.burstElapsed += dt;
        const leftSec = Math.max(0, durationSec - this.burstElapsed);
        if (this.burstLastHudAt < 0 || this.burstElapsed - this.burstLastHudAt >= 0.1) {
          this.burstLastHudAt = this.burstElapsed;
          this.emitHud(`点射铁隼靶机！剩余 ${Math.ceil(leftSec)} 秒`, 'neutral');
        }
        if (this.burstElapsed >= durationSec) {
          this.finishGame();
          return;
        }
      }

      const maxDropY = this.shieldLineY() - 52;
      for (const pod of this.pods) {
        if (pod.hit) continue;
        if (!this.waveLock || isBurst) {
          pod.y = pod.y + dt * (isBurst ? 22 : 15);
          if (isBurst && pod.y >= maxDropY) {
            this.spawnBurstPod(pod.lane);
            continue;
          }
          pod.y = Math.min(maxDropY, pod.y);
        }
        const swayAmp = Math.min(9, Math.max(3, this.scale.width * 0.015));
        const sway = Math.sin(this.elapsed * 1.9 + pod.phase) * swayAmp;
        pod.container.setPosition(pod.baseX + sway, pod.y);
      }
    }
  }

  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent: container,
    width,
    height,
    backgroundColor: '#07120e',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    render: {
      antialias: true,
      powerPreference: 'default',
    },
    scene: [RadarBlasterScene],
  });

  return {
    setLane(lane) {
      activeScene?.fireAtLane(lane);
    },
    moveLane(delta) {
      activeScene?.aimLane(delta > 0 ? 2 : 0);
    },
    fire() {
      activeScene?.fireAtLane(1);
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
