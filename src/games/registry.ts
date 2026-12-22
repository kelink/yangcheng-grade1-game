import type { ArcadeController, ArcadeGameId, ArcadeGameMeta, ArcadeLaunchOptions } from './types.ts';

export const ARCADE_GAMES: ArcadeGameMeta[] = [
  {
    id: 'eggy_runner',
    engine: 'Phaser 3',
    dimension: '2D',
    title: '三角洲 · 高速战术突防',
    shortTitle: '2D 战术突防',
    subtitle: '夜间战术跑道三车道机动 · 撞破正确装甲数据门 · 支持自定义皮肤贴图',
    themeId: 'delta',
    accent: '#F59E0B',
    accent2: '#10B981',
    icon: 'gauge',
    controlsHint: '点车道 / 滑动 / ← → A D',
    badge: 'Phaser 3 · 2D 突防',
    roundLength: 8,
  },
  {
    id: 'plant_blaster',
    engine: 'Phaser 3',
    dimension: '2D',
    title: '三角洲 · 防空雷达拦截阵',
    shortTitle: '2D 雷达拦截',
    subtitle: '同心绿色战术雷达扫描 · 激光准星锁定来袭靶标 · 支持自定义目标贴图',
    themeId: 'pvz',
    accent: '#10B981',
    accent2: '#F59E0B',
    icon: 'radar',
    controlsHint: '直接点靶 / 1 2 3 速射',
    badge: 'Phaser 3 · 2D 拦截',
    roundLength: 8,
  },
  {
    id: 'neon_rush_3d',
    engine: 'Three.js',
    dimension: '3D',
    title: '星际穿越 · 卡冈图雅星门冲刺',
    shortTitle: '3D 卡冈图雅',
    subtitle: 'WebGL GLSL 黑洞引力透镜视界 · 永恒号钛金滑行轨道 · 暗曜石三车道星门',
    themeId: 'titan',
    accent: '#F59E0B',
    accent2: '#FDE68A',
    icon: 'orbit',
    controlsHint: '滑屏 / ◀ ▶ 按钮 / ← → A D',
    badge: 'Three.js · 3D 黑洞',
    roundLength: 8,
  },
];

export function getArcadeGameMeta(id: ArcadeGameId): ArcadeGameMeta {
  return ARCADE_GAMES.find((g) => g.id === id) || ARCADE_GAMES[0];
}

/**
 * Dynamic import lazy loaders so `phaser` and `three` stay completely out
 * of the initial Home bundle until the player launches a game.
 */
export async function launchArcadeGame(
  gameId: ArcadeGameId,
  options: ArcadeLaunchOptions
): Promise<ArcadeController> {
  if (gameId === 'eggy_runner') {
    const mod = await import('../games2d/eggyRunner.ts');
    return mod.mountEggyRunner(options);
  }
  if (gameId === 'plant_blaster') {
    const mod = await import('../games2d/plantBlaster.ts');
    return mod.mountPlantBlaster(options);
  }
  const mod = await import('../games3d/neonRush3d.ts');
  return mod.mountNeonRush3D(options);
}
