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

const POD_COLORS = [0x34d399, 0x38bdf8, 0xfacc15];

function fitPodFont(text: string): number {
  const len = [...text].length;
  if (len <= 2) return 22;
  if (len <= 4) return 18;
  if (len <= 7) return 15;
  return 13;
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
  const juice = createJuice(accessibility);
  const startedAt = performance.now();
  let destroyed = false;
  let paused = false;

  const width = Math.max(300, Math.floor(container.clientWidth || 412));
  const height = Math.max(320, Math.floor(container.clientHeight || 420));

  let activeScene: PlantBlasterScene | null = null;

  class PlantBlasterScene extends Phaser.Scene {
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

    private gridGfx!: Phaser.GameObjects.Graphics;
    private turret!: Phaser.GameObjects.Container;
    private barrel!: Phaser.GameObjects.Rectangle;
    private sunCore!: Phaser.GameObjects.Container;
    private pods: TargetPod[] = [];
    private activeLane: 0 | 1 | 2 = 1;

    constructor() {
      super('PlantBlasterScene');
    }

    private laneX(i: number) {
      const w = this.scale.width;
      return w * (0.18 + i * 0.32);
    }

    private turretPos() {
      return { x: this.scale.width * 0.5, y: this.scale.height - 46 };
    }

    private shieldLineY() {
      return this.scale.height - 102;
    }

    private relayoutActors() {
      if (this.sunCore) this.sunCore.setPosition(44, this.scale.height - 46);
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
      this.gridGfx = this.add.graphics();
      this.createSunCore();
      this.createTurret();
      this.scale.on('resize', () => this.relayoutActors());

      this.input.keyboard?.on('keydown-ONE', () => this.fireAtLane(0));
      this.input.keyboard?.on('keydown-TWO', () => this.fireAtLane(1));
      this.input.keyboard?.on('keydown-THREE', () => this.fireAtLane(2));
      this.input.keyboard?.on('keydown-LEFT', () => this.aimLane(Math.max(0, this.activeLane - 1) as 0 | 1 | 2));
      this.input.keyboard?.on('keydown-RIGHT', () => this.aimLane(Math.min(2, this.activeLane + 1) as 0 | 1 | 2));
      this.input.keyboard?.on('keydown-SPACE', () => this.fireAtLane(this.activeLane));

      this.emitHud('点击正确答案能量靶，发射量子豌豆炮！', 'neutral');
      this.spawnWave();
    }

    private createSunCore() {
      const c = this.add.container(44, this.scale.height - 52);
      const glow = this.add.circle(0, 0, 26, 0xfacc15, 0.25);
      const core = this.add.circle(0, 0, 15, 0xfde047, 1).setStrokeStyle(3, 0xffffff, 0.9);
      const txt = this.add
        .text(0, 0, '☀', { fontSize: '16px', color: '#92400e', fontFamily: FONT_STACK })
        .setOrigin(0.5);
      c.add([glow, core, txt]);
      c.setDepth(10);
      this.sunCore = c;
    }

    private createTurret() {
      const pos = this.turretPos();
      const c = this.add.container(pos.x, pos.y);

      const base = this.add.circle(0, 8, 28, 0x064e3b, 1).setStrokeStyle(3.5, 0x34d399, 1);
      const leafL = this.add.ellipse(-26, 14, 24, 12, 0x10b981, 0.95).setRotation(-0.45);
      const leafR = this.add.ellipse(26, 14, 24, 12, 0x10b981, 0.95).setRotation(0.45);
      this.barrel = this.add.rectangle(0, -18, 18, 38, 0x6ee7b7, 1).setStrokeStyle(2.5, 0x022c22, 1);
      const muzzle = this.add.circle(0, -34, 10, 0x047857, 1).setStrokeStyle(2.5, 0xfde047, 0.9);
      const eye = this.add.circle(0, 4, 9, 0xfef08a, 1).setStrokeStyle(2, 0x065f46, 1);

      c.add([leafL, leafR, this.barrel, muzzle, base, eye]);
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
        speedLabel: this.combo >= 3 ? 'FROST ×2' : 'READY',
      });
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
        const by = 104 + (i === 1 ? -10 : 8);

        const c = this.add.container(bx, by);
        const col = POD_COLORS[i];

        const podW = Math.min(112, Math.floor(this.scale.width * 0.27));
        const podH = 72;

        const halo = this.add.ellipse(0, 0, podW + 14, podH + 14, col, 0.18);
        const body = this.add.rectangle(0, 0, podW, podH, 0x0b1724, 0.94);
        body.setStrokeStyle(3.2, col, 1);

        const capTop = this.add.rectangle(0, -podH / 2 + 5, podW - 6, 8, col, 0.92);
        const keyBadge = this.add
          .text(-podW / 2 + 12, -podH / 2 + 18, String(i + 1), {
            fontFamily: FONT_STACK,
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#fde047',
          })
          .setOrigin(0.5);

        const labelText = q.choices[i] || '';
        const fs = fitPodFont(labelText);
        const txt = this.add
          .text(0, 6, labelText, {
            fontFamily: FONT_STACK,
            fontSize: `${fs}px`,
            fontStyle: 'bold',
            color: '#f8fafc',
            align: 'center',
            wordWrap: { width: podW - 14, useAdvancedWrap: true },
          })
          .setOrigin(0.5);

        c.add([halo, body, capTop, keyBadge, txt]);
        c.setSize(podW + 10, podH + 10);
        c.setInteractive({ useHandCursor: true });
        c.on('pointerdown', () => this.fireAtLane(lane));
        c.setDepth(14);

        // Spawn pop-in animation
        c.setScale(0.3);
        this.tweens.add({
          targets: c,
          scale: 1,
          duration: 280,
          delay: i * 60,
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

      this.emitHud(`第 ${this.qIndex + 1}/${questions.length} 波 · 瞄准正确能量靶开火`, 'neutral');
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
      if (this.waveLock || this.finishing || paused || destroyed) return;
      const pod = this.pods.find((p) => p.lane === lane && !p.hit);
      const q = this.currentQuestion();
      if (!pod || !q) return;

      this.waveLock = true;
      this.activeLane = lane;

      const tp = this.turretPos();
      const targetX = pod.container.x;
      const targetY = pod.container.y;
      const angle = Math.atan2(targetY - tp.y, targetX - tp.x) + Math.PI / 2;
      this.turret.setRotation(angle);

      // Recoil barrel
      this.tweens.add({
        targets: this.barrel,
        y: -10,
        duration: 70,
        yoyo: true,
        ease: 'Quad.easeOut',
      });

      callbacks.onSfx('fire');

      // Glowing plasma pea bolt
      const boltGlow = this.add.circle(tp.x, tp.y - 24, 15, 0x34d399, 0.35).setDepth(18);
      const bolt = this.add
        .circle(tp.x, tp.y - 24, 9, this.combo >= 2 ? 0xfde047 : 0x6ee7b7, 1)
        .setStrokeStyle(2.5, 0xffffff, 0.9)
        .setDepth(19);

      this.tweens.add({
        targets: [bolt, boltGlow],
        x: targetX,
        y: targetY,
        duration: 210,
        ease: 'Quad.easeIn',
        onComplete: () => {
          bolt.destroy();
          boltGlow.destroy();
          this.handlePodHit(pod, q);
        },
      });
    }

    private spawnBurst(x: number, y: number, color: number, count: number) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const dist = 50 + Math.random() * 120;
        const p = this.add.circle(x, y, 4 + Math.random() * 4, color, 1).setDepth(25);
        this.tweens.add({
          targets: p,
          x: x + Math.cos(ang) * dist,
          y: y + Math.sin(ang) * dist,
          alpha: 0,
          scale: 0.15,
          duration: 420 + Math.random() * 180,
          ease: 'Cubic.easeOut',
          onComplete: () => p.destroy(),
        });
      }
    }

    private floatText(x: number, y: number, msg: string, color: string) {
      const t = this.add
        .text(x, y, msg, {
          fontFamily: FONT_STACK,
          fontSize: '19px',
          fontStyle: 'bold',
          color,
          stroke: '#022c22',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(30);
      this.tweens.add({
        targets: t,
        y: y - 52,
        alpha: 0,
        duration: 720,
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

        // Ice-frost/gold shockwave ring
        const wave = this.add.circle(x, y, 16, 0x34d399, 0.2).setStrokeStyle(4, 0xfde047, 0.95).setDepth(22);
        this.tweens.add({
          targets: wave,
          scale: 6.5,
          alpha: 0,
          duration: 420,
          onComplete: () => wave.destroy(),
        });

        this.spawnBurst(x, y, 0x34d399, 16);
        this.spawnBurst(x, y, 0xfde047, 10);
        this.floatText(x, y - 16, `+${pts} 击破!`, '#fef08a');
        juice.trigger(this.combo >= 3 ? 'large' : 'medium');
        this.tweens.add({ targets: this.turret, scaleX: 1.16, scaleY: 0.88, duration: 90, yoyo: true, ease: 'Back.easeOut' });

        // Collect sun orb visual flying to sun core
        const orb = this.add.circle(x, y, 9, 0xfde047, 1).setStrokeStyle(2, 0xffffff).setDepth(24);
        this.tweens.add({
          targets: orb,
          x: this.sunCore.x,
          y: this.sunCore.y,
          duration: 420,
          ease: 'Cubic.easeIn',
          onComplete: () => orb.destroy(),
        });

        this.tweens.add({
          targets: pod.container,
          scale: 1.4,
          alpha: 0,
          duration: 240,
          onComplete: () => pod.container.destroy(true),
        });

        callbacks.onSfx(this.combo >= 3 ? 'combo' : 'gate_ok', this.combo);
        callbacks.onNpcReact(
          this.combo >= 3 ? 'hype' : 'proud',
          this.combo >= 3
            ? `${this.combo} 连击爆金光！草坪彻底守住了！`
            : '一发入魂！阳光核芯能量拉满！',
          this.combo >= 3 ? `${this.combo}连爆!` : '精准命中!'
        );
        this.emitHud(
          this.combo >= 3 ? `💥 ${this.combo}连爆破靶！+${pts}` : `✅ 精准命中！+${pts}`,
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
        this.shieldFlash = fx.allowFlash ? 0.45 : 0;
        this.spawnBurst(x, y, 0xfb7185, 10);
        this.floatText(x, y - 16, `正解: ${q.answer}`, '#fda4af');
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
          `金属弹开啦！提示：正确答案是「${q.answer}」！`,
          '再瞄准'
        );
        this.emitHud(`弹开了～再试试！提示：「${q.answer}」`, 'bad');

        // Advance smoothly after a brief pause so kids stay engaged without frustration
        this.time.delayedCall(820, () => {
          if (destroyed || this.finishing) return;
          this.qIndex += 1;
          if (this.qIndex >= questions.length) this.finishGame();
          else this.spawnWave();
        });
      }
    }

    private finishGame() {
      if (this.finishing) return;
      this.finishing = true;
      callbacks.onSfx('finish');
      const res = computeArcadeResult({
        gameId: 'plant_blaster',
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
        `防线胜利！${res.tier} 级评价，${res.correct}/${res.total} 靶击破！`,
        '防线结算'
      );
      callbacks.onComplete(res);
    }

    private drawArena() {
      const g = this.gridGfx;
      const w = this.scale.width;
      const h = this.scale.height;
      g.clear();

      // Tactical night cyber-emerald lawn backdrop
      g.fillGradientStyle(0x051812, 0x051812, 0x09291d, 0x071d14, 1);
      g.fillRect(0, 0, w, h);

      // Subtle glowing tactical grid
      const cols = 6;
      const rows = 8;
      g.lineStyle(1, 0x34d399, 0.14);
      for (let i = 1; i < cols; i++) {
        g.lineBetween((w / cols) * i, 0, (w / cols) * i, h);
      }
      for (let j = 1; j < rows; j++) {
        g.lineBetween(0, (h / rows) * j, w, (h / rows) * j);
      }

      // 3 lane strips
      for (let i = 0; i < 3; i++) {
        const lx = this.laneX(i);
        g.fillStyle(POD_COLORS[i], 0.05);
        g.fillRect(lx - w * 0.13, 0, w * 0.26, this.shieldLineY());
      }

      // Alloy nut shield line
      const sy = this.shieldLineY();
      g.lineStyle(4, this.shieldFlash > 0 ? 0xfb7185 : 0x34d399, 0.85);
      g.lineBetween(14, sy, w - 14, sy);
      for (let x = 28; x < w - 20; x += 48) {
        g.fillStyle(this.shieldFlash > 0 ? 0xfb7185 : 0x10b981, 0.75);
        g.fillRoundedRect(x - 10, sy - 6, 20, 12, 4);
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

      // Sun core gentle pulse
      this.sunCore.setScale(1 + Math.sin(this.elapsed * 3.5) * 0.06);

      // Drift pods gently downward while patrolling slightly horizontally
      const maxDropY = this.shieldLineY() - 52;
      for (const pod of this.pods) {
        if (pod.hit) continue;
        if (!this.waveLock) {
          pod.y = Math.min(maxDropY, pod.y + dt * 16);
        }
        const sway = Math.sin(this.elapsed * 1.9 + pod.phase) * 10;
        pod.container.setPosition(pod.baseX + sway, pod.y);
      }
    }
  }

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    width,
    height,
    backgroundColor: '#051812',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    render: {
      antialias: true,
      powerPreference: 'default',
    },
    scene: [PlantBlasterScene],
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
