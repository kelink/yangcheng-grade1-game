import * as THREE from 'three';
import { createJuice } from '../arena/juice.ts';
import { computeArcadeResult } from '../games/adapter.ts';
import type {
  ArcadeController,
  ArcadeLaunchOptions,
  ArcadeQuestion,
} from '../games/types.ts';

const LANE_X = [-3.1, 0, 3.1] as const;
const LANE_HEX = [0xf59e0b, 0x10b981, 0xe2e8f0] as const;
const LANE_CSS = ['#F59E0B', '#10B981', '#E2E8F0'] as const;

const FONT_STACK =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif';

const GARGANTUA_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GARGANTUA_FRAG = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uWarp;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;

    float horizonR = 0.235;
    float angle = atan(p.y, p.x);

    // Gravitational lensing upper & lower warped photon rings
    float lensBand = exp(-abs(r - (horizonR + 0.045)) * 42.0);
    float upperArc = smoothstep(-0.08, 0.25, p.y) * lensBand * 1.15;
    float lowerArc = smoothstep(0.08, -0.25, p.y) * lensBand * 0.85;
    float photonRing = exp(-abs(r - (horizonR + 0.012)) * 90.0) * 1.35;

    // Equatorial relativistic accretion disk
    float diskWave = 0.012 * sin(p.x * 6.0 - uTime * 2.6);
    float diskThickness = mix(0.022, 0.042, clamp(1.0 - abs(p.x), 0.0, 1.0));
    float diskMask = exp(-abs(p.y - diskWave) / diskThickness) * smoothstep(0.95, 0.22, abs(p.x));

    // Swirling plasma turbulence along the disk
    float swirl = noise(vec2(p.x * 8.0 - uTime * 1.9, r * 14.0 + angle * 1.5));
    float streaks = 0.65 + 0.55 * swirl;

    // Relativistic Doppler beaming (brighter bone-gold on approaching left side)
    float doppler = mix(1.38, 0.65, smoothstep(-0.65, 0.65, p.x));

    // Outer diffuse amber corona
    float corona = exp(-max(0.0, r - horizonR) * 5.2) * (0.34 + uWarp * 0.22);

    vec3 coreGold = vec3(0.75, 1.0, 0.88);
    vec3 midAmber = vec3(0.06, 0.72, 0.51);
    vec3 deepRust = vec3(0.85, 0.52, 0.04);

    float intensity = (diskMask * streaks * 1.55 + upperArc + lowerArc + photonRing) * doppler + corona;

    // Pitch-black event horizon occlusion (except front equator disk crossing)
    float frontDisk = diskMask * step(p.y, 0.045) * smoothstep(0.0, 0.26, r + 0.08);
    float shadowMask = smoothstep(horizonR - 0.008, horizonR + 0.014, r);
    float visible = max(shadowMask, frontDisk * 0.92);

    vec3 col = mix(deepRust, midAmber, clamp(intensity * 0.65, 0.0, 1.0));
    col = mix(col, coreGold, clamp(pow(max(0.0, intensity - 0.45), 1.4), 0.0, 1.0));
    col *= visible;

    float alpha = clamp(intensity * 1.15, 0.0, 1.0) * smoothstep(1.0, 0.72, r);
    // Keep event horizon silhouette opaque black against stars behind it
    float horizonOpaque = (1.0 - shadowMask) * smoothstep(1.0, 0.72, r);
    alpha = max(alpha, horizonOpaque * 0.98);

    gl_FragColor = vec4(col, alpha);
  }
