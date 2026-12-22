import type * as Three from 'three';

// Pre-renders shaded 3D actors into lean-pose frame strips so the Phaser 2D
// games can show real 3D characters without a live second WebGL pipeline.
// shortcut: poses are baked at mount time; upgrade to a live three.js overlay
// only if gameplay needs continuous rotation.

export type ActorKind = 'runner' | 'drone' | 'boss' | 'airdrop';

export const POSE_COUNT = 9;
const POSE_LEAN = 0.5;

// tilt (radians, ~-0.5..0.5) -> pose index 0..POSE_COUNT-1
export function pickPoseIndex(tilt: number, count: number = POSE_COUNT): number {
  const t = Math.max(-1, Math.min(1, tilt / POSE_LEAN));
  return Math.max(0, Math.min(count - 1, Math.round(((t + 1) / 2) * (count - 1))));
}

function buildRunner(THREE: typeof Three, g: Three.Group) {
  const metal = new THREE.MeshStandardMaterial({ color: 0x465568, metalness: 0.82, roughness: 0.3 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2c3947, metalness: 0.7, roughness: 0.42 });
  const suit = new THREE.MeshStandardMaterial({ color: 0x728260, metalness: 0.25, roughness: 0.78 });
  const suitDark = new THREE.MeshStandardMaterial({ color: 0x556247, metalness: 0.3, roughness: 0.7 });
  const helmet = new THREE.MeshStandardMaterial({ color: 0x5a6779, metalness: 0.6, roughness: 0.35 });
  const glowE = new THREE.MeshBasicMaterial({ color: 0x10b981 });
  const glowA = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

  // Hoverbike chassis (forward = -Z, viewed from behind)
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 3.1), metal);
  body.position.set(0, 0.62, 0.1);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.3, 4), dark);
  nose.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
  nose.position.set(0, 0.72, -1.95);
  const shield = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.55, 0.09),
    new THREE.MeshStandardMaterial({ color: 0x0b1018, metalness: 0.9, roughness: 0.12, emissive: 0x10b981, emissiveIntensity: 0.25 })
  );
  shield.position.set(0, 1.06, -1.5);
  shield.rotation.x = -0.32;
  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.14), metal);
  fork.position.set(0, 0.5, -1.35);
  fork.rotation.x = 0.5;
  const nacL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 1.6), dark);
  nacL.position.set(-0.98, 0.6, 0.4);
  const nacR = nacL.clone();
  nacR.position.x = 0.98;
  const nozGeo = new THREE.CylinderGeometry(0.15, 0.2, 0.42, 10);
  nozGeo.rotateX(Math.PI / 2);
  const nozL = new THREE.Mesh(nozGeo, glowA);
  nozL.position.set(-0.35, 0.56, 1.72);
  const nozR = nozL.clone();
  nozR.position.x = 0.35;
  const flameGeo = new THREE.ConeGeometry(0.16, 0.85, 8);
  flameGeo.rotateX(-Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.85 });
  const flL = new THREE.Mesh(flameGeo, flameMat);
  flL.position.set(-0.35, 0.56, 2.3);
  const flR = flL.clone();
  flR.position.x = 0.35;
  const under = new THREE.Mesh(
    new THREE.CircleGeometry(1.5, 20),
    new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.3 })
  );
  under.rotation.x = -Math.PI / 2;
  under.position.set(0, 0.04, 0.2);

  // Rider (back view: backpack, helmet, arms to bars, straddled legs)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.15, 0.6), suit);
  torso.position.set(0, 1.52, 0.28);
  torso.rotation.x = 0.2;
  const vest = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.52, 0.64), suitDark);
  vest.position.set(0, 1.38, 0.26);
  vest.rotation.x = 0.2;
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.86, 0.42), dark);
  pack.position.set(0, 1.66, 0.72);
  pack.rotation.x = 0.2;
  const packStrip = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.09, 0.06), glowE);
  packStrip.position.set(0, 1.98, 0.86);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), helmet);
  head.position.set(0, 2.32, 0.12);
  head.scale.set(1, 0.94, 1.06);
  const helmRidge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.9), glowA);
  helmRidge.position.set(0, 2.56, 0.05);
  helmRidge.rotation.x = 0.12;
  const earGeo = new THREE.SphereGeometry(0.09, 8, 6);
  const earL = new THREE.Mesh(earGeo, glowE);
  earL.position.set(-0.4, 2.3, 0.14);
  const earR = earL.clone();
  earR.position.x = 0.4;
  const armGeo = new THREE.CylinderGeometry(0.13, 0.15, 1.0, 8);
  const armL = new THREE.Mesh(armGeo, suit);
  armL.position.set(-0.62, 1.6, -0.28);
  armL.rotation.set(-0.95, 0, 0.3);
  const armR = new THREE.Mesh(armGeo, suit);
  armR.position.set(0.62, 1.6, -0.28);
  armR.rotation.set(-0.95, 0, -0.3);
  const legGeo = new THREE.BoxGeometry(0.32, 0.95, 0.48);
  const legL = new THREE.Mesh(legGeo, suitDark);
  legL.position.set(-0.66, 0.98, 0.5);
  legL.rotation.x = 0.55;
  const legR = legL.clone();
  legR.position.x = 0.66;
  const bootGeo = new THREE.BoxGeometry(0.34, 0.24, 0.62);
  const bootL = new THREE.Mesh(bootGeo, dark);
  bootL.position.set(-0.82, 0.52, 0.05);
  const bootR = bootL.clone();
  bootR.position.x = 0.82;

  g.add(body, nose, shield, fork, nacL, nacR, nozL, nozR, flL, flR, under,
    torso, vest, pack, packStrip, head, helmRidge, earL, earR, armL, armR, legL, legR, bootL, bootR);
}

