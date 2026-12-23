import Phaser from 'phaser';
import { createJuice } from '../arena/juice.ts';
import { computeArcadeResult } from '../games/adapter.ts';
import { CORRECT_HOLD_MS, teachHoldMs, teachLabel } from '../games/teach.ts';
import type {
  ArcadeController,
  ArcadeLaunchOptions,
  ArcadeQuestion,
} from '../games/types.ts';
import { getCharacterPortraitUrl } from '../characters/squad.ts';
import { getSkin } from '../storage/skins.ts';
import { getActorFrames, pickPoseIndex } from '../games3d/turntableActors.ts';

const FONT_STACK =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif';

const LANE_COLORS = [0xf59e0b, 0x10b981, 0x93c5fd] as const;
const LOOT_ITEMS = [
  { key: 'runner_item_medkit', url: './items/medkit.webp', label: '医疗' },
  { key: 'runner_item_ration', url: './items/ration.webp', label: '军粮' },
  { key: 'runner_item_water', url: './items/water.webp', label: '净水' },
  { key: 'runner_item_flare', url: './items/flare.webp', label: '信号' },
] as const;

const BG_KEY = 'runner_outpost_bg';
const RUNNER_KEY = 'runner_portrait_webp';

function fitFontSize(text: string, maxWidth: number): number {
  const len = [...text].length;
  if (len <= 2) return Math.min(28, Math.floor(maxWidth * 0.34));
  if (len <= 4) return Math.min(22, Math.floor(maxWidth * 0.25));
  if (len <= 6) return Math.min(18, Math.floor(maxWidth * 0.2));
  if (len <= 10) return 15;
  return 13;
}

