import * as THREE from 'three';
import { createJuice } from '../arena/juice.ts';
import { computeArcadeResult } from '../games/adapter.ts';
import { CORRECT_HOLD_MS, teachHoldMs } from '../games/teach.ts';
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
  // Weathered tactical tarmac asphalt base (#161C24)
  ctx.fillStyle = '#181F28';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt aggregate speckles & longitudinal wear strips
  for (let i = 0; i < 420; i++) {
    const gx = (i * 97) % 512;
    const gy = (i * 193) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(203, 213, 225, 0.08)' : 'rgba(9, 13, 18, 0.22)';
    ctx.fillRect(gx, gy, 3 + (i % 4), 2 + (i % 3));
  }
  ctx.fillStyle = 'rgba(42, 52, 66, 0.35)';
  ctx.fillRect(58, 0, 54, 512);
  ctx.fillRect(229, 0, 54, 512);
  ctx.fillRect(400, 0, 54, 512);

  // Concrete expansion slab joints
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 3;
  for (let y = 0; y < 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Painted worn dashed runway lane dividers
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.78)';
  ctx.lineWidth = 8;
  ctx.setLineDash([42, 42]);
  ctx.beginPath();
  ctx.moveTo(170, 0);
  ctx.lineTo(170, 512);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
  ctx.beginPath();
  ctx.moveTo(342, 0);
  ctx.lineTo(342, 512);
  ctx.stroke();
  ctx.setLineDash([]);

  // Crisp emerald forward guide chevrons
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.56)';
  ctx.lineWidth = 6;
  for (const laneCx of [85, 256, 427]) {
    for (let y = 76; y < 512; y += 170) {
      ctx.beginPath();
      ctx.moveTo(laneCx - 24, y + 20);
      ctx.lineTo(laneCx, y);
      ctx.lineTo(laneCx + 24, y + 20);
      ctx.stroke();
    }
  }

  // Painted outer amber/emerald edge lines
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(0, 0, 10, 512);
  ctx.fillStyle = '#10B981';
  ctx.fillRect(502, 0, 10, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeHazardStripeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1F0C0E';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#F59E0B';
  for (let x = -128; x < 384; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 24, 0);
    ctx.lineTo(x - 20, 128);
    ctx.lineTo(x - 44, 128);
    ctx.closePath();
    ctx.fill();
  }
  // Red top & bottom armored steel frame
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(0, 0, 256, 18);
  ctx.fillRect(0, 110, 256, 18);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeHorizonGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  // Brighter dusk band: the visible sky must not read as a black letterbox on tall canvases
  grad.addColorStop(0, '#1C2A42');
  grad.addColorStop(0.55, '#2C3E57');
  grad.addColorStop(0.8, '#8A5A30');
  grad.addColorStop(0.92, '#5C4028');
  grad.addColorStop(1, '#222831');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(c);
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
    group: THREE.Group;
    spinPart?: THREE.Object3D;
    lane: 0 | 1 | 2;
    kind: 'core' | 'crate' | 'barrier';
    resolved: boolean;
  }> = [];
  const shockRings: Array<{ mesh: THREE.Mesh; life: number }> = [];

  const width = Math.max(300, Math.floor(container.clientWidth || 412));
  const height = Math.max(320, Math.floor(container.clientHeight || 420));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1622);
  scene.fog = new THREE.FogExp2(0x111a26, 0.011);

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

  // Lighting: rich dusk key + warm amber canyon rim + emerald fill
  const ambient = new THREE.AmbientLight(0xcbd5e1, 1.05);
  scene.add(ambient);
  const keyLight = new THREE.DirectionalLight(0xfde68a, 2.0);
  keyLight.position.set(6, 18, -18);
  scene.add(keyLight);
  const rimAmber = new THREE.PointLight(0xf59e0b, 38, 46);
  rimAmber.position.set(-7.5, 5.5, -8);
  scene.add(rimAmber);
  const rimCool = new THREE.PointLight(0x10b981, 26, 40);
  rimCool.position.set(7.5, 5.5, -8);
  scene.add(rimCool);

  // Atmospheric dusk sky gradient backdrop spanning full frustum seamlessly
  const horizonTex = makeHorizonGlowTexture();
  const skyBackdropGeo = new THREE.PlaneGeometry(460, 200);
  const skyBackdropMat = new THREE.MeshBasicMaterial({ map: horizonTex, fog: false, depthWrite: false });
  const skyBackdrop = new THREE.Mesh(skyBackdropGeo, skyBackdropMat);
  skyBackdrop.position.set(0, 54, -128);
  scene.add(skyBackdrop);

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
  const starMat = new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.25, transparent: true, opacity: 0.65 });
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

  // Metallic weathered tarmac extraction runway
  const floorTex = makeFloorGridTexture();
  const hazardTex = makeHazardStripeTexture();
  const floorGeo = new THREE.PlaneGeometry(11.6, 156);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.52,
    metalness: 0.35,
    emissive: new THREE.Color(0x0b1118),
    emissiveIntensity: 0.35,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -56);
  scene.add(floor);

  // Flanking concrete apron shoulders
  const apronGeo = new THREE.PlaneGeometry(36, 156);
  const apronMat = new THREE.MeshStandardMaterial({ color: 0x262d36, roughness: 0.9, metalness: 0.1 });
  const apronL = new THREE.Mesh(apronGeo, apronMat);
  apronL.rotation.x = -Math.PI / 2;
  apronL.position.set(-23.8, -0.02, -56);
  const apronR = new THREE.Mesh(apronGeo, apronMat);
  apronR.rotation.x = -Math.PI / 2;
  apronR.position.set(23.8, -0.02, -56);
  scene.add(apronL, apronR);

  // Side concrete bunker curb walls + amber/emerald beacon rails
  const railGeo = new THREE.BoxGeometry(0.45, 0.72, 156);
  const railMatL = new THREE.MeshStandardMaterial({ color: 0x3b4452, roughness: 0.75 });
  const railMatR = new THREE.MeshStandardMaterial({ color: 0x3b4452, roughness: 0.75 });
  const railL = new THREE.Mesh(railGeo, railMatL);
  railL.position.set(-6.05, 0.36, -56);
  const railR = new THREE.Mesh(railGeo, railMatR);
  railR.position.set(6.05, 0.36, -56);
  scene.add(railL, railR);

  // Scrolling 3D steel gantry arches, bunker walls & vertical beacon pylons (zero per-frame alloc)
  const archGroup = new THREE.Group();
  const arches: THREE.Group[] = [];
  const archPillarGeo = new THREE.BoxGeometry(0.55, 8.6, 0.6);
  const archCrossGeo = new THREE.BoxGeometry(15.2, 0.68, 0.72);
  const archStripGeo = new THREE.BoxGeometry(14.2, 0.16, 0.8);
  const bunkerWallGeo = new THREE.BoxGeometry(1.1, 2.2, 11.5);
  const beaconOrbGeo = new THREE.SphereGeometry(0.24, 10, 8);
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.38 });
  const bunkerMat = new THREE.MeshStandardMaterial({ color: 0x434952, roughness: 0.88 });
  const amberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const emeraldMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });

  for (let i = 0; i < 8; i++) {
    const unit = new THREE.Group();
    const z = -i * 18;
    const isAmber = i % 2 === 0;
    const accentMat = isAmber ? amberMat : emeraldMat;

    const pl = new THREE.Mesh(archPillarGeo, steelMat);
    pl.position.set(-7.3, 4.3, 0);
    const pr = new THREE.Mesh(archPillarGeo, steelMat);
    pr.position.set(7.3, 4.3, 0);
    const cross = new THREE.Mesh(archCrossGeo, steelMat);
    cross.position.set(0, 8.45, 0);
    const strip = new THREE.Mesh(archStripGeo, accentMat);
    strip.position.set(0, 8.05, 0);

    // Low concrete bunker barriers flanking the runway
    const wallL = new THREE.Mesh(bunkerWallGeo, bunkerMat);
    wallL.position.set(-8.6, 1.1, 9);
    const wallR = new THREE.Mesh(bunkerWallGeo, bunkerMat);
    wallR.position.set(8.6, 1.1, 9);

    // Glowing curb edge beacon orbs
    const orbL = new THREE.Mesh(beaconOrbGeo, amberMat);
    orbL.position.set(-5.95, 0.92, 0);
    const orbR = new THREE.Mesh(beaconOrbGeo, emeraldMat);
    orbR.position.set(5.95, 0.92, 0);

    unit.add(pl, pr, cross, strip, wallL, wallR, orbL, orbR);
    unit.position.z = z;
    archGroup.add(unit);
    arches.push(unit);
  }
  scene.add(archGroup);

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

  const finGeo = new THREE.BoxGeometry(0.11, 0.42, 0.92);
  const finMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.28, emissive: 0xb45309, emissiveIntensity: 0.28 });
  const finL = new THREE.Mesh(finGeo, finMat);
  finL.position.set(-1.32, 0.72, 0.56);
  finL.rotation.z = 0.34;
  const finR = new THREE.Mesh(finGeo, finMat);
  finR.position.set(1.32, 0.72, 0.56);
  finR.rotation.z = -0.34;
  ship.add(finL, finR);

  // Twin amber-white plasma thrusters
  const thrustGeo = new THREE.ConeGeometry(0.18, 1.05, 10);
  const thrustMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  const thrustL = new THREE.Mesh(thrustGeo, thrustMat);
  thrustL.rotation.x = Math.PI / 2;
  thrustL.position.set(-0.45, 0.58, 1.56);
  const thrustR = new THREE.Mesh(thrustGeo, thrustMat);
  thrustR.rotation.x = Math.PI / 2;
  thrustR.position.set(0.45, 0.58, 1.56);
  const thrusterGlowGeo = new THREE.TorusGeometry(0.32, 0.06, 8, 18);
  const thrusterGlowMat = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.72 });
  const thrusterGlowL = new THREE.Mesh(thrusterGlowGeo, thrusterGlowMat);
  thrusterGlowL.position.set(-0.45, 0.58, 1.05);
  const thrusterGlowR = new THREE.Mesh(thrusterGlowGeo, thrusterGlowMat);
  thrusterGlowR.position.set(0.45, 0.58, 1.05);
  const nacelleGeo = new THREE.BoxGeometry(0.42, 0.34, 1.55);
  const nacL = new THREE.Mesh(nacelleGeo, wingMat);
  nacL.position.set(-0.88, 0.56, 0.45);
  const nacR = new THREE.Mesh(nacelleGeo, wingMat);
  nacR.position.set(0.88, 0.56, 0.45);
  ship.add(thrustL, thrustR, thrusterGlowL, thrusterGlowR, nacL, nacR);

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
  const gateMats: Array<{ curtain: THREE.MeshBasicMaterial; rail: THREE.MeshBasicMaterial }> = [];
  let teachLane: 0 | 1 | 2 | -1 = -1;
  const shards: ShardParticle[] = [];

  function clearGates() {
    teachLane = -1;
    gateMats.length = 0;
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

  function emitHud(statusText: string, statusTone: 'neutral' | 'good' | 'bad' | 'hype', pickedIndex?: 0 | 1 | 2) {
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
      pickedIndex,
      statusText,
      statusTone,
      speedLabel: boostTimer > 0 ? 'WARP ×2' : `${340 + combo * 45} km/h`,
    });
  }

  // Shared reusable geometries/materials for burst entities
  const coreOctGeo = new THREE.OctahedronGeometry(0.66, 0);
  const coreHaloGeo = new THREE.TorusGeometry(0.95, 0.08, 8, 22);
  const crateBoxGeo = new THREE.BoxGeometry(1.15, 0.95, 1.15);
  const crateBeamGeo = new THREE.CylinderGeometry(0.18, 0.34, 4.6, 8);
  const barWallGeo = new THREE.BoxGeometry(2.45, 1.25, 0.65);
  const barBaseGeo = new THREE.BoxGeometry(2.65, 0.42, 0.92);
  const shockGeo = new THREE.RingGeometry(0.6, 1.1, 24);
  const coreOctMat = new THREE.MeshStandardMaterial({ color: 0x6ee7b7, emissive: 0x10b981, emissiveIntensity: 1.0, metalness: 0.7, roughness: 0.2 });
  const coreHaloMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.55, metalness: 0.6, roughness: 0.32 });
  const crateBeamMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.24 });
  const barWallMat = new THREE.MeshStandardMaterial({ map: hazardTex, emissive: 0x7f1d1d, emissiveIntensity: 0.35, roughness: 0.55 });
  const barBaseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });

  function spawnShockwave(x: number, y: number, z: number, colorHex: number) {
    const mesh = new THREE.Mesh(
      shockGeo,
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    mesh.position.set(x, y, z);
    mesh.rotation.x = -Math.PI / 2;
    scene.add(mesh);
    shockRings.push({ mesh, life: 0.45 });
  }

  function spawnBurstEntity(zPos = -54, forceKind?: 'core' | 'crate' | 'barrier') {
    const entityLane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
    const roll = Math.random();
    const kind: 'core' | 'crate' | 'barrier' = forceKind || (roll < 0.32 ? 'barrier' : roll < 0.66 ? 'crate' : 'core');
    const group = new THREE.Group();
    let spinPart: THREE.Object3D | undefined;

    if (kind === 'barrier') {
      const base = new THREE.Mesh(barBaseGeo, barBaseMat);
      base.position.y = 0.21;
      const wall = new THREE.Mesh(barWallGeo, barWallMat);
      wall.position.y = 0.98;
      group.add(base, wall);
      group.position.set(LANE_X[entityLane], 0, zPos);
    } else if (kind === 'crate') {
      const box = new THREE.Mesh(crateBoxGeo, crateMat);
      box.position.y = 0.85;
      const beam = new THREE.Mesh(crateBeamGeo, crateBeamMat);
      beam.position.y = 2.6;
      const halo = new THREE.Mesh(coreHaloGeo, coreHaloMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.35;
      spinPart = box;
      group.add(box, beam, halo);
      group.position.set(LANE_X[entityLane], 0, zPos);
    } else {
      const oct = new THREE.Mesh(coreOctGeo, coreOctMat);
      oct.position.y = 1.25;
      const halo = new THREE.Mesh(coreHaloGeo, coreHaloMat);
      halo.position.y = 1.25;
      spinPart = halo;
      group.add(oct, halo);
      group.position.set(LANE_X[entityLane], 0, zPos);
    }
    scene.add(group);
    burstEntities.push({ group, spinPart, lane: entityLane, kind, resolved: false });
  }

  function clearBurstEntities() {
    for (const ent of burstEntities) {
      scene.remove(ent.group);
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

      const curtainMat = new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.1,
        side: THREE.DoubleSide,
      });
      const curtain = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.0), curtainMat);
      curtain.position.set(0, 1.55, 0.05);
      gateMats.push({ curtain: curtainMat, rail: railMat });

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
    let holdSec = CORRECT_HOLD_MS / 1000;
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
      clearGates();
    } else {
      wrong += 1;
      combo = 0;
      shield = Math.max(1, shield - 1);
      const fx = juice.trigger('medium');
      shieldFlash = fx.allowFlash ? 0.45 : 0;
      holdSec = teachHoldMs(q) / 1000;

      spawnPrismBurst(hitX, 1.4, 2.2, 0xef4444, 14);
      // The gate plates are the only place the three choices are written down, so the wave
      // stays parked in front of the ship with the right one lit instead of vanishing.
      teachLane = q.correctIndex;
      for (let i = 0; i < gateMats.length; i++) {
        const isRight = i === q.correctIndex;
        gateMats[i].curtain.color.setHex(isRight ? 0x10b981 : 0x7f1d1d);
        gateMats[i].curtain.opacity = isRight ? 0.34 : 0.05;
        gateMats[i].rail.color.setHex(isRight ? 0x6ee7b7 : 0x4b5563);
      }
      spawnPrismBurst(LANE_X[q.correctIndex], 1.8, -2, 0x10b981, 12);
      callbacks.onSfx('gate_bad');
      callbacks.onNpcReact(
        'shock',
        `隔热护盾已偏转！正确星门坐标是「${q.answer}」！`,
        '护盾偏转'
      );
      emitHud(`护盾偏转 · 正确答案是「${q.answer}」`, 'bad', lane);
    }

    nextWaveTimer = holdSec;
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
    const rect = renderer.domElement.getBoundingClientRect();
    const third = rect.width / 3;
    const dx = e.clientX - pointerStartX;
    if (Math.abs(dx) > 28) {
      // A swipe over two lanes of paint should land two lanes over, not one flick per lane.
      const lanes = Math.min(2, 1 + Math.floor(Math.abs(dx) / third));
      setLane(Math.max(0, Math.min(2, lane + (dx > 0 ? lanes : -lanes))) as 0 | 1 | 2);
      return;
    }
    const relX = e.clientX - rect.left;
    const target = relX < third ? 0 : relX > third * 2 ? 2 : 1;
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
    emitHud('空投通道加速！收集翡翠核心与琥珀补给箱，躲避警示路障', 'hype');
    spawnBurstEntity(-16, 'core');
    spawnBurstEntity(-28, 'crate');
    spawnBurstEntity(-42, 'barrier');
    spawnBurstEntity(-52, 'core');
  } else {
    emitHud('星门空投航道已激活，滑屏或按 ← → 穿越导航星门', 'neutral');
    spawnGateWave();
  }

  let prevTs = performance.now();
  function animate(ts: number) {
    if (destroyed) return;
    rafId = window.requestAnimationFrame(animate);
    // 100 ms floor: at the old 50 ms the runway crawled in slow motion below 20 fps on a
    // software-WebGL phone while the teaching pause still counted real seconds.
    const dt = Math.min(0.1, Math.max(0.001, (ts - prevTs) / 1000));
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

    for (const a of arches) {
      a.position.z += dt * speed * 1.6;
      if (a.position.z > 14) a.position.z -= 144;
    }

    const targetX = LANE_X[lane];
    const diffX = targetX - ship.position.x;
    ship.position.x += diffX * Math.min(1, dt * 11);
    ship.position.y = 0.22 + Math.sin(ts * 0.005) * 0.08;
    ship.rotation.z = THREE.MathUtils.lerp(ship.rotation.z, -diffX * 0.22, Math.min(1, dt * 12));

    const tf = 0.9 + Math.sin(ts * 0.04) * 0.24 + (boostTimer > 0 ? 0.95 : 0);
    thrustL.scale.set(1, tf, 1);
    thrustR.scale.set(1, tf, 1);
    thrusterGlowL.rotation.z += dt * 7;
    thrusterGlowR.rotation.z -= dt * 7;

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
        emitHud(`收集翡翠核心与补给箱！剩余 ${Math.ceil(leftSec)} 秒`, 'neutral');
      }
      burstSpawnTimer -= dt;
      if (burstSpawnTimer <= 0) {
        spawnBurstEntity(-58);
        burstSpawnTimer = 0.55 + Math.random() * 0.25;
      }
      for (let i = burstEntities.length - 1; i >= 0; i--) {
        const ent = burstEntities[i];
        ent.group.position.z += dt * speed * 2.05;
        if (ent.kind === 'core' && ent.spinPart) {
          ent.spinPart.rotation.y += dt * 3.4;
          ent.spinPart.rotation.x += dt * 1.8;
        } else if (ent.kind === 'crate' && ent.spinPart) {
          ent.spinPart.rotation.y += dt * 2.2;
        }
        if (!ent.resolved && Math.abs(ent.group.position.z - ship.position.z) < 1.6 && ent.lane === lane) {
          ent.resolved = true;
          if (ent.kind === 'barrier') {
            combo = 0;
            shieldFlash = juice.trigger('small').allowFlash ? 0.4 : 0;
            spawnPrismBurst(ent.group.position.x, 1.0, ship.position.z, 0xef4444, 14);
            spawnShockwave(ent.group.position.x, 0.25, ship.position.z, 0xef4444);
            callbacks.onSfx('shield');
            emitHud('擦碰路障 · 继续收集补给箱！', 'bad');
          } else {
            const gain = ent.kind === 'crate' ? 2 : 1;
            burstHits += gain;
            combo += 1;
            maxCombo = Math.max(maxCombo, combo);
            score += gain * 65;
            boostTimer = Math.max(boostTimer, ent.kind === 'crate' ? 0.58 : 0.3);
            juice.trigger(ent.kind === 'crate' ? 'medium' : 'small');
            const fxCol = ent.kind === 'crate' ? 0xfbbf24 : 0x10b981;
            spawnPrismBurst(ent.group.position.x, 1.25, ship.position.z, fxCol, 14);
            spawnShockwave(ent.group.position.x, 0.25, ship.position.z, fxCol);
            callbacks.onSfx('crystal');
            emitHud(ent.kind === 'crate' ? `补给箱 +2 · 累计 ${burstHits}` : `核心 +1 · 累计 ${burstHits}`, 'good');
          }
          scene.remove(ent.group);
          burstEntities.splice(i, 1);
        } else if (ent.group.position.z > 10) {
          scene.remove(ent.group);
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
      if (teachLane >= 0) {
        // At the collision distance the side plates are outside the portrait frustum, so the
        // wall eases back down the runway until all three choices are readable again.
        gateZ = THREE.MathUtils.lerp(gateZ, -11, Math.min(1, dt * 4));
        gatesGroup.position.z = gateZ;
        if (gatesGroup.children[teachLane]) {
          gatesGroup.children[teachLane].scale.setScalar(1 + Math.sin(ts * 0.009) * 0.06);
        }
      }
      nextWaveTimer -= dt;
      if (nextWaveTimer <= 0) {
        qIndex += 1;
        if (qIndex >= questions.length) finishGame();
        else spawnGateWave();
      }
    }

    for (let i = shockRings.length - 1; i >= 0; i--) {
      const sr = shockRings[i];
      sr.life -= dt;
      sr.mesh.scale.addScalar(dt * 11);
      (sr.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, sr.life * 2);
      if (sr.life <= 0) {
        scene.remove(sr.mesh);
        (sr.mesh.material as THREE.Material).dispose();
        shockRings.splice(i, 1);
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
      for (const sr of shockRings) {
        scene.remove(sr.mesh);
        (sr.mesh.material as THREE.Material).dispose();
      }
      horizonTex.dispose();
      hazardTex.dispose();
      skyBackdropGeo.dispose();
      skyBackdropMat.dispose();
      apronGeo.dispose();
      apronMat.dispose();
      archPillarGeo.dispose();
      archCrossGeo.dispose();
      archStripGeo.dispose();
      bunkerWallGeo.dispose();
      beaconOrbGeo.dispose();
      steelMat.dispose();
      bunkerMat.dispose();
      amberMat.dispose();
      emeraldMat.dispose();
      thrusterGlowGeo.dispose();
      thrusterGlowMat.dispose();
      nacelleGeo.dispose();
      coreOctGeo.dispose();
      coreHaloGeo.dispose();
      crateBoxGeo.dispose();
      crateBeamGeo.dispose();
      barWallGeo.dispose();
      barBaseGeo.dispose();
      shockGeo.dispose();
      coreOctMat.dispose();
      coreHaloMat.dispose();
      crateMat.dispose();
      crateBeamMat.dispose();
      barWallMat.dispose();
      barBaseMat.dispose();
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
      noseGeo.dispose();
      hullMat.dispose();
      wingGeo.dispose();
      wingMat.dispose();
      canopyGeo.dispose();
      canopyMat.dispose();
      finGeo.dispose();
      finMat.dispose();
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