function addRotorSet(THREE: typeof Three, g: Three.Group, positions: Array<[number, number, number]>, discR: number, ringColor: number) {
  const motorGeo = new THREE.CylinderGeometry(0.13, 0.15, 0.26, 8);
  const motorMat = new THREE.MeshStandardMaterial({ color: 0x1a212b, metalness: 0.75, roughness: 0.35 });
  const blurMat = new THREE.MeshBasicMaterial({ color: 0xaebfd0, transparent: true, opacity: 0.3, side: THREE.DoubleSide });
  const ringMat = new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  for (const [x, y, z] of positions) {
    const motor = new THREE.Mesh(motorGeo, motorMat);
    motor.position.set(x, y + 0.16, z);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(discR, 18), blurMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(x, y + 0.32, z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(discR - 0.06, discR, 22), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y + 0.33, z);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, Math.hypot(x, z)), motorMat);
    arm.position.set(x / 2, y - 0.02, z / 2);
    arm.rotation.y = Math.atan2(x, z);
    g.add(motor, disc, ring, arm);
  }
}

function buildDrone(THREE: typeof Three, g: Three.Group) {
  const shell = new THREE.MeshStandardMaterial({ color: 0x5f6d7e, metalness: 0.72, roughness: 0.34 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a323d, metalness: 0.6, roughness: 0.5 });
  const pod = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 1.35), shell);
  pod.position.set(0, 0.1, 0);
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.42, 0.12), dark);
  face.position.set(0, 0.08, 0.7);
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  lens.position.set(0, 0.08, 0.78);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.06), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  strip.position.set(0, 0.42, 0.68);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), dark);
  ant.position.set(0, 0.62, 0.2);
  const skidGeo = new THREE.BoxGeometry(0.1, 0.1, 1.5);
  const skidL = new THREE.Mesh(skidGeo, dark);
  skidL.position.set(-0.5, -0.5, 0.05);
  const skidR = skidL.clone();
  skidR.position.x = 0.5;
  g.add(pod, face, lens, strip, ant, skidL, skidR);
  addRotorSet(THREE, g, [[-1.05, 0.15, -1.05], [1.05, 0.15, -1.05], [-1.05, 0.15, 1.05], [1.05, 0.15, 1.05]], 0.66, 0x38bdf8);
}

function buildBoss(THREE: typeof Three, g: Three.Group) {
  const shell = new THREE.MeshStandardMaterial({ color: 0x744046, metalness: 0.7, roughness: 0.36 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3a252c, metalness: 0.6, roughness: 0.5 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.0, 0.8, 6), shell);
  body.rotation.z = Math.PI / 2;
  body.rotation.y = Math.PI / 6;
  body.position.set(0, 0.1, 0);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 10), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  dome.scale.set(1, 0.7, 1);
  dome.position.set(0, 0.55, 0);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.12), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
  bar.position.set(0, -0.05, 0.85);
  const podGeo = new THREE.BoxGeometry(0.4, 0.34, 0.9);
  const podL = new THREE.Mesh(podGeo, dark);
  podL.position.set(-1.5, 0.05, 0.2);
  const podR = podL.clone();
  podR.position.x = 1.5;
  g.add(body, dome, bar, podL, podR);
  addRotorSet(THREE, g, [
    [-1.7, 0.2, -1.5], [1.7, 0.2, -1.5], [-2.1, 0.2, 0.4], [2.1, 0.2, 0.4],
    [-1.7, 0.2, 1.7], [1.7, 0.2, 1.7],
  ], 0.8, 0xef4444);
}