function drawChamferRect(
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

function buildRoundedStandeeTexture(
  textures: Phaser.Textures.TextureManager,
  srcKey: string,
  outKey: string,
  size: number,
  cut: number,
  yBias = 0.28
): boolean {
  if (textures.exists(outKey)) return true;
  if (!textures.exists(srcKey)) return false;
  const srcImg = textures.get(srcKey).getSourceImage() as HTMLImageElement | null;
  if (!srcImg || !srcImg.width) return false;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  ctx.beginPath();
  ctx.moveTo(cut, 0);
  ctx.lineTo(size - cut, 0);
  ctx.lineTo(size, cut);
  ctx.lineTo(size, size - cut);
  ctx.lineTo(size - cut, size);
  ctx.lineTo(cut, size);
  ctx.lineTo(0, size - cut);
  ctx.lineTo(0, cut);
  ctx.closePath();
  ctx.clip();
  const scale = Math.max(size / srcImg.width, size / srcImg.height);
  const dw = srcImg.width * scale;
  const dh = srcImg.height * scale;
  ctx.drawImage(srcImg, (size - dw) * 0.5, (size - dh) * yBias, dw, dh);
  textures.addCanvas(outKey, canvas);
  return true;
}

interface BurstEntity {
  obj: Phaser.GameObjects.Container;
  lane: 0 | 1 | 2;
  progress: number;
  kind: 'core' | 'crate' | 'barrier';
  resolved: boolean;
  coreSpin?: Phaser.GameObjects.Graphics;
  strobeL?: Phaser.GameObjects.Arc;
  strobeR?: Phaser.GameObjects.Arc;
}

interface RoadsideProp {
  obj: Phaser.GameObjects.Container;
  side: -1 | 1;
  progress: number;
  kind: 'jersey' | 'sandbag' | 'crate' | 'pole';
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
  const height = Math.max(340, Math.floor(container.clientHeight || 520));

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
    private overdrivePulse = 0;
    private waveLock = false;
    private finishing = false;
    private teachLane: 0 | 1 | 2 | -1 = -1;
    private teachUntil = 0;

    private roadProgress = 0;
    private dustTimer = 0;
    private bgImage: Phaser.GameObjects.Image | null = null;
    private skyOverlayGfx!: Phaser.GameObjects.Graphics;
    private trackGfx!: Phaser.GameObjects.Graphics;
    private fxOverlayGfx!: Phaser.GameObjects.Graphics;
    private vignetteGfx!: Phaser.GameObjects.Graphics;

    private player!: Phaser.GameObjects.Container;
    private playerBody!: Phaser.GameObjects.Container;
    private flameLeft!: Phaser.GameObjects.Triangle;
    private flameRight!: Phaser.GameObjects.Triangle;
    private auraRing!: Phaser.GameObjects.Ellipse;
    private shieldRing!: Phaser.GameObjects.Arc;
    private portraitMounted = false;
    private riderFrames: string[] | null = null;
    private riderSprite: Phaser.GameObjects.Image | null = null;
    private riderPose = 4;

    private props: RoadsideProp[] = [];
    private gateContainer: Phaser.GameObjects.Container | null = null;
    private gateGantryBar: Phaser.GameObjects.Graphics | null = null;
    private gateProgress = 0;
    private gateResolved = false;

    private bonusCrate: {
      obj: Phaser.GameObjects.Container;
      lane: 0 | 1 | 2;
      progress: number;
      collected: boolean;
    } | null = null;

    // Burst mode state
    private burstElapsed = 0;
    private burstLastHudAt = -1;
    private burstHits = 0;
    private burstSpawnTimer = 0.25;
    private empCharge = 0;
    private burstItems: BurstEntity[] = [];
    private swipeStartX = 0;
    private customSkinKey = 'runner_custom_skin';

    constructor() {
      super('DeltaRunnerScene');
    }

    preload() {
      if (!this.textures.exists(BG_KEY)) {
        this.load.image(BG_KEY, './characters/outpost-bg.webp');
      }
      if (!this.textures.exists(RUNNER_KEY)) {
        this.load.image(RUNNER_KEY, './characters/runner.webp');
      }
      for (const item of LOOT_ITEMS) {
        if (!this.textures.exists(item.key)) {
          this.load.image(item.key, item.url);
        }
      }
    }

    private horizonY() {
      return Math.round(this.scale.height * 0.27);
    }

    private roadHalfTop() {
      return this.scale.width * 0.145;
    }

    private roadHalfBot() {
      return this.scale.width * 0.455;
    }

    private laneXAt(laneIdx: number, p: number) {
      const w = this.scale.width;
      const half = Phaser.Math.Linear(this.roadHalfTop(), this.roadHalfBot(), Math.pow(Math.max(0, p), 1.15));
      return w * 0.5 + (laneIdx - 1) * half * 0.655;
    }

    private shoulderXAt(side: -1 | 1, p: number) {
      const w = this.scale.width;
      const half = Phaser.Math.Linear(this.roadHalfTop(), this.roadHalfBot(), Math.pow(Math.max(0, p), 1.15));
      return w * 0.5 + side * (half + Phaser.Math.Linear(14, 54, p));
    }

    private roadYAt(p: number) {
      const top = this.horizonY();
      const bot = this.scale.height * 0.96;
      const eased = Math.pow(Math.max(0, p), 1.55);
      return Phaser.Math.Linear(top, bot, eased);
    }

    private layoutBackdrop() {
      const w = this.scale.width;
      const hy = this.horizonY();
      if (this.bgImage && this.bgImage.active) {
        const iw = this.bgImage.width || 1280;
        const ih = this.bgImage.height || 720;
        const targetH = hy + 56;
        const scale = Math.max((w + 48) / iw, targetH / ih);
        this.bgImage.setScale(scale);
        this.bgImage.setPosition(w * 0.5 - (this.lane - 1) * 12, hy * 0.56);
      }
    }

    create() {
      activeScene = this;

      // Backdrop outpost photo in upper horizon band
      if (this.textures.exists(BG_KEY)) {
        this.bgImage = this.add.image(this.scale.width * 0.5, this.horizonY() * 0.56, BG_KEY);
        this.bgImage.setDepth(0);
        this.layoutBackdrop();
      }
      this.skyOverlayGfx = this.add.graphics().setDepth(1);
      this.trackGfx = this.add.graphics().setDepth(2);
      this.fxOverlayGfx = this.add.graphics().setDepth(18);
      this.vignetteGfx = this.add.graphics().setDepth(35);

      this.initRoadsideProps();
      this.createPlayer();
      this.attachRunner();

      this.playerX = this.laneXAt(this.lane, 0.85);
      this.playerY = this.roadYAt(0.85);
      this.player.setPosition(this.playerX, this.playerY);

      this.scale.on('resize', () => {
        this.layoutBackdrop();
        this.playerY = this.roadYAt(0.85);
      });

      this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        this.swipeStartX = pointer.x;
      });
      this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
        const third = this.scale.width / 3;
        const dx = pointer.x - this.swipeStartX;
        if (Math.abs(dx) > 28) {
          // A swipe that crosses lane paint means "all the way over there", not one flick per lane.
          const lanes = Math.min(2, 1 + Math.floor(Math.abs(dx) / third));
          const next = Phaser.Math.Clamp(this.lane + (dx > 0 ? lanes : -lanes), 0, 2) as 0 | 1 | 2;
          this.setLane(next);
          return;
        }
        const target = pointer.x < third ? 0 : pointer.x > third * 2 ? 2 : 1;
        this.setLane(target as 0 | 1 | 2);
      });

      this.input.keyboard?.on('keydown-LEFT', () => this.moveLane(-1));
      this.input.keyboard?.on('keydown-RIGHT', () => this.moveLane(1));
      this.input.keyboard?.on('keydown-A', () => this.moveLane(-1));
      this.input.keyboard?.on('keydown-D', () => this.moveLane(1));
      this.input.keyboard?.on('keydown-SPACE', () => {
        if (isBurst) this.triggerSpecial();
      });

      if (isBurst) {
        this.emitHud('疾速突防开始！收集补给箱充能 EMP 冲刺', 'hype');
        // Seed visible juicy items immediately on frame 1
        this.spawnBurstRow(0.46, true);
        this.spawnBurstRow(0.22, false);
        this.spawnBurstRow(0.03, false);
      } else {
        this.emitHud('前哨公路已开启 · 切道撞破正确数据门', 'neutral');
        this.spawnWave();
      }
    }

    // Prefer a real shaded 3D rider (baked lean frames) over the flat portrait card.
    private attachRunner() {
      const customUrl = getSkin('runner');
      if (customUrl && customUrl.startsWith('data:image/')) {
        this.mountRunnerPortrait();
        return;
      }
      getActorFrames('runner').then((frames) => {
        if (destroyed || !this.playerBody || !this.playerBody.active) return;
        if (!frames) {
          this.mountRunnerPortrait();
          return;
        }
        const keys = frames.map((c, i) => {
          const k = `runner3d_${i}`;
          if (!this.textures.exists(k)) this.textures.addCanvas(k, c);
          return k;
        });
        this.riderFrames = keys;
        this.playerBody.removeAll(true);
        const size = Math.min(140, Math.max(104, Math.round(this.scale.width * 0.3)));
        this.riderSprite = this.add.image(0, -4, keys[4]).setDisplaySize(size, size);
        const tag = this.add
          .text(0, size * 0.5 + 4, '疾风 SWIFT', {
            fontFamily: FONT_STACK,
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#6EE7B7',
            backgroundColor: '#071410',
            padding: { x: 6, y: 1 },
          })
          .setOrigin(0.5);
        this.playerBody.add([this.riderSprite, tag]);
      });
    }

    private mountRunnerPortrait() {
      const customUrl = getSkin('runner');
      const apply = (srcKey: string) => {
        if (destroyed || this.portraitMounted || !this.playerBody || !this.textures.exists(srcKey)) return;
        const outKey = `${srcKey}_hexstandee`;
        if (!buildRoundedStandeeTexture(this.textures, srcKey, outKey, 160, 26, 0.22)) return;
        this.portraitMounted = true;
        const size = Math.min(76, Math.max(66, Math.round(this.scale.width * 0.165)));
        const backing = this.add.graphics();
        drawChamferRect(backing, size + 8, size + 8, 12, 0x0b1218, 0.96, 0x10b981, 3);
        const cornerTL = this.add.rectangle(-size * 0.36, -size * 0.48, 14, 3.5, 0xf59e0b, 1);
        const cornerBR = this.add.rectangle(size * 0.36, size * 0.48, 14, 3.5, 0x6ee7b7, 1);
        const img = this.add.image(0, 0, outKey).setDisplaySize(size, size);
        const visorTag = this.add.text(0, size * 0.44, 'SWIFT', {
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#6EE7B7',
          backgroundColor: '#071410',
          padding: { x: 5, y: 1 },
        }).setOrigin(0.5);
        this.playerBody.add([backing, img, cornerTL, cornerBR, visorTag]);
      };

      if (customUrl && customUrl.startsWith('data:image/')) {
        if (this.textures.exists(this.customSkinKey)) this.textures.remove(this.customSkinKey);
        this.textures.once(`addtexture-${this.customSkinKey}`, () => apply(this.customSkinKey));
        this.textures.addBase64(this.customSkinKey, customUrl);
        return;
      }
      if (this.textures.exists(RUNNER_KEY)) {
        apply(RUNNER_KEY);
      } else {
        const fallbackUrl = getCharacterPortraitUrl('runner');
        this.load.image(RUNNER_KEY, fallbackUrl);
        this.load.once(`filecomplete-image-${RUNNER_KEY}`, () => apply(RUNNER_KEY));
        this.load.start();
      }
    }

    private createPlayer() {
      const c = this.add.container(0, 0).setDepth(22);

      // Grounded dark oval contact shadow on asphalt
      const shadow = this.add.ellipse(0, 38, 76, 18, 0x000000, 0.58);
      this.auraRing = this.add.ellipse(0, 20, 88, 28, 0x10b981, 0).setStrokeStyle(3, 0x6ee7b7, 0);
      this.shieldRing = this.add.circle(0, 0, 48, 0xef4444, 0).setStrokeStyle(4, 0xef4444, 0);

      // Twin animated amber/emerald thruster jet plumes
      this.flameLeft = this.add.triangle(-18, 36, -8, 0, 8, 0, 0, 34, 0xf59e0b, 0.94);
      this.flameRight = this.add.triangle(18, 36, -8, 0, 8, 0, 0, 34, 0x10b981, 0.94);

      this.playerBody = this.add.container(0, 0);
      // Fallback armored silhouette beneath the portrait
      const chassis = this.add.graphics();
      drawChamferRect(chassis, 68, 68, 12, 0x17202b, 1, 0x10b981, 3);
      const wingL = this.add.triangle(-36, 12, 0, -14, 0, 14, -14, 22, 0x334155, 1);
      const wingR = this.add.triangle(36, 12, 0, -14, 0, 14, 14, 22, 0x334155, 1);
      this.playerBody.add([wingL, wingR, chassis]);

      c.add([shadow, this.auraRing, this.flameLeft, this.flameRight, this.playerBody, this.shieldRing]);
      this.player = c;
    }

    private makeRoadsideProp(kind: RoadsideProp['kind']): Phaser.GameObjects.Container {
      const c = this.add.container(0, 0).setDepth(7);
      if (kind === 'jersey') {
        const g = this.add.graphics();
        // Ground shadow
        g.fillStyle(0x000000, 0.36);
        g.fillEllipse(0, 16, 44, 10);
        // Concrete Jersey barrier trapezoid
        g.fillStyle(0x7c766b, 1);
        g.lineStyle(1.8, 0x3b352c, 1);
        g.beginPath();
        g.moveTo(-18, -14);
        g.lineTo(18, -14);
        g.lineTo(24, 12);
        g.lineTo(-24, 12);
        g.closePath();
        g.fillPath();
        g.strokePath();
        // Hazard stripe band
        g.fillStyle(0xf59e0b, 0.92);
        g.fillRect(-17, -6, 10, 6);
        g.fillRect(0, -6, 10, 6);
        g.fillStyle(0x1f242c, 0.9);
        g.fillRect(-7, -6, 7, 6);
        g.fillRect(10, -6, 7, 6);
        c.add(g);
      } else if (kind === 'sandbag') {
        const g = this.add.graphics();
        g.fillStyle(0x000000, 0.34);
        g.fillEllipse(0, 14, 46, 10);
        const colors = [0x6e6248, 0x5c523c, 0x7a6c50];
        for (let r = 0; r < 2; r++) {
          for (let col = -1; col <= 1; col++) {
            g.fillStyle(colors[(r + col + 3) % colors.length], 1);
            g.lineStyle(1.4, 0x2d271c, 1);
            g.fillRoundedRect(col * 13 - 8 + (r ? 4 : 0), r === 0 ? 1 : -8, 16, 10, 4);
            g.strokeRoundedRect(col * 13 - 8 + (r ? 4 : 0), r === 0 ? 1 : -8, 16, 10, 4);
          }
        }
        c.add(g);
      } else if (kind === 'crate') {
        const g = this.add.graphics();
        g.fillStyle(0x000000, 0.38);
        g.fillEllipse(0, 16, 38, 9);
        g.fillStyle(0x414c37, 1);
        g.lineStyle(1.8, 0x1e2418, 1);
        g.fillRect(-16, -16, 32, 28);
        g.strokeRect(-16, -16, 32, 28);
        g.fillStyle(0x2d3525, 1);
        g.fillRect(-14, -4, 28, 4);
        g.fillStyle(0xf59e0b, 0.9);
        g.fillRect(-10, -11, 8, 3);
        c.add(g);
      } else {
        // Steel utility pole + blinking amber beacon
        const g = this.add.graphics();
        g.fillStyle(0x000000, 0.28);
        g.fillEllipse(0, 18, 22, 6);
        g.fillStyle(0x475569, 1);
        g.fillRect(-3.5, -56, 7, 74);
        g.fillStyle(0x64748b, 1);
        g.fillRect(-18, -50, 36, 4);
        const bulb = this.add.circle(0, -58, 5, 0xf59e0b, 1);
        const glow = this.add.circle(0, -58, 11, 0xf59e0b, 0.28);
        c.add([g, glow, bulb]);
      }
      return c;
    }

    private initRoadsideProps() {
      const kinds: RoadsideProp['kind'][] = ['jersey', 'sandbag', 'crate', 'pole'];
      for (let i = 0; i < 10; i++) {
        const p = i / 10;
        for (const side of [-1, 1] as const) {
          const kind = kinds[(i + (side === 1 ? 2 : 0)) % kinds.length];
          const obj = this.makeRoadsideProp(kind);
          this.props.push({ obj, side, progress: p, kind });
        }
      }
    }

    public setLane(nextLane: 0 | 1 | 2) {
      if (this.finishing || paused || destroyed) return;
      if (nextLane !== this.lane) {
        this.tilt = nextLane > this.lane ? 0.28 : -0.28;
        this.lane = nextLane;
        this.layoutBackdrop();
        this.tweens.add({
          targets: this.playerBody,
          scaleX: 0.9,
          scaleY: 1.1,
          duration: 75,
          yoyo: true,
          ease: 'Quad.easeOut',
        });
        callbacks.onSfx('lane');
      }
    }

    public moveLane(delta: -1 | 1) {
      const target = Phaser.Math.Clamp(this.lane + delta, 0, 2) as 0 | 1 | 2;
      this.setLane(target);
    }

    public triggerSpecial() {
      if (!isBurst || this.finishing || paused || destroyed) return;
      if (this.empCharge < 100) return;
      this.empCharge = 0;
      this.boostTimer = Math.max(this.boostTimer, 1.15);
      this.overdrivePulse = 0.7;

      const cx = this.playerX;
      const cy = this.playerY;
      // Expanding emerald EMP shockwave ring
      const wave = this.add.circle(cx, cy, 24, 0x10b981, 0.22).setStrokeStyle(6, 0x6ee7b7, 1).setDepth(28);
      const wave2 = this.add.circle(cx, cy, 12, 0xf59e0b, 0).setStrokeStyle(4, 0xfde68a, 0.9).setDepth(28);
      this.tweens.add({
        targets: wave,
        scale: Math.max(this.scale.width, this.scale.height) / 38,
        alpha: 0,
        duration: 460,
        ease: 'Cubic.easeOut',
        onComplete: () => wave.destroy(),
      });
      this.tweens.add({
        targets: wave2,
        scale: Math.max(this.scale.width, this.scale.height) / 48,
        alpha: 0,
        duration: 380,
        ease: 'Cubic.easeOut',
        onComplete: () => wave2.destroy(),
      });

      let shattered = 0;
      for (let i = this.burstItems.length - 1; i >= 0; i--) {
        const item = this.burstItems[i];
        if (item.kind === 'barrier' && !item.resolved) {
          item.resolved = true;
          shattered += 1;
          this.spawnBurst(item.obj.x, item.obj.y, 0x6ee7b7, 14);
          this.spawnBurst(item.obj.x, item.obj.y, 0xf59e0b, 8);
          this.floatText(item.obj.x, item.obj.y - 18, 'EMP 震碎 +1', '#6EE7B7');
          item.obj.destroy(true);
          this.burstItems.splice(i, 1);
        }
      }
      const bonus = Math.max(1, shattered);
      this.burstHits += bonus;
      this.combo += bonus;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.score += bonus * 90;
      juice.trigger('large');
      callbacks.onSfx('combo', this.combo);
      callbacks.onSfx('boost');
      this.floatText(cx, cy - 56, `⚡ EMP 冲击波！+${bonus}`, '#FDE68A');
      this.emitHud(shattered > 0 ? `EMP 震碎 ${shattered} 道障碍！` : 'EMP 推进全开！', 'hype');
    }

    private currentQuestion(): ArcadeQuestion | null {
      return questions[this.qIndex] || null;
    }

    private emitHud(
      statusText: string,
      statusTone: 'neutral' | 'good' | 'bad' | 'hype',
      pickedIndex?: 0 | 1 | 2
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
        pickedIndex,
        statusText,
        statusTone,
        speedLabel: this.boostTimer > 0 ? 'OVERDRIVE ×2' : `${180 + this.combo * 24} km/h`,
        specialCharge: isBurst ? Math.min(100, this.empCharge) : undefined,
        specialReady: isBurst ? this.empCharge >= 100 : undefined,
        specialLabel: 'EMP 冲刺 · 点击震碎障碍!',
      });
    }

    private makeBurstEntity(kind: BurstEntity['kind'], lane: 0 | 1 | 2, progress: number): BurstEntity {
      const cont = this.add.container(0, 0).setDepth(14);
      const ent: BurstEntity = { obj: cont, lane, progress, kind, resolved: false };

      if (kind === 'barrier') {
        const g = this.add.graphics();
        // Grounded shadow
        g.fillStyle(0x000000, 0.55);
        g.fillEllipse(0, 26, 94, 18);
        // Angled steel legs
        g.lineStyle(5, 0x334155, 1);
        g.lineBetween(-34, 10, -40, 26);
        g.lineBetween(34, 10, 40, 26);
        // Heavy concrete/steel hazard block
        g.fillStyle(0x231718, 0.98);
        g.lineStyle(2.5, 0x991b1b, 1);
        g.fillRoundedRect(-44, -20, 88, 34, 5);
        g.strokeRoundedRect(-44, -20, 88, 34, 5);
        // Inner red LED warning trim
        g.lineStyle(2, 0xef4444, 0.92);
        g.strokeRoundedRect(-41, -17, 82, 28, 3);
        // Diagonal black-amber hazard stripes
        for (let sx = -38; sx < 38; sx += 18) {
          g.fillStyle(0xf59e0b, 0.95);
          g.beginPath();
          g.moveTo(sx, -16);
          g.lineTo(sx + 9, -16);
          g.lineTo(sx + 2, 10);
          g.lineTo(sx - 7, 10);
          g.closePath();
          g.fillPath();
        }
        // Center warning plate
        g.fillStyle(0x1b0b0d, 0.95);
        g.fillRoundedRect(-22, -13, 44, 22, 3);
        const lbl = this.add.text(0, -2, '禁行', {
          fontFamily: FONT_STACK,
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#FECACA',
        }).setOrigin(0.5);
        // Top strobe beacons
        const strobeL = this.add.circle(-32, -23, 6, 0xff3b30, 1);
        const strobeR = this.add.circle(32, -23, 6, 0xff3b30, 1);
        ent.strobeL = strobeL;
        ent.strobeR = strobeR;
        cont.add([g, lbl, strobeL, strobeR]);
      } else if (kind === 'crate') {
        const lootDef = LOOT_ITEMS[Math.floor(Math.random() * LOOT_ITEMS.length)];
        const beam = this.add.rectangle(0, -34, 30, 74, 0xf59e0b, 0.22);
        const shadow = this.add.ellipse(0, 28, 56, 14, 0x000000, 0.52);
        const frame = this.add.graphics();
        drawChamferRect(frame, 56, 56, 9, 0x161c24, 0.96, 0xf59e0b, 3.2);
        const children: Phaser.GameObjects.GameObject[] = [shadow, beam, frame];
        const texOut = `${lootDef.key}_framed`;
        if (buildRoundedStandeeTexture(this.textures, lootDef.key, texOut, 96, 14, 0.5)) {
          children.push(this.add.image(0, 0, texOut).setDisplaySize(46, 46));
        } else {
          children.push(this.add.rectangle(0, 0, 24, 24, 0xfde68a, 1));
        }
        const tag = this.add.text(0, -38, `+2 ${lootDef.label}`, {
          fontFamily: FONT_STACK,
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#FEF3C7',
          backgroundColor: '#78350F',
          padding: { x: 5, y: 2 },
        }).setOrigin(0.5);
        children.push(tag);
        cont.add(children);
      } else {
        // Chunky rotating emerald energy battery core
        const beam = this.add.rectangle(0, -28, 22, 62, 0x10b981, 0.22);
        const shadow = this.add.ellipse(0, 24, 46, 12, 0x000000, 0.48);
        const spin = this.add.graphics();
        spin.lineStyle(3, 0x6ee7b7, 0.95);
        spin.fillStyle(0x064e3b, 0.95);
        spin.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i - Math.PI / 6;
          const px = Math.cos(a) * 23;
          const py = Math.sin(a) * 23;
          if (i === 0) spin.moveTo(px, py);
          else spin.lineTo(px, py);
        }
        spin.closePath();
        spin.fillPath();
        spin.strokePath();
        spin.fillStyle(0x6ee7b7, 1);
        spin.fillCircle(0, 0, 9);
        spin.fillStyle(0xffffff, 0.9);
        spin.fillCircle(-2, -2, 3.5);
        ent.coreSpin = spin;
        const tag = this.add.text(0, -34, '+1 能量', {
          fontFamily: FONT_STACK,
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#D1FAE5',
          backgroundColor: '#064E3B',
          padding: { x: 4, y: 1 },
        }).setOrigin(0.5);
        cont.add([shadow, beam, spin, tag]);
      }

      const sx = this.laneXAt(lane, progress);
      const sy = this.roadYAt(progress);
      cont.setPosition(sx, sy);
      cont.setScale(0.36 + progress * 0.8);
      return ent;
    }

    private spawnBurstRow(initialProgress: number, lootOnly: boolean) {
      // Never spawn barriers across all 3 lanes — always leave at least 1 clear lane!
      const lanes: Array<0 | 1 | 2> = [0, 1, 2];
      Phaser.Utils.Array.Shuffle(lanes);
      const barrierChance = lootOnly ? 0 : 0.62;
      const barrierCount = !lootOnly && Math.random() < barrierChance ? (Math.random() < 0.35 ? 2 : 1) : 0;

      // Guarantee the player always has a clear lane from active barrier lanes
      for (let i = 0; i < barrierCount; i++) {
        this.burstItems.push(this.makeBurstEntity('barrier', lanes[i], initialProgress));
      }
      const lootLane = lanes[barrierCount];
      const lootKind: BurstEntity['kind'] = Math.random() < 0.48 ? 'crate' : 'core';
      this.burstItems.push(this.makeBurstEntity(lootKind, lootLane, initialProgress));

      // Occasionally add a bonus second loot pickup on the remaining open lane
      if (barrierCount === 0 && Math.random() < 0.65) {
        const secondKind: BurstEntity['kind'] = Math.random() < 0.4 ? 'crate' : 'core';
        this.burstItems.push(this.makeBurstEntity(secondKind, lanes[1], initialProgress + 0.03));
      }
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
      this.teachLane = -1;

      const cont = this.add.container(0, 0).setDepth(16);
      this.gateGantryBar = this.add.graphics();
      cont.add(this.gateGantryBar);

      for (let i = 0; i < 3; i++) {
        const g = this.add.container(0, 0);
        const col = LANE_COLORS[i];

        const frame = this.add.graphics();
        // Overhead strut connectors
        frame.fillStyle(0x334155, 1);
        frame.fillRect(-54, -46, 8, 92);
        frame.fillRect(46, -46, 8, 92);
        drawChamferRect(frame, 114, 72, 11, 0x10161e, 0.97, col, 3.2);

        const topBar = this.add.rectangle(0, -31, 90, 6, col, 0.98);
        const labelText = q.choices[i] || '';
        const fs = fitFontSize(labelText, 96);
        const txt = this.add
          .text(0, 4, labelText, {
            fontFamily: FONT_STACK,
            fontSize: `${fs}px`,
            fontStyle: 'bold',
            color: '#F8FAFC',
            align: 'center',
            wordWrap: { width: 96, useAdvancedWrap: true },
          })
          .setOrigin(0.5);

        const laneTag = this.add
          .text(-44, -20, `0${i + 1}`, {
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#FDE68A',
          })
          .setOrigin(0.5);

        g.add([frame, topBar, laneTag, txt]);
        g.setData('lane', i);
        cont.add(g);
      }

      this.gateContainer = cont;

      // Supply crate pickup ahead of the gate using real WebP item
      const crateLane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
      const lootDef = LOOT_ITEMS[Math.floor(Math.random() * LOOT_ITEMS.length)];
      const crateCont = this.add.container(0, 0).setDepth(12);
      const crateFrame = this.add.graphics();
      drawChamferRect(crateFrame, 38, 38, 6, 0x161d26, 0.95, 0xf59e0b, 2.5);
      const texOut = `${lootDef.key}_framed`;
      crateCont.add(crateFrame);
      if (buildRoundedStandeeTexture(this.textures, lootDef.key, texOut, 96, 14, 0.5)) {
        crateCont.add(this.add.image(0, 0, texOut).setDisplaySize(30, 30));
      }
      this.bonusCrate = { obj: crateCont, lane: crateLane, progress: -0.38, collected: false };

      this.emitHud(`第 ${this.qIndex + 1}/${questions.length} 关 · 突防正确装甲龙门`, 'neutral');
    }

    private spawnBurst(x: number, y: number, color: number, count: number) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const spd = 85 + Math.random() * 210;
        const size = 4 + Math.random() * 6;
        const shard = this.add.rectangle(x, y, size, size, color, 1).setDepth(26);
        shard.setRotation(Math.random() * Math.PI);
        this.tweens.add({
          targets: shard,
          x: x + Math.cos(ang) * spd,
          y: y + Math.sin(ang) * spd,
          alpha: 0,
          scale: 0.2,
          rotation: shard.rotation + 4.5,
          duration: 420 + Math.random() * 180,
          ease: 'Cubic.easeOut',
          onComplete: () => shard.destroy(),
        });
      }
    }

    private spawnDustSpark(x: number, y: number, color: number) {
      const size = 4 + Math.random() * 5;
      const p = this.add.circle(x + (Math.random() - 0.5) * 26, y + 34, size, color, 0.55).setDepth(16);
      this.tweens.add({
        targets: p,
        y: p.y + 38 + Math.random() * 24,
        x: p.x + (Math.random() - 0.5) * 24,
        alpha: 0,
        scale: 1.9,
        duration: 280,
        onComplete: () => p.destroy(),
      });
    }

    private floatText(x: number, y: number, msg: string, color: string, holdMs = 700) {
      const t = this.add
        .text(x, y, msg, {
          fontFamily: FONT_STACK,
          fontSize: '19px',
          fontStyle: 'bold',
          color,
          stroke: '#080B0F',
          strokeThickness: 5,
        })
        .setOrigin(0.5)
        .setDepth(32);
      this.tweens.add({
        targets: t,
        y: y - 58,
        alpha: 0,
        scale: 1.18,
        duration: holdMs,
        ease: 'Cubic.easeOut',
        onComplete: () => t.destroy(),
      });
    }

    private laneEdges(idx: number): [number, number] {
      return idx === 0 ? [-1, -0.33] : idx === 1 ? [-0.33, 0.33] : [0.33, 1];
    }

    private resolveGateCollision() {
      if (this.gateResolved || this.waveLock) return;
      this.gateResolved = true;
      this.waveLock = true;

      const q = this.currentQuestion();
      if (!q) return;

      const hitX = this.laneXAt(this.lane, 0.85);
      const hitY = this.roadYAt(0.82);
      let holdMs = CORRECT_HOLD_MS;

      if (this.lane === q.correctIndex) {
        this.correct += 1;
        this.combo += 1;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        const pts = 120 + this.combo * 30;
        this.score += pts;
        this.boostTimer = 0.78;
        this.overdrivePulse = 0.45;

        this.spawnBurst(hitX, hitY, 0x10b981, 18);
        this.spawnBurst(hitX, hitY, 0xf59e0b, 12);
        this.floatText(hitX, hitY - 30, `+${pts} 突防!`, '#6EE7B7');
        juice.trigger(this.combo >= 3 ? 'large' : 'medium');
        this.tweens.add({ targets: this.playerBody, scaleX: 1.16, scaleY: 0.88, duration: 90, yoyo: true, ease: 'Back.easeOut' });
        callbacks.onSfx(this.combo >= 3 ? 'combo' : 'gate_ok', this.combo);
        callbacks.onSfx('boost');
        callbacks.onNpcReact(
          this.combo >= 3 ? 'hype' : 'proud',
          this.combo >= 3 ? `${this.combo} 连击突防！推进器全功率！` : '装甲门已突破，加分锁定！',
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
        holdMs = teachHoldMs(q);

        this.spawnBurst(hitX, hitY, 0xef4444, 14);
        // The gate is already behind the bike when it bursts, so the road itself has to
        // point at the lane that carried the right answer while the child reads/hears it.
        this.teachLane = q.correctIndex;
        this.teachUntil = this.time.now + holdMs;
        this.floatText(
          this.laneXAt(q.correctIndex, 0.66),
          this.roadYAt(0.66) - 30,
          `正解 ${teachLabel(q)}`,
          '#6EE7B7',
          holdMs
        );
        juice.trigger('medium');
        this.tweens.add({ targets: this.playerBody, scaleX: 0.86, scaleY: 1.12, duration: 110, yoyo: true, ease: 'Back.easeOut' });
        callbacks.onSfx('gate_bad');
        callbacks.onNpcReact('shock', `装甲弹开！记住目标答案是「${q.answer}」！`, '护盾格挡');
        this.emitHud(`已格挡 · 正确答案是「${q.answer}」`, 'bad', this.lane);
      }

      if (this.gateContainer) {
        this.gateContainer.destroy(true);
        this.gateContainer = null;
      }

      this.time.delayedCall(holdMs, () => {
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

    private drawEnvironment() {
      const w = this.scale.width;
      const h = this.scale.height;
      const hy = this.horizonY();
      const sky = this.skyOverlayGfx;
      sky.clear();

      // Golden-hour haze blending outpost backdrop cleanly into desert highway horizon
      if (!this.bgImage) {
        sky.fillStyle(0x3a2c22, 1);
        sky.fillRect(0, 0, w, hy + 20);
      }
      // Subtle top atmospheric darken for crisp HUD readability
      sky.fillStyle(0x0b1016, 0.3);
      sky.fillRect(0, 0, w, hy * 0.42);
      // Warm dusk horizon mist band
      sky.fillStyle(0xc28a4f, 0.16);
      sky.fillRect(0, hy - 36, w, 46);
      sky.fillStyle(0x8e6b48, 0.22);
      sky.fillRect(0, hy - 14, w, 24);

      // Soft sunbeams sweeping diagonally from top-left
      sky.fillStyle(0xfde68a, 0.055);
      sky.beginPath();
      sky.moveTo(w * 0.05, 0);
      sky.lineTo(w * 0.28, 0);
      sky.lineTo(w * 0.62, hy + 16);
      sky.lineTo(w * 0.36, hy + 16);
      sky.closePath();
      sky.fillPath();

      const g = this.trackGfx;
      g.clear();

      // Desert sandstone & gravel shoulders (warm earthy daylight contrast, NOT pitch black!)
      g.fillStyle(0x382f25, 1);
      g.fillRect(0, hy, w, h - hy);
      // Mid-ground sandy apron band
      g.fillStyle(0x4a3d2f, 0.65);
      g.fillRect(0, hy, w, (h - hy) * 0.34);

      const tl = w * 0.5 - this.roadHalfTop();
      const tr = w * 0.5 + this.roadHalfTop();
      const bl = w * 0.5 - this.roadHalfBot();
      const br = w * 0.5 + this.roadHalfBot();

      // Scrolling shoulder dust bands for rich desert depth
      const bands = 10;
      for (let i = 0; i < bands; i++) {
        const p0 = (i / bands + (this.roadProgress % 1) / bands) % 1;
        const p1 = Math.min(1, p0 + 0.06);
        const y0 = this.roadYAt(p0);
        const y1 = this.roadYAt(p1);
        g.fillStyle(0x2d261e, 0.35);
        g.fillRect(0, y0, w, Math.max(2, y1 - y0));
      }

      // Main asphalt roadway trapezoid
      g.fillStyle(0x1f252f, 1);
      g.beginPath();
      g.moveTo(tl, hy);
      g.lineTo(tr, hy);
      g.lineTo(br, h);
      g.lineTo(bl, h);
      g.closePath();
      g.fillPath();

      // Subtle lighter center crown wear band on asphalt
      g.fillStyle(0x28303c, 0.65);
      g.beginPath();
      g.moveTo(w * 0.5 - this.roadHalfTop() * 0.62, hy);
      g.lineTo(w * 0.5 + this.roadHalfTop() * 0.62, hy);
      g.lineTo(w * 0.5 + this.roadHalfBot() * 0.62, h);
      g.lineTo(w * 0.5 - this.roadHalfBot() * 0.62, h);
      g.closePath();
      g.fillPath();

      // Scrolling asphalt horizontal texture stripes / crack bands
      const texBands = 14;
      for (let i = 0; i < texBands; i++) {
        const p = (i / texBands + (this.roadProgress % 1) / texBands) % 1;
        const y = this.roadYAt(p);
        const half = Phaser.Math.Linear(this.roadHalfTop(), this.roadHalfBot(), Math.pow(p, 1.15));
        g.fillStyle(i % 2 === 0 ? 0x2c3442 : 0x161b23, 0.42);
        g.fillRect(w * 0.5 - half, y, half * 2, Math.max(1.5, 2 + p * 8));
      }

      // Active lane highlight & tactical forward chevrons
      const hlTop = this.roadHalfTop();
      const hlBot = this.roadHalfBot();
      const [lnL, lnR] = this.laneEdges(this.lane);
      g.fillStyle(LANE_COLORS[this.lane], this.boostTimer > 0 ? 0.14 : 0.085);
      g.beginPath();
      g.moveTo(w * 0.5 + hlTop * lnL, hy);
      g.lineTo(w * 0.5 + hlTop * lnR, hy);
      g.lineTo(w * 0.5 + hlBot * lnR, h);
      g.lineTo(w * 0.5 + hlBot * lnL, h);
      g.closePath();
      g.fillPath();

      // Teaching beat after a miss: pulse the lane that held the right gate, with chevrons
      // walking up it, so a child who cannot read fast still sees where the bike belonged.
      if (this.teachLane >= 0 && this.time.now < this.teachUntil) {
        const [tl, tr] = this.laneEdges(this.teachLane);
        const pulse = 0.5 + 0.5 * Math.sin(this.time.now * 0.011);
        g.fillStyle(0x10b981, 0.16 + pulse * 0.16);
        g.beginPath();
        g.moveTo(w * 0.5 + hlTop * tl, hy);
        g.lineTo(w * 0.5 + hlTop * tr, hy);
        g.lineTo(w * 0.5 + hlBot * tr, h);
        g.lineTo(w * 0.5 + hlBot * tl, h);
        g.closePath();
        g.fillPath();
        for (let i = 0; i < 3; i++) {
          const cp = Math.min(0.94, 0.42 + i * 0.2 + pulse * 0.06);
          const cy = this.roadYAt(cp);
          const half = Phaser.Math.Linear(hlTop, hlBot, Math.pow(cp, 1.15));
          const cl = w * 0.5 + half * tl;
          const cr = w * 0.5 + half * tr;
          g.lineStyle(3 + cp * 5, 0x6ee7b7, 0.5 + pulse * 0.45);
          g.beginPath();
          g.moveTo(cl + 6, cy + 12 + cp * 10);
          g.lineTo((cl + cr) / 2, cy - 6 - cp * 6);
          g.lineTo(cr - 6, cy + 12 + cp * 10);
          g.strokePath();
        }
      }

      // Weathered amber/white dashed lane dividers
      const dashes = 9;
      for (const div of [-0.33, 0.33]) {
        for (let i = 0; i < dashes; i++) {
          const p0 = (i / dashes + (this.roadProgress % 1) / dashes) % 1;
          const p1 = Math.min(0.99, p0 + 0.062);
          if (p1 <= p0) continue;
          const x0 = w * 0.5 + Phaser.Math.Linear(hlTop, hlBot, Math.pow(p0, 1.15)) * div;
          const x1 = w * 0.5 + Phaser.Math.Linear(hlTop, hlBot, Math.pow(p1, 1.15)) * div;
          const y0 = this.roadYAt(p0);
          const y1 = this.roadYAt(p1);
          g.lineStyle(1.8 + p0 * 4.2, div < 0 ? 0xfbbf24 : 0xe2e8f0, 0.45 + p0 * 0.45);
          g.lineBetween(x0, y0, x1, y1);
        }
      }

      // Crisp thick road edge curbs + scrolling cat-eye studs
      g.lineStyle(4, 0xf59e0b, 0.92);
      g.lineBetween(tl, hy, bl, h);
      g.lineStyle(4, 0x10b981, 0.92);
      g.lineBetween(tr, hy, br, h);

      const studs = 12;
      for (let i = 0; i < studs; i++) {
        const p = (i / studs + (this.roadProgress % 1) / studs) % 1;
        const y = this.roadYAt(p);
        // Sit studs exactly on the straight edge lines (not the eased lane curve)
        const t = (y - hy) / (h - hy);
        const r = 1.5 + p * 3.8;
        g.fillStyle(0xfde68a, 0.65 + p * 0.35);
        g.fillCircle(Phaser.Math.Linear(tl, bl, t), y, r);
        g.fillStyle(0x6ee7b7, 0.65 + p * 0.35);
        g.fillCircle(Phaser.Math.Linear(tr, br, t), y, r);
      }

      // Overdrive speed lines along both edges when combo >= 3 or boost active
      const fx = this.fxOverlayGfx;
      fx.clear();
      if (this.combo >= 3 || this.boostTimer > 0) {
        const alpha = this.boostTimer > 0 ? 0.58 : 0.34;
        for (let i = 0; i < 10; i++) {
          const p = (i * 0.1 + this.roadProgress * 1.45) % 1;
          const y0 = hy + p * (h - hy);
          const len = 32 + p * 76;
          const edgeOffset = 8 + (i % 3) * 14;
          fx.lineStyle(2 + p * 1.5, i % 2 === 0 ? 0xfbbf24 : 0x6ee7b7, alpha * (1 - p * 0.3));
          fx.lineBetween(edgeOffset, y0, edgeOffset + 6, y0 + len);
          fx.lineBetween(w - edgeOffset, y0, w - edgeOffset - 6, y0 + len);
        }
      }

      // Damage red vignette flash (WCAG gentle fade)
      const vig = this.vignetteGfx;
      vig.clear();
      if (this.hitFlashTimer > 0) {
        const a = Math.min(0.45, this.hitFlashTimer * 1.2);
        vig.fillStyle(0xef4444, a);
        vig.fillRect(0, 0, w, 18);
        vig.fillRect(0, h - 18, w, 18);
        vig.fillRect(0, 0, 18, h);
        vig.fillRect(w - 18, 0, 18, h);
      } else if (this.overdrivePulse > 0) {
        const a = Math.min(0.28, this.overdrivePulse * 0.45);
        vig.fillStyle(0x10b981, a);
        vig.fillRect(0, 0, w, 12);
        vig.fillRect(0, h - 12, w, 12);
        vig.fillRect(0, 0, 12, h);
        vig.fillRect(w - 12, 0, 12, h);
      }
    }

    update(_time: number, deltaMs: number) {
      if (paused || destroyed) return;
      // 100 ms keeps the road in real time down to ~10 fps; at 50 ms a weak phone ran the
      // whole approach in slow motion while the HUD clock still ticked at wall speed.
      const dtReal = Math.min(0.1, deltaMs / 1000);
      const off = juice.step(dtReal, 9, 0.014);
      this.cameras.main.setScroll(off.x, off.y);
      this.cameras.main.setRotation(off.rot);
      if (juice.isFrozen()) return;
      const dt = dtReal;

      const speedMult = this.boostTimer > 0 ? 1.75 : 1 + Math.min(0.55, this.combo * 0.08);
      if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);
      if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      if (this.overdrivePulse > 0) this.overdrivePulse = Math.max(0, this.overdrivePulse - dt);

      this.roadProgress += dt * 4.1 * speedMult;
      this.drawEnvironment();

      // Update scrolling roadside props
      for (const prop of this.props) {
        prop.progress += dt * 0.48 * speedMult;
        if (prop.progress >= 1.06) prop.progress -= 1.06;
        const p = Math.max(0.01, prop.progress);
        const sx = this.shoulderXAt(prop.side, p);
        const sy = this.roadYAt(p);
        prop.obj.setPosition(sx, sy);
        const sc = 0.24 + p * 1.18;
        prop.obj.setScale(sc);
        prop.obj.setDepth(5 + Math.floor(p * 6));
      }

      // Player motion, banking & thruster dust
      const targetX = this.laneXAt(this.lane, 0.85);
      this.playerX = Phaser.Math.Linear(this.playerX, targetX, Math.min(1, dt * 16));
      this.playerY = this.roadYAt(0.85) + Math.sin(this.roadProgress * 5.2) * 3;
      this.tilt = Phaser.Math.Linear(this.tilt, 0, Math.min(1, dt * 10));

      this.player.setPosition(this.playerX, this.playerY);
      this.player.setRotation(this.tilt);

      const flameScale = 0.9 + Math.sin(this.roadProgress * 22) * 0.28 + (this.boostTimer > 0 ? 0.95 : 0);
      this.flameLeft.setScale(1, flameScale);
      this.flameRight.setScale(1, flameScale);

      if (this.riderFrames && this.riderSprite) {
        const idx = pickPoseIndex(this.tilt * 1.8);
        if (idx !== this.riderPose) {
          this.riderPose = idx;
          this.riderSprite.setTexture(this.riderFrames[idx]);
        }
        this.riderSprite.y = -4 + Math.sin(this.roadProgress * 3.1) * 2.5;
      }

      const auraAlpha = this.combo >= 3 || this.boostTimer > 0 ? 0.85 : 0.2;
      this.auraRing.setStrokeStyle(3, this.boostTimer > 0 ? 0xfbbf24 : 0x6ee7b7, auraAlpha);
      this.shieldRing.setStrokeStyle(4, 0xef4444, this.hitFlashTimer > 0 ? Math.min(1, this.hitFlashTimer * 2.2) : 0);

      this.dustTimer -= dt;
      if (this.dustTimer <= 0) {
        this.dustTimer = this.boostTimer > 0 ? 0.04 : 0.085;
        this.spawnDustSpark(this.playerX, this.playerY, this.boostTimer > 0 ? 0xfbbf24 : 0xc2a982);
      }

      if (isBurst && !this.finishing) {
        this.burstElapsed += dt;
        const leftSec = Math.max(0, durationSec - this.burstElapsed);
        if (this.burstLastHudAt < 0 || this.burstElapsed - this.burstLastHudAt >= 0.1) {
          this.burstLastHudAt = this.burstElapsed;
          this.emitHud(
            this.empCharge >= 100
              ? `EMP 就绪！点 ⚡ 震碎路障 · 剩 ${Math.ceil(leftSec)}s`
              : `收集补给冲锋！剩余 ${Math.ceil(leftSec)} 秒`,
            this.empCharge >= 100 ? 'hype' : 'neutral'
          );
        }

        this.burstSpawnTimer -= dt;
        if (this.burstSpawnTimer <= 0) {
          this.spawnBurstRow(0.02, false);
          this.burstSpawnTimer = 0.68 + Math.random() * 0.2;
        }

        const strobeOn = Math.floor(this.roadProgress * 4) % 2 === 0;
        for (let i = this.burstItems.length - 1; i >= 0; i--) {
          const item = this.burstItems[i];
          if (item.resolved) continue;
          item.progress += dt * 0.43 * speedMult;
          const sp = Math.min(1.08, item.progress);
          const sx = this.laneXAt(item.lane, Math.min(1, sp));
          const sy = this.roadYAt(Math.min(1, sp));
          item.obj.setPosition(sx, sy);
          item.obj.setScale(0.36 + Math.min(1, sp) * 0.84);
          item.obj.setDepth(10 + Math.floor(Math.min(1, sp) * 11));
          if (item.coreSpin) item.coreSpin.rotation += dt * 3.5;
          if (item.strobeL && item.strobeR) {
            item.strobeL.setFillStyle(strobeOn ? 0xff3b30 : 0x7f1d1d, 1);
            item.strobeR.setFillStyle(strobeOn ? 0x7f1d1d : 0xff3b30, 1);
          }

          if (sp > 0.77 && sp < 0.94 && item.lane === this.lane) {
            item.resolved = true;
            if (item.kind === 'barrier') {
              this.combo = 0;
              this.hitFlashTimer = 0.36;
              juice.trigger('small');
              callbacks.onSfx('shield');
              this.spawnBurst(sx, sy, 0xef4444, 14);
              this.spawnBurst(sx, sy, 0xf59e0b, 8);
              this.floatText(sx, sy - 24, '擦碰减速!', '#FCA5A5');
              this.tweens.add({ targets: this.playerBody, y: 10, duration: 90, yoyo: true });
              this.emitHud('擦碰路障 · 继续切道收集！', 'bad');
            } else {
              const gain = item.kind === 'crate' ? 2 : 1;
              this.burstHits += gain;
              this.combo += 1;
              this.maxCombo = Math.max(this.maxCombo, this.combo);
              this.score += gain * 60;
              this.empCharge = Math.min(100, this.empCharge + 34);
              this.boostTimer = Math.max(this.boostTimer, item.kind === 'crate' ? 0.62 : 0.25);
              juice.trigger(item.kind === 'crate' ? 'medium' : 'small');
              callbacks.onSfx('crystal');
              this.spawnBurst(sx, sy, item.kind === 'crate' ? 0xf59e0b : 0x10b981, 12);
              const pop = this.combo >= 3
                ? `+${gain} · COMBO ×${this.combo}!`
                : item.kind === 'crate' ? '+2 补给' : '+1 核心';
              this.floatText(sx, sy - 54, pop, item.kind === 'crate' ? '#FDE68A' : '#6EE7B7');
              this.emitHud(
                this.empCharge >= 100 ? 'EMP 冲刺已满！快点击触发！' : `命中 +${gain} · 累计 ${this.burstHits}`,
                this.empCharge >= 100 ? 'hype' : 'good'
              );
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
          this.bonusCrate.obj.setScale(0.38 + sp * 0.85);
          if (sp > 0.77 && sp < 0.95 && this.bonusCrate.lane === this.lane) {
            this.bonusCrate.collected = true;
            this.score += 30;
            callbacks.onSfx('crystal');
            this.spawnBurst(sx, sy, 0xf59e0b, 10);
            this.floatText(sx, sy - 22, '+30 补给', '#FDE68A');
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
        const scale = 0.44 + p * 0.68;

        for (const child of this.gateContainer.list) {
          if (child === this.gateGantryBar) continue;
          const gate = child as Phaser.GameObjects.Container;
          const laneIdx = gate.getData('lane') as number;
          gate.setPosition(this.laneXAt(laneIdx, p), y - 22 * scale);
          gate.setScale(scale);
        }
        if (this.gateGantryBar) {
          const lx = this.laneXAt(0, p) - 60 * scale;
          const rx = this.laneXAt(2, p) + 60 * scale;
          this.gateGantryBar.clear();
          this.gateGantryBar.fillStyle(0x1f2937, 0.95);
          this.gateGantryBar.lineStyle(2, 0xf59e0b, 0.85);
          this.gateGantryBar.fillRect(lx, y - 62 * scale, rx - lx, 9 * scale);
          this.gateGantryBar.strokeRect(lx, y - 62 * scale, rx - lx, 9 * scale);
        }

        if (this.gateProgress >= 0.84) {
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
    backgroundColor: '#231d17',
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
    triggerSpecial() {
      activeScene?.triggerSpecial();
    },
    fire() {
      if (isBurst) activeScene?.triggerSpecial();
      else activeScene?.finishGame();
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
