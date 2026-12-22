import * as THREE from 'three';
import { createJuice } from '../arena/juice.ts';
import { computeArcadeResult } from '../games/adapter.ts';
import type {
  ArcadeController,
  ArcadeLaunchOptions,
  ArcadeQuestion,
} from '../games/types.ts';

const LANE_X = [-3.1, 0, 3.1] as const;
const LANE_HEX = [0x38bdf8, 0xa855f7, 0xfacc15] as const;
const LANE_CSS = ['#38bdf8', '#c084fc', '#fde047'] as const;

const FONT_STACK =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif';

function detectWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

function makeGateLabelTexture(text: string, laneIndex: number): THREE.CanvasTexture {
  const cw = 512;
  const ch = 256;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;

  const accent = LANE_CSS[laneIndex] || '#38bdf8';

  // High-contrast dark obsidian rounded card
  ctx.fillStyle = 'rgba(7, 13, 28, 0.94)';
  ctx.beginPath();
  ctx.roundRect(10, 10, cw - 20, ch - 20, 34);
  ctx.fill();

  // Crisp glowing border
  ctx.strokeStyle = accent;
  ctx.lineWidth = 10;
  ctx.stroke();

  // Inner top bar highlight
  ctx.fillStyle = accent;
  ctx.fillRect(34, 24, cw - 68, 10);

  // Lane index badge
  ctx.fillStyle = accent;
  ctx.font = `900 32px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`0${laneIndex + 1}`, 34, 46);

  // Auto-sized crisp answer text (CJK/Math/English safe!)
  const chars = [...text];
  let fontSize = 86;
  if (chars.length > 2) fontSize = 68;
  if (chars.length > 4) fontSize = 54;
  if (chars.length > 7) fontSize = 42;
  if (chars.length > 10) fontSize = 34;

  ctx.fillStyle = '#f8fafc';
  ctx.font = `900 ${fontSize}px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Wrap into 2 lines if long
  if (chars.length > 8) {
    const mid = Math.ceil(chars.length / 2);
    const l1 = chars.slice(0, mid).join('');
    const l2 = chars.slice(mid).join('');
    ctx.fillText(l1, cw / 2, ch * 0.44);
    ctx.fillText(l2, cw / 2, ch * 0.7);
  } else {
    ctx.fillText(text, cw / 2, ch * 0.56);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeFloorGridTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#070c1e';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 8; i++) {
    const p = (i / 8) * 512;
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
  }

  // Highlight lane divider lines
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.85)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(170, 0);
  ctx.lineTo(170, 512);
  ctx.moveTo(342, 0);
  ctx.lineTo(342, 512);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface ShardParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