`;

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

  const accent = LANE_CSS[laneIndex] || '#F59E0B';
  const cut = 28;

  // Chamfered dark-obsidian tactical plate
  ctx.fillStyle = 'rgba(10, 14, 22, 0.96)';
  ctx.beginPath();
  ctx.moveTo(10 + cut, 10);
  ctx.lineTo(cw - 10 - cut, 10);
  ctx.lineTo(cw - 10, 10 + cut);
  ctx.lineTo(cw - 10, ch - 10 - cut);
  ctx.lineTo(cw - 10 - cut, ch - 10);
  ctx.lineTo(10 + cut, ch - 10);
  ctx.lineTo(10, ch - 10 - cut);
  ctx.lineTo(10, 10 + cut);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.stroke();

  // Top precision rail
  ctx.fillStyle = accent;
  ctx.fillRect(42, 22, cw - 84, 7);

  // Lane telemetry code
  ctx.fillStyle = accent;
  ctx.font = `800 28px "JetBrains Mono", ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`GATE-0${laneIndex + 1}`, 34, 42);

  // Auto-sized razor-sharp answer text (CJK/Math/English safe)
  const chars = [...text];
  let fontSize = 84;
  if (chars.length > 2) fontSize = 66;
  if (chars.length > 4) fontSize = 52;
  if (chars.length > 7) fontSize = 40;
  if (chars.length > 10) fontSize = 32;

  ctx.fillStyle = '#F1F5F9';
  ctx.font = `900 ${fontSize}px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (chars.length > 8) {
    const mid = Math.ceil(chars.length / 2);
    ctx.fillText(chars.slice(0, mid).join(''), cw / 2, ch * 0.45);
    ctx.fillText(chars.slice(mid).join(''), cw / 2, ch * 0.72);
  } else {
    ctx.fillText(text, cw / 2, ch * 0.58);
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
  ctx.fillStyle = '#070A10';
  ctx.fillRect(0, 0, 512, 512);

  // Crisp 1px orbital titanium docking deck grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 3;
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

  // Delta tactical emerald + amber lane dividers
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.82)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(170, 0);
  ctx.lineTo(170, 512);
  ctx.moveTo(342, 0);
  ctx.lineTo(342, 512);
  ctx.stroke();

  // Center lane amber directional chevrons
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.42)';
  ctx.lineWidth = 4;
  for (const laneCx of [85, 256, 427]) {
    for (let y = 64; y < 512; y += 128) {
      ctx.beginPath();
      ctx.moveTo(laneCx - 22, y + 18);
      ctx.lineTo(laneCx, y);
      ctx.lineTo(laneCx + 22, y + 18);
      ctx.stroke();
    }
  }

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
  const isBurst = options.mode === 'burst';
  const durationSec = Math.max(3, options.durationSec ?? 10);
  const juice = createJuice(accessibility);

  if (!detectWebGL()) {
    const fallback = document.createElement('div');
    fallback.className = 'arcade-fallback-box';
    fallback.innerHTML = `
      <h3 style="margin:0;">当前设备不支持 3D WebGL</h3>
      <p style="margin:0;color:#94A3B8;font-size:13.5px;">已为你保护性拦截，可以返回选择 2D 战术突防或雷达拦截畅玩。</p>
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
  let gateLock = false;
  let gateZ = -58;
  let crystalZ = -28;
  let crystalLane: 0 | 1 | 2 = 1;
  let crystalActive = true;
  let nextWaveTimer = 0;
  let burstElapsed = 0;
  let burstLastHudAt = -1;
  let burstHits = 0;
  let burstSpawnTimer = 0.1;
  const burstEntities: Array<{
    mesh: THREE.Mesh;
    lane: 0 | 1 | 2;
    kind: 'ring' | 'barrier';
    resolved: boolean;
  }> = [];

  const width = Math.max(300, Math.floor(container.clientWidth || 412));
  const height = Math.max(320, Math.floor(container.clientHeight || 420));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x04060a);
  scene.fog = new THREE.FogExp2(0x04060a, 0.013);

  const camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 220);
  camera.position.set(0, 4.35, 9.6);
  camera.lookAt(0, 1.8, -22);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'default',
    alpha: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.domElement.style.touchAction = 'none';
  renderer.domElement.setAttribute('data-engine', 'three-webgl-3d');
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', '星门空投撤离 3D 渲染画布');
  container.appendChild(renderer.domElement);

  // Lighting: stark deep-space rim + accretion amber key
  const ambient = new THREE.AmbientLight(0x94a3b8, 0.85);
  scene.add(ambient);
  const keyLight = new THREE.DirectionalLight(0xfef3c7, 1.8);
  keyLight.position.set(4, 16, -24);
  scene.add(keyLight);
  const rimAmber = new THREE.PointLight(0xf59e0b, 30, 40);
  rimAmber.position.set(-7, 5, -10);
  scene.add(rimAmber);
  const rimCool = new THREE.PointLight(0xe2e8f0, 20, 36);
  rimCool.position.set(7, 5, -10);
  scene.add(rimCool);

  // Starfield dome
  const starGeo = new THREE.BufferGeometry();
  const starCount = 520;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 160;
    starPos[i * 3 + 1] = 3 + Math.random() * 64;
    starPos[i * 3 + 2] = -Math.random() * 155 + 15;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xf1f5f9, size: 0.42, transparent: true, opacity: 0.85 });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Custom GLSL Gargantua Black Hole looming at the vanishing point!
  const blackHoleUniforms = {
    uTime: { value: 0 },
    uWarp: { value: 0 },
  };
  const blackHoleGeo = new THREE.PlaneGeometry(58, 58);
  const blackHoleMat = new THREE.ShaderMaterial({
    vertexShader: GARGANTUA_VERT,
    fragmentShader: GARGANTUA_FRAG,
    uniforms: blackHoleUniforms,
    transparent: true,
    depthWrite: false,
  });
  const blackHoleMesh = new THREE.Mesh(blackHoleGeo, blackHoleMat);
  blackHoleMesh.position.set(0, 14.5, -102);
  scene.add(blackHoleMesh);

  // Endurance-inspired rotating orbital docking ring silhouette
  const enduranceGroup = new THREE.Group();
  const ringGeo = new THREE.TorusGeometry(20, 0.35, 8, 48);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.38 });
  const enduranceRing = new THREE.Mesh(ringGeo, ringMat);
  enduranceGroup.add(enduranceRing);
  const modGeo = new THREE.BoxGeometry(1.4, 2.2, 1.4);
  const modMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.5 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const mod = new THREE.Mesh(modGeo, modMat);
    mod.position.set(Math.cos(a) * 20, Math.sin(a) * 20, 0);
    mod.rotation.z = a;
    enduranceGroup.add(mod);
  }
  enduranceGroup.position.set(0, 14.5, -86);
  scene.add(enduranceGroup);

  // Metallic silver-titanium orbital docking runway
  const floorTex = makeFloorGridTexture();
  const floorGeo = new THREE.PlaneGeometry(11.4, 150);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.38,
    metalness: 0.65,
    emissive: new THREE.Color(0x0b1018),
    emissiveIntensity: 0.45,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -56);
  scene.add(floor);

  // Side titanium & amber curb rails
  const railGeo = new THREE.BoxGeometry(0.24, 0.34, 150);
  const railMatL = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const railMatR = new THREE.MeshBasicMaterial({ color: 0x10b981 });
  const railL = new THREE.Mesh(railGeo, railMatL);
  railL.position.set(-5.7, 0.17, -56);
  const railR = new THREE.Mesh(railGeo, railMatR);
  railR.position.set(5.7, 0.17, -56);
  scene.add(railL, railR);

  // Orbital docking gantry pylons
  const pillarGroup = new THREE.Group();
  const pillarGeo = new THREE.BoxGeometry(0.28, 9.2, 0.28);
  const pillars: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const z = -i * 11;
    const matL = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x64748b : 0xf59e0b });
    const matR = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x64748b : 0x10b981 });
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

  // Endurance-inspired sleek delta spacecraft (titanium + obsidian + twin amber-white plasma thrusters)
  const ship = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.85,
    roughness: 0.22,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.78,
    roughness: 0.28,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x0b1018,
    metalness: 0.94,
    roughness: 0.1,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.22,
  });

  const noseGeo = new THREE.ConeGeometry(0.68, 2.6, 6);
  const nose = new THREE.Mesh(noseGeo, hullMat);
  nose.rotation.x = -Math.PI / 2;
  nose.scale.set(1.15, 1, 0.48);
  nose.position.set(0, 0.65, -0.35);
  ship.add(nose);

  const canopyGeo = new THREE.SphereGeometry(0.42, 16, 12);
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.scale.set(0.88, 0.55, 1.55);
  canopy.position.set(0, 0.92, 0.05);
  ship.add(canopy);

  const wingGeo = new THREE.BoxGeometry(2.7, 0.12, 1.2);
  const wing = new THREE.Mesh(wingGeo, wingMat);
  wing.position.set(0, 0.54, 0.45);
  ship.add(wing);

  const finGeo = new THREE.BoxGeometry(0.12, 0.58, 0.75);
  const finL = new THREE.Mesh(finGeo, new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  finL.position.set(-1.3, 0.76, 0.55);
  finL.rotation.z = 0.26;
  const finR = new THREE.Mesh(finGeo, new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  finR.position.set(1.3, 0.76, 0.55);
  finR.rotation.z = -0.26;
  ship.add(finL, finR);

  // Twin amber-white plasma thrusters
  const thrustGeo = new THREE.ConeGeometry(0.22, 1.15, 10);
  const thrustMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  const thrustL = new THREE.Mesh(thrustGeo, thrustMat);
  thrustL.rotation.x = Math.PI / 2;
  thrustL.position.set(-0.45, 0.58, 1.42);
  const thrustR = new THREE.Mesh(thrustGeo, thrustMat);
  thrustR.rotation.x = Math.PI / 2;
  thrustR.position.set(0.45, 0.58, 1.42);
  ship.add(thrustL, thrustR);

  const shieldGeo = new THREE.SphereGeometry(1.75, 14, 10);
  const shieldMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    wireframe: true,
    transparent: true,
    opacity: 0,
  });
  const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
  shieldMesh.position.set(0, 0.7, 0.15);
  ship.add(shieldMesh);

  ship.position.set(0, 0.15, 2.8);
  scene.add(ship);

  // Collectible spinning 3D Delta emerald/amber energy crystal
  const crystalGeo = new THREE.OctahedronGeometry(0.52, 0);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x6ee7b7,
    emissive: 0x10b981,
    emissiveIntensity: 0.95,
    metalness: 0.78,
    roughness: 0.15,
  });
  const crystal = new THREE.Mesh(crystalGeo, crystalMat);
  crystal.position.set(0, 1.25, crystalZ);
  scene.add(crystal);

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
      mode: isBurst ? 'burst' : 'quiz',
      timeLeftSec: isBurst ? Math.max(0, durationSec - burstElapsed) : undefined,
      durationSec: isBurst ? durationSec : undefined,
      hits: isBurst ? burstHits : undefined,
      index: isBurst ? burstHits : Math.min(qIndex + 1, questions.length),
      total: isBurst ? 0 : questions.length,
      score,
      combo,
      maxCombo,
      correct: isBurst ? burstHits : correct,
      wrong,
      shield,
      maxShield,
      question: isBurst ? null : currentQuestion(),
      statusText,
      statusTone,
      speedLabel: boostTimer > 0 ? 'WARP ×2' : `${340 + combo * 45} km/h`,
    });
  }

  function spawnBurstEntity(zPos = -54) {
    const entityLane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
    const isBarrier = Math.random() < 0.28;
    const geo = isBarrier
      ? new THREE.BoxGeometry(2.1, 1.35, 0.5)
      : new THREE.TorusGeometry(0.82, 0.18, 10, 22);
    const mat = isBarrier
      ? new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.7 })
      : new THREE.MeshStandardMaterial({ color: Math.random() < 0.4 ? 0xf59e0b : 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.8 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(LANE_X[entityLane], isBarrier ? 0.7 : 1.15, zPos);
    scene.add(mesh);
    burstEntities.push({ mesh, lane: entityLane, kind: isBarrier ? 'barrier' : 'ring', resolved: false });
  }

  function clearBurstEntities() {
    for (const ent of burstEntities) {
      scene.remove(ent.mesh);
      ent.mesh.geometry.dispose();
      (ent.mesh.material as THREE.Material).dispose();
    }
    burstEntities.length = 0;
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

      const obsidianMat = new THREE.MeshStandardMaterial({
        color: 0x0d1219,
        metalness: 0.75,
        roughness: 0.35,
      });
      const railMat = new THREE.MeshBasicMaterial({ color: hex });

      const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.25, 0.32), obsidianMat);
      leftPillar.position.set(-1.34, 1.62, 0);
      const leftEdge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.2, 0.36), railMat);
      leftEdge.position.set(-1.22, 1.62, 0);

      const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.25, 0.32), obsidianMat);
      rightPillar.position.set(1.34, 1.62, 0);
      const rightEdge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.2, 0.36), railMat);
      rightEdge.position.set(1.22, 1.62, 0);

      const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.92, 0.24, 0.36), railMat);
      topBar.position.set(0, 3.25, 0);

      const curtain = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4, 3.0),
        new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity: 0.1,
          side: THREE.DoubleSide,
        })
      );
      curtain.position.set(0, 1.55, 0.05);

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
      labelPlane.position.set(0, 2.08, 0.16);

      g.add(curtain, leftPillar, leftEdge, rightPillar, rightEdge, topBar, labelPlane);
      g.position.set(x, 0, 0);
      gatesGroup.add(g);
    }

    gatesGroup.position.z = gateZ;

    crystalLane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
    crystalZ = -24;
    crystalActive = true;
    crystal.visible = true;
    crystal.position.set(LANE_X[crystalLane], 1.25, crystalZ);

    emitHud(`第 ${qIndex + 1}/${questions.length} 关 · 穿过正确星门坐标`, 'neutral');
  }

  function spawnPrismBurst(x: number, y: number, z: number, colorHex: number, count: number) {
    for (let i = 0; i < count; i++) {
      const geo = new THREE.OctahedronGeometry(0.16 + Math.random() * 0.2, 0);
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
        life: 0.72 + Math.random() * 0.32,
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

      spawnPrismBurst(hitX, 1.8, 2.2, 0x10b981, 18);
      spawnPrismBurst(hitX, 2.2, 2.2, 0xfde68a, 12);
      callbacks.onSfx(combo >= 3 ? 'combo' : 'gate_ok', combo);
      callbacks.onSfx('boost');
      callbacks.onNpcReact(
        combo >= 3 ? 'hype' : 'proud',
        combo >= 3
          ? `3D ${combo} 连穿门！引力弹弓曲速全开！`
          : '轨道对接精准！正确星门已突破！',
        combo >= 3 ? `曲速 ${combo}连` : '星门突破'
      );
      emitHud(
        combo >= 3 ? `${combo}连击引力弹弓加速！+${pts}` : `星门突破成功！+${pts}`,
        combo >= 3 ? 'hype' : 'good'
      );
    } else {
      wrong += 1;
      combo = 0;
      shield = Math.max(1, shield - 1);
      const fx = juice.trigger('medium');
      shieldFlash = fx.allowFlash ? 0.45 : 0;

      spawnPrismBurst(hitX, 1.4, 2.2, 0xef4444, 14);
      callbacks.onSfx('gate_bad');
      callbacks.onNpcReact(
        'shock',
        `隔热护盾已偏转！正确星门坐标是「${q.answer}」！`,
        '护盾偏转'
      );
      emitHud(`护盾偏转 · 正确答案是「${q.answer}」`, 'bad');
    }

    clearGates();
    nextWaveTimer = 0.65;
  }

  function finishGame() {
    if (finishing) return;
    finishing = true;
    callbacks.onSfx('finish');
    const res = computeArcadeResult({
      mode: isBurst ? 'burst' : 'quiz',
      hits: burstHits,
      gameId: 'neon_rush_3d',
      score,
      correct: isBurst ? burstHits : correct,
      wrong,
      total: isBurst ? Math.max(1, burstHits) : questions.length,
      maxCombo,
      durationSec: (performance.now() - startedAt) / 1000,
      subject,
      unitId,
      unitLabel,
    });
    callbacks.onNpcReact(
      res.accuracy >= 80 ? 'hype' : 'proud',
      isBurst
        ? `星门空投收获 +${res.coinsEarned} 金币！继续下一题吧！`
        : `空投撤离完成！${res.tier} 级评价，${res.correct}/${res.total} 星门精准穿越！`,
      isBurst ? '奖励结算' : '3D 撤离档案'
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

  if (isBurst) {
    crystal.visible = false;
    crystalActive = false;
    emitHud('空投通道加速！收集翡翠/琥珀能量环，躲避红色路障', 'hype');
    spawnBurstEntity(-28);
    spawnBurstEntity(-44);
  } else {
    emitHud('星门空投航道已激活，滑屏或按 ← → 穿越导航星门', 'neutral');
    spawnGateWave();
  }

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

    blackHoleUniforms.uTime.value = ts * 0.001;
    blackHoleUniforms.uWarp.value = boostTimer > 0 ? 1.0 : 0.0;
    enduranceGroup.rotation.z += dt * 0.22;

    floorTex.offset.y -= dt * speed * 0.095;

    for (const p of pillars) {
      p.position.z += dt * speed * 1.4;
      if (p.position.z > 14) p.position.z -= 132;
    }

    const targetX = LANE_X[lane];
    const diffX = targetX - ship.position.x;
    ship.position.x += diffX * Math.min(1, dt * 11);
    ship.position.y = 0.22 + Math.sin(ts * 0.005) * 0.08;
    ship.rotation.z = THREE.MathUtils.lerp(ship.rotation.z, -diffX * 0.22, Math.min(1, dt * 12));

    const tf = 0.9 + Math.sin(ts * 0.04) * 0.24 + (boostTimer > 0 ? 0.95 : 0);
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
    camera.lookAt(ship.position.x * 0.15, 1.8, -22);
    if (juice.isFrozen()) {
      renderer.render(scene, camera);
      return;
    }

    shieldMat.opacity = shieldFlash > 0 ? Math.min(0.85, shieldFlash * 1.6) : 0;

    if (crystalActive) {
      crystalZ += dt * speed * 1.05;
      crystal.position.z = crystalZ;
      crystal.rotation.y += dt * 3.4;
      crystal.rotation.x += dt * 1.8;
      if (Math.abs(crystalZ - ship.position.z) < 1.35 && Math.abs(crystal.position.x - ship.position.x) < 1.2) {
        crystalActive = false;
        crystal.visible = false;
        score += 40;
        spawnPrismBurst(crystal.position.x, 1.2, crystal.position.z, 0xfde68a, 10);
        callbacks.onSfx('crystal');
      } else if (crystalZ > 11) {
        crystalActive = false;
        crystal.visible = false;
      }
    }

    if (isBurst && !finishing) {
      burstElapsed += dt;
      const leftSec = Math.max(0, durationSec - burstElapsed);
      if (burstLastHudAt < 0 || burstElapsed - burstLastHudAt >= 0.1) {
        burstLastHudAt = burstElapsed;
        emitHud(`收集能量环！剩余 ${Math.ceil(leftSec)} 秒`, 'neutral');
      }
      burstSpawnTimer -= dt;
      if (burstSpawnTimer <= 0) {
        spawnBurstEntity(-58);
        burstSpawnTimer = 0.55 + Math.random() * 0.25;
      }
      for (let i = burstEntities.length - 1; i >= 0; i--) {
        const ent = burstEntities[i];
        ent.mesh.position.z += dt * speed * 2.05;
        if (ent.kind === 'ring') ent.mesh.rotation.z += dt * 3.0;
        if (!ent.resolved && Math.abs(ent.mesh.position.z - ship.position.z) < 1.5 && ent.lane === lane) {
          ent.resolved = true;
          if (ent.kind === 'barrier') {
            combo = 0;
            shieldFlash = juice.trigger('small').allowFlash ? 0.4 : 0;
            spawnPrismBurst(ent.mesh.position.x, 1.0, ship.position.z, 0xef4444, 10);
            callbacks.onSfx('shield');
            emitHud('擦碰路障 · 继续收集能量环！', 'bad');
          } else {
            burstHits += 1;
            combo += 1;
            maxCombo = Math.max(maxCombo, combo);
            score += 60;
            boostTimer = Math.max(boostTimer, 0.35);
            juice.trigger('small');
            spawnPrismBurst(ent.mesh.position.x, 1.2, ship.position.z, 0x10b981, 10);
            callbacks.onSfx('crystal');
            emitHud(`能量 +1 · 累计 ${burstHits}`, 'good');
          }
          scene.remove(ent.mesh);
          ent.mesh.geometry.dispose();
          (ent.mesh.material as THREE.Material).dispose();
          burstEntities.splice(i, 1);
        } else if (ent.mesh.position.z > 10) {
          scene.remove(ent.mesh);
          ent.mesh.geometry.dispose();
          (ent.mesh.material as THREE.Material).dispose();
          burstEntities.splice(i, 1);
        }
      }
      if (burstElapsed >= durationSec) {
        finishGame();
      }
    } else if (!gateLock && !finishing) {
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
    finishNow: finishGame,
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
      clearBurstEntities();
      for (const s of shards) {
        scene.remove(s.mesh);
        s.mesh.geometry.dispose();
        (s.mesh.material as THREE.Material).dispose();
      }
      blackHoleGeo.dispose();
      blackHoleMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      modGeo.dispose();
      modMat.dispose();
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