function buildAirdrop(THREE: typeof Three, g: Three.Group) {
  const chute = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.85, metalness: 0.05 })
  );
  chute.scale.set(1, 0.72, 1);
  chute.position.set(0, 1.15, 0);
  const skirt = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.07, 8, 20), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 }));
  skirt.rotation.x = Math.PI / 2;
  skirt.position.set(0, 1.13, 0);
  const cordGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.5, 5);
  const cordMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  for (const [cx, cz] of [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]] as const) {
    const cord = new THREE.Mesh(cordGeo, cordMat);
    cord.position.set(cx * 0.55, 0.4, cz * 0.55);
    cord.rotation.set(cz * 0.32, 0, -cx * 0.32);
    g.add(cord);
  }
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.0, 1.15), new THREE.MeshStandardMaterial({ color: 0x728260, metalness: 0.3, roughness: 0.7 }));
  crate.position.set(0, -0.5, 0);
  const bandA = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 0.24), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  bandA.position.set(0, -0.5, 0.58);
  const bandB = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 1.18), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  bandB.position.set(0, -0.5, 0);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
  beacon.position.set(0, 0.05, 0.55);
  g.add(chute, skirt, crate, bandA, bandB, beacon);
}

const BUILDERS: Record<ActorKind, (T: typeof Three, g: Three.Group) => void> = {
  runner: buildRunner,
  drone: buildDrone,
  boss: buildBoss,
  airdrop: buildAirdrop,
};

const FRAME_SIZE: Record<ActorKind, number> = { runner: 256, drone: 224, boss: 256, airdrop: 224 };
const CAMERA_DIST: Record<ActorKind, number> = { runner: 6.3, drone: 5.6, boss: 7.4, airdrop: 5.7 };

const cache = new Map<ActorKind, Promise<HTMLCanvasElement[] | null>>();

export function getActorFrames(kind: ActorKind): Promise<HTMLCanvasElement[] | null> {
  const hit = cache.get(kind);
  if (hit) return hit;
  const job = renderPoses(kind).catch(() => null);
  cache.set(kind, job);
  return job;
}

async function renderPoses(kind: ActorKind): Promise<HTMLCanvasElement[] | null> {
  const THREE = await import('three');
  const size = FRAME_SIZE[kind];
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  try {
    renderer.setSize(size, size, false);
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0xd6e2f2, 1.85));
    const key = new THREE.DirectionalLight(0xfde68a, 3.4);
    key.position.set(3.5, 6, 5);
    scene.add(key);
    const rim = new THREE.PointLight(0x10b981, 30, 24);
    rim.position.set(-3, 2.5, -4);
    scene.add(rim);
    // Fill from camera side so the actor's facing silhouette never reads as flat black
    const fill = new THREE.DirectionalLight(0xdfe9ff, 1.7);
    fill.position.set(-2, 3, 9);
    scene.add(fill);
    const group = new THREE.Group();
    BUILDERS[kind](THREE, group);
    if (kind === 'runner') group.position.y = -0.9;
    else if (kind === 'boss') group.position.y = -0.2;
    else if (kind === 'airdrop') group.position.y = -0.35;
    scene.add(group);
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    const d = CAMERA_DIST[kind];
    camera.position.set(0, kind === 'runner' ? 2.6 : 1.4, d);
    camera.lookAt(0, kind === 'runner' ? 1.0 : 0.15, 0);
    const frames: HTMLCanvasElement[] = [];
    for (let i = 0; i < POSE_COUNT; i++) {
      const lean = -POSE_LEAN + (i / (POSE_COUNT - 1)) * POSE_LEAN * 2;
      group.rotation.z = lean;
      group.rotation.y = -lean * 0.55;
      renderer.render(scene, camera);
      const out = document.createElement('canvas');
      out.width = size;
      out.height = size;
      out.getContext('2d')!.drawImage(canvas, 0, 0);
      frames.push(out);
    }
    scene.traverse((obj) => {
      const mesh = obj as Three.Mesh;
      if (mesh.isMesh) {
        mesh.geometry.dispose();
        const m = mesh.material as Three.Material | Three.Material[];
        if (Array.isArray(m)) m.forEach((mt) => mt.dispose());
        else m.dispose();
      }
    });
    return frames;
  } finally {
    renderer.dispose();
  }
}
