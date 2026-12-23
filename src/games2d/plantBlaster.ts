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
import { getActorFrames, pickPoseIndex, POSE_COUNT } from '../games3d/turntableActors.ts';

const FONT_STACK =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif';

const POD_COLORS = [0x10b981, 0xf59e0b, 0x93c5fd] as const;

const BG_KEY = 'blaster_outpost_bg';
const TARGET_KEY = 'blaster_target_webp';
const BOSS_KEY = 'blaster_boss_webp';
const AIRDROP_ITEMS = [
  { key: 'blaster_item_medkit', url: './items/medkit.webp', label: '医疗' },
  { key: 'blaster_item_flare', url: './items/flare.webp', label: '信号' },
] as const;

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
  stroke: number,
  alpha = 0.95,
  lineWidth = 2.6
) {
  const hw = w / 2;
  const hh = h / 2;
  g.fillStyle(fill, alpha);
  g.lineStyle(lineWidth, stroke, 1);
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

function buildChamferTexture(
  textures: Phaser.Textures.TextureManager,
  srcKey: string,
  outKey: string,
  size: number,
  cut: number
): boolean {
  if (textures.exists(outKey)) return true;
  if (!textures.exists(srcKey)) return false;
  const srcImg = textures.get(srcKey).getSourceImage() as HTMLImageElement | null;
  if (!srcImg || !srcImg.width) return false;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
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
  ctx.drawImage(srcImg, (size - dw) * 0.5, (size - dh) * 0.45, dw, dh);
  textures.addCanvas(outKey, c);
  return true;
}

type BurstPodKind = 'drone' | 'boss' | 'airdrop';

interface TargetPod {
  lane: 0 | 1 | 2;
  container: Phaser.GameObjects.Container;
  baseX: number;
  y: number;
  phase: number;
  hit: boolean;
  kind: BurstPodKind | 'quiz';
  rotorGlowL?: Phaser.GameObjects.Ellipse;
  rotorGlowR?: Phaser.GameObjects.Ellipse;
  actorSprite?: Phaser.GameObjects.Image;
  actorKeys?: string[];
  actorPose?: number;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  r: number;
  a: number;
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
  const height = Math.max(340, Math.floor(container.clientHeight || 520));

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
    private recoilOffset = 0;

    private bgImage: Phaser.GameObjects.Image | null = null;
    private radarGfx!: Phaser.GameObjects.Graphics;
    private fxGfx!: Phaser.GameObjects.Graphics;
    private turret!: Phaser.GameObjects.Container;
    private barrelGroup!: Phaser.GameObjects.Container;
    private muzzleFlash!: Phaser.GameObjects.Arc;
    private beaconCore!: Phaser.GameObjects.Container;
    private pods: TargetPod[] = [];
    private motes: DustMote[] = [];
    private activeLane: 0 | 1 | 2 = 1;
    private customSkinKey = 'blaster_custom_target';
    private targetTexReady = false;
    private bossTexReady = false;
    private actorKeys: Record<'drone' | 'boss' | 'airdrop', string[] | null> = {
      drone: null,
      boss: null,
      airdrop: null,
    };

    private burstElapsed = 0;
    private burstLastHudAt = -1;
    private burstHits = 0;

    constructor() {
      super('RadarBlasterScene');
    }

    preload() {
      if (!this.textures.exists(BG_KEY)) this.load.image(BG_KEY, './characters/outpost-bg.webp');
      if (!this.textures.exists(TARGET_KEY)) this.load.image(TARGET_KEY, './characters/target.webp');
      if (!this.textures.exists(BOSS_KEY)) this.load.image(BOSS_KEY, './characters/boss.webp');
      for (const item of AIRDROP_ITEMS) {
        if (!this.textures.exists(item.key)) this.load.image(item.key, item.url);
      }
    }

    private laneX(i: number) {
      const w = this.scale.width;
      return w * (0.18 + i * 0.32);
    }

    private turretPos() {
      return { x: this.scale.width * 0.5, y: this.scale.height - 56 };
    }

    private shieldLineY() {
      return this.scale.height - 118;
    }

    private layoutBackdrop() {
      if (!this.bgImage || !this.bgImage.active) return;
      const w = this.scale.width;
      const h = this.scale.height;
      const iw = this.bgImage.width || 1280;
      const ih = this.bgImage.height || 720;
      const scale = Math.max(w / iw, h / ih);
      this.bgImage.setScale(scale);
      this.bgImage.setPosition(w * 0.5, h * 0.5);
    }

    private relayoutActors() {
      this.layoutBackdrop();
      if (this.beaconCore) this.beaconCore.setPosition(48, this.scale.height - 50);
      if (this.turret) {
        const tp = this.turretPos();
        this.turret.setPosition(tp.x, tp.y);
      }
      for (const pod of this.pods) {
        pod.baseX = this.laneX(pod.lane);
        pod.y = Math.min(pod.y, this.shieldLineY() - 62);
      }
    }

    create() {
      activeScene = this;

      if (this.textures.exists(BG_KEY)) {
        this.bgImage = this.add.image(this.scale.width * 0.5, this.scale.height * 0.5, BG_KEY).setDepth(0);
        this.layoutBackdrop();
      }
      this.radarGfx = this.add.graphics().setDepth(2);
      this.fxGfx = this.add.graphics().setDepth(21);

      this.initDustMotes();
      this.createBeaconCore();
      this.createTurret();
      this.prepareTextures();

      this.scale.on('resize', () => this.relayoutActors());

      this.input.keyboard?.on('keydown-ONE', () => this.fireAtLane(0));
      this.input.keyboard?.on('keydown-TWO', () => this.fireAtLane(1));
      this.input.keyboard?.on('keydown-THREE', () => this.fireAtLane(2));
      this.input.keyboard?.on('keydown-LEFT', () => this.aimLane(Math.max(0, this.activeLane - 1) as 0 | 1 | 2));
      this.input.keyboard?.on('keydown-RIGHT', () => this.aimLane(Math.min(2, this.activeLane + 1) as 0 | 1 | 2));
      this.input.keyboard?.on('keydown-SPACE', () => this.fireAtLane(this.activeLane));

      const firstSpawn = () => {
        if (destroyed || this.finishing) return;
        if (isBurst) {
          this.emitHud('防空拦截开始！点射铁隼与赤穹精英母舰', 'hype');
          this.spawnBurstWave();
        } else {
          this.emitHud('点击正确靶标下方的答案板，双管炮台开火拦截', 'neutral');
          this.spawnWave();
        }
      };
      firstSpawn();
      const customTarget = getSkin('target');
      if (customTarget && customTarget.startsWith('data:image/')) return;
      // Baking the 3D actors took ~5 s on a software-WebGL probe, so waiting for them left
      // an empty radar for the whole first question. Show the pods now and redraw this same
      // wave once the frames land, as long as the shot has not been taken yet.
      Promise.all([getActorFrames('drone'), getActorFrames('boss'), getActorFrames('airdrop')]).then(
        (vals) => {
          if (destroyed) return;
          this.registerActorFrames('drone', vals[0]);
          this.registerActorFrames('boss', vals[1]);
          this.registerActorFrames('airdrop', vals[2]);
          if (!isBurst && !this.waveLock && !this.finishing) this.spawnWave();
        }
      );
    }

    private registerActorFrames(kind: 'drone' | 'boss' | 'airdrop', frames: HTMLCanvasElement[] | null) {
      if (!frames || destroyed) return;
      this.actorKeys[kind] = frames.map((c, i) => {
        const k = `blaster3d_${kind}_${i}`;
        if (!this.textures.exists(k)) this.textures.addCanvas(k, c);
        return k;
      });
    }

    private initDustMotes() {
      const w = this.scale.width;
      const h = this.scale.height;
      for (let i = 0; i < 18; i++) {
        this.motes.push({
          x: Math.random() * w,
          y: Math.random() * (h * 0.78),
          vx: 10 + Math.random() * 20,
          r: 1.5 + Math.random() * 2.8,
          a: 0.14 + Math.random() * 0.25,
        });
      }
    }

    private prepareTextures() {
      const customUrl = getSkin('target');
      if (customUrl && customUrl.startsWith('data:image/')) {
        if (this.textures.exists(this.customSkinKey)) this.textures.remove(this.customSkinKey);
        this.textures.once(`addtexture-${this.customSkinKey}`, () => {
          this.targetTexReady = buildChamferTexture(this.textures, this.customSkinKey, `${this.customSkinKey}_c`, 160, 22);
        });
        this.textures.addBase64(this.customSkinKey, customUrl);
      } else {
        this.targetTexReady = buildChamferTexture(this.textures, TARGET_KEY, `${TARGET_KEY}_c`, 160, 22);
        if (!this.targetTexReady) {
          const url = getCharacterPortraitUrl('target');
          this.load.image(TARGET_KEY, url);
          this.load.once(`filecomplete-image-${TARGET_KEY}`, () => {
            this.targetTexReady = buildChamferTexture(this.textures, TARGET_KEY, `${TARGET_KEY}_c`, 160, 22);
          });
          this.load.start();
        }
      }
      this.bossTexReady = buildChamferTexture(this.textures, BOSS_KEY, `${BOSS_KEY}_c`, 176, 24);
    }

    private createBeaconCore() {
      const c = this.add.container(48, this.scale.height - 50).setDepth(12);
      const bg = this.add.circle(0, 0, 24, 0x071a14, 0.85).setStrokeStyle(2, 0x10b981, 0.85);
      const inner = this.add.circle(0, 0, 9, 0xf59e0b, 1);
      const lbl = this.add
        .text(0, 28, 'RADAR', { fontSize: '9px', color: '#6EE7B7', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold' })
        .setOrigin(0.5);
      c.add([bg, inner, lbl]);
      this.beaconCore = c;
    }

    private createTurret() {
      const pos = this.turretPos();
      const c = this.add.container(pos.x, pos.y).setDepth(22);

      // Grounded armored gun emplacement ring
      const plinth = this.add.ellipse(0, 20, 96, 28, 0x000000, 0.52);
      const baseDeck = this.add.graphics();
      drawChamferTarget(baseDeck, 76, 36, 10, 0x1e2631, 0x10b981, 0.98, 2.8);
      baseDeck.y = 8;

      // Twin-barrel recoiling swivel turret group
      this.barrelGroup = this.add.container(0, 0);
      const bLeft = this.add.rectangle(-12, -26, 10, 44, 0x94a3b8, 1).setStrokeStyle(2, 0x0f172a, 1);
      const bRight = this.add.rectangle(12, -26, 10, 44, 0x94a3b8, 1).setStrokeStyle(2, 0x0f172a, 1);
      const tipL = this.add.rectangle(-12, -48, 14, 8, 0xf59e0b, 1);
      const tipR = this.add.rectangle(12, -48, 14, 8, 0xf59e0b, 1);
      const breech = this.add.rectangle(0, -8, 38, 22, 0x334155, 1).setStrokeStyle(2, 0x0f172a, 1);
      this.muzzleFlash = this.add.circle(0, -56, 22, 0xfef08a, 0).setDepth(24);
      this.barrelGroup.add([bLeft, bRight, tipL, tipR, breech, this.muzzleFlash]);

      const housing = this.add.circle(0, 4, 15, 0x161f2c, 1).setStrokeStyle(2.5, 0xf59e0b, 1);
      const optic = this.add.circle(0, 4, 6, 0x10b981, 1).setStrokeStyle(2, 0xfde68a, 1);

      c.add([plinth, baseDeck, this.barrelGroup, housing, optic]);
      this.turret = c;
    }

    private currentQuestion(): ArcadeQuestion | null {
      return questions[this.qIndex] || null;
    }

    private emitHud(
      statusText: string,
      statusTone: 'neutral' | 'good' | 'bad' | 'hype',
      pickedIndex?: 0 | 1 | 2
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
        pickedIndex,
        statusText,
        statusTone,
        speedLabel: this.combo >= 3 ? 'LOCK ×2' : 'TRACKING',
      });
    }

    private buildDroneActor(kind: BurstPodKind | 'quiz', size: number, lane: number): {
      group: Phaser.GameObjects.Container;
      rotorL?: Phaser.GameObjects.Ellipse;
      rotorR?: Phaser.GameObjects.Ellipse;
      actorSprite?: Phaser.GameObjects.Image;
      actorKeys?: string[];
    } {
      const g = this.add.container(0, 0);
      const shadow = this.add.ellipse(0, size * 0.62, size * 0.9, 14, 0x000000, 0.44);
      g.add(shadow);

      const frameKind = kind === 'quiz' ? 'drone' : kind;
      const actorKeys = this.actorKeys[frameKind];
      if (actorKeys) {
        const actorSprite = this.add
          .image(0, 0, actorKeys[Math.floor(POSE_COUNT / 2)])
          .setDisplaySize(size, size);
        g.add(actorSprite);
        return { group: g, actorSprite, actorKeys };
      }

      if (kind === 'airdrop') {
        const lootDef = AIRDROP_ITEMS[Math.floor(Math.random() * AIRDROP_ITEMS.length)];
        // Parachute canopy
        const chute = this.add.graphics();
        chute.fillStyle(0xf59e0b, 0.92);
        chute.lineStyle(2, 0x78350f, 1);
        chute.slice(0, -size * 0.32, size * 0.44, Math.PI, 0, false);
        chute.fillPath();
        chute.strokePath();
        chute.lineStyle(1.4, 0xfde68a, 0.75);
        chute.lineBetween(-size * 0.36, -size * 0.32, -size * 0.2, 0);
        chute.lineBetween(size * 0.36, -size * 0.32, size * 0.2, 0);
        g.add(chute);

        const frame = this.add.graphics();
        drawChamferTarget(frame, size * 0.82, size * 0.82, 10, 0x161d24, 0xf59e0b, 0.96, 3);
        g.add(frame);
        const texOut = `${lootDef.key}_c`;
        if (buildChamferTexture(this.textures, lootDef.key, texOut, 112, 14)) {
          g.add(this.add.image(0, 0, texOut).setDisplaySize(size * 0.7, size * 0.7));
        }
        return { group: g };
      }

      // Twin spinning rotor downwash ellipses
      const isBoss = kind === 'boss';
      const glowColor = isBoss ? 0xf97316 : 0x38bdf8;
      const rotorL = this.add.ellipse(-size * 0.42, size * 0.26, size * 0.34, 9, glowColor, 0.48);
      const rotorR = this.add.ellipse(size * 0.42, size * 0.26, size * 0.34, 9, glowColor, 0.48);
      g.add([rotorL, rotorR]);

      const accent = isBoss ? 0xf59e0b : POD_COLORS[lane];
      const frame = this.add.graphics();
      drawChamferTarget(frame, size + 8, size + 8, 12, 0x0c1218, accent, 0.94, isBoss ? 3.5 : 2.8);
      g.add(frame);

      const useKey = isBoss
        ? (this.bossTexReady ? `${BOSS_KEY}_c` : '')
        : this.textures.exists(`${this.customSkinKey}_c`)
          ? `${this.customSkinKey}_c`
          : (this.targetTexReady ? `${TARGET_KEY}_c` : '');

      if (useKey && this.textures.exists(useKey)) {
        g.add(this.add.image(0, 0, useKey).setDisplaySize(size, size));
      } else {
        const core = this.add.circle(0, 0, size * 0.26, isBoss ? 0xef4444 : 0xf59e0b, 1);
        g.add(core);
      }

      return { group: g, rotorL, rotorR };
    }

    private spawnBurstPod(lane: 0 | 1 | 2) {
      const bx = this.laneX(lane);
      const by = 132 + Math.random() * 80;
      const roll = Math.random();
      const kind: BurstPodKind = roll < 0.22 ? 'boss' : roll < 0.42 ? 'airdrop' : 'drone';
      const has3D = Boolean(this.actorKeys[kind]);
      const droneSize = kind === 'boss'
        ? Math.min(136, Math.max(104, Math.round(this.scale.width * (has3D ? 0.3 : 0.19))))
        : Math.min(104, Math.max(84, Math.round(this.scale.width * (has3D ? 0.22 : 0.165))));

      const c = this.add.container(bx, by).setDepth(14);
      const { group, rotorL, rotorR, actorSprite, actorKeys } = this.buildDroneActor(kind, droneSize, lane);
      c.add(group);

      const tagText = kind === 'boss' ? '赤穹精英 +3' : kind === 'airdrop' ? '补给空投 +2' : '铁隼 +1';
      const tagBg = kind === 'boss' ? '#7C2D12' : kind === 'airdrop' ? '#78350F' : '#064E3B';
      const tagCol = kind === 'boss' ? '#FFEDD5' : kind === 'airdrop' ? '#FEF3C7' : '#D1FAE5';
      const badge = this.add.text(0, droneSize * 0.56 + 6, tagText, {
        fontFamily: FONT_STACK,
        fontSize: '12px',
        fontStyle: 'bold',
        color: tagCol,
        backgroundColor: tagBg,
        padding: { x: 6, y: 2 },
      }).setOrigin(0.5);
      c.add(badge);

      c.setSize(droneSize + 30, droneSize + 44);
      c.setInteractive({ useHandCursor: true });
      c.on('pointerdown', () => this.fireAtLane(lane));
      c.setScale(0.32);
      this.tweens.add({ targets: c, scale: 1, duration: 240, ease: 'Back.easeOut' });

      const pod: TargetPod = {
        lane,
        container: c,
        baseX: bx,
        y: by,
        phase: lane * 2.1 + Math.random(),
        hit: false,
        kind,
        rotorGlowL: rotorL,
        rotorGlowR: rotorR,
        actorSprite,
        actorKeys,
      };
      const idx = this.pods.findIndex((p) => p.lane === lane);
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

      const has3D = Boolean(this.actorKeys.drone);
      const droneSize = has3D
        ? Math.min(112, Math.max(88, Math.round(this.scale.width * 0.24)))
        : Math.min(72, Math.max(58, Math.round(this.scale.width * 0.145)));
      const plateW = Math.min(130, Math.floor(this.scale.width * 0.28));
      const plateH = 56;

      for (let i = 0; i < 3; i++) {
        const lane = i as 0 | 1 | 2;
        const bx = this.laneX(i);
        const by = (has3D ? 152 : 104) + (i === 1 ? -16 : 16);

        const c = this.add.container(bx, by).setDepth(14);
        const { group, rotorL, rotorR, actorSprite, actorKeys } = this.buildDroneActor('quiz', droneSize, i);
        group.y = has3D ? -30 : -24;

        const plate = this.add.container(0, droneSize * 0.5 + 14);
        const col = POD_COLORS[i];
        const body = this.add.graphics();
        drawChamferTarget(body, plateW, plateH, 9, 0x0f151d, col, 0.97, 2.8);
        const capTop = this.add.rectangle(0, -plateH / 2 + 4, plateW - 22, 4, col, 0.95);
        const keyBadge = this.add
          .text(-plateW / 2 + 13, -plateH / 2 + 15, `0${i + 1}`, {
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#FDE68A',
          })
          .setOrigin(0.5);

        const labelText = q.choices[i] || '';
        const fs = fitPodFont(labelText);
        const txt = this.add
          .text(0, 5, labelText, {
            fontFamily: FONT_STACK,
            fontSize: `${fs}px`,
            fontStyle: 'bold',
            color: '#F8FAFC',
            align: 'center',
            wordWrap: { width: plateW - 14, useAdvancedWrap: true },
          })
          .setOrigin(0.5);
        plate.add([body, capTop, keyBadge, txt]);

        c.add([group, plate]);
        c.setSize(Math.max(droneSize, plateW) + 12, droneSize + plateH + 24);
        c.setInteractive({ useHandCursor: true });
        c.on('pointerdown', () => this.fireAtLane(lane));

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
          kind: 'quiz',
          rotorGlowL: rotorL,
          rotorGlowR: rotorR,
          actorSprite,
          actorKeys,
        });
      }

      this.emitHud(`第 ${this.qIndex + 1}/${questions.length} 波 · 击落携带正确答案的铁隼`, 'neutral');
    }

    public aimLane(lane: 0 | 1 | 2) {
      this.activeLane = lane;
      const pod = this.pods.find((p) => p.lane === lane);
      if (pod && this.turret) {
        const tp = this.turretPos();
        const angle = Math.atan2(pod.container.y - tp.y, pod.container.x - tp.x) + Math.PI / 2;
        this.barrelGroup.setRotation(angle);
      }
    }

    private fireLaserFX(targetX: number, targetY: number, color: number) {
      const tp = this.turretPos();
      const angle = Math.atan2(targetY - tp.y, targetX - tp.x) + Math.PI / 2;
      this.barrelGroup.setRotation(angle);
      this.recoilOffset = 10;

      // Bright amber muzzle flash at barrel tips
      const mx = tp.x + Math.sin(angle) * 48;
      const my = tp.y - Math.cos(angle) * 48;
      const flash = this.add.circle(mx, my, 22, 0xfef08a, 0.95).setDepth(24);
      this.tweens.add({
        targets: flash,
        scale: 1.9,
        alpha: 0,
        duration: 130,
        onComplete: () => flash.destroy(),
      });

      // Multi-layer thick glowing laser beam slicing straight into drone
      const beam = this.add.graphics().setDepth(20);
      beam.lineStyle(18, color, 0.25);
      beam.lineBetween(mx, my, targetX, targetY);
      beam.lineStyle(8, color, 0.85);
      beam.lineBetween(mx, my, targetX, targetY);
      beam.lineStyle(3, 0xffffff, 1);
      beam.lineBetween(mx, my, targetX, targetY);
      this.tweens.add({
        targets: beam,
        alpha: 0,
        duration: 180,
        onComplete: () => beam.destroy(),
      });

      this.muzzleFlash.setAlpha(0.9);
      this.tweens.add({ targets: this.muzzleFlash, alpha: 0, duration: 110 });
    }

    public fireAtLane(lane: 0 | 1 | 2) {
      if (this.finishing || paused || destroyed) return;
      if (!isBurst && this.waveLock) return;
      const pod = this.pods.find((p) => p.lane === lane && !p.hit);
      if (!pod) return;

      const targetX = pod.container.x;
      const targetY = pod.container.y;

      if (isBurst) {
        pod.hit = true;
        this.activeLane = lane;
        const isBoss = pod.kind === 'boss';
        const isAirdrop = pod.kind === 'airdrop';
        const laserCol = isBoss ? 0xf97316 : isAirdrop ? 0xfbbf24 : 0x10b981;
        this.fireLaserFX(targetX, targetY, laserCol);
        callbacks.onSfx('fire');

        const gain = isBoss ? 3 : isAirdrop ? 2 : 1;
        this.burstHits += gain;
        this.combo += 1;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.score += gain * 75;

        // Expanding explosion shockwave ring + metallic debris
        const wave = this.add.circle(targetX, targetY, 14, laserCol, 0.22).setStrokeStyle(4, 0xfde68a, 1).setDepth(23);
        this.tweens.add({ targets: wave, scale: isBoss ? 6 : 4.2, alpha: 0, duration: 300, onComplete: () => wave.destroy() });
        this.spawnBurst(targetX, targetY, laserCol, isBoss ? 22 : 14);
        this.spawnBurst(targetX, targetY, 0xfde68a, isBoss ? 12 : 6);
        const popLabel = isBoss ? '+3 赤穹精英!' : isAirdrop ? '+2 空投补给!' : '+1 击落';
        this.floatText(targetX, targetY - 18, this.combo >= 4 ? `${popLabel} ×${this.combo}` : popLabel, isBoss ? '#FFEDD5' : isAirdrop ? '#FEF3C7' : '#6EE7B7');
        juice.trigger(isBoss ? 'large' : isAirdrop ? 'medium' : 'small');
        callbacks.onSfx(isBoss || this.combo >= 3 ? 'combo' : 'gate_ok', this.combo);

        this.tweens.add({
          targets: pod.container,
          scale: 1.4,
          alpha: 0,
          duration: 150,
          onComplete: () => pod.container.destroy(true),
        });
        this.emitHud(`击落 +${gain} · 累计 ${this.burstHits}`, isBoss ? 'hype' : 'good');
        this.time.delayedCall(260, () => {
          if (!destroyed && !this.finishing) this.spawnBurstPod(lane);
        });
        return;
      }

      const q = this.currentQuestion();
      if (!q) return;

      this.waveLock = true;
      this.activeLane = lane;
      this.fireLaserFX(targetX, targetY, this.combo >= 2 ? 0xf59e0b : 0x10b981);
      callbacks.onSfx('fire');
      this.time.delayedCall(120, () => this.handlePodHit(pod, q));
    }

    private spawnBurst(x: number, y: number, color: number, count: number) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const dist = 55 + Math.random() * 135;
        const sz = 4 + Math.random() * 6;
        const p = this.add.rectangle(x, y, sz, sz, color, 1).setDepth(26);
        p.setRotation(Math.random() * Math.PI);
        this.tweens.add({
          targets: p,
          x: x + Math.cos(ang) * dist,
          y: y + Math.sin(ang) * dist,
          alpha: 0,
          scale: 0.2,
          rotation: p.rotation + 4,
          duration: 400 + Math.random() * 180,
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
          stroke: '#07120E',
          strokeThickness: 5,
        })
        .setOrigin(0.5)
        .setDepth(32);
      this.tweens.add({
        targets: t,
        y: y - 54,
        alpha: 0,
        scale: 1.15,
        duration: 700,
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

        const wave = this.add.circle(x, y, 16, 0x10b981, 0.2).setStrokeStyle(4, 0xf59e0b, 1).setDepth(23);
        this.tweens.add({ targets: wave, scale: 5.5, alpha: 0, duration: 380, onComplete: () => wave.destroy() });

        this.spawnBurst(x, y, 0x10b981, 16);
        this.spawnBurst(x, y, 0xf59e0b, 12);
        this.floatText(x, y - 20, `+${pts} 拦截`, '#6EE7B7');
        juice.trigger(this.combo >= 3 ? 'large' : 'medium');
        this.tweens.add({ targets: this.turret, scaleX: 1.12, scaleY: 0.92, duration: 90, yoyo: true });

        this.tweens.add({
          targets: pod.container,
          scale: 1.38,
          alpha: 0,
          duration: 220,
          onComplete: () => pod.container.destroy(true),
        });

        callbacks.onSfx(this.combo >= 3 ? 'combo' : 'gate_ok', this.combo);
        callbacks.onNpcReact(
          this.combo >= 3 ? 'hype' : 'proud',
          this.combo >= 3 ? `${this.combo} 连拦截成功！雷达扇区完全净空！` : '高精度拦截命中！目标已清除！',
          this.combo >= 3 ? `${this.combo}连击` : '拦截成功'
        );
        this.emitHud(this.combo >= 3 ? `${this.combo}连击拦截！+${pts}` : `精准拦截！+${pts}`, this.combo >= 3 ? 'hype' : 'good');

        this.time.delayedCall(CORRECT_HOLD_MS, () => {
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
        const holdMs = teachHoldMs(q);
        this.spawnBurst(x, y, 0xef4444, 12);
        this.floatText(x, y - 20, '偏转!', '#FCA5A5');
        this.tweens.add({ targets: pod.container, x: pod.container.x + 12, yoyo: true, repeat: 3, duration: 48 });
        this.markCorrectPod(q, holdMs);
        callbacks.onSfx('gate_bad');
        callbacks.onNpcReact('shock', `护甲偏转！正确拦截靶标是「${q.answer}」！`, '重新锁定');
        this.emitHud(`偏转 · 正确靶标是「${q.answer}」`, 'bad', pod.lane);

        this.time.delayedCall(holdMs, () => {
          if (destroyed || this.finishing) return;
          this.qIndex += 1;
          if (this.qIndex >= questions.length) this.finishGame();
          else this.spawnWave();
        });
      }
    }

    // The shot drone blows up where it stood, so a label floating there reads as belonging to
    // the wrong answer. Ring the pod that actually carried it and keep the ring for the hold.
    private markCorrectPod(q: ArcadeQuestion, holdMs: number) {
      const right = this.pods.find((p) => p.lane === q.correctIndex && !p.hit);
      if (!right) return;
      const ring = this.add
        .circle(0, 6, Math.max(48, right.container.height * 0.48), 0x10b981, 0.14)
        .setStrokeStyle(5, 0x6ee7b7, 0.95);
      // Under the plate, not above the pod: the centre pod sits high enough that a label
      // over its head lands behind the HTML status toast.
      const tag = this.add
        .text(0, right.container.height / 2 + 14, `正解 ${teachLabel(q)}`, {
          fontFamily: FONT_STACK,
          fontSize: '17px',
          fontStyle: 'bold',
          color: '#6EE7B7',
          backgroundColor: '#052E22',
          padding: { x: 7, y: 3 },
        })
        .setOrigin(0.5);
      right.container.add([ring, tag]);
      this.tweens.add({
        targets: ring,
        scale: 1.3,
        alpha: 0,
        duration: 460,
        repeat: Math.max(1, Math.round(holdMs / 460)) - 1,
        ease: 'Sine.easeOut',
      });
      this.tweens.add({
        targets: tag,
        alpha: 0.4,
        duration: 420,
        yoyo: true,
        repeat: Math.max(1, Math.round(holdMs / 840)) - 1,
      });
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

      // Moody dusk storm-radar tint over photorealistic outpost compound (keeps buildings clearly visible!)
      if (!this.bgImage) {
        g.fillStyle(0x0c1a16, 1);
        g.fillRect(0, 0, w, h);
      } else {
        g.fillStyle(0x071512, 0.42);
        g.fillRect(0, 0, w, h);
      }

      // Distant sweeping spotlight cones from outpost compound
      const coneA = Math.sin(this.elapsed * 0.7) * 0.14;
      g.fillStyle(0xfef3c7, 0.08);
      g.beginPath();
      g.moveTo(w * 0.15, h * 0.74);
      g.lineTo(w * (0.28 + coneA), 0);
      g.lineTo(w * (0.46 + coneA), 0);
      g.closePath();
      g.fillPath();

      g.beginPath();
      g.moveTo(w * 0.85, h * 0.74);
      g.lineTo(w * (0.56 - coneA), 0);
      g.lineTo(w * (0.74 - coneA), 0);
      g.closePath();
      g.fillPath();

      // Atmospheric drifting dust motes
      for (const m of this.motes) {
        g.fillStyle(0xfde68a, m.a);
        g.fillCircle(m.x, m.y, m.r);
      }

      // Low-opacity concentric radar range arcs centered on turret
      const maxR = Math.max(w, h) * 0.88;
      g.lineStyle(1.3, 0x34d399, 0.22);
      for (const f of [0.24, 0.48, 0.72, 0.96]) {
        g.strokeCircle(tp.x, tp.y, maxR * f);
      }

      // Sweeping emerald radar fan
      const sweep = -Math.PI + ((this.elapsed * 0.72) % 1) * Math.PI;
      g.fillStyle(0x10b981, 0.11);
      g.beginPath();
      g.moveTo(tp.x, tp.y);
      g.arc(tp.x, tp.y, maxR, sweep - 0.34, sweep);
      g.closePath();
      g.fillPath();
      g.lineStyle(2, 0x6ee7b7, 0.58);
      g.lineBetween(tp.x, tp.y, tp.x + Math.cos(sweep) * maxR, tp.y + Math.sin(sweep) * maxR);

      // Perimeter fortified barricade line
      g.fillStyle(0x0b1116, 0.58);
      g.fillRect(0, sy, w, h - sy);
      g.lineStyle(3.5, this.shieldFlash > 0 ? 0xef4444 : 0x10b981, 0.92);
      g.lineBetween(10, sy, w - 10, sy);
      for (let x = 28; x < w - 18; x += 52) {
        g.fillStyle(this.shieldFlash > 0 ? 0xef4444 : 0xf59e0b, 0.78);
        g.fillRect(x - 12, sy - 4, 24, 7);
      }

      // Live amber crosshair lock brackets + targeting sightline on active pod
      const fx = this.fxGfx;
      fx.clear();
      const targetPod = this.pods.find((p) => p.lane === this.activeLane && !p.hit) || this.pods[0];
      if (targetPod) {
        const tx = targetPod.container.x;
        const ty = targetPod.container.y;
        const segs = 12;
        fx.lineStyle(2, 0xfbbf24, 0.65);
        for (let s = 0; s < segs; s += 2) {
          const t0 = s / segs;
          const t1 = (s + 1) / segs;
          fx.lineBetween(
            Phaser.Math.Linear(tp.x, tx, t0),
            Phaser.Math.Linear(tp.y - 26, ty, t0),
            Phaser.Math.Linear(tp.x, tx, t1),
            Phaser.Math.Linear(tp.y - 26, ty, t1)
          );
        }
        // Pulsing corner lock brackets
        const r = 46 + Math.sin(this.elapsed * 8) * 3;
        const b = 12;
        fx.lineStyle(3, 0xfbbf24, 0.92);
        fx.lineBetween(tx - r, ty - r, tx - r + b, ty - r);
        fx.lineBetween(tx - r, ty - r, tx - r, ty - r + b);
        fx.lineBetween(tx + r, ty - r, tx + r - b, ty - r);
        fx.lineBetween(tx + r, ty - r, tx + r, ty - r + b);
        fx.lineBetween(tx - r, ty + r, tx - r + b, ty + r);
        fx.lineBetween(tx - r, ty + r, tx - r, ty + r - b);
        fx.lineBetween(tx + r, ty + r, tx + r - b, ty + r);
        fx.lineBetween(tx + r, ty + r, tx + r, ty + r - b);
      }
    }

    update(_time: number, deltaMs: number) {
      if (paused || destroyed) return;
      // 100 ms floor: below ~10 fps the drones and radar sweep used to crawl in slow motion.
      const dtReal = Math.min(0.1, deltaMs / 1000);
      const off = juice.step(dtReal, 9, 0.012);
      this.cameras.main.setScroll(off.x, off.y);
      this.cameras.main.setRotation(off.rot);
      if (juice.isFrozen()) return;
      const dt = dtReal;
      this.elapsed += dt;
      if (this.shieldFlash > 0) this.shieldFlash = Math.max(0, this.shieldFlash - dt);

      // Move atmospheric dust motes
      const w = this.scale.width;
      for (const m of this.motes) {
        m.x += m.vx * dt;
        if (m.x > w + 10) m.x = -10;
      }

      // Turret barrel recoil recovery
      if (this.recoilOffset > 0.1) {
        this.recoilOffset = Phaser.Math.Linear(this.recoilOffset, 0, Math.min(1, dt * 18));
        this.barrelGroup.y = this.recoilOffset;
      } else {
        this.barrelGroup.y = 0;
      }

      this.drawArena();
      this.beaconCore.setScale(1 + Math.sin(this.elapsed * 3.4) * 0.06);

      if (isBurst && !this.finishing) {
        this.burstElapsed += dt;
        const leftSec = Math.max(0, durationSec - this.burstElapsed);
        if (this.burstLastHudAt < 0 || this.burstElapsed - this.burstLastHudAt >= 0.1) {
          this.burstLastHudAt = this.burstElapsed;
          this.emitHud(`点射铁隼与赤穹精英！剩余 ${Math.ceil(leftSec)} 秒`, 'neutral');
        }
        if (this.burstElapsed >= durationSec) {
          this.finishGame();
          return;
        }
      }

      const maxDropY = this.shieldLineY() - 62;
      for (const pod of this.pods) {
        if (pod.hit) continue;
        if (!this.waveLock || isBurst) {
          pod.y += dt * (pod.kind === 'airdrop' ? 28 : isBurst ? 20 : 12);
          if (isBurst && pod.y >= maxDropY) {
            this.spawnBurstPod(pod.lane);
            continue;
          }
          pod.y = Math.min(maxDropY, pod.y);
        }
        const swayAmp = Math.min(10, Math.max(4, this.scale.width * 0.018));
        const sway = Math.sin(this.elapsed * 2.1 + pod.phase) * swayAmp;
        const bob = Math.sin(this.elapsed * 4.2 + pod.phase) * 4;
        pod.container.setPosition(pod.baseX + sway, pod.y + bob);

        // Animate rotor downwash ellipses
        if (pod.rotorGlowL && pod.rotorGlowR) {
          const pulse = 0.72 + Math.sin(this.elapsed * 34 + pod.phase) * 0.28;
          pod.rotorGlowL.setScale(pulse, 1);
          pod.rotorGlowR.setScale(pulse, 1);
        }
        // Bank the 3D drone body with its sway
        if (pod.actorSprite && pod.actorKeys) {
          const idx = pickPoseIndex(Math.cos(this.elapsed * 2.1 + pod.phase) * 0.45);
          if (idx !== pod.actorPose) {
            pod.actorPose = idx;
            pod.actorSprite.setTexture(pod.actorKeys[idx]);
          }
        }
      }
    }
  }

  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent: container,
    width,
    height,
    backgroundColor: '#12181d',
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