export function mountNeonRush3D(options: ArcadeLaunchOptions): ArcadeController {
  const { container, questions, subject, unitId, unitLabel, accessibility, callbacks } = options;
  const juice = createJuice(accessibility);

  if (!detectWebGL()) {
    const fallback = document.createElement('div');
    fallback.className = 'arcade-fallback-box';
    fallback.innerHTML = `
      <div style="font-size:38px;">🛠️</div>
      <h3 style="margin:0;">当前设备不支持 3D WebGL</h3>
      <p style="margin:0;color:#cbd5e1;font-size:13.5px;">已为你保护性拦截，可以返回选择 2D 蛋仔跑酷或量子炮台畅玩！</p>
    `;
    container.appendChild(fallback);
    callbacks.onError?.(new Error('WebGL not supported'));
    return {
      destroy() {
        fallback.remove();
      },
    };
  }

  const startedAt = performance.now();
  let destroyed = false;
  let paused = false;
  let finishing = false;
  let rafId = 0;

  // Game state
  let qIndex = 0;
  let score = 0;
  let combo = 0;
  let maxCombo = 0;
  let correct = 0;
  let wrong = 0;
  let shield = 3;
  const maxShield = 3;
  let lane: 0 | 1 | 2 = 1;
  let boostTimer = 0;
  let shieldFlash = 0;
  let shakeTimer = 0;
  let gateLock = false;
  let gateZ = -58;
  let crystalZ = -28;
  let crystalLane: 0 | 1 | 2 = 1;
  let crystalActive = true;
  let nextWaveTimer = 0;

  const width = Math.max(300, Math.floor(container.clientWidth || 412));
  const height = Math.max(320, Math.floor(container.clientHeight || 420));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050816);
  scene.fog = new THREE.FogExp2(0x090b24, 0.0175);

  const camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 180);
  camera.position.set(0, 4.35, 9.6);
  camera.lookAt(0, 1.35, -16);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'default',
    alpha: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.domElement.style.touchAction = 'none';
  renderer.domElement.setAttribute('data-engine', 'three-webgl-3d');
  container.appendChild(renderer.domElement);

  // Lighting
  const ambient = new THREE.AmbientLight(0x88b4ff, 0.9);
  scene.add(ambient);
  const keyLight = new THREE.DirectionalLight(0xe0f2fe, 1.7);
  keyLight.position.set(6, 14, 10);
  scene.add(keyLight);
  const rimMagenta = new THREE.PointLight(0xf472b6, 28, 36);
  rimMagenta.position.set(-7, 5, -10);
  scene.add(rimMagenta);
  const rimCyan = new THREE.PointLight(0x38bdf8, 28, 36);
  rimCyan.position.set(7, 5, -10);
  scene.add(rimCyan);

  // Starfield dome
  const starGeo = new THREE.BufferGeometry();
  const starCount = 480;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 140;
    starPos[i * 3 + 1] = 4 + Math.random() * 55;
    starPos[i * 3 + 2] = -Math.random() * 140 + 15;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.45, transparent: true, opacity: 0.85 });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Glowing highway floor
  const floorTex = makeFloorGridTexture();
  const floorGeo = new THREE.PlaneGeometry(11.4, 150);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.45,
    metalness: 0.35,
    emissive: new THREE.Color(0x0c4a6e),
    emissiveIntensity: 0.55,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -56);
  scene.add(floor);

  // Side neon curb rails
  const railGeo = new THREE.BoxGeometry(0.24, 0.35, 150);
  const railMatL = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const railMatR = new THREE.MeshBasicMaterial({ color: 0xf472b6 });
  const railL = new THREE.Mesh(railGeo, railMatL);
  railL.position.set(-5.7, 0.18, -56);
  const railR = new THREE.Mesh(railGeo, railMatR);
  railR.position.set(5.7, 0.18, -56);
  scene.add(railL, railR);

  // Towering angled light pillars
  const pillarGroup = new THREE.Group();
  const pillarGeo = new THREE.BoxGeometry(0.32, 9.5, 0.32);
  const pillars: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const z = -i * 11;
    const matL = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x38bdf8 : 0xa855f7 });
    const matR = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xf472b6 : 0x38bdf8 });
    const pl = new THREE.Mesh(pillarGeo, matL);
    pl.position.set(-6.9, 4.2, z);
    pl.rotation.z = -0.22;
    const pr = new THREE.Mesh(pillarGeo, matR);
    pr.position.set(6.9, 4.2, z);
    pr.rotation.z = 0.22;
    pillarGroup.add(pl, pr);
    pillars.push(pl, pr);
  }
  scene.add(pillarGroup);

  // Sleek 3D metallic hover-racer
  const ship = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.78,
    roughness: 0.2,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.22,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    metalness: 0.6,
    roughness: 0.25,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.9,
    roughness: 0.08,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.7,
  });

  const noseGeo = new THREE.ConeGeometry(0.68, 2.5, 6);
  const nose = new THREE.Mesh(noseGeo, hullMat);
  nose.rotation.x = -Math.PI / 2;
  nose.scale.set(1.1, 1, 0.55);
  nose.position.set(0, 0.65, -0.35);
  ship.add(nose);

  const canopyGeo = new THREE.SphereGeometry(0.46, 16, 12);
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.scale.set(0.9, 0.62, 1.55);
  canopy.position.set(0, 0.95, 0.05);
  ship.add(canopy);

  const wingGeo = new THREE.BoxGeometry(2.55, 0.14, 1.15);
  const wing = new THREE.Mesh(wingGeo, wingMat);
  wing.position.set(0, 0.54, 0.45);
  ship.add(wing);

  const finGeo = new THREE.BoxGeometry(0.14, 0.68, 0.75);
  const finL = new THREE.Mesh(finGeo, new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
  finL.position.set(-1.22, 0.78, 0.55);
  finL.rotation.z = 0.28;
  const finR = new THREE.Mesh(finGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  finR.position.set(1.22, 0.78, 0.55);
  finR.rotation.z = -0.28;
  ship.add(finL, finR);

  // Twin glowing thrusters
  const thrustGeo = new THREE.ConeGeometry(0.24, 1.1, 10);
  const thrustMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  const thrustL = new THREE.Mesh(thrustGeo, thrustMat);
  thrustL.rotation.x = Math.PI / 2;
  thrustL.position.set(-0.45, 0.58, 1.38);
  const thrustR = new THREE.Mesh(thrustGeo, thrustMat);
  thrustR.rotation.x = Math.PI / 2;
  thrustR.position.set(0.45, 0.58, 1.38);
  ship.add(thrustL, thrustR);

  // Hex shield flash dome
  const shieldGeo = new THREE.SphereGeometry(1.75, 16, 12);
  const shieldMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    wireframe: true,
    transparent: true,
    opacity: 0,
  });
  const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
  shieldMesh.position.set(0, 0.7, 0.15);
  ship.add(shieldMesh);

  ship.position.set(0, 0.15, 2.8);
  scene.add(ship);

  // Collectible spinning 3D energy crystal
  const crystalGeo = new THREE.OctahedronGeometry(0.55, 0);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
    metalness: 0.7,
    roughness: 0.15,
  });
  const crystal = new THREE.Mesh(crystalGeo, crystalMat);
  crystal.position.set(0, 1.25, crystalZ);
  scene.add(crystal);

  // Gate group container
  const gatesGroup = new THREE.Group();
  scene.add(gatesGroup);
  const activeGateTextures: THREE.CanvasTexture[] = [];
  const shards: ShardParticle[] = [];

  function clearGates() {
    while (gatesGroup.children.length > 0) {
      const child = gatesGroup.children[0];
      gatesGroup.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
          else m.material.dispose();
        }
      });
    }
    for (const tex of activeGateTextures) tex.dispose();
    activeGateTextures.length = 0;
  }

  function currentQuestion(): ArcadeQuestion | null {
    return questions[qIndex] || null;
  }

  function emitHud(statusText: string, statusTone: 'neutral' | 'good' | 'bad' | 'hype') {
    callbacks.onHudUpdate({
      index: Math.min(qIndex + 1, questions.length),
      total: questions.length,
      score,
      combo,
      maxCombo,
      correct,
      wrong,
      shield,
      maxShield,
      question: currentQuestion(),
      statusText,
      statusTone,
      speedLabel: boostTimer > 0 ? 'WARP ×2' : `${320 + combo * 45} km/h`,
    });
  }

  function spawnGateWave() {
    clearGates();
    const q = currentQuestion();
    if (!q) {
      finishGame();
      return;
    }

    gateZ = -40;
    gateLock = false;

    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group();
      const x = LANE_X[i];
      const hex = LANE_HEX[i];

      const pillarMat = new THREE.MeshBasicMaterial({ color: hex });
      const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 0.25), pillarMat);
      leftPillar.position.set(-1.32, 1.6, 0);
      const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 0.25), pillarMat);
      rightPillar.position.set(1.32, 1.6, 0);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.2, 0.28), pillarMat);
      topBar.position.set(0, 3.22, 0);

      // Translucent portal glow curtain
      const curtain = new THREE.Mesh(
        new THREE.PlaneGeometry(2.5, 3.0),
        new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
        })
      );
      curtain.position.set(0, 1.55, 0.05);

      // Crisp high-DPI CanvasTexture answer label
      const labelTex = makeGateLabelTexture(q.choices[i] || '', i);
      activeGateTextures.push(labelTex);
      const labelPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(2.75, 1.48),
        new THREE.MeshBasicMaterial({
          map: labelTex,
          transparent: true,
          side: THREE.DoubleSide,
        })
      );
      labelPlane.position.set(0, 2.08, 0.14);

      g.add(curtain, leftPillar, rightPillar, topBar, labelPlane);
      g.position.set(x, 0, 0);
      gatesGroup.add(g);
    }

    gatesGroup.position.z = gateZ;

    crystalLane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
    crystalZ = -24;
    crystalActive = true;
    crystal.visible = true;
    crystal.position.set(LANE_X[crystalLane], 1.25, crystalZ);

    emitHud(`第 ${qIndex + 1}/${questions.length} 关 · 穿过正确 3D 全息门`, 'neutral');
  }

  function spawnPrismBurst(x: number, y: number, z: number, colorHex: number, count: number) {
    for (let i = 0; i < count; i++) {
      const geo = new THREE.OctahedronGeometry(0.18 + Math.random() * 0.22, 0);
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      scene.add(mesh);
      shards.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 14,
          2 + Math.random() * 10,
          (Math.random() - 0.2) * 12
        ),
        life: 0.75 + Math.random() * 0.35,
      });
    }
  }

  function resolveGate() {
    if (gateLock || finishing) return;
    gateLock = true;
    const q = currentQuestion();
    if (!q) return;

    const hitX = LANE_X[lane];
    if (lane === q.correctIndex) {
      correct += 1;
      combo += 1;
      maxCombo = Math.max(maxCombo, combo);
      const pts = 150 + combo * 40;
      score += pts;
      boostTimer = 0.85;
      juice.trigger(combo >= 3 ? 'large' : 'medium');

      spawnPrismBurst(hitX, 1.8, 2.2, 0x34d399, 20);
      spawnPrismBurst(hitX, 2.2, 2.2, 0xfde047, 12);
      callbacks.onSfx(combo >= 3 ? 'combo' : 'gate_ok', combo);
      callbacks.onSfx('boost');
      callbacks.onNpcReact(
        combo >= 3 ? 'hype' : 'proud',
        combo >= 3
          ? `3D ${combo} 连穿门！超空间曲速全开！`
          : '漂亮！立体全息门直接撞碎！',
        combo >= 3 ? `曲速 ${combo}连!` : '穿门成功!'
      );
      emitHud(
        combo >= 3 ? `🚀 ${combo}连击曲速穿门！+${pts}` : `✅ 穿门成功！+${pts}`,
        combo >= 3 ? 'hype' : 'good'
      );
    } else {
      wrong += 1;
      combo = 0;
      shield = Math.max(1, shield - 1);
      const fx = juice.trigger('medium');
      shieldFlash = fx.allowFlash ? 0.45 : 0;

      spawnPrismBurst(hitX, 1.4, 2.2, 0xfb7185, 16);
      callbacks.onSfx('gate_bad');
      callbacks.onNpcReact(
        'shock',
        `六边护盾接住啦！正确光门答案是「${q.answer}」！`,
        '护盾闪光'
      );
      emitHud(`护盾弹开～正确答案是「${q.answer}」`, 'bad');
    }

    clearGates();
    nextWaveTimer = 0.65;
  }

  function finishGame() {
    if (finishing) return;
    finishing = true;
    callbacks.onSfx('finish');
    const res = computeArcadeResult({
      gameId: 'neon_rush_3d',
      score,
      correct,
      wrong,
      total: questions.length,
      maxCombo,
      durationSec: (performance.now() - startedAt) / 1000,
      subject,
      unitId,
      unitLabel,
    });
    callbacks.onNpcReact(
      res.accuracy >= 80 ? 'hype' : 'proud',
      `3D 光速通关！${res.tier} 级战绩，${res.correct}/${res.total} 门穿破！`,
      '3D 结算'
    );
    callbacks.onComplete(res);
  }

  function setLane(next: 0 | 1 | 2) {
    if (finishing || paused || destroyed) return;
    if (next !== lane) {
      lane = next;
      callbacks.onSfx('lane');
    }
  }

  function moveLane(delta: -1 | 1) {
    const next = Math.max(0, Math.min(2, lane + delta)) as 0 | 1 | 2;
    setLane(next);
  }

  // Controls: keyboard + touch swipe + click left/mid/right
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      moveLane(-1);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      moveLane(1);
    }
  };
  window.addEventListener('keydown', onKeyDown);

  let pointerStartX = 0;
  const onPointerDown = (e: PointerEvent) => {
    pointerStartX = e.clientX;
  };
  const onPointerUp = (e: PointerEvent) => {
    const dx = e.clientX - pointerStartX;
    if (Math.abs(dx) > 28) {
      moveLane(dx > 0 ? 1 : -1);
      return;
    }
    const rect = renderer.domElement.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const target = relX < rect.width / 3 ? 0 : relX > (rect.width * 2) / 3 ? 2 : 1;
    setLane(target as 0 | 1 | 2);
  };
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);

  const onResize = () => {
    if (destroyed) return;
    const nw = Math.max(280, Math.floor(container.clientWidth || width));
    const nh = Math.max(300, Math.floor(container.clientHeight || height));
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  };
  window.addEventListener('resize', onResize);

  emitHud('3D 曲速公路已上线，滑屏或按 ← → 穿门！', 'neutral');
  spawnGateWave();

  let prevTs = performance.now();
  function animate(ts: number) {
    if (destroyed) return;
    rafId = window.requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (ts - prevTs) / 1000));
    prevTs = ts;
    if (paused) {
      renderer.render(scene, camera);
      return;
    }

    const speed = (boostTimer > 0 ? 18 : 8.2) + Math.min(3.2, combo * 0.45);
    if (boostTimer > 0) boostTimer = Math.max(0, boostTimer - dt);
    if (shieldFlash > 0) shieldFlash = Math.max(0, shieldFlash - dt);
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

    // Scroll neon floor grid
    floorTex.offset.y -= dt * speed * 0.095;

    // Rush side light pillars toward camera
    for (const p of pillars) {
      p.position.z += dt * speed * 1.4;
      if (p.position.z > 14) p.position.z -= 132;
    }

    // Smooth hover-racer lane physics + banking roll
    const targetX = LANE_X[lane];
    const diffX = targetX - ship.position.x;
    ship.position.x += diffX * Math.min(1, dt * 11);
    ship.position.y = 0.22 + Math.sin(ts * 0.006) * 0.1;
    ship.rotation.z = THREE.MathUtils.lerp(ship.rotation.z, -diffX * 0.22, Math.min(1, dt * 12));

    // Thruster flicker + warp FOV kick
    const tf = 0.9 + Math.sin(ts * 0.04) * 0.25 + (boostTimer > 0 ? 0.9 : 0);
    thrustL.scale.set(1, tf, 1);
    thrustR.scale.set(1, tf, 1);

    const targetFov = boostTimer > 0 ? 74 : 62;
    if (Math.abs(camera.fov - targetFov) > 0.1) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 8));
      camera.updateProjectionMatrix();
    }

    const off = juice.step(dt, 0.42, 0.02);
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, ship.position.x * 0.28, Math.min(1, dt * 4)) + off.x;
    camera.position.y = 4.35 + off.y * 0.6;
    camera.lookAt(ship.position.x * 0.15, 1.35, -18);
    if (juice.isFrozen()) {
      renderer.render(scene, camera);
      return;
    }

    // Hex shield flash
    shieldMat.opacity = shieldFlash > 0 ? Math.min(0.85, shieldFlash * 1.6) : 0;

    // Collectible energy crystal
    if (crystalActive) {
      crystalZ += dt * speed * 1.05;
      crystal.position.z = crystalZ;
      crystal.rotation.y += dt * 3.4;
      crystal.rotation.x += dt * 1.8;
      if (Math.abs(crystalZ - ship.position.z) < 1.35 && Math.abs(crystal.position.x - ship.position.x) < 1.2) {
        crystalActive = false;
        crystal.visible = false;
        score += 40;
        spawnPrismBurst(crystal.position.x, 1.2, crystal.position.z, 0xfde047, 10);
        callbacks.onSfx('crystal');
      } else if (crystalZ > 11) {
        crystalActive = false;
        crystal.visible = false;
      }
    }

    // Advance 3D answer gates smoothly
    if (!gateLock && !finishing) {
      gateZ += dt * speed;
      gatesGroup.position.z = gateZ;
      if (gateZ >= 2.2) {
        resolveGate();
      }
    } else if (nextWaveTimer > 0 && !finishing) {
      nextWaveTimer -= dt;
      if (nextWaveTimer <= 0) {
        qIndex += 1;
        if (qIndex >= questions.length) finishGame();
        else spawnGateWave();
      }
    }

    // Update 3D shatter prism particles
    for (let i = shards.length - 1; i >= 0; i--) {
      const s = shards[i];
      s.life -= dt;
      s.vel.y -= dt * 16;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.rotation.x += dt * 8;
      s.mesh.rotation.y += dt * 6;
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, s.life);
      if (s.life <= 0) {
        scene.remove(s.mesh);
        s.mesh.geometry.dispose();
        (s.mesh.material as THREE.Material).dispose();
        shards.splice(i, 1);
      }
    }

    renderer.render(scene, camera);
  }
  rafId = window.requestAnimationFrame(animate);

  return {
    setLane,
    moveLane,
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
    },
    destroy() {
      destroyed = true;
      juice.reset();
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      clearGates();
      for (const s of shards) {
        scene.remove(s.mesh);
        s.mesh.geometry.dispose();
        (s.mesh.material as THREE.Material).dispose();
      }
      starGeo.dispose();
      starMat.dispose();
      floorTex.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      railGeo.dispose();
      railMatL.dispose();
      railMatR.dispose();
      pillarGeo.dispose();
      noseGeo.dispose();
      hullMat.dispose();
      wingGeo.dispose();
      wingMat.dispose();
      canopyGeo.dispose();
      canopyMat.dispose();
      finGeo.dispose();
      thrustGeo.dispose();
      thrustMat.dispose();
      shieldGeo.dispose();
      shieldMat.dispose();
      crystalGeo.dispose();
      crystalMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
